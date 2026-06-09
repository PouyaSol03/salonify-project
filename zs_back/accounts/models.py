from django.contrib.auth.models import AbstractBaseUser, PermissionsMixin, BaseUserManager
from django.db import models
from django.utils import timezone
from django.core.validators import RegexValidator
import uuid


class CustomUserManager(BaseUserManager):
    def create_user(self, phone_number, password=None, **extra_fields):
        if not phone_number:
            raise ValueError("Phone number is required")

        user = self.model(phone_number=phone_number, **extra_fields)

        if password:
            user.set_password(password)   # ✅ hash password
        else:
            user.set_unusable_password()

        user.save(using=self._db)
        return user

    def create_superuser(self, phone_number, password=None, **extra_fields):
        extra_fields.setdefault("is_staff", True)
        extra_fields.setdefault("is_superuser", True)
        extra_fields.setdefault("user_type", "APP_ADMIN")
        extra_fields.setdefault("is_active", True)
        extra_fields.setdefault("is_verified", True)

        return self.create_user(phone_number, password=password, **extra_fields)


class User(AbstractBaseUser, PermissionsMixin): 
    """Main User model with phone authentication"""

    USER_TYPE_CHOICES = [
        ('CUSTOMER', 'Customer'),
        ('SALON_STAFF', 'Salon Staff'),
        ('SALON_ADMIN', 'Salon Admin'),
        ('APP_ADMIN', 'App Admin'),
        ('APP_SUPER_ADMIN', 'App Super Admin'),
        ('APP_ACCOUNTANT', 'App Accountant'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    phone_number = models.CharField(
        max_length=15, 
        unique=True, 
        validators=[RegexValidator(
            regex=r'^(\+98|0)?9\d{9}$',
            message="شماره تلفن باید به فرمت ایرانی باشد: '09xxxxxxxxx' یا '+989xxxxxxxxx'"
        )]
    )

    user_type = models.CharField(max_length=20, choices=USER_TYPE_CHOICES, default="CUSTOMER")

    # Account status
    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)
    is_verified = models.BooleanField(default=False) # Phone verification status

    # Timestamps
    date_joined = models.DateTimeField(default=timezone.now)
    last_login = models.DateTimeField(default=timezone.now)
    
    USERNAME_FIELD = 'phone_number'
    REQUIRED_FIELDS = []
    
    objects = CustomUserManager()
    
    class Meta:
        db_table = 'accounts_user'
        verbose_name = 'User'
        verbose_name_plural = 'Users'
    
    def __str__(self):
        return f"{self.phone_number} ({self.get_user_type_display()})"


class OTPCode(models.Model):
    """OTP codes for phone verification and login"""
    
    PURPOSE_CHOICES = [
        ('REGISTER', 'Registration'),
        ('LOGIN', 'Login'),
        ('VERIFY_PHONE', 'Phone Verification'),
    ]
    
    # Core fields
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='otp_codes', null=True, blank=True)
    phone_number = models.CharField(max_length=15)  # For registration before user exists
    code = models.CharField(max_length=6)
    purpose = models.CharField(max_length=15, choices=PURPOSE_CHOICES)
    
    # Status
    is_used = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField()
    used_at = models.DateTimeField(blank=True, null=True)
    
    # Rate limiting
    attempts = models.PositiveIntegerField(default=0)
    max_attempts = models.PositiveIntegerField(default=3)
    
    class Meta:
        db_table = 'accounts_otp_code'
        verbose_name = 'OTP Code'
        verbose_name_plural = 'OTP Codes'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['phone_number', 'purpose', 'is_used']),
            models.Index(fields=['expires_at']),
        ]
    
    def __str__(self):
        return f"{self.phone_number} - {self.code} ({self.purpose})"
    
    def is_valid(self):
        """Check if OTP is still valid"""
        return (
            not self.is_used and 
            timezone.now() < self.expires_at and 
            self.attempts < self.max_attempts
        )
    
    def mark_as_used(self):
        """Mark OTP as used"""
        self.is_used = True
        self.used_at = timezone.now()
        self.save(update_fields=['is_used', 'used_at'])
    
    def increment_attempts(self):
        """Increment attempt counter"""
        self.attempts += 1
        self.save(update_fields=['attempts'])


class UserSession(models.Model):
    """JWT session management"""
    
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='sessions')
    token = models.CharField(max_length=255, unique=True)  # JWT ID
    
    # Device/Client info
    device_type = models.CharField(max_length=50, blank=True)  # mobile, web, tablet
    device_name = models.CharField(max_length=100, blank=True)  # iPhone, Chrome, etc
    ip_address = models.GenericIPAddressField()
    user_agent = models.TextField(blank=True)
    
    # Session status
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField()
    last_activity = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'accounts_user_session'
        verbose_name = 'User Session'
        verbose_name_plural = 'User Sessions'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['user', 'is_active']),
            models.Index(fields=['token']),
            models.Index(fields=['expires_at']),
        ]
    
    def __str__(self):
        return f"Session: {self.user.phone_number} - {self.device_name}"
    
    def is_expired(self):
        """Check if session is expired"""
        return timezone.now() > self.expires_at
    
    def deactivate(self):
        """Deactivate session (logout)"""
        self.is_active = False
        self.save(update_fields=['is_active'])


class SalonOwnerRequest(models.Model):
    """Model to store salon owner registration requests"""
    
    STATUS_CHOICES = [
        ('PENDING', 'در انتظار بررسی'),
        ('APPROVED', 'تایید شده'),
        ('REJECTED', 'رد شده'),
        ('CONTACTED', 'تماس گرفته شده'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    phone_number = models.CharField(
        max_length=15,
        validators=[RegexValidator(
            regex=r'^(\+98|0)?9\d{9}$',
            message="شماره تلفن باید به فرمت ایرانی باشد: '09xxxxxxxxx' یا '+989xxxxxxxxx'"
        )]
    )
    
    # Basic info
    salon_name = models.CharField(max_length=200, null=True, blank=True)
    owner_name = models.CharField(max_length=100, null=True, blank=True)
    city = models.CharField(max_length=100, null=True, blank=True)
    description = models.TextField(null=True, blank=True, help_text="توضیحات سالن")
    
    # Status
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='PENDING')
    
    # Admin notes
    admin_notes = models.TextField(null=True, blank=True, help_text="یادداشت‌های ادمین")
    reviewed_by = models.ForeignKey(
        User, 
        on_delete=models.PROTECT, 
        null=True, 
        blank=True,
        related_name='admin_reviews'
    )
    reviewed_at = models.DateTimeField(auto_now_add=True)
    
    # Timestamps
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'accounts_salon_owner_request'
        verbose_name = 'درخواست مالک سالن'
        verbose_name_plural = 'درخواست‌های مالک سالن'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['phone_number']),
            models.Index(fields=['status']),
            models.Index(fields=['created_at']),
        ]
    
    def __str__(self):
        return f"{self.salon_name or 'بدون نام'} - {self.phone_number} ({self.get_status_display()})"

