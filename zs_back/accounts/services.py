import json
import requests
import random
import string
from django.conf import settings
from django.core.cache import cache
import logging
from datetime import timedelta
from django.contrib.auth import get_user_model
import jwt
from .models import OTPCode, UserSession, SalonOwnerRequest
from django.utils import timezone

logger = logging.getLogger(__name__)
User = get_user_model()

class SMSService:
    """SMS service using msgway.com API"""
    
    def __init__(self):
        self.api_key = settings.SMS_API_KEY  # Add to your settings
        self.base_url = "https://api.msgway.com/send"
        self.template_id = 3  # Your template ID
        
    def normalize_phone_number(self, phone_number):
        """Normalize Iranian phone number to +98 format"""
        # Remove any spaces or special characters
        phone = ''.join(filter(str.isdigit, phone_number.replace('+', '')))
        
        if phone.startswith('0'):
            phone = '98' + phone[1:]
        elif phone.startswith('98'):
            phone = phone
        elif len(phone) == 10 and phone.startswith('9'):
            phone = '98' + phone
        else:
            raise ValueError("شماره تلفن نامعتبر است")
            
        return f"+{phone}"
    
    def generate_otp_code(self, length=6):
        """Generate random OTP code"""
        return ''.join(random.choices(string.digits, k=length))
    
    def send_otp(self, phone_number, purpose='LOGIN'):
        """Send OTP code via SMS with fallback for development"""
        try:
            # Normalize phone number
            normalized_phone = self.normalize_phone_number(phone_number)
            
            # Generate OTP code
            otp_code = self.generate_otp_code()
            
            # Prepare SMS data
            headers = {
                "apiKey": getattr(self, "api_key", ""),
                "accept-language": "fa",
                "Content-Type": "application/json"
            }
            
            body = {
                "mobile": normalized_phone,
                "method": "sms",
                "templateID": self.template_id,
                "code": otp_code,
            }
            
            # Send SMS
            try:
                response = requests.post(
                    self.base_url, 
                    headers=headers, 
                    data=json.dumps(body),
                    timeout=5
                )
                if response.status_code == 200:
                    logger.info(f"OTP sent successfully to {normalized_phone}")
                    return {
                        'success': True,
                        'code': otp_code,
                        'phone_number': normalized_phone,
                        'message': 'کد تایید با موفقیت ارسال شد'
                    }
                else:
                    logger.error(f"SMS send failed (status {response.status_code}): {response.text}")
            except Exception as req_err:
                logger.warning(f"SMS gateway connection failed: {req_err}")

            # Fallback for development/testing
            logger.info(f"[DEV FALLBACK] OTP Code: {otp_code} for {normalized_phone}")
            print(f"\n*** [DEV FALLBACK] OTP Code: {otp_code} for {normalized_phone} ***\n")
            return {
                'success': True,
                'code': otp_code,
                'phone_number': normalized_phone,
                'message': 'کد تایید (تست) با موفقیت تولید شد'
            }
                
        except Exception as e:
            logger.error(f"SMS service error: {str(e)}")
            return {
                'success': False,
                'message': 'خطا در سرویس پیامک'
            }
        

