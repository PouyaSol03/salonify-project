# gateway/views.py
import logging # 👈 Import the logging module
from django.conf import settings
from django.shortcuts import redirect , get_object_or_404
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
import requests
import json
from .models import Payment
from urllib.parse import urlencode, urlparse, parse_qs, urlunparse
import threading

# --- Get a logger instance specific to this file ---
logger = logging.getLogger(__name__) # 👈 Get the logger

# --- Zarinpal Configuration ---
ZP_API_REQUEST = f"https://{'sandbox' if settings.SANDBOX else 'www'}.zarinpal.com/pg/rest/WebGate/PaymentRequest.json"
ZP_API_VERIFY = f"https://{'sandbox' if settings.SANDBOX else 'www'}.zarinpal.com/pg/rest/WebGate/PaymentVerification.json"
ZP_API_STARTPAY = f"https://{'sandbox' if settings.SANDBOX else 'www'}.zarinpal.com/pg/StartPay/"

def _send_webhook_notification(payment):
    """
    Sends a POST request to the client project's callback URL in a background thread.
    """
    def task():
        logger.info(f"Sending webhook for payment ID: {payment.id} to {payment.client_redirect_url}")
        payload = {
            'order_id': payment.client_order_id,
            'status': payment.status,
            'ref_id': payment.ref_id or '',
            'amount': int(payment.amount),
        }
        headers = {'Content-Type': 'application/json'}
        try:
            # In production, consider a more robust solution like Celery for retries.
            requests.post(payment.client_redirect_url, json=payload, headers=headers, timeout=10)
            logger.info(f"Webhook sent successfully for payment ID: {payment.id}")
        except requests.RequestException as e:
            logger.error(f"Webhook failed for payment ID {payment.id}: {e}", exc_info=True)

    # Run the notification in a separate thread so it doesn't block the API response
    thread = threading.Thread(target=task)
    thread.daemon = True
    thread.start()

def _redirect_with_params(url, params):
    """
    Helper to append query parameters to a URL and redirect.
    """
    url_parts = list(urlparse(url))
    query = parse_qs(url_parts[4])
    query.update(params)
    url_parts[4] = urlencode(query, doseq=True)
    return redirect(urlunparse(url_parts))

# --- API Views ---
# ✅ STEP 1: Create the payment record and get a short_id
class InitiatePaymentAPIView(APIView):
    """
    Creates a payment record and returns its short_id for the next step.
    """
    def post(self, request, *args, **kwargs):
        amount = request.data.get('amount')
        client_order_id = request.data.get('order_id')
        description = request.data.get('description', 'Payment')
        client_redirect_url = request.data.get('client_redirect_url')
        client_return_url = request.data.get('client_return_url')
        client_project_name = request.data.get('client_project_name', '')

        if not all([amount, client_order_id, client_redirect_url]):
            return Response({"error": "Missing required fields"}, status=status.HTTP_400_BAD_REQUEST)

        if Payment.objects.filter(client_order_id=client_order_id).exists():
            return Response({"error": "Duplicate order_id"}, status=status.HTTP_409_CONFLICT)
        
        # Manually instantiate the object first
        payment = Payment(
            amount=amount,
            client_order_id=client_order_id,
            description=description,
            client_redirect_url=client_redirect_url,
            client_return_url=client_return_url,
            client_project_name=client_project_name,
        )
        # Now, call save() to trigger the custom logic that generates the short_id
        payment.save()
        
        logger.info(f"Payment record {payment.id} created with short_id: {payment.short_id}")
        
        # Return the short_id to the client
        return Response({'short_id': payment.short_id}, status=status.HTTP_201_CREATED)

# ✅ STEP 2: Generate the Zarinpal link using the short_id
class GeneratePaymentLinkAPIView(APIView):
    """
    Takes a short_id via a GET request, contacts Zarinpal, and returns the payment link.
    """
    def get(self, request, short_id, *args, **kwargs):
        payment = get_object_or_404(Payment, short_id=short_id)
        
        logger.info(f"Link generation request for short_id: {short_id} (Payment ID: {payment.id})")

        # The check for an existing authority has been removed.
        # We only check if the payment has already been successfully paid or has failed.
        if payment.status != Payment.PaymentStatus.PENDING:
            return Response({"error": "This payment has already been completed or has failed and a new link cannot be generated."}, status=status.HTTP_400_BAD_REQUEST)

        data = {
            "MerchantID": settings.MERCHANT,
            "Amount": int(payment.amount),
            "Description": payment.description,
            "CallbackURL": f"{settings.PAYMENT_SERVICE_BASE_URL}/api/gateway/verify/{payment.short_id}/",
        }

        try:
            response = requests.post(ZP_API_REQUEST, data=json.dumps(data), headers={'content-type': 'application/json'}, timeout=10)
            response_data = response.json()

            if response.status_code == 200 and response_data.get('Status') == 100:
                # A new authority code will overwrite the old one if it existed.
                payment.authority = response_data.get('Authority')
                payment.save()
                payment_url = ZP_API_STARTPAY + payment.authority
                logger.info(f"Successfully generated a new authority {payment.authority} for payment ID: {payment.id}.")
                return Response({'payment_url': payment_url, 'status': True}, status=status.HTTP_200_OK)
            else:
                logger.error(f"Zarinpal returned an error for payment ID: {payment.id}. Status: {response_data.get('Status')}")
                return Response({'error': 'Zarinpal error', 'code': response_data.get('Status'), 'status': False}, status=status.HTTP_400_BAD_REQUEST)
        
        except requests.RequestException as e:
            logger.error(f"Network exception for payment ID {payment.id}: {e}", exc_info=True)
            return Response({'error': 'Network error connecting to payment gateway.', 'status': False}, status=status.HTTP_504_GATEWAY_TIMEOUT)


