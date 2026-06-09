from django.db.models.signals import post_migrate
from django.dispatch import receiver
from django.core.management import call_command

@receiver(post_migrate)
def seed_database(sender, **kwargs):
    from location.models import Province
    if not Province.objects.exists():
        call_command('seed')