class AuthService:
    """Authentication service for phone + OTP"""
    
    def __init__(self):
        self.sms_service = SMSService()
        
    def send_otp_code(self, phone_number):  # REMOVE purpose parameter
        """Send OTP code and save to database"""
        try:
            # Normalize phone number
            normalized_phone = self.sms_service.normalize_phone_number(phone_number)
            
            # AUTO-DETECT: Check if user exists
            user = None
            purpose = 'REGISTER'  # Default
            try:
                user = User.objects.get(phone_number=normalized_phone)
                purpose = 'LOGIN'  # User exists, so it's login
            except User.DoesNotExist:
                purpose = 'REGISTER'  # User doesn't exist, so it's register
            
            # Check rate limiting (max 3 SMS per 5 minutes)
            cache_key = f"otp_rate_limit_{normalized_phone}"
            attempts = cache.get(cache_key, 0)
            
            if attempts >= 3:
                return {
                    'success': False,
                    'message': 'تعداد درخواست‌ها بیش از حد مجاز است. لطفا 5 دقیقه صبر کنید'
                }
            
            # Invalidate previous OTP codes
            OTPCode.objects.filter(
                phone_number=normalized_phone,
                purpose=purpose,
                is_used=False
            ).update(is_used=True)
            
            # Send SMS
            sms_result = self.sms_service.send_otp(normalized_phone, purpose)
            
            if not sms_result['success']:
                return sms_result
            
            # Save OTP to database
            expires_at = timezone.now() + timedelta(minutes=5)
            
            otp = OTPCode.objects.create(
                user=user,
                phone_number=normalized_phone,
                code=sms_result['code'],
                purpose=purpose,  # Auto-detected purpose
                expires_at=expires_at
            )
            
            # Update rate limiting
            cache.set(cache_key, attempts + 1, 300)
            
            return {
                'success': True,
                'message': f'کد تایید {"ورود" if purpose == "LOGIN" else "ثبت نام"} ارسال شد',
                'purpose': purpose,  # Return detected purpose
                'expires_in': 300
            }
            
        except Exception as e:
            logger.error(f"Send OTP error: {str(e)}")
            return {
                'success': False,
                'message': 'خطا در ارسال کد تایید'
            }
    
    def verify_otp_and_authenticate(self, phone_number, otp_code):  # REMOVE purpose parameter
        """Verify OTP and authenticate user"""
        try:
            normalized_phone = self.sms_service.normalize_phone_number(phone_number)
            
            # AUTO-DETECT: Find the most recent valid OTP for this phone
            try:
                otp = OTPCode.objects.filter(
                    phone_number=normalized_phone,
                    code=otp_code,
                    is_used=False
                ).latest('created_at')  # Get most recent OTP
            except OTPCode.DoesNotExist:
                return {
                    'success': False,
                    'message': 'کد تایید نامعتبر است'
                }
            
            # Check if OTP is valid
            if not otp.is_valid():
                return {
                    'success': False,
                    'message': 'کد تایید منقضی شده یا نامعتبر است'
                }
            
            # Mark OTP as used
            otp.mark_as_used()
            
            # Handle user creation/login based on OTP purpose
            if otp.purpose == 'REGISTER':
                return self._handle_registration(normalized_phone, otp)
            else:  # LOGIN
                return self._handle_login(normalized_phone, otp)
                
        except Exception as e:
            logger.error(f"Verify OTP error: {str(e)}")
            return {
                'success': False,
                'message': 'خطا در تایید کد'
            }
    
    def _handle_registration(self, phone_number, otp):
        """Handle new user registration"""
        try:
            # Create new user
            user = User.objects.create_user(
                phone_number=phone_number,
                is_verified=True,
                user_type='CUSTOMER'
            )
            
            # Update OTP with user reference
            otp.user = user
            otp.save()
            
            # Generate tokens
            tokens = self._generate_tokens(user)
            
            return {
                'success': True,
                'message': 'ثبت نام با موفقیت انجام شد',
                'user_created': True,
                'user': {
                    'id': str(user.id),
                    'phone_number': user.phone_number,
                    'user_type': user.user_type,
                    'is_verified': user.is_verified
                },
                **tokens
            }
            
        except Exception as e:
            logger.error(f"Registration error: {str(e)}")
            return {
                'success': False,
                'message': 'خطا در ثبت نام'
            }
    
    def _handle_login(self, phone_number, otp):
        """Handle existing user login"""
        try:
            user = User.objects.get(phone_number=phone_number)
            
            # Update user verification status
            if not user.is_verified:
                user.is_verified = True
                user.save()
            
            # Update last login
            user.last_login = timezone.now()
            user.save(update_fields=['last_login'])
            
            # Generate tokens
            tokens = self._generate_tokens(user)
            
            return {
                'success': True,
                'message': 'ورود با موفقیت انجام شد',
                'user_created': False,
                'user': {
                    'id': str(user.id),
                    'phone_number': user.phone_number,
                    'user_type': user.user_type,
                    'is_verified': user.is_verified
                },
                **tokens
            }
            
        except User.DoesNotExist:
            return {
                'success': False,
                'message': 'کاربر یافت نشد'
            }
    
    def _generate_tokens(self, user):
        """Generate JWT access and refresh tokens"""
        from datetime import datetime
        
        # Token payload
        access_payload = {
            'user_id': str(user.id),
            'phone_number': user.phone_number,
            'user_type': user.user_type,
            'token_type': 'access',
            'exp': datetime.utcnow() + timedelta(hours=1),  # 1 hour
            'iat': datetime.utcnow()
        }
        
        refresh_payload = {
            'user_id': str(user.id),
            'phone_number': user.phone_number,
            'token_type': 'refresh',
            'exp': datetime.utcnow() + timedelta(days=7),  # 7 days
            'iat': datetime.utcnow()
        }
        
        # Generate tokens
        access_token = jwt.encode(access_payload, settings.SECRET_KEY, algorithm='HS256')
        refresh_token = jwt.encode(refresh_payload, settings.SECRET_KEY, algorithm='HS256')
        
        # Save session
        UserSession.objects.create(
            user=user,
            token=refresh_token,
            device_type='unknown',
            device_name='unknown',
            ip_address='127.0.0.1',  # You should get this from request
            expires_at=timezone.now() + timedelta(days=7)
        )
        
        return {
            'access_token': access_token,
            'refresh_token': refresh_token,
            'token_type': 'Bearer',
            'expires_in': 3600  # 1 hour in seconds
        }


