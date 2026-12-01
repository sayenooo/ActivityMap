"""Classify auth transport/service failures without returning provider details."""
import httpx


def auth_failure_status(exc: Exception, invalid_message: str) -> tuple[int, str]:
    if isinstance(exc, httpx.HTTPStatusError):
        status = exc.response.status_code
    else:
        # Supabase Auth API errors carry an HTTP status; other exceptions may
        # not. Never use provider error strings in the returned message.
        status = getattr(exc, 'status', None)
    if status == 429:
        return 429, 'Too many attempts. Try again later.'
    if isinstance(exc, (httpx.RequestError, OSError)) or (
        type(status) is int and 500 <= status <= 599
    ):
        return 503, 'Authentication service is temporarily unavailable.'
    return 401, invalid_message
