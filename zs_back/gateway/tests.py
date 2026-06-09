from django.test import TestCase
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase
from unittest.mock import patch
from .models import Payment

class GatewayAPITests(APITestCase):

    def setUp(self):
        # Create a sample pending payment for testing
        self.payment = Payment.objects.create(
            amount=50000,
            client_order_id="test-order-abc",
            description="Test payment description",
            client_redirect_url="http://httpbin.org/post",
            client_return_url="http://localhost:5173/payment-result",
            client_project_name="zibastar"
        )

    def test_initiate_payment_success(self):
        url = reverse('initiate-payment')
        data = {
            "amount": 75000,
            "order_id": "test-order-xyz",
            "description": "Test payment 2",
            "client_redirect_url": "http://httpbin.org/post",
            "client_return_url": "http://localhost:5173/payment-result",
            "client_project_name": "zibastar"
        }
        response = self.client.post(url, data, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertIn('short_id', response.data)
        
        # Verify db record exists
        payment = Payment.objects.get(client_order_id="test-order-xyz")
        self.assertEqual(payment.amount, 75000)
        self.assertEqual(len(payment.short_id), 8)

    def test_initiate_payment_missing_fields(self):
        url = reverse('initiate-payment')
        data = {
            "amount": 75000,
            # missing order_id
            "description": "Test payment 2",
            "client_redirect_url": "http://httpbin.org/post",
        }
        response = self.client.post(url, data, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_initiate_payment_duplicate_order_id(self):
        url = reverse('initiate-payment')
        data = {
            "amount": 50000,
            "order_id": "test-order-abc", # duplicate
            "client_redirect_url": "http://httpbin.org/post"
        }
        response = self.client.post(url, data, format='json')
        self.assertEqual(response.status_code, status.HTTP_409_CONFLICT)

    @patch('requests.post')
    def test_generate_payment_link_success(self, mock_post):
        # Mock Zarinpal PaymentRequest response
        mock_response = mock_post.return_value
        mock_response.status_code = 200
        mock_response.json.return_value = {
            "Status": 100,
            "Authority": "A00000000000000000000000000012345678"
        }

        url = reverse('generate-payment-link', args=[self.payment.short_id])
        response = self.client.get(url)
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.data['status'])
        self.assertIn('payment_url', response.data)
        self.assertIn('A00000000000000000000000000012345678', response.data['payment_url'])

        # Verify DB is updated
        self.payment.refresh_from_db()
        self.assertEqual(self.payment.authority, "A00000000000000000000000000012345678")

    @patch('requests.post')
    def test_payment_verification_success(self, mock_post):
        # Set authority on payment
        self.payment.authority = "A00000000000000000000000000012345678"
        self.payment.save()

        # Mock Zarinpal PaymentVerification response
        mock_response = mock_post.return_value
        mock_response.status_code = 200
        mock_response.json.return_value = {
            "Status": 100,
            "RefID": "987654321"
        }

        # Zarinpal sends callback to redirect URL: /verify/<short_id>/?Authority=xxx&Status=OK
        url = reverse('verify-payment', args=[self.payment.short_id])
        response = self.client.get(f"{url}?Authority=A00000000000000000000000000012345678&Status=OK")
        
        # Since client_return_url is set, the response should be a redirect to client_return_url
        self.assertEqual(response.status_code, status.HTTP_302_FOUND)
        self.assertTrue(response.url.startswith("http://localhost:5173/payment-result"))
        self.assertIn("status=success", response.url)
        self.assertIn("ref_id=987654321", response.url)

        # Verify DB is updated
        self.payment.refresh_from_db()
        self.assertEqual(self.payment.status, Payment.PaymentStatus.SUCCESS)
        self.assertEqual(self.payment.ref_id, "987654321")

    @patch('requests.post')
    def test_reverify_payment_success(self, mock_post):
        # Set authority on payment
        self.payment.authority = "A00000000000000000000000000012345678"
        self.payment.save()

        # Mock Zarinpal PaymentVerification response
        mock_response = mock_post.return_value
        mock_response.status_code = 200
        mock_response.json.return_value = {
            "Status": 100,
            "RefID": "11223344"
        }

        url = reverse('re-verify-payment')
        data = {
            "short_id": self.payment.short_id
        }
        response = self.client.post(url, data, format='json')
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.data['status'])
        self.assertEqual(response.data['ref_id'], "11223344")

        # Verify DB is updated
        self.payment.refresh_from_db()
        self.assertEqual(self.payment.status, Payment.PaymentStatus.SUCCESS)
        self.assertEqual(self.payment.ref_id, "11223344")