class PaymentVerificationAPIView(APIView):
    """
    Handles Zarinpal callback. Verifies payment, redirects frontend user back to
    client app (or returns JSON), and sends a server-to-server webhook callback.
    """
    def get(self, request, short_id, *args, **kwargs):
        authority = request.GET.get('Authority')
        payment_status = request.GET.get('Status')
        
        logger.info(f"Verification callback for short_id: {short_id} | Status: {payment_status}")
        
        try:
            payment = Payment.objects.get(short_id=short_id, authority=authority)
        except Payment.DoesNotExist:
            return Response({"status": False, "message": "تراکنش یافت نشد یا نامعتبر است."}, status=status.HTTP_404_NOT_FOUND)
            
        if payment_status == "OK":
            data = {"MerchantID": settings.MERCHANT, "Amount": int(payment.amount), "Authority": authority}
            try:
                payment.request_verify = True
                payment.save(update_fields=["request_verify", "updated_at"])
                response = requests.post(ZP_API_VERIFY, data=json.dumps(data), headers={'content-type': 'application/json'}, timeout=10)
                response_data = response.json()

                if response_data.get('Status') in [100, 101]:
                    payment.status = Payment.PaymentStatus.SUCCESS
                    payment.ref_id = str(response_data.get('RefID')) if response_data.get('RefID') else ''
                    payment.request_verify = False
                    payment.save()
                    logger.info(f"Payment ID {payment.id} verified SUCCESSFULLY.")
                    _send_webhook_notification(payment)

                    if payment.client_return_url:
                        return _redirect_with_params(payment.client_return_url, {
                            "status": "success",
                            "ref_id": payment.ref_id,
                            "order_id": payment.client_order_id,
                            "short_id": payment.short_id
                        })

                    return Response({
                        "status": True,
                        "message": "پرداخت با موفقیت تایید شد.",
                        "ref_id": payment.ref_id
                    }, status=status.HTTP_200_OK)
                else:
                    payment.status = Payment.PaymentStatus.FAILED
                    payment.request_verify = False
                    payment.save()
                    error_code = response_data.get('Status', 'verify_failed')
                    logger.warning(f"Payment ID {payment.id} FAILED verification. Code: {error_code}")
                    _send_webhook_notification(payment)

                    if payment.client_return_url:
                        return _redirect_with_params(payment.client_return_url, {
                            "status": "failed",
                            "error_code": error_code,
                            "order_id": payment.client_order_id,
                            "short_id": payment.short_id
                        })

                    return Response({"status": False, "message": f"تایید پرداخت ناموفق بود. کد خطا: {error_code}"}, status=status.HTTP_400_BAD_REQUEST)

            except requests.RequestException:
                # Don't change status if we can't connect to Zarinpal, allow for a retry.
                logger.error(f"Verify network error for payment {payment.id}; left pending with request_verify=True", exc_info=True)
                if payment.client_return_url:
                    return _redirect_with_params(payment.client_return_url, {
                        "status": "pending",
                        "message": "network_error",
                        "order_id": payment.client_order_id,
                        "short_id": payment.short_id
                    })
                return Response({"status": False, "message": "خطا در ارتباط با سرویس پرداخت."}, status=status.HTTP_504_GATEWAY_TIMEOUT)
        else:
            payment.status = Payment.PaymentStatus.FAILED
            payment.request_verify = False
            payment.save(update_fields=["status", "request_verify", "updated_at"])
            logger.warning(f"Payment ID {payment.id} was cancelled by the user.")
            _send_webhook_notification(payment)

            if payment.client_return_url:
                return _redirect_with_params(payment.client_return_url, {
                    "status": "cancelled",
                    "order_id": payment.client_order_id,
                    "short_id": payment.short_id
                })

            return Response({"status": False, "message": "پرداخت توسط کاربر لغو شد."}, status=status.HTTP_400_BAD_REQUEST)


