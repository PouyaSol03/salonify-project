# gateway/models.py
from django.db import models
import uuid
from .utils import generate_short_id # 👈 Import the generator

class Payment(models.Model):
    class PaymentStatus(models.TextChoices):
        PENDING = 'pending', 'در انتظار'
        SUCCESS = 'success', 'موفق'
        FAILED = 'failed', 'ناموفق'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    amount = models.DecimalField(max_digits=10, decimal_places=0)
    description = models.CharField(max_length=255)
    short_id = models.CharField(max_length=10, unique=True, blank=True, db_index=True)

    client_project_name = models.CharField(
        max_length=100, 
        blank=True, 
        null=True, 
        help_text="Name of the client project requesting the payment"
    )
    # This is the unique ID from YOUR MAIN project (e.g., your old payment.id or a new UUID)
    client_order_id = models.CharField(max_length=100, unique=True, db_index=True)
    
    # URL in your main project to notify upon completion
    client_redirect_url = models.URLField()
    
    client_return_url = models.URLField(
        max_length=500,
        blank=True,
        null=True,
        help_text="Front-end URL to redirect the end-user after payment verification."
    )
        
    status = models.CharField(max_length=10, choices=PaymentStatus.choices, default=PaymentStatus.PENDING)
    request_verify = models.BooleanField(default=False, db_index=True)
    # Zarinpal specific fields
    authority = models.CharField(max_length=100, blank=True, null=True, db_index=True)
    ref_id = models.CharField(max_length=100, blank=True, null=True) # Zarinpal's verification code
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Payment {self.id} for Order {self.client_order_id} - {self.status}"
    
    def save(self, *args, **kwargs):
        # ✅ --- CORRECTED LOGIC --- ✅
        # The only condition we need is to check if a short_id doesn't already exist.
        if not self.short_id:
            # Loop to ensure the generated ID is unique before saving.
            while True:
                short_id = generate_short_id()
                if not Payment.objects.filter(short_id=short_id).exists():
                    self.short_id = short_id
                    break
        super().save(*args, **kwargs)
