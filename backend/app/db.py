"""Request-scoped Supabase clients; user JWTs retain RLS enforcement."""
import os

from fastapi import Header, HTTPException
from postgrest.exceptions import APIError
from supabase import create_client

from .schemas import Identity
from .sql_reasons import KNOWN_SQL_REASONS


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
    except Exception:
        raise HTTPException(401, 'Invalid or expired session') from None


def device_key(x_device_key: str | None = Header(default=None, alias='X-Device-Key')):
    if not x_device_key or not 32 <= len(x_device_key) <= 256:
        raise HTTPException(401, 'Valid device key required')
    return x_device_key


def rpc(name: str, params: dict, token: str | None = None):
    try:
        return new_client(token).rpc(name, params).execute().data
    except HTTPException:
        raise
    except APIError as exc:
        # Only reasons written in our own SQL functions ("already joined", "activity is full"...)
        # are shown; any other database message (table names, constraints) stays hidden.
        status = {'42501': 403, 'P0002': 404, '23505': 409, '23514': 422, '22023': 422, 'P0001': 409}.get(exc.code)
        if status:
            reason = str(getattr(exc, 'message', '') or '').strip()
            if reason in KNOWN_SQL_REASONS:
                raise HTTPException(status, f'Operation rejected: {reason}') from None
            raise HTTPException(status, 'Operation rejected; check permissions, event rules and current state') from None
        raise HTTPException(503, 'Database service unavailable') from None
    except Exception:
        raise HTTPException(503, 'Database service unavailable') from None
