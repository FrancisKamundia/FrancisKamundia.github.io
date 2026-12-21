"""Password hashing, session tokens and webhook signatures.

scrypt is used where the interpreter's hashlib exposes it (all standard
Linux/OpenSSL builds, i.e. the AWS runtime). Some macOS system Python
builds omit it, so PBKDF2-HMAC-SHA256 at 600k iterations is the fallback.
The stored value is self-describing, so both formats verify side by side.
"""
import base64
import hashlib
import hmac
import secrets

SCRYPT_N = 2 ** 14
SCRYPT_R = 8
SCRYPT_P = 1
SCRYPT_DKLEN = 32
PBKDF2_ITERATIONS = 600_000
HAS_SCRYPT = hasattr(hashlib, "scrypt")


def _b64(raw):
    return base64.b64encode(raw).decode("ascii")


def hash_password(password):
    salt = secrets.token_bytes(16)
    if HAS_SCRYPT:
        digest = hashlib.scrypt(
            password.encode("utf-8"),
            salt=salt,
            n=SCRYPT_N,
            r=SCRYPT_R,
            p=SCRYPT_P,
            dklen=SCRYPT_DKLEN,
        )
        return f"scrypt${SCRYPT_N}${SCRYPT_R}${SCRYPT_P}${_b64(salt)}${_b64(digest)}"
    digest = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, PBKDF2_ITERATIONS)
    return f"pbkdf2_sha256${PBKDF2_ITERATIONS}${_b64(salt)}${_b64(digest)}"


def verify_password(password, stored):
    try:
        parts = stored.split("$")
        if parts[0] == "scrypt" and HAS_SCRYPT:
            _, n, r, p, salt_b64, hash_b64 = parts
            digest = hashlib.scrypt(
                password.encode("utf-8"),
                salt=base64.b64decode(salt_b64),
                n=int(n),
                r=int(r),
                p=int(p),
                dklen=len(base64.b64decode(hash_b64)),
            )
            return hmac.compare_digest(digest, base64.b64decode(hash_b64))
        if parts[0] == "pbkdf2_sha256":
            _, iterations, salt_b64, hash_b64 = parts
            digest = hashlib.pbkdf2_hmac(
                "sha256",
                password.encode("utf-8"),
                base64.b64decode(salt_b64),
                int(iterations),
            )
            return hmac.compare_digest(digest, base64.b64decode(hash_b64))
        return False
    except (ValueError, TypeError):
        return False


def new_session_token():
    return secrets.token_urlsafe(32)


def token_hash(token):
    return hashlib.sha256(token.encode("utf-8")).digest()


def new_csrf_token():
    return secrets.token_urlsafe(24)


def sign_webhook(secret, raw_body):
    return "sha256=" + hmac.new(
        secret.encode("utf-8"), raw_body, hashlib.sha256
    ).hexdigest()


def verify_webhook(secret, raw_body, header):
    if not header:
        return False
    expected = sign_webhook(secret, raw_body)
    return hmac.compare_digest(expected, header.strip())


def slugify(value):
    cleaned = "".join(ch if ch.isalnum() else "-" for ch in value.lower())
    while "--" in cleaned:
        cleaned = cleaned.replace("--", "-")
    return cleaned.strip("-")[:48] or "org"
