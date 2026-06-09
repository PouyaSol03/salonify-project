# gateway/utils.py
import string
import secrets 

def generate_short_id(length=8):
    """Generates a cryptographically strong random alphanumeric string."""
    chars = string.ascii_letters + string.digits
    # Use secrets.choice for better randomness
    return ''.join(secrets.choice(chars) for _ in range(length))
