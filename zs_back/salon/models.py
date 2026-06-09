from django.core.exceptions import ValidationError
from django.core.validators import RegexValidator, MinValueValidator
from django.db import models
from django.contrib.auth import get_user_model
from django.utils.translation import gettext_lazy as _

User = get_user_model()

iran_phone_validator = RegexValidator(
    regex=r'^(?:\+98|0)?9\d{9}$',
    message="Enter a valid Iranian phone number (e.g. 09121234567 or +989121234567)."
)


def iranian_card_number_validator(value):
    if not value.isdigit() or len(value) != 16:
        raise ValidationError('Card number must be 16 digits.')


class Salon(models.Model):
    # روابط کاربری
    owner = models.ManyToManyField(
        User,
        related_name='salon_owner'
    )
    staff_members = models.ManyToManyField(
        User,
        related_name='salons_staff',
        blank=True
    )  # چندین کارمند می‌تواند مرتبط شود

    # اطلاعات پایه
    name = models.CharField(max_length=200, verbose_name="نام سالن")
    slug = models.SlugField(unique=True)
    phone_number = models.CharField(max_length=15)

    # نوع سالن
    SALON_TYPE_CHOICES = [
        ('WOMEN', 'سالن زیبایی بانوان'),
        ('MEN', 'پیرایشکاه مردانه'),
    ]
    salon_type = models.CharField(
        max_length=10,
        choices=SALON_TYPE_CHOICES,
        default='WOMEN'
    )

    # آدرس و موقعیت
    address = models.TextField(verbose_name="آدرس")
    city = models.ForeignKey('location.City', on_delete=models.CASCADE)

    # توضیحات
    description = models.TextField(blank=True, verbose_name="توضیحات سالن")

    # تصاویر
    logo = models.ImageField(upload_to='salon_logos/', blank=True, null=True)
    cover_image = models.ImageField(upload_to='salon_covers/', blank=True, null=True)

    # وضعیت
    is_active = models.BooleanField(default=True)
    is_verified = models.BooleanField(default=False)
    
    # کارمزد پلتفرم برای این سالن (درصد)
    commission_percent = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        default=0,
        help_text="کارمزد پلتفرم برای هر تراکنش این سالن (درصد)"
    )
    
    # شماره کارت بانکی برای تسویه حساب
    card_number = models.CharField(
        max_length=16,
        null=True,
        blank=True,
        validators=[iranian_card_number_validator],
        verbose_name="شماره کارت بانکی سالن"
    )

    # زمان‌بندی
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "beauty_salons"
        verbose_name = "سالن زیبایی"
        verbose_name_plural = "سالن های زیبایی"

    def __str__(self):
        return self.name


class Staff(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="staff_profile")
    salon = models.ForeignKey(Salon, on_delete=models.CASCADE, related_name="staff")
    PROFICIENCY_CHOICES = [
        ('BRUSHING AND HAIR CUT', 'کوتاهی و براشینگ'),
        ('HAIR COLOR', 'رنگ مو'),
        ('KERATIN AND HAIR PROTEIN', 'کراتین و پروتئین  مو'),
        ('NAIL', 'ناخون'),
        ('FACE WAXING', 'اصلاح صورت'),
        ('WAXING', 'وکس صورت و بدن'),
        ('MAKE UP', 'چهره آرایی'),
        ('EYELASH IMPLANTATION', 'کاشت مژه')
    ]
    proficiency = models.CharField(choices=PROFICIENCY_CHOICES)


class Service(models.Model):
    salon = models.ForeignKey(Salon, related_name="services", on_delete=models.CASCADE)
    name = models.CharField(max_length=100)
    description = models.TextField(blank=True)
    duration = models.DurationField()  # e.g., 00:30:00 for 30 minutes
    price = models.DecimalField(max_digits=10, decimal_places=2)
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return f"{self.name} ({self.salon.name})"


class DayOfWeek(models.IntegerChoices):
    SATURDAY = 0, _('شنبه')
    SUNDAY = 1, _('یکشنبه')
    MONDAY = 2, _('دوشنبه')
    TUESDAY = 3, _('سه‌شنبه')
    WEDNESDAY = 4, _('چهارشنبه')
    THURSDAY = 5, _('پنج‌شنبه')
    FRIDAY = 6, _('جمعه')