class ReVerifyPaymentAPIView(APIView):
    """
    Manually re-verify a payment using short_id.
    This is useful when the first verification failed due to network issues.

    Request (POST JSON):
        {
            "short_id": "abc123"
        }
    """

    def post(self, request, *args, **kwargs):
        short_id = request.data.get("short_id")

        if not short_id:
            return Response(
                {
                    "status": False,
                    "message": "short_id is required.",
                    "gateway_response": {
                        "status": False,
                        "message": "short_id is required.",
                    },
                },
                status=status.HTTP_200_OK,
            )

        try:
            payment = Payment.objects.get(short_id=short_id)
        except Payment.DoesNotExist:
            return Response(
                {
                    "status": False,
                    "message": "تراکنش یافت نشد.",
                    "gateway_response": {
                        "status": False,
                        "message": "تراکنش یافت نشد.",
                    },
                },
                status=status.HTTP_200_OK,
            )

        # We must have an authority code to re-verify with Zarinpal
        if not payment.authority:
            return Response(
                {
                    "status": False,
                    "message": "برای این تراکنش کد Authority ذخیره نشده است.",
                    "payment_id": str(payment.id),
                    "payment_service_id": payment.short_id,
                    "transaction_id": payment.ref_id,
                    "gateway_response": {
                        "status": False,
                        "message": "برای این تراکنش کد Authority ذخیره نشده است.",
                    },
                },
                status=status.HTTP_200_OK,
            )

        logger.info(
            f"Manual re-verify requested for payment {payment.id} (short_id={short_id})"
        )

        data = {
            "MerchantID": settings.MERCHANT,
            "Amount": int(payment.amount),
            "Authority": payment.authority,
        }

        try:
            payment.request_verify = True
            payment.save(update_fields=["request_verify", "updated_at"])

            response = requests.post(
                ZP_API_VERIFY,
                data=json.dumps(data),
                headers={"content-type": "application/json"},
                timeout=10,
            )
            response_data = response.json()
            zp_status = response_data.get("Status")

            # Helper to build a consistent response payload
            def build_payload(success: bool, message: str):
                return {
                    "status": success,
                    "message": message,
                    "ref_id": payment.ref_id,
                    "zarinpal_status": zp_status,
                    "zarinpal_raw_response": response_data,
                    "payment_id": str(payment.id),
                    "payment_service_id": payment.short_id,
                    "transaction_id": payment.ref_id,
                    "gateway_response": {
                        "status": success,
                        "message": message,
                        "ref_id": payment.ref_id,
                        "zarinpal_status": zp_status,
                        "zarinpal_raw_response": response_data,
                    },
                }

            # SUCCESS (100: success, 101: already submitted)
            if zp_status in [100, 101]:
                payment.status = Payment.PaymentStatus.SUCCESS
                payment.ref_id = str(response_data.get("RefID")) if response_data.get("RefID") else ''
                payment.request_verify = False
                payment.save()

                logger.info(
                    f"Manual re-verify SUCCESS for payment {payment.id} | ZP Status={zp_status}"
                )
                _send_webhook_notification(payment)

                payload = build_payload(
                    True,
                    "پرداخت با موفقیت (مجدد) تایید شد.",
                )
                return Response(payload, status=status.HTTP_200_OK)

            # FAILED OR OTHER ERROR
            payment.status = Payment.PaymentStatus.FAILED
            payment.request_verify = False
            payment.save()

            logger.warning(
                f"Manual re-verify FAILED for payment {payment.id} | ZP Status={zp_status}"
            )
            _send_webhook_notification(payment)

            payload = build_payload(
                False,
                "تایید پرداخت ناموفق بود.",
            )

            return Response(payload, status=status.HTTP_200_OK)

        except requests.RequestException as e:
            logger.error(
                f"Manual re-verify network error for payment {payment.id}: {e}",
                exc_info=True,
            )
            # Do NOT change payment.status if network issue; allow further retries
            payment.request_verify = True
            payment.save(update_fields=["request_verify", "updated_at"])

            response_data = {}
            zp_status = None

            payload = {
                "status": False,
                "message": "خطا در ارتباط با سرویس پرداخت.",
                "ref_id": payment.ref_id,
                "zarinpal_status": zp_status,
                "zarinpal_raw_response": response_data,
                "payment_id": str(payment.id),
                "payment_service_id": payment.short_id,
                "transaction_id": payment.ref_id,
                "gateway_response": {
                    "status": False,
                    "message": "خطا در ارتباط با سرویس پرداخت.",
                    "ref_id": payment.ref_id,
                    "zarinpal_status": zp_status,
                    "zarinpal_raw_response": response_data,
                },
            }

            return Response(
                payload,
                status=status.HTTP_504_GATEWAY_TIMEOUT,
            )
