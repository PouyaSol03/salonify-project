from drf_yasg import openapi
from drf_yasg.utils import swagger_auto_schema
from rest_framework import status

# Common response schemas
error_response_schema = openapi.Schema(
    type=openapi.TYPE_OBJECT,
    properties={
        'success': openapi.Schema(type=openapi.TYPE_BOOLEAN, example=False),
        'message': openapi.Schema(type=openapi.TYPE_STRING, example='خطا در عملیات'),
        'errors': openapi.Schema(type=openapi.TYPE_OBJECT, example={})
    }
)

success_response_schema = openapi.Schema(
    type=openapi.TYPE_OBJECT,
    properties={
        'success': openapi.Schema(type=openapi.TYPE_BOOLEAN, example=True),
        'message': openapi.Schema(type=openapi.TYPE_STRING, example='عملیات موفق')
    }
)

# Authentication schemas
send_otp_request_schema = openapi.Schema(
    type=openapi.TYPE_OBJECT,
    required=['phone_number'],
    properties={
        'phone_number': openapi.Schema(
            type=openapi.TYPE_STRING, 
            example='09123456789',
            description='شماره تلفن همراه'
        ),
        'purpose': openapi.Schema(
            type=openapi.TYPE_STRING, 
            enum=['LOGIN', 'REGISTER'],
            default='LOGIN',
            description='نوع درخواست'
        )
    }
)

send_otp_response_schema = openapi.Schema(
    type=openapi.TYPE_OBJECT,
    properties={
        'success': openapi.Schema(type=openapi.TYPE_BOOLEAN, example=True),
        'message': openapi.Schema(type=openapi.TYPE_STRING, example='کد تایید ارسال شد'),
        'expires_in': openapi.Schema(type=openapi.TYPE_INTEGER, example=300)
    }
)

verify_otp_request_schema = openapi.Schema(
    type=openapi.TYPE_OBJECT,
    required=['phone_number', 'otp_code'],
    properties={
        'phone_number': openapi.Schema(
            type=openapi.TYPE_STRING,
            example='09123456789'
        ),
        'otp_code': openapi.Schema(
            type=openapi.TYPE_STRING,
            example='123456',
            description='کد 6 رقمی دریافتی'
        ),
        'purpose': openapi.Schema(
            type=openapi.TYPE_STRING,
            enum=['LOGIN', 'REGISTER'],
            default='LOGIN'
        )
    }
)

verify_otp_response_schema = openapi.Schema(
    type=openapi.TYPE_OBJECT,
    properties={
        'success': openapi.Schema(type=openapi.TYPE_BOOLEAN, example=True),
        'message': openapi.Schema(type=openapi.TYPE_STRING, example='ورود موفق'),
        'user_created': openapi.Schema(type=openapi.TYPE_BOOLEAN, example=False),
        'user': openapi.Schema(
            type=openapi.TYPE_OBJECT,
            properties={
                'id': openapi.Schema(type=openapi.TYPE_STRING),
                'phone_number': openapi.Schema(type=openapi.TYPE_STRING),
                'user_type': openapi.Schema(type=openapi.TYPE_STRING),
                'is_verified': openapi.Schema(type=openapi.TYPE_BOOLEAN)
            }
        ),
        'access_token': openapi.Schema(type=openapi.TYPE_STRING),
        'refresh_token': openapi.Schema(type=openapi.TYPE_STRING),
        'token_type': openapi.Schema(type=openapi.TYPE_STRING, example='Bearer'),
        'expires_in': openapi.Schema(type=openapi.TYPE_INTEGER, example=3600)
    }
)

refresh_token_request_schema = openapi.Schema(
    type=openapi.TYPE_OBJECT,
    required=['refresh_token'],
    properties={
        'refresh_token': openapi.Schema(
            type=openapi.TYPE_STRING,
            description='توکن تمدید'
        )
    }
)

refresh_token_response_schema = openapi.Schema(
    type=openapi.TYPE_OBJECT,
    properties={
        'success': openapi.Schema(type=openapi.TYPE_BOOLEAN, example=True),
        'access_token': openapi.Schema(type=openapi.TYPE_STRING),
        'token_type': openapi.Schema(type=openapi.TYPE_STRING, example='Bearer'),
        'expires_in': openapi.Schema(type=openapi.TYPE_INTEGER, example=3600)
    }
)

# Decorators for API views
send_otp_swagger_schema = swagger_auto_schema(
    operation_description="ارسال کد تایید به شماره تلفن",
    operation_summary="ارسال OTP",
    tags=['Authentication'],
    request_body=send_otp_request_schema,
    responses={
        200: openapi.Response('Success', send_otp_response_schema),
        400: openapi.Response('Bad Request', error_response_schema),
    }
)

verify_otp_swagger_schema = swagger_auto_schema(
    operation_description="تایید کد OTP و ورود/ثبت نام کاربر",
    operation_summary="تایید OTP",
    tags=['Authentication'],
    request_body=verify_otp_request_schema,
    responses={
        200: openapi.Response('Success', verify_otp_response_schema),
        400: openapi.Response('Bad Request', error_response_schema),
    }
)

refresh_token_swagger_schema = swagger_auto_schema(
    operation_description="تمدید توکن دسترسی",
    operation_summary="تمدید توکن",
    tags=['Authentication'],
    request_body=refresh_token_request_schema,
    responses={
        200: openapi.Response('Success', refresh_token_response_schema),
        401: openapi.Response('Unauthorized', error_response_schema),
    }
)

logout_swagger_schema = swagger_auto_schema(
    operation_description="خروج از حساب کاربری و غیرفعال کردن جلسه",
    operation_summary="خروج",
    tags=['Authentication'],
    manual_parameters=[
        openapi.Parameter(
            'Authorization',
            openapi.IN_HEADER,
            description="Bearer token",
            type=openapi.TYPE_STRING,
            required=True
        )
    ],
    responses={
        200: openapi.Response('Success', success_response_schema),
        401: openapi.Response('Unauthorized', error_response_schema),
    }
)