from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.urls import reverse
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from booking.models import Booking
from location.models import City, Province
from salon.models import Salon, SalonVerificationDocument, Service, Staff, TimeSlot, WorkingDay
from transaction.models import Payment


User = get_user_model()


class SalonOwnerFlowTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            phone_number="09120000001",
            is_verified=True,
        )
        province, _ = Province.objects.get_or_create(
            name="تهران",
            defaults={"created_by": self.user},
        )
        self.city, _ = City.objects.get_or_create(
            name="تهران",
            province=province,
            defaults={"created_by": self.user},
        )
        self.client.force_authenticate(self.user)

    def test_create_salon_promotes_creator_to_salon_admin(self):
        response = self.client.post(
            "/api/salons/create/",
            {
                "name": "سالن تست",
                "slug": "test-salon",
                "phone_number": "09120000002",
                "salon_type": "MEN",
                "address": "تهران، خیابان تست",
                "city": self.city.id,
                "description": "سالن مخصوص تست",
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.user.refresh_from_db()
        self.assertEqual(self.user.user_type, "SALON_ADMIN")
        self.assertTrue(Salon.objects.filter(owner=self.user, slug="test-salon").exists())

    def test_salon_admin_can_create_panel_resources(self):
        self.user.user_type = "SALON_ADMIN"
        self.user.save(update_fields=["user_type"])
        salon = Salon.objects.create(
            name="سالن مدیر",
            slug="admin-salon",
            phone_number="09120000003",
            salon_type="MEN",
            address="تهران",
            city=self.city,
        )
        salon.owner.add(self.user)

        service_response = self.client.post(
            "/api/salon/panel/services/",
            {
                "name": "کوتاهی مو",
                "description": "کوتاهی کامل",
                "duration": "00:30:00",
                "price": "250000.00",
                "is_active": True,
            },
            format="json",
        )
        self.assertEqual(service_response.status_code, status.HTTP_201_CREATED)
        service = Service.objects.get(id=service_response.data["id"])
        self.assertEqual(service.salon, salon)

        working_day_response = self.client.post(
            "/api/salon/panel/working-days/",
            {
                "date": "2026-06-20",
                "opening_time": "09:00:00",
                "closing_time": "18:00:00",
                "is_closed": False,
            },
            format="json",
        )
        self.assertEqual(working_day_response.status_code, status.HTTP_201_CREATED)
        working_day = WorkingDay.objects.get(id=working_day_response.data["id"])
        self.assertEqual(working_day.salon, salon)

        slot_response = self.client.post(
            "/api/salon/panel/time-slots/",
            {
                "working_day_id": working_day.id,
                "service_id": service.id,
                "start_time": "10:00:00",
                "end_time": "10:30:00",
                "capacity": 2,
                "is_active": True,
            },
            format="json",
        )
        self.assertEqual(slot_response.status_code, status.HTTP_201_CREATED)
        self.assertTrue(TimeSlot.objects.filter(working_day=working_day, service=service).exists())

        staff_response = self.client.post(
            "/api/salon/panel/staff/",
            {
                "phone_number": "09120000004",
                "proficiency": "HAIR COLOR",
            },
            format="json",
        )
        self.assertEqual(staff_response.status_code, status.HTTP_201_CREATED)
        staff = Staff.objects.get(id=staff_response.data["id"])
        self.assertEqual(staff.salon, salon)
        self.assertEqual(staff.user.user_type, "SALON_STAFF")
        self.assertTrue(salon.staff_members.filter(id=staff.user_id).exists())

    def test_public_salon_list_only_includes_active_verified_salons(self):
        visible_salon = Salon.objects.create(
            name="Visible Salon",
            slug="visible-salon",
            phone_number="09120000005",
            salon_type="WOMEN",
            address="Tehran",
            city=self.city,
            is_active=True,
            is_verified=True,
        )
        hidden_pending_salon = Salon.objects.create(
            name="Pending Salon",
            slug="pending-salon",
            phone_number="09120000006",
            salon_type="WOMEN",
            address="Tehran",
            city=self.city,
            is_active=True,
            is_verified=False,
        )
        hidden_inactive_salon = Salon.objects.create(
            name="Inactive Salon",
            slug="inactive-salon",
            phone_number="09120000007",
            salon_type="WOMEN",
            address="Tehran",
            city=self.city,
            is_active=False,
            is_verified=True,
        )

        self.client.force_authenticate(user=None)
        response = self.client.get("/api/salons/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        payload = response.data if isinstance(response.data, list) else response.data["results"]
        ids = {item["id"] for item in payload}
        self.assertIn(visible_salon.id, ids)
        self.assertNotIn(hidden_pending_salon.id, ids)
        self.assertNotIn(hidden_inactive_salon.id, ids)

    def test_my_salon_exposes_activation_and_commission_fields(self):
        self.user.user_type = "SALON_ADMIN"
        self.user.save(update_fields=["user_type"])
        salon = Salon.objects.create(
            name="Owner Salon",
            slug="owner-salon",
            phone_number="09120000008",
            salon_type="WOMEN",
            address="Tehran",
            city=self.city,
            is_active=False,
            is_verified=False,
            commission_percent="12.50",
        )
        salon.owner.add(self.user)

        response = self.client.get("/api/my-salon/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertFalse(response.data["is_active"])
        self.assertFalse(response.data["is_verified"])
        self.assertEqual(response.data["commission_percent"], "12.50")

    def test_salon_owner_can_upload_and_list_verification_documents(self):
        self.user.user_type = "SALON_ADMIN"
        self.user.save(update_fields=["user_type"])
        salon = Salon.objects.create(
            name="Document Salon",
            slug="document-salon",
            phone_number="09120000009",
            salon_type="WOMEN",
            address="Tehran",
            city=self.city,
        )
        salon.owner.add(self.user)

        upload = SimpleUploadedFile(
            "license.pdf",
            b"test document bytes",
            content_type="application/pdf",
        )
        create_response = self.client.post(
            "/api/salon/panel/documents/",
            {
                "document_type": "business_license",
                "file": upload,
            },
            format="multipart",
        )

        self.assertEqual(create_response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(create_response.data["document_type"], "business_license")
        self.assertEqual(create_response.data["status"], "PENDING")
        self.assertTrue(SalonVerificationDocument.objects.filter(salon=salon).exists())

        list_response = self.client.get("/api/salon/panel/documents/")

        self.assertEqual(list_response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(list_response.data), 1)
        self.assertEqual(list_response.data[0]["document_type"], "business_license")

    def test_salon_owner_cannot_list_other_salon_documents(self):
        self.user.user_type = "SALON_ADMIN"
        self.user.save(update_fields=["user_type"])
        owner_salon = Salon.objects.create(
            name="Owner Document Salon",
            slug="owner-document-salon",
            phone_number="09120000010",
            salon_type="WOMEN",
            address="Tehran",
            city=self.city,
        )
        owner_salon.owner.add(self.user)

        other_user = User.objects.create_user(phone_number="09120000011", user_type="SALON_ADMIN")
        other_salon = Salon.objects.create(
            name="Other Document Salon",
            slug="other-document-salon",
            phone_number="09120000012",
            salon_type="WOMEN",
            address="Tehran",
            city=self.city,
        )
        other_salon.owner.add(other_user)
        SalonVerificationDocument.objects.create(
            salon=other_salon,
            document_type="business_license",
            file=SimpleUploadedFile("other.pdf", b"other", content_type="application/pdf"),
        )

        response = self.client.get("/api/salon/panel/documents/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data, [])

    def test_salon_analytics_include_finance_metrics(self):
        self.user.user_type = "SALON_ADMIN"
        self.user.save(update_fields=["user_type"])
        customer = User.objects.create_user(phone_number="09120000013", is_verified=True)
        salon = Salon.objects.create(
            name="Finance Salon",
            slug="finance-salon",
            phone_number="09120000014",
            salon_type="WOMEN",
            address="Tehran",
            city=self.city,
            commission_percent="10.00",
        )
        salon.owner.add(self.user)
        service = Service.objects.create(
            salon=salon,
            name="Hair Color",
            duration=timezone.timedelta(minutes=60),
            price="1000000.00",
        )
        today_booking = Booking.objects.create(
            user=customer,
            salon=salon,
            service=service,
            booking_date=timezone.localdate(),
            start_time="10:00:00",
            end_time="11:00:00",
        )
        today_payment = Payment.objects.create(
            user=customer,
            booking=today_booking,
            amount_irt=1000000,
            status=Payment.Status.SUCCESS,
            commission_percent="10.00",
            salon_share=900000,
            app_share=100000,
        )
        Payment.objects.filter(id=today_payment.id).update(created_at=timezone.now())

        old_booking = Booking.objects.create(
            user=customer,
            salon=salon,
            service=service,
            booking_date=timezone.localdate() - timezone.timedelta(days=20),
            start_time="12:00:00",
            end_time="13:00:00",
        )
        old_payment = Payment.objects.create(
            user=customer,
            booking=old_booking,
            amount_irt=500000,
            status=Payment.Status.SUCCESS,
            commission_percent="10.00",
            salon_share=450000,
            app_share=50000,
        )
        Payment.objects.filter(id=old_payment.id).update(created_at=timezone.now() - timezone.timedelta(days=20))

        failed_payment = Payment.objects.create(
            user=customer,
            booking=today_booking,
            amount_irt=200000,
            status=Payment.Status.FAILED,
        )
        Payment.objects.filter(id=failed_payment.id).update(created_at=timezone.now())

        response = self.client.get("/api/salon/panel/dashboard/analytics/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["daily_income"], 1000000)
        self.assertEqual(response.data["weekly_income"], 1000000)
        self.assertEqual(response.data["monthly_income"], 1500000)
        self.assertEqual(response.data["total_revenue"], 1500000)
        self.assertEqual(response.data["owner_share"], 1350000)
        self.assertEqual(response.data["platform_share"], 150000)
        self.assertEqual(response.data["payment_status_counts"]["SUCCESS"], 2)
        self.assertEqual(response.data["payment_status_counts"]["FAILED"], 1)
