import requests

class ZarinpalError(Exception):
    pass

class Zarinpal:
    MERCHANT_ID: str
    CALLBACK_URL: str
    SANDBOX: bool

    def __init__(self, merchant_id: str, callback_url: str, sandbox=False):
        self.MERCHANT_ID = merchant_id
        self.CALLBACK_URL = callback_url
        self.SANDBOX = sandbox

        if sandbox:
            self.request_url = "https://sandbox.zarinpal.com/pg/v4/payment/request.json"
            self.verify_url = "https://sandbox.zarinpal.com/pg/v4/payment/verify.json"
            self.WEB_GATE = "https://sandbox.zarinpal.com/pg/StartPay/"
        else:
            self.request_url = "https://api.zarinpal.com/pg/v4/payment/request.json"
            self.verify_url = "https://api.zarinpal.com/pg/v4/payment/verify.json"
            self.WEB_GATE = "https://www.zarinpal.com/pg/StartPay/"

    def payment_request(self, amount: int, description: str, email: str = None, mobile: str = None) -> tuple:
        payload = {
            "merchant_id": self.MERCHANT_ID,
            "amount": int(amount),
            "callback_url": self.CALLBACK_URL,
            "description": description,
            "metadata": {}
        }
        if mobile:
            payload["metadata"]["mobile"] = mobile
        if email:
            payload["metadata"]["email"] = email

        try:
            response = requests.post(self.request_url, json=payload, headers={
                "Content-Type": "application/json",
                "Accept": "application/json"
            }, timeout=10)
            res_json = response.json()
        except Exception as e:
            raise ZarinpalError(f"Connection to Zarinpal gateway failed: {str(e)}")

        if "errors" in res_json and res_json["errors"]:
            error_msg = res_json["errors"].get("message") or str(res_json["errors"])
            code = res_json["errors"].get("code", -99)
            self._handle_error(code, error_msg)

        data = res_json.get("data", {})
        code = data.get("code")
        authority = data.get("authority")

        if code == 100 and authority:
            return authority, {
                "status": code,
                "authority": authority,
                "startpay": f"{self.WEB_GATE}{authority}"
            }
        else:
            raise ZarinpalError(f"Zarinpal payment initiation failed: {data.get('message', 'Unknown Error')}")

    def payment_verification(self, amount: int, authority: str) -> tuple:
        payload = {
            "merchant_id": self.MERCHANT_ID,
            "amount": int(amount),
            "authority": authority
        }

        try:
            response = requests.post(self.verify_url, json=payload, headers={
                "Content-Type": "application/json",
                "Accept": "application/json"
            }, timeout=10)
            res_json = response.json()
        except Exception as e:
            raise ZarinpalError(f"Connection to Zarinpal verification gateway failed: {str(e)}")

        if "errors" in res_json and res_json["errors"]:
            error_msg = res_json["errors"].get("message") or str(res_json["errors"])
            code = res_json["errors"].get("code", -99)
            self._handle_error(code, error_msg)

        data = res_json.get("data", {})
        code = data.get("code")
        ref_id = data.get("ref_id")

        if code in [100, 101] and ref_id:
            return str(ref_id), {
                "status": code,
                "message": data.get("message", "Transaction verified"),
                "ref_id": ref_id,
                "card_pan": data.get("card_pan", ""),
                "card_hash": data.get("card_hash", "")
            }
        else:
            raise ZarinpalError(f"Zarinpal verification failed: {data.get('message', 'Verification unsuccessful')}")

    def _handle_error(self, code: int, custom_msg: str):
        # Maps standard Zarinpal errors
        if code == -1:
            raise ZarinpalError('Information submitted is incomplete.')
        elif code == -2:
            raise ZarinpalError('Merchant ID or Acceptor IP is not correct.')
        elif code == -3:
            raise ZarinpalError('Amount should be above 1,000 Rials.')
        elif code == -4:
            raise ZarinpalError('Approved level of Acceptor is Lower than the silver.')
        elif code == -11:
            raise ZarinpalError('Request Not found.')
        elif code == -21:
            raise ZarinpalError('Financial operations for this transaction was not found.')
        elif code == -22:
            raise ZarinpalError('Transaction is unsuccessful.')
        elif code == -33:
            raise ZarinpalError('Transaction amount does not match the amount paid.')
        elif code == -54:
            raise ZarinpalError('Request archived.')
        else:
            raise ZarinpalError(f"Zarinpal Gateway Error (Code {code}): {custom_msg}")