# تعریف روز کاری
class WorkingDay(models.Model):
    salon = models.ForeignKey(Salon, on_delete=models.CASCADE, related_name='working_days')
    date = models.DateField()  # تاریخ مشخص هر روز
    is_closed = models.BooleanField(default=False)  # تعطیلی کامل روز

    opening_time = models.TimeField(default="07:00")  # ساعت شروع روز
    closing_time = models.TimeField(default="23:00")  # ساعت پایان روز

    class Meta:
        unique_together = ('salon', 'date')
        ordering = ['date']

    def __str__(self):
        return f"{self.salon.name} - {self.date} ({'Closed' if self.is_closed else 'Open'})"


# تعریف بازه زمانی مرتبط با خدمات
class TimeSlot(models.Model):
    working_day = models.ForeignKey(WorkingDay, on_delete=models.CASCADE, related_name='time_slots')
    start_time = models.TimeField()
    end_time = models.TimeField()
    service = models.ForeignKey(Service, on_delete=models.CASCADE, related_name='time_slots')

    price = models.DecimalField(max_digits=10, null=True, blank=True,
                                decimal_places=0,
                                validators=[MinValueValidator(0)])
    duration_override = models.DurationField(null=True, blank=True)  # اگر لازم باشد مدت زمان سرویس در این روز تغییر کند
    capacity = models.PositiveIntegerField(default=1)  # تعداد مشتری در هر تایم
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ['start_time']
        unique_together = ('working_day', 'start_time', 'service')

    def __str__(self):
        return f"{self.working_day.date} | {self.start_time}-{self.end_time} | {self.service.name}"


class SalonGallery(models.Model):
    salon = models.ForeignKey(
        Salon, on_delete=models.CASCADE, related_name='gallery'
    )
    image = models.ImageField(upload_to='salon_gallery/')  # TODO:
    caption = models.CharField(max_length=255, blank=True, null=True)  # توضیح عکس
    uploaded_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.salon.name} - {self.caption or 'تصویر'}"


class SalonVerificationDocument(models.Model):
    class Status(models.TextChoices):
        PENDING = "PENDING", "Pending"
        APPROVED = "APPROVED", "Approved"
        REJECTED = "REJECTED", "Rejected"

    salon = models.ForeignKey(
        Salon,
        on_delete=models.CASCADE,
        related_name="verification_documents",
    )
    document_type = models.CharField(max_length=80)
    file = models.FileField(upload_to="salon_verification_documents/")
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.PENDING,
        db_index=True,
    )
    admin_notes = models.TextField(blank=True)
    reviewed_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="reviewed_salon_documents",
    )
    reviewed_at = models.DateTimeField(null=True, blank=True)
    uploaded_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "salon_verification_documents"
        ordering = ["-uploaded_at"]
        indexes = [
            models.Index(fields=["salon", "status"]),
            models.Index(fields=["document_type"]),
        ]

    def __str__(self):
        return f"{self.salon.name} - {self.document_type} ({self.status})"


class Customer(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE)
    full_name = models.CharField(max_length=255)
    phone_number = models.CharField(validators=[iran_phone_validator], )  # set validator
    profile_picture = models.ImageField(null=True, blank=True)
    birthday_day = models.DateField(null=True, blank=True)
    address = models.CharField(max_length=150)  # it has to be connected to location for any saggestions
    card_number = models.CharField(max_length=16, null=True, blank=True, validators=[iranian_card_number_validator])

    class Meta:
        db_table = 'customer_profile'
        verbose_name = 'مشتری'
        verbose_name_plural = 'مشتری ها'

    def __str__(self):
        return f"{self.full_name} - {self.phone_number}"


class SalonFollower(models.Model):
    salon = models.ForeignKey(
        Salon, on_delete=models.CASCADE, related_name='followers'
    )
    customer = models.ForeignKey(
        Customer, on_delete=models.CASCADE, related_name='followed_salons'
    )
    followed_at = models.DateTimeField(auto_now_add=True)  # زمان شروع فالو
    notes = models.TextField(blank=True, null=True)  # مثلا یادداشت برای باشگاه مشتریان آینده

    class Meta:
        unique_together = ('salon', 'customer')
        db_table = 'salon_followers'
        verbose_name = 'فالوور'
        verbose_name_plural = 'فالوورها'

    def __str__(self):
        return f"{self.customer.full_name} → {self.salon.name}"
