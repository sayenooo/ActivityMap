"""Request-scoped Supabase clients; user JWTs retain RLS enforcement."""
import os

from fastapi import Header, HTTPException
from postgrest.exceptions import APIError
from supabase import create_client

from .schemas import Identity
from .auth_failure_v325 import auth_failure_status


def new_client(jwt: str | None = None):
    url, key = os.getenv('SUPABASE_URL'), os.getenv('SUPABASE_ANON_KEY')
    if not url or not key:
        raise HTTPException(503, 'Backend database is not configured')
    client = create_client(url, key)
    if jwt:
        client.postgrest.auth(jwt)
    return client


def authenticated_user(authorization: str | None = Header(default=None)) -> Identity:
    if not authorization or not authorization.startswith('Bearer '):
        raise HTTPException(401, 'Sign in required')
    token = authorization.removeprefix('Bearer ').strip()
    if not token:
        raise HTTPException(401, 'Sign in required')
    try:
        result = new_client().auth.get_user(token)
        if not result.user:
            raise ValueError('Missing user')
        metadata = getattr(result.user, 'user_metadata', None)
        nickname = metadata.get('display_name') if isinstance(metadata, dict) else None
        if isinstance(nickname, str):
            nickname = nickname.strip()[:80] or None
        else:
            nickname = None
        # A nickname is presentation-only. Authorization still uses a
        # server-verified user UUID and bearer token, never user metadata.
        return Identity(id=str(result.user.id), token=token, display_name=nickname)
    except HTTPException:
        raise
    except Exception as exc:
        status, message = auth_failure_status(exc, 'Invalid or expired session')
        raise HTTPException(status, message) from None


def device_key(x_device_key: str | None = Header(default=None, alias='X-Device-Key')):
    if not x_device_key or not 32 <= len(x_device_key) <= 256:
        raise HTTPException(401, 'Valid device key required')
    return x_device_key


# Exact allowlist for the two device RPCs. Never expose SQL message/details/hint.
_HARDWARE_ERRORS_V304 = {
    ('42501', 'device denied'): (403, 'DEVICE_DENIED'),
    ('P0001', 'stale assignment'): (409, 'STALE_ASSIGNMENT'),
    ('P0001', 'unknown card'): (409, 'CARD_NOT_LINKED'),
    ('P0001', 'active membership required'): (409, 'NOT_JOINED'),
    ('P0001', 'check-in window is closed'): (409, 'WINDOW_CLOSED'),
    ('22023', 'invalid UID'): (422, 'INVALID_CARD'),
}


def rpc(name: str, params: dict, token: str | None = None):
    try:
        return new_client(token).rpc(name, params).execute().data
    except HTTPException:
        raise
    except APIError as exc:
        # SQL uses explicit, non-sensitive errors. Never echo SQL details or secrets.
        status = {'42501': 403, 'P0002': 404, '23505': 409, '23514': 422, '22023': 422, 'P0001': 409}.get(exc.code)
        if name in ('hardware_assignment', 'hardware_check_in'):
            # A compromised/unknown device never learns a card status before
            # station authentication, as enforced by the SQL RPC.
            device_error = _HARDWARE_ERRORS_V304.get((exc.code, exc.message))
            if device_error:
                raise HTTPException(*device_error) from None
        if status:
            raise HTTPException(status, 'Operation rejected; check permissions, event rules and current state') from None
        raise HTTPException(503, 'Database service unavailable') from None
    except Exception:
        raise HTTPException(503, 'Database service unavailable') from None
