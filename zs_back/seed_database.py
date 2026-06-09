import os
import django
from datetime import date, time, timedelta, datetime

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'backend.settings')
django.setup()

from django.contrib.auth import get_user_model
from location.models import City
from salon.models import Salon, Service, Staff, WorkingDay, TimeSlot

User = get_user_model()

def seed():
    print("Starting database seeding...")
    
    # 1. Get default city
    city = City.objects.filter(name='تهران').first() or City.objects.first()
    if not city:
        print("No city found! Make sure to run location seed first.")
        return
        
    print(f"Using city ID: {city.id}")
    
    # 2. Get or create an owner user
    owner_user, _ = User.objects.get_or_create(
        phone_number='+989123456789',
        defaults={
            'user_type': 'SALON_ADMIN',
            'is_verified': True,
            'is_active': True
        }
    )
    
    # 3. Create Salons
    # Salon 1
    salon1, created1 = Salon.objects.get_or_create(
        slug='d-cut-barber',
        defaults={
            'name': 'آرایشگاه مردانه دی کات',
            'phone_number': '02122334455',
            'salon_type': 'MEN',
            'address': 'تهران، بلوار معلم، بین معلم 24 و 26',
            'city': city,
            'description': 'خدمات تخصصی اصلاح مو و ریش آقایان در محیطی مدرن و آرام.',
            'is_active': True,
            'is_verified': True,
            'commission_percent': 10.00
        }
    )
    if created1:
        salon1.owner.add(owner_user)
        print(f"Created Salon ID: {salon1.id}")
    else:
        print(f"Salon already exists ID: {salon1.id}")

    # Salon 2
    salon2, created2 = Salon.objects.get_or_create(
        slug='rose-beauty-salon',
        defaults={
            'name': 'سالن زیبایی رز',
            'phone_number': '02188776655',
            'salon_type': 'WOMEN',
            'address': 'تهران، سعادت آباد، میدان کاج',
            'city': city,
            'description': 'خدمات تخصصی ناخن، مژه، پاکسازی پوست و آرایش عروس.',
            'is_active': True,
            'is_verified': True,
            'commission_percent': 12.50
        }
    )
    if created2:
        salon2.owner.add(owner_user)
        print(f"Created Salon ID: {salon2.id}")
    else:
        print(f"Salon already exists ID: {salon2.id}")

    # 4. Create Services
    services_data = [
        # Salon 1 Services
        {
            'salon': salon1,
            'name': 'کوتاهی کلاسیک مو',
            'description': 'اصلاح و کوتاهی موی سر به همراه شستشو و براشینگ',
            'duration': timedelta(minutes=30),
            'price': 250000
        },
        {
            'salon': salon1,
            'name': 'اصلاح و شستشو',
            'description': 'اصلاح ساده موی سر و ریش به همراه خدمات شستشو',
            'duration': timedelta(minutes=45),
            'price': 420000
        },
        # Salon 2 Services
        {
            'salon': salon2,
            'name': 'ژلیش ناخن دست',
            'description': 'مانیکور خشک به همراه ژلیش با لاک‌ژل‌های باکیفیت',
            'duration': timedelta(minutes=60),
            'price': 750000
        },
        {
            'salon': salon2,
            'name': 'پاکسازی پوست',
            'description': 'فیشیال و لایه‌برداری با مواد مغذی و ماسک آبرسان',
            'duration': timedelta(minutes=60),
            'price': 1100000
        }
    ]

    services_list = []
    for s_info in services_data:
        service, created = Service.objects.get_or_create(
            salon=s_info['salon'],
            name=s_info['name'],
            defaults={
                'description': s_info['description'],
                'duration': s_info['duration'],
                'price': s_info['price'],
                'is_active': True
            }
        )
        services_list.append(service)
        if created:
            print(f"Created Service ID: {service.id}")

    # 5. Create Staff members
    staff_data = [
        {
            'phone': '+989121111111',
            'salon': salon1,
            'proficiency': 'HAIR COLOR'
        },
        {
            'phone': '+989122222222',
            'salon': salon1,
            'proficiency': 'BRUSHING AND HAIR CUT'
        },
        {
            'phone': '+989123333333',
            'salon': salon2,
            'proficiency': 'NAIL'
        },
        {
            'phone': '+989124444444',
            'salon': salon2,
            'proficiency': 'MAKE UP'
        }
    ]

    for st_info in staff_data:
        user, _ = User.objects.get_or_create(
            phone_number=st_info['phone'],
            defaults={
                'user_type': 'SALON_STAFF',
                'is_verified': True,
                'is_active': True
            }
        )
        staff, created = Staff.objects.get_or_create(
            user=user,
            salon=st_info['salon'],
            defaults={
                'proficiency': st_info['proficiency']
            }
        )
        if created:
            print(f"Created Staff ID: {staff.id}")

    # 6. Create Working Days and Time Slots (next 14 days)
    today = date.today()
    time_slots_list = [
        ('09:00', '10:00'),
        ('10:30', '11:30'),
        ('12:00', '13:00'),
        ('14:30', '15:30'),
        ('16:00', '17:00'),
        ('18:00', '19:00')
    ]

    for i in range(14):
        target_date = today + timedelta(days=i)
        
        # Working Day for Salon 1
        wd1, _ = WorkingDay.objects.get_or_create(
            salon=salon1,
            date=target_date,
            defaults={'is_closed': False}
        )
        # Add slots for Salon 1 services
        salon1_services = [s for s in services_list if s.salon == salon1]
        for s in salon1_services:
            for start_str, end_str in time_slots_list:
                start_t = datetime.strptime(start_str, "%H:%M").time()
                end_t = datetime.strptime(end_str, "%H:%M").time()
                TimeSlot.objects.get_or_create(
                    working_day=wd1,
                    start_time=start_t,
                    service=s,
                    defaults={
                        'end_time': end_t,
                        'price': s.price,
                        'capacity': 1,
                        'is_active': True
                    }
                )

        # Working Day for Salon 2
        wd2, _ = WorkingDay.objects.get_or_create(
            salon=salon2,
            date=target_date,
            defaults={'is_closed': False}
        )
        # Add slots for Salon 2 services
        salon2_services = [s for s in services_list if s.salon == salon2]
        for s in salon2_services:
            for start_str, end_str in time_slots_list:
                start_t = datetime.strptime(start_str, "%H:%M").time()
                end_t = datetime.strptime(end_str, "%H:%M").time()
                TimeSlot.objects.get_or_create(
                    working_day=wd2,
                    start_time=start_t,
                    service=s,
                    defaults={
                        'end_time': end_t,
                        'price': s.price,
                        'capacity': 1,
                        'is_active': True
                    }
                )

    print("Database seeding completed successfully!")

if __name__ == '__main__':
    seed()