def approve_salon_request(request_obj: SalonOwnerRequest, admin_user: User):
    request_obj.status = "APPROVED"
    request_obj.reviewed_by = admin_user
    request_obj.reviewed_at = timezone.now()
    request_obj.save(update_fields=["status", "reviewed_by", "reviewed_at"])

    user, created = User.objects.get_or_create(
        phone_number=request_obj.phone_number,
        defaults={
            "user_type": "SALON_ADMIN",
            "is_active": True,
            "is_verified": True,
        },
    )

    if not created:
        if user.user_type == "CUSTOMER":
            user.user_type = "SALON_ADMIN"
        user.is_verified = True
        user.is_active = True
        user.save(update_fields=["user_type", "is_verified", "is_active"])

    return user

from django.core.exceptions import PermissionDenied
from django.contrib.auth import get_user_model

User = get_user_model()


def remove_salon_role(target_user: User, performed_by: User) -> User:
    """
    پشتیبان یا سوپرادمین نقش سالن‌دار / سالن‌استف را از target_user می‌گیرد
    و او را به CUSTOMER تبدیل می‌کند.
    """

    # فقط APP_ADMIN یا APP_SUPER_ADMIN اجازه این کار را دارند
    if performed_by.user_type not in ["APP_ADMIN", "APP_SUPER_ADMIN"]:
        raise PermissionDenied("شما اجازه این عملیات را ندارید.")

    # از سوپرادمین یا نقش‌های خودِ اپ حفاظت کن
    if target_user.user_type in ["APP_SUPER_ADMIN", "APP_ADMIN", "APP_ACCOUNTANT"]:
        raise PermissionDenied("نمی‌توانید نقش این کاربر را تغییر دهید.")

    # اگر اصلاً سالن‌دار یا سالن‌استف نیست، کاری نکن
    if target_user.user_type not in ["SALON_ADMIN", "SALON_STAFF"]:
        return target_user

    # اینجا می‌توانی هر لینک دیگری به مدل Salon / Staff را هم آپدیت یا deactivate کنی
    # مثلا:
    # target_user.salonstaff_set.update(is_active=False)

    target_user.user_type = "CUSTOMER"
    # اگر دوست داری بعد از گرفتن نقش، is_verified را هم false کنی:
    # target_user.is_verified = False
    target_user.save(update_fields=["user_type"])  # یا ["user_type", "is_verified"]

    return target_user
