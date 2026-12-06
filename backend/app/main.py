"""ActivityMap campus-pilot API. Live Supabase and device validation remain required."""
import asyncio
import base64
import binascii
from io import BytesIO
import time
from contextlib import asynccontextmanager
from datetime import datetime, timezone
import logging
import os
import re
from pathlib import Path

import httpx
from PIL import Image as PILImage, ImageOps, UnidentifiedImageError
from uuid import UUID, uuid4

from fastapi import Depends, FastAPI, HTTPException, Response, UploadFile, File, Request as HTTPRequest
from fastapi.responses import HTMLResponse, FileResponse

from .db import authenticated_user, device_key, new_client, rpc
from .schemas import (ChatPinUpdate, GroupSettingsUpdate, GroupMemberAdminUpdate, MemberReport, BlockAction, SavedGroupInput, SavedDirectInput, DirectMessageInput, FriendAction, AvatarUpload, ActivityInput, ActivityState, CardEnrollment, ScanCardLink, HardwareCheckIn, HardwareEnrollmentScan, StationModeUpdate,
                      CompletePasswordReset, ForgotPassword, Identity, Login, MessageInput, MessageEditInput, ReactionInput, QuickHeartInput, ProfileUpdate, SocialProfileUpdate, Refresh, Register, StationAssignment, UsernameUpdate)

logger = logging.getLogger('uvicorn.error')  # Uses Uvicorn's configured Render console handler


def query_data(query):
    try:
        return query.execute().data
    except Exception:
        raise HTTPException(503, 'Data unavailable') from None


def check_supabase_readiness():
    # Exact same read-only query as /ready, without relying on an external
    # HTTP probe when the deployment environment cannot be reached directly.
    query_data(new_client().table('activities').select('id').limit(1))


@asynccontextmanager
async def lifespan(_app):
    # This is informative only: transient Supabase downtime must not prevent
    # startup, and the actual /ready endpoint still checks each request.
    try:
        await asyncio.wait_for(asyncio.to_thread(check_supabase_readiness), timeout=12)
    except Exception:
        logger.warning('Supabase startup readiness: unavailable; verify /ready')
    else:
        logger.info('Supabase startup readiness: passed')
    yield


app = FastAPI(title='ActivityMap', version='0.2.0', lifespan=lifespan)


@app.get('/')
def index():
    # A useful response at the Render service URL, without exposing secrets.
    return {'service': 'ActivityMap API', 'version': app.version,
            'docs': '/docs', 'health': '/health', 'readiness': '/ready'}


@app.get('/auth/confirmed', response_class=HTMLResponse, include_in_schema=False)
def email_confirmation_landing(response: Response):
    """Public landing page for Supabase confirmation email redirects.

    The Supabase /auth/v1/verify endpoint validates the token *before*
    redirecting here. Reaching this page alone does not prove verification.
    A confirmation token/session must never be logged or accepted here.
    """
    response.headers['Cache-Control'] = 'no-store'
    response.headers['Referrer-Policy'] = 'no-referrer'
    response.headers['Content-Security-Policy'] = "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'"
    return """<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>ActivityMap — return to the app</title>
<style>
body{font-family:system-ui,-apple-system,sans-serif;max-width:560px;margin:15vh auto;padding:0 24px;color:#172b4d;background:#f6f9fc}
main{background:white;border:1px solid #e4e9f2;border-radius:16px;padding:26px;box-shadow:0 4px 16px #172b4d12}
h1{margin-top:0;font-size:1.7rem}p{line-height:1.6}small{color:#56657a}
</style></head><body><main>
<h1>Return to ActivityMap</h1>
<p>If you just clicked the email confirmation link, return to ActivityMap in Expo Go
and choose <strong>Sign in</strong> using your email and password.</p>
<p>If sign-in still says your email is not confirmed, request a new confirmation link.</p>
<small>This page does not collect passwords or verification tokens.</small>
</main></body></html>"""


_RESET_PAGE = Path(__file__).with_name('password_reset.html')
_RESET_SCRIPT = Path(__file__).with_name('password_reset.js')
_RESET_REDIRECT = 'https://activitymap.onrender.com/auth/reset'


@app.get('/auth/reset', response_class=HTMLResponse, include_in_schema=False)
def password_reset_page(response: Response):
    """The URL fragment containing a recovery token is never sent to this route."""
    response.headers['Cache-Control'] = 'no-store'
    response.headers['Referrer-Policy'] = 'no-referrer'
    response.headers['X-Content-Type-Options'] = 'nosniff'
    response.headers['Content-Security-Policy'] = (
        "default-src 'none'; script-src 'self'; connect-src 'self'; "
        "style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; "
        "frame-ancestors 'none'"
    )
    return _RESET_PAGE.read_text(encoding='utf-8')


@app.get('/auth/password-reset.js', include_in_schema=False)
def password_reset_script():
    response = FileResponse(_RESET_SCRIPT, media_type='application/javascript')
    response.headers['Cache-Control'] = 'no-store'
    response.headers['Referrer-Policy'] = 'no-referrer'
    response.headers['X-Content-Type-Options'] = 'nosniff'
    return response


@app.post('/api/v1/auth/forgot-password', status_code=202)
def forgot_password(payload: ForgotPassword, response: Response):
    """Never reveal whether an email address belongs to an account."""
    response.headers['Cache-Control'] = 'no-store'
    result = {'message': 'If this email has an account, a recovery link may arrive shortly. Check your inbox and spam.'}
    try:
        # Exact redirect must be allowlisted in Supabase Auth URL Configuration.
        new_client().auth.reset_password_for_email(
            str(payload.email), {'redirect_to': _RESET_REDIRECT}
        )
    except Exception:
        # Intentional: errors must not permit email enumeration. Supabase
        # controls mail delivery quotas and per-address send frequency.
        pass
    return result


@app.post('/api/v1/auth/reset/complete')
def complete_password_reset(payload: CompletePasswordReset, response: Response):
    """Use a short-lived account-scoped recovery access token to change password.

    Do not accept user IDs or service-role credentials; never log secrets.
    The browser has already removed the recovery token from the URL fragment.
    """
    response.headers['Cache-Control'] = 'no-store'
    response.headers['Pragma'] = 'no-cache'
    url, key = os.getenv('SUPABASE_URL'), os.getenv('SUPABASE_ANON_KEY')
    if not url or not key:
        raise HTTPException(503, 'Password reset service is unavailable')
    try:
        with httpx.Client(timeout=12.0, follow_redirects=False) as client:
            result = client.put(url.rstrip('/') + '/auth/v1/user',
                headers={'apikey': key, 'Authorization': 'Bearer ' + payload.access_token},
                json={'password': payload.password})
        if result.status_code in (401, 403):
            raise HTTPException(401, 'Recovery link expired. Request a new one.')
        if result.status_code == 429:
            raise HTTPException(429, 'Too many attempts. Try again later.')
        if not 200 <= result.status_code < 300:
            raise HTTPException(503, 'Unable to change password. Try again later.')
        return {'message': 'Password updated. Return to ActivityMap and sign in.'}
    except HTTPException:
        raise
    except httpx.HTTPError:
        raise HTTPException(503, 'Password reset service is unavailable') from None


@app.get('/health')
def health():
    # Liveness only, not a database/device readiness claim.
    return {'status': 'ok'}


@app.get('/ready')
def readiness():
    # Read-only readiness probe. Never return credentials or SQL errors.
    check_supabase_readiness()
    return {'status': 'ready'}


@app.post('/api/v1/auth/register')
def register(payload: Register):
    try:
        metadata = {'display_name': payload.display_name}
        if payload.username:
            metadata['username'] = payload.username
        new_client().auth.sign_up({'email': payload.email, 'password': payload.password,
                                  'options': {'data': metadata}})
        return {'message': 'Registration requested. Verify your email if prompted.'}
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(400, 'Unable to register') from None


def _login_email(identifier: str) -> str:
    """Resolve a handle only on the server; never expose private email in API."""
    entered = identifier.strip()
    if '@' in entered and not entered.startswith('@'):
        return entered
    username = entered.lstrip('@').lower()
    if not re.fullmatch(r'[a-z][a-z0-9_]{2,29}', username):
        raise HTTPException(401, 'Invalid credentials')
    secret = os.getenv('USERNAME_LOOKUP_SECRET')
    if not secret or len(secret) != 64:
        raise HTTPException(503, 'Username login is temporarily unavailable')
    try:
        email = new_client().rpc('login_email_for_username', {
            'p_username': username, 'p_secret': secret,
        }).execute().data
    except Exception:
        raise HTTPException(503, 'Username login is temporarily unavailable') from None
    if not isinstance(email, str) or '@' not in email:
        raise HTTPException(401, 'Invalid credentials')
    return email


@app.post('/api/v1/auth/login')
def login(payload: Login, response: Response):
    response.headers['Cache-Control'] = 'no-store'
    response.headers['Pragma'] = 'no-cache'
    identifier = str(payload.email) if payload.email is not None else (payload.identifier or '')
    account_email = _login_email(identifier)
    try:
        result = new_client().auth.sign_in_with_password({
            'email': account_email, 'password': payload.password,
        })
        if not result.session:
            raise ValueError('Missing session')
        verified_email = getattr(getattr(result, 'user', None), 'email', None) or account_email
        return {'access_token': result.session.access_token, 'refresh_token': result.session.refresh_token,
                'expires_in': result.session.expires_in, 'token_type': 'bearer',
                'email': verified_email}
    except Exception:
        # Neither wrong password nor unknown handle reveals the account email.
        raise HTTPException(401, 'Invalid credentials') from None


@app.post('/api/v1/auth/refresh')
def refresh_session(payload: Refresh, response: Response):
    response.headers['Cache-Control'] = 'no-store'
    response.headers['Pragma'] = 'no-cache'
    # Rotate the single-use refresh token. Never return it in an error message or server log.
    try:
        result = new_client().auth.refresh_session(payload.refresh_token)
        if not result.session:
            raise ValueError('Missing session')
        return {'access_token': result.session.access_token, 'refresh_token': result.session.refresh_token,
                'expires_in': result.session.expires_in, 'token_type': 'bearer'}
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(401, 'Session expired; please sign in again') from None


@app.get('/api/v1/activities')
def activities():
    return query_data(new_client().table('activities').select('*').eq('status', 'ACTIVE')
                      .is_('hidden_at', 'null').gt('end_at', datetime.now(timezone.utc).isoformat()).order('start_at'))


@app.post('/api/v1/activities', status_code=201)
def publish(payload: ActivityInput, user: Identity = Depends(authenticated_user)):
    return rpc('save_activity', {'p_activity_id': None, 'p_details': payload.model_dump(mode='json')}, user.token)


@app.put('/api/v1/activities/{activity_id}')
def edit(activity_id: UUID, payload: ActivityInput, user: Identity = Depends(authenticated_user)):
    return rpc('save_activity', {'p_activity_id': str(activity_id), 'p_details': payload.model_dump(mode='json')}, user.token)


@app.patch('/api/v1/activities/{activity_id}/state')
def set_state(activity_id: UUID, payload: ActivityState, user: Identity = Depends(authenticated_user)):
    return rpc('set_activity_state', {'p_activity_id': str(activity_id), 'p_status': payload.status}, user.token)


@app.get('/api/v1/activities/{activity_id}')
def details(activity_id: UUID, user: Identity = Depends(authenticated_user)):
    result = query_data(new_client(user.token).table('activities').select('*').eq('id', str(activity_id)).limit(1))
    if not result:
        raise HTTPException(404, 'Activity not found')
    return result[0]


@app.get('/api/v1/me')
def current_account(user: Identity = Depends(authenticated_user)):
    # The caller's UUID is verified against the access token on each request.
    # No participant email, metadata or admin-only profile information is exposed.
    handle = rpc('my_username', {}, user.token)
    return {'id': user.id, 'display_name': user.display_name,
            'username': handle if isinstance(handle, str) else None}


@app.put('/api/v1/me/username')
def update_own_username(payload: UsernameUpdate, response: Response,
                        user: Identity = Depends(authenticated_user)):
    """Claim a globally unique case-insensitive handle for this caller only."""
    response.headers['Cache-Control'] = 'no-store'
    try:
        value = rpc('claim_username', {'p_username': payload.username}, user.token)
    except HTTPException as exc:
        if exc.status_code == 409:
            raise HTTPException(409, 'Username is already taken. Try another one.') from None
        raise
    return {'username': value}


@app.put('/api/v1/me')
def update_own_profile(payload: ProfileUpdate, response: Response,
                       user: Identity = Depends(authenticated_user)):
    """Update only the caller's optional public nickname using their own JWT.

    No service-role key, admin API, user-provided UUID or authorization based
    on user_metadata. Access tokens are never returned or logged.
    """
    response.headers['Cache-Control'] = 'no-store'
    response.headers['Pragma'] = 'no-cache'
    url, key = os.getenv('SUPABASE_URL'), os.getenv('SUPABASE_ANON_KEY')
    if not url or not key:
        raise HTTPException(503, 'Backend database is not configured')
    try:
        # GoTrue Auth user endpoint accepts a caller-scoped JWT. Redirects are
        # disabled so no token can be forwarded to an unexpected host.
        with httpx.Client(timeout=12.0, follow_redirects=False) as client:
            result = client.put(url.rstrip('/') + '/auth/v1/user',
                                headers={'apikey': key, 'Authorization': 'Bearer ' + user.token},
                                json={'data': {'display_name': payload.display_name}})
        if result.status_code in (401, 403):
            raise HTTPException(401, 'Please sign in again.')
        if result.status_code == 429:
            raise HTTPException(429, 'Too many profile updates. Try again later.')
        if not 200 <= result.status_code < 300:
            raise HTTPException(503, 'Profile update unavailable. Please retry.')
        # A successful GoTrue response is authoritative. No other metadata
        # or account information is sent back to the mobile client.
        return {'id': user.id, 'display_name': payload.display_name}
    except HTTPException:
        raise
    except (httpx.HTTPError, ValueError):
        raise HTTPException(503, 'Profile update unavailable. Please retry.') from None


@app.get('/api/v1/me/social-profile')
def my_social_profile(response: Response, user: Identity = Depends(authenticated_user)):
    """Only the signed-in owner can read their private bio/visibility settings."""
    response.headers['Cache-Control'] = 'no-store'
    rows = query_data(new_client(user.token).table('social_profiles')
                      .select('bio,is_shared,avatar_is_shared,avatar_version')
                      .eq('user_id', user.id).limit(1))
    return {
        'bio': str(rows[0]['bio']), 'is_shared': bool(rows[0]['is_shared']),
        'avatar_is_shared': bool(rows[0]['avatar_is_shared']),
        'avatar_version': int(rows[0]['avatar_version']),
    } if rows else {'bio': '', 'is_shared': False,
                    'avatar_is_shared': False, 'avatar_version': 0}


@app.put('/api/v1/me/social-profile')
def save_my_social_profile(payload: SocialProfileUpdate, response: Response,
                           user: Identity = Depends(authenticated_user)):
    """Upsert only caller's row; user UUID comes from verified JWT, not the request."""
    response.headers['Cache-Control'] = 'no-store'
    previous = query_data(new_client(user.token).table('social_profiles')
                          .select('avatar_version,avatar_is_shared')
                          .eq('user_id', user.id).limit(1))
    version = int(previous[0]['avatar_version']) if previous else 0
    was_shared = bool(previous[0]['avatar_is_shared']) if previous else False
    shared = was_shared if payload.avatar_is_shared is None else payload.avatar_is_shared
    rows = query_data(new_client(user.token).table('social_profiles').upsert({
        'user_id': user.id, 'bio': payload.bio,
        'is_shared': payload.is_shared, 'avatar_is_shared': shared,
        'avatar_version': version,
        'updated_at': datetime.now(timezone.utc).isoformat(),
    }, on_conflict='user_id'))
    if not rows:
        raise HTTPException(503, 'Social profile could not be saved')
    return {'bio': str(rows[0]['bio']), 'is_shared': bool(rows[0]['is_shared']),
            'avatar_is_shared': bool(rows[0]['avatar_is_shared']),
            'avatar_version': int(rows[0]['avatar_version'])}


# Avatar objects never have public URLs. All reads and writes pass the
# caller's verified Supabase JWT, so Storage RLS enforces ownership and
# current activity membership independently of this API.
AVATAR_BUCKET = 'activitymap-private-avatars'


def _avatar_path(owner_id: str) -> str:
    return f'{owner_id}/avatar.jpg'


def _storage_object(method: str, owner_id: str, jwt: str, photo: bytes | None = None) -> bytes | None:
    url, key = os.getenv('SUPABASE_URL'), os.getenv('SUPABASE_ANON_KEY')
    if not url or not key:
        raise HTTPException(503, 'Avatar storage is unavailable')
    destination = url.rstrip('/') + '/storage/v1/object/' + AVATAR_BUCKET + '/' + _avatar_path(owner_id)
    headers = {'apikey': key, 'Authorization': 'Bearer ' + jwt}
    if photo is not None:
        headers.update({'Content-Type': 'image/jpeg', 'x-upsert': 'true',
                        'cache-control': 'no-store'})
    try:
        with httpx.Client(timeout=18, follow_redirects=False) as client:
            result = client.request(method, destination, content=photo, headers=headers)
    except httpx.HTTPError:
        raise HTTPException(503, 'Avatar storage is temporarily unavailable') from None
    if result.status_code == 404:
        raise HTTPException(404, 'Avatar not available')
    if result.status_code not in (200, 201, 204):
        # Never relay Storage's internal details or service configuration.
        raise HTTPException(403 if result.status_code in (401, 403) else 503,
                            'Avatar action unavailable')
    return result.content if method == 'GET' else None


def _sanitize_avatar(encoded: str) -> bytes:
    try:
        raw = base64.b64decode(encoded, validate=True)
    except (ValueError, binascii.Error):
        raise HTTPException(422, 'Invalid avatar data') from None
    if not 128 <= len(raw) <= 1800000:
        raise HTTPException(422, 'Choose an image smaller than 1.8 MB')
    try:
        with PILImage.open(BytesIO(raw)) as source:
            if source.format not in ('JPEG', 'PNG', 'WEBP'):
                raise ValueError('unsupported image format')
            if source.width < 40 or source.height < 40 or source.width * source.height > 16000000:
                raise ValueError('invalid image dimensions')
            source.load()
            cleaned = ImageOps.exif_transpose(source).convert('RGB')
            cleaned.thumbnail((512, 512), PILImage.Resampling.LANCZOS)
            out = BytesIO()
            # Re-encoding to JPEG strips EXIF, orientation, GPS and source metadata.
            cleaned.save(out, format='JPEG', quality=83, optimize=True)
            result = out.getvalue()
            if len(result) > 1000000:
                raise ValueError('image too large after conversion')
            return result
    except (OSError, ValueError, UnidentifiedImageError, PILImage.DecompressionBombError):
        raise HTTPException(422, 'Use a valid JPEG, PNG or WebP photo') from None


@app.post('/api/v1/me/avatar')
def upload_own_avatar(payload: AvatarUpload, response: Response,
                      user: Identity = Depends(authenticated_user)):
    response.headers['Cache-Control'] = 'no-store'
    cleaned = _sanitize_avatar(payload.base64)
    _storage_object('POST', user.id, user.token, cleaned)
    previous = query_data(new_client(user.token).table('social_profiles')
                          .select('bio,is_shared,avatar_is_shared,avatar_version')
                          .eq('user_id', user.id).limit(1))
    existing = previous[0] if previous else {}
    version = max(int(time.time() * 1000), int(existing.get('avatar_version', 0)) + 1)
    updated = query_data(new_client(user.token).table('social_profiles').upsert({
        'user_id': user.id, 'bio': existing.get('bio', ''),
        'is_shared': bool(existing.get('is_shared', False)),
        'avatar_is_shared': bool(existing.get('avatar_is_shared', False)),
        'avatar_version': version,
        'updated_at': datetime.now(timezone.utc).isoformat(),
    }, on_conflict='user_id'))
    if not updated:
        raise HTTPException(503, 'Avatar metadata unavailable')
    return {'avatar_version': version,
            'avatar_is_shared': bool(updated[0]['avatar_is_shared'])}


@app.delete('/api/v1/me/avatar')
def delete_own_avatar(response: Response, user: Identity = Depends(authenticated_user)):
    response.headers['Cache-Control'] = 'no-store'
    previous = query_data(new_client(user.token).table('social_profiles')
                          .select('bio,is_shared').eq('user_id', user.id).limit(1))
    _storage_object('DELETE', user.id, user.token)
    existing = previous[0] if previous else {}
    updated = query_data(new_client(user.token).table('social_profiles').upsert({
        'user_id': user.id, 'bio': existing.get('bio', ''),
        'is_shared': bool(existing.get('is_shared', False)),
        'avatar_is_shared': False, 'avatar_version': 0,
        'updated_at': datetime.now(timezone.utc).isoformat(),
    }, on_conflict='user_id'))
    if not updated:
        raise HTTPException(503, 'Avatar metadata unavailable')
    return {'avatar_version': 0, 'avatar_is_shared': False}


@app.get('/api/v1/me/avatar')
def get_own_avatar(response: Response, user: Identity = Depends(authenticated_user)):
    photo = _storage_object('GET', user.id, user.token)
    return Response(content=photo, media_type='image/jpeg',
                    headers={'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff'})


# Separate, durable friend DMs. No group chat IDs, no 20-hour closure.
# Postgres validates both participants' accepted friendship on every read/write.

# Private, authenticated, text-only Saved Messages. Content is copied by the
# database from an authorized source; no client-provided source body or sender.
# Discovery favorites are private, account-scoped IDs, never public lists.
@app.get('/api/v1/me/favorite-activities')
def list_favorite_activities(response: Response,
                             user: Identity = Depends(authenticated_user)):
    response.headers['Cache-Control'] = 'private, no-store'
    rows = rpc('favorite_activities_list', {}, user.token)
    if not isinstance(rows, list) or len(rows) > 100 or any(not isinstance(row, str) for row in rows):
        raise HTTPException(503, 'Favorite activities unavailable')
    try:
        return [str(UUID(row)) for row in rows]
    except (ValueError, TypeError, AttributeError):
        raise HTTPException(503, 'Favorite activities unavailable') from None


@app.post('/api/v1/me/favorite-activities/{activity_id}/toggle')
def toggle_favorite_activity(activity_id: UUID, response: Response,
                             user: Identity = Depends(authenticated_user)):
    response.headers['Cache-Control'] = 'private, no-store'
    result = rpc('favorite_activity_toggle',
                 {'p_activity_id': str(activity_id)}, user.token)
    if (not isinstance(result, dict) or
        str(result.get('activity_id')) != str(activity_id) or
        type(result.get('favorite')) is not bool):
        raise HTTPException(503, 'Favorite update not confirmed')
    return {'activity_id': str(activity_id), 'favorite': result['favorite']}


@app.delete('/api/v1/me/favorite-activities/unavailable')
def clear_unavailable_favorites(response: Response,
                                user: Identity = Depends(authenticated_user)):
    response.headers['Cache-Control'] = 'private, no-store'
    result = rpc('favorite_activities_clear_unavailable', {}, user.token)
    count = result.get('removed') if isinstance(result, dict) else None
    if type(count) is not int or count < 0 or count > 100:
        raise HTTPException(503, 'Favorites cleanup not confirmed')
    return {'removed': count}


@app.get('/api/v1/me/saved-messages')
def list_saved_messages(response: Response,
                        user: Identity = Depends(authenticated_user)):
    response.headers['Cache-Control']='private, no-store'
    rows=rpc('saved_messages_list',{},user.token)
    if not isinstance(rows,list):
        raise HTTPException(503,'Saved messages unavailable')
    return rows


@app.post('/api/v1/me/saved-messages/group', status_code=201)
def save_group_message(payload: SavedGroupInput,
                       user: Identity = Depends(authenticated_user)):
    return rpc('saved_message_add_group',{
        'p_activity_id':str(payload.activity_id),'p_message_id':str(payload.message_id)
    },user.token)


@app.post('/api/v1/me/saved-messages/direct', status_code=201)
def save_direct_message(payload: SavedDirectInput,
                        user: Identity = Depends(authenticated_user)):
    return rpc('saved_message_add_direct',{
        'p_peer':str(payload.peer_id),'p_message_id':str(payload.message_id)
    },user.token)


@app.delete('/api/v1/me/saved-messages/{saved_id}')
def remove_saved_message(saved_id: UUID,
                         user: Identity = Depends(authenticated_user)):
    return rpc('saved_message_remove',{'p_saved_id':str(saved_id)},user.token)


@app.get('/api/v1/me/direct-messages')
def direct_message_inbox(response: Response, user: Identity = Depends(authenticated_user)):
    response.headers['Cache-Control'] = 'no-store'
    rows = rpc('dm_inbox', {}, user.token)
    if not isinstance(rows, list):
        return []
    return [{
        'user_id': row['user_id'],
        'display_name': row['display_name'],
        'last_message': row['last_message'],
        'last_sent_at': row['last_sent_at'],
        'unread_count': max(0, min(999, row['unread_count'])),
        # Optional while sites roll out v76 SQL. Missing means unavailable,
        # not zero: the client must not invent unread-invitation totals.
        **({'unread_invitation_count': max(0, min(999, row['unread_invitation_count']))}
           if type(row.get('unread_invitation_count')) is int
           and row['unread_invitation_count'] >= 0 else {})
    } for row in rows[:100] if isinstance(row, dict)
      and isinstance(row.get('user_id'), str)
      and isinstance(row.get('display_name'), str)
      and isinstance(row.get('last_message'), str)
      and isinstance(row.get('last_sent_at'), str)
      and type(row.get('unread_count')) is int]


_DM_REACTIONS = frozenset(('❤️','😂','👍','🔥','😮','😢'))


def _private_reaction_summary(value):
    """Only return grouped counts and caller's own flag, never reactor IDs."""
    if not isinstance(value, list):
        return []
    result = []
    for row in value[:6]:
        if not isinstance(row, dict):
            continue
        emoji, count, mine = row.get('emoji'), row.get('count'), row.get('mine')
        if isinstance(emoji,str) and emoji in _DM_REACTIONS and type(count) is int and 1 <= count <= 2 and type(mine) is bool:
            result.append({'emoji': emoji, 'count': count, 'mine': mine})
    return result


@app.get('/api/v1/me/direct-messages/{peer_id}')
def direct_message_thread(peer_id: UUID, response: Response,
                          user: Identity = Depends(authenticated_user)):
    response.headers['Cache-Control'] = 'no-store'
    rows = rpc('dm_thread', {'p_peer': str(peer_id)}, user.token)
    if not isinstance(rows, list):
        return []
    return [{
        'id': row['id'], 'sender_id': row['sender_id'],
        'content': row['content'], 'sent_at': row['sent_at'],
        'read_at': row.get('read_at'),
        **({'reactions': _private_reaction_summary(row['reactions'])}
           if 'reactions' in row else {}),
        **({'reply_to_id': row['reply_to_id']} if isinstance(row.get('reply_to_id'), str) else {}),
        **({'edited_at': row.get('edited_at')} if row.get('edited_at') else {}),
        **({'deleted_at': row.get('deleted_at')} if row.get('deleted_at') else {}),
    } for row in rows[:100] if isinstance(row, dict)
      and all(isinstance(row.get(key), str)
              for key in ('id','sender_id','content','sent_at'))]


@app.post('/api/v1/me/direct-messages/{peer_id}', status_code=201)
def direct_message_send(peer_id: UUID, payload: DirectMessageInput,
                        response: Response, user: Identity = Depends(authenticated_user)):
    response.headers['Cache-Control'] = 'no-store'
    # A reply is a real source message reference, never a client-formatted quote.
    if payload.reply_to_id is not None:
        saved = rpc('dm_send_reply', {
            'p_peer': str(peer_id), 'p_body': payload.content,
            'p_reply_to_id': str(payload.reply_to_id),
        }, user.token)
    else:
        saved = rpc('dm_send', {
            'p_peer': str(peer_id), 'p_body': payload.content,
        }, user.token)
    if not isinstance(saved, dict) or not all(isinstance(saved.get(key), str)
            for key in ('id','sender_id','content','sent_at')):
        raise HTTPException(503, 'Message not confirmed')
    return {**{key: saved.get(key) for key in ('id','sender_id','content','sent_at','read_at')},
            **({'reply_to_id': saved['reply_to_id']}
               if isinstance(saved.get('reply_to_id'), str) else {})}



@app.post('/api/v1/me/direct-messages/{peer_id}/reactions')
def toggle_direct_reaction(peer_id: UUID, payload: ReactionInput,
                           response: Response,
                           user: Identity = Depends(authenticated_user)):
    response.headers['Cache-Control']='private, no-store'
    result=rpc('dm_toggle_reaction',{
        'p_peer':str(peer_id),'p_message_id':str(payload.message_id),
        'p_emoji':payload.emoji,
    },user.token)
    if (not isinstance(result,dict) or
        str(result.get('message_id'))!=str(payload.message_id) or
        not isinstance(result.get('reactions'),list)):
        raise HTTPException(503,'Reaction was not confirmed')
    return {'message_id':str(payload.message_id),
            'reactions':_private_reaction_summary(result['reactions'])}


@app.patch('/api/v1/me/direct-messages/{peer_id}/{message_id}')
def edit_direct_message(peer_id: UUID, message_id: UUID, payload: MessageEditInput,
                        response: Response, user: Identity = Depends(authenticated_user)):
    response.headers['Cache-Control']='no-store'
    saved=rpc('dm_message_edit', {
        'p_peer':str(peer_id),'p_message_id':str(message_id),'p_content':payload.content,
    },user.token)
    if not isinstance(saved,dict) or not all(isinstance(saved.get(key),str)
            for key in ('id','sender_id','content','sent_at')):
        raise HTTPException(503,'Message edit not confirmed')
    return {key:saved.get(key) for key in ('id','sender_id','content','sent_at',
      'read_at','edited_at','deleted_at')}


@app.delete('/api/v1/me/direct-messages/{peer_id}/{message_id}')
def delete_direct_message(peer_id: UUID, message_id: UUID, response: Response,
                          user: Identity = Depends(authenticated_user)):
    response.headers['Cache-Control']='no-store'
    saved=rpc('dm_message_delete',{
        'p_peer':str(peer_id),'p_message_id':str(message_id),
    },user.token)
    if not isinstance(saved,dict) or not isinstance(saved.get('deleted_at'),str):
        raise HTTPException(503,'Message deletion not confirmed')
    return {key:saved.get(key) for key in ('id','sender_id','content','sent_at',
      'read_at','edited_at','deleted_at')}


@app.post('/api/v1/me/direct-messages/{peer_id}/read')
def direct_message_mark_read(peer_id: UUID, response: Response,
                             user: Identity = Depends(authenticated_user)):
    response.headers['Cache-Control'] = 'no-store'
    result = rpc('dm_mark_read', {'p_peer': str(peer_id)}, user.token)
    return {'updated': max(0, result.get('updated', 0)) if
            isinstance(result, dict) and type(result.get('updated')) is int else 0}


@app.post('/api/v1/me/reports', status_code=201)
def submit_member_report(payload: MemberReport, response: Response,
                         user: Identity = Depends(authenticated_user)):
    """Only database-verified current group members may be reported."""
    response.headers['Cache-Control'] = 'no-store'
    if str(payload.target_id) == user.id:
        raise HTTPException(422, 'Choose another member')
    result = rpc('member_report_submit', {
        'p_reported': str(payload.target_id),
        'p_activity_id': str(payload.activity_id),
        'p_reason': payload.reason,
        'p_details': payload.details,
    }, user.token)
    if not isinstance(result, dict) or result.get('status') != 'submitted':
        raise HTTPException(503, 'Report confirmation unavailable')
    # Never return report identifiers, moderation state or other user metadata.
    return {'status': 'submitted'}


@app.get('/api/v1/me/blocks')
def blocked_members(response: Response, user: Identity = Depends(authenticated_user)):
    """Only blocks created by the signed-in user; no reciprocal block lookup."""
    response.headers['Cache-Control'] = 'no-store'
    rows = rpc('block_overview', {}, user.token)
    if not isinstance(rows, list):
        return []
    return [{
        'user_id': row['user_id'],
        'display_name': row['display_name'],
        'blocked_at': row['blocked_at']
    } for row in rows[:100] if isinstance(row, dict)
      and all(isinstance(row.get(key), str)
              for key in ('user_id', 'display_name', 'blocked_at'))]


@app.post('/api/v1/me/blocks/action')
def blocked_member_action(payload: BlockAction, response: Response,
                          user: Identity = Depends(authenticated_user)):
    """All ownership, relationship and shared-chat checks happen inside RPC."""
    response.headers['Cache-Control'] = 'no-store'
    if str(payload.target_id) == user.id:
        raise HTTPException(422, 'Choose another member')
    result = rpc('block_command', {
        'p_action': payload.action,
        'p_peer': str(payload.target_id),
        'p_activity_id': str(payload.activity_id) if payload.activity_id else None
    }, user.token)
    if not isinstance(result, dict) or result.get('status') not in ('blocked', 'none'):
        raise HTTPException(503, 'Block status unavailable')
    return {'status': result['status']}


@app.get('/api/v1/me/friends')
def my_friends(response: Response, user: Identity = Depends(authenticated_user)):
    """Only caller's accepted friendships and pending requests, no global directory."""
    response.headers['Cache-Control'] = 'no-store'
    rows = rpc('friend_overview', {}, user.token)
    if not isinstance(rows, list):
        return []
    # Return only the limited group nickname and friendship state, never
    # pass through profile/private fields even if an RPC changes later.
    return [{
        'user_id': row['user_id'],
        'display_name': row['display_name'],
        'status': row['status'], 'updated_at': row.get('updated_at'),
    } for row in rows[:100] if isinstance(row, dict)
      and isinstance(row.get('user_id'), str)
      and isinstance(row.get('display_name'), str)
      and row.get('status') in ('friends', 'incoming', 'outgoing')]


@app.get('/api/v1/me/friends/{peer_id}')
def friendship_with(peer_id: UUID, response: Response,
                    user: Identity = Depends(authenticated_user)):
    """Only the relationship involving the signed-in caller is visible."""
    response.headers['Cache-Control'] = 'no-store'
    result = rpc('friend_status', {'p_peer': str(peer_id)}, user.token)
    status = result.get('status') if isinstance(result, dict) else None
    return {'status': status if status in ('none', 'incoming', 'outgoing', 'friends', 'blocked') else 'none'}


@app.post('/api/v1/me/friends/action')
def friendship_action(payload: FriendAction, response: Response,
                      user: Identity = Depends(authenticated_user)):
    """State transitions are authorized inside the database using auth.uid()."""
    response.headers['Cache-Control'] = 'no-store'
    if str(payload.target_id) == user.id:
        raise HTTPException(422, 'Choose another member')
    result = rpc('friend_command', {
        'p_action': payload.action, 'p_peer': str(payload.target_id),
        'p_activity_id': str(payload.activity_id) if payload.activity_id else None,
    }, user.token)
    if not isinstance(result, dict) or result.get('status') not in (
        'none', 'incoming', 'outgoing', 'friends'
    ):
        raise HTTPException(503, 'Friend request status unavailable')
    return {'status': result['status']}


@app.get('/api/v1/me/activities')
def my_activities(user: Identity = Depends(authenticated_user)):
    return query_data(new_client(user.token).table('participations').select('*,activity:activities(*)')
                      .eq('user_id', user.id).is_('left_at', 'null').order('joined_at', desc=True))


@app.get('/api/v1/me/chat-notifications')
def chat_notifications(response: Response, user: Identity = Depends(authenticated_user)):
    """Small, content-free chat activity feed for foreground unread badges.

    PostgREST applies the existing messages/chats RLS for this user's JWT.
    It never reveals content, other users' emails, private chats or device keys.
    The 500 newest incoming rows cap is intentional for the campus pilot.
    """
    response.headers['Cache-Control'] = 'no-store'
    # The embedded messages -> chats relationship can temporarily fail at
    # PostgREST even while the two underlying RLS-protected tables work.
    # Retry read-only metadata with the SAME caller JWT. Never use the admin
    # client, expose chat message bodies, or turn a failed lookup into zero.
    scoped = new_client(user.token)
    try:
        rows = query_data(scoped.table('messages')
                          .select('id,sent_at,chat:chats!inner(activity_id)')
                          .neq('sender_id', user.id)
                          .order('sent_at', desc=True).limit(500))
    except HTTPException as exc:
        if exc.status_code != 503:
            raise
        metadata = query_data(scoped.table('messages')
                              .select('id,sent_at,chat_id')
                              .neq('sender_id', user.id)
                              .order('sent_at', desc=True).limit(500))
        if not isinstance(metadata, list):
            raise HTTPException(503, 'Chat notifications unavailable')
        chat_ids = sorted({str(row['chat_id']) for row in metadata
                           if isinstance(row, dict) and row.get('chat_id')})
        visible = {}
        # Bounded batches prevent a huge PostgREST URL. Each chat SELECT
        # still obeys the same caller's RLS (including 20h closure).
        for offset in range(0, len(chat_ids), 80):
            batch = chat_ids[offset:offset + 80]
            if not batch:
                continue
            chat_rows = query_data(scoped.table('chats')
                                   .select('id,activity_id').in_('id', batch).limit(80))
            if not isinstance(chat_rows, list):
                raise HTTPException(503, 'Chat notifications unavailable')
            for chat in chat_rows:
                if isinstance(chat, dict) and chat.get('id') and chat.get('activity_id'):
                    visible[str(chat['id'])] = str(chat['activity_id'])
        rows = [
            {'id': row['id'], 'sent_at': row['sent_at'],
             'chat': {'activity_id': visible[str(row['chat_id'])]}}
            for row in metadata if isinstance(row, dict)
            and row.get('id') and row.get('sent_at')
            and str(row.get('chat_id')) in visible
        ]
    if not isinstance(rows, list):
        raise HTTPException(503, 'Chat notifications unavailable')
    return [
        {'id': str(row['id']), 'activity_id': str(row['chat']['activity_id']),
         'sent_at': row['sent_at']}
        for row in rows if isinstance(row, dict) and row.get('id') and row.get('sent_at')
        and isinstance(row.get('chat'), dict) and row['chat'].get('activity_id')
    ]


@app.get('/api/v1/me/organized')
def organized(user: Identity = Depends(authenticated_user)):
    return query_data(new_client(user.token).table('activities').select('*').eq('organizer_id', user.id).order('start_at'))


@app.post('/api/v1/activities/{activity_id}/join')
def join(activity_id: UUID, user: Identity = Depends(authenticated_user)):
    return rpc('join_activity', {'p_activity_id': str(activity_id)}, user.token)


@app.delete('/api/v1/activities/{activity_id}/join')
def leave(activity_id: UUID, user: Identity = Depends(authenticated_user)):
    # Soft leave: membership is disabled, recorded arrival is retained.
    return rpc('leave_activity', {'p_activity_id': str(activity_id)}, user.token)


@app.get('/api/v1/activities/{activity_id}/participation')
def participation(activity_id: UUID, user: Identity = Depends(authenticated_user)):
    rows = query_data(new_client(user.token).table('participations').select('*')
                      .eq('activity_id', str(activity_id)).eq('user_id', user.id).limit(1))
    return rows[0] if rows else None


@app.get('/api/v1/activities/{activity_id}/attendance')
def attendance(activity_id: UUID, user: Identity = Depends(authenticated_user)):
    return rpc('activity_attendance', {'p_activity_id': str(activity_id)}, user.token)


@app.post('/api/v1/activities/{activity_id}/attendance/{user_id}')
def manual_check_in(activity_id: UUID, user_id: UUID, user: Identity = Depends(authenticated_user)):
    return rpc('manual_check_in', {'p_activity_id': str(activity_id), 'p_user_id': str(user_id)}, user.token)


@app.get('/api/v1/activities/{activity_id}/chat-access')
def chat_access(activity_id: UUID, user: Identity = Depends(authenticated_user)):
    return rpc('chat_access', {'p_activity_id': str(activity_id)}, user.token)


@app.get('/api/v1/activities/{activity_id}/members')
def activity_members(activity_id: UUID, response: Response,
                     user: Identity = Depends(authenticated_user)):
    """Minimal participant display names, only while the caller has chat access.

    The SECURITY DEFINER database RPC checks private.chat_readable using
    the verified caller's JWT. Never return emails, entire auth metadata,
    attendance records or private contact information.
    """
    response.headers['Cache-Control'] = 'no-store'
    response.headers['Pragma'] = 'no-cache'
    members = rpc('activity_members', {'p_activity_id': str(activity_id)}, user.token)
    if not isinstance(members, list):
        raise HTTPException(503, 'Members unavailable')
    return [
        {'user_id': str(row['user_id']),
         'display_name': str(row['display_name'])[:80],
         'role': row['role']}
        for row in members if isinstance(row, dict)
        and row.get('user_id') and row.get('display_name')
        and row.get('role') in ('Organizer', 'Admin', 'Participant')
    ]



@app.put('/api/v1/activities/{activity_id}/members/{member_id}/admin')
def set_activity_group_admin(activity_id: UUID, member_id: UUID,
                             payload: GroupMemberAdminUpdate,
                             user: Identity = Depends(authenticated_user)):
    """Organizer-only promotion/demotion: enforced in the database by caller JWT."""
    return rpc('group_chat_set_admin107', {
        'p_activity_id': str(activity_id), 'p_target_id': str(member_id),
        'p_admin': payload.admin,
    }, user.token)


@app.delete('/api/v1/activities/{activity_id}/members/{member_id}')
def remove_activity_group_member(activity_id: UUID, member_id: UUID,
                                 user: Identity = Depends(authenticated_user)):
    """Current organizer/admin may remove eligible members, with rejoin blocked."""
    return rpc('group_chat_remove_member107', {
        'p_activity_id': str(activity_id), 'p_target_id': str(member_id)
    }, user.token)


@app.get('/api/v1/activities/{activity_id}/removed-members')
def removed_activity_group_members(activity_id: UUID, response: Response,
                                   user: Identity = Depends(authenticated_user)):
    """Only group moderators may inspect a minimal removed-member directory."""
    response.headers['Cache-Control'] = 'private, no-store'
    result = rpc('group_chat_removed_members107', {'p_activity_id': str(activity_id)}, user.token)
    if not isinstance(result, list):
        raise HTTPException(503, 'Removed members unavailable')
    return [
        {'user_id': str(row['user_id']), 'display_name': str(row['display_name'])[:80]}
        for row in result if isinstance(row, dict) and row.get('user_id')
        and isinstance(row.get('display_name'), str) and row['display_name'].strip()
    ]


@app.post('/api/v1/activities/{activity_id}/members/{member_id}/allow-rejoin')
def allow_removed_group_member_rejoin(activity_id: UUID, member_id: UUID,
                                      user: Identity = Depends(authenticated_user)):
    """Organizer unblocks rejoining, without silently restoring membership."""
    return rpc('group_chat_allow_rejoin107', {
        'p_activity_id': str(activity_id), 'p_target_id': str(member_id)
    }, user.token)


@app.get('/api/v1/activities/{activity_id}/members/{member_id}/social-profile')
def member_social_profile(activity_id: UUID, member_id: UUID, response: Response,
                          user: Identity = Depends(authenticated_user)):
    """Only a chat-authorized member may see a same-group member's opted-in bio."""
    response.headers['Cache-Control'] = 'no-store'
    public_bio = rpc('activity_member_social_profile', {
        'p_activity_id': str(activity_id), 'p_member_id': str(member_id)
    }, user.token)
    bio = public_bio.get('bio') if isinstance(public_bio, dict) else None
    avatar_version = public_bio.get('avatar_version') if isinstance(public_bio, dict) else None
    return {'bio': bio if isinstance(bio, str) else None,
            'avatar_version': avatar_version if isinstance(avatar_version, int) and avatar_version > 0 else None}


@app.get('/api/v1/activities/{activity_id}/members/{member_id}/avatar')
def get_member_avatar(activity_id: UUID, member_id: UUID,
                      user: Identity = Depends(authenticated_user)):
    # Validate the *specified* activity. RLS separately checks same-group
    # sharing and file authorization using the caller JWT.
    metadata = rpc('activity_member_social_profile', {
        'p_activity_id': str(activity_id), 'p_member_id': str(member_id)
    }, user.token)
    if not isinstance(metadata, dict) or not isinstance(metadata.get('avatar_version'), int) or metadata['avatar_version'] <= 0:
        raise HTTPException(404, 'Avatar not available')
    photo = _storage_object('GET', str(member_id), user.token)
    return Response(content=photo, media_type='image/jpeg',
                    headers={'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff'})



# Private group photo/video storage. Clients never see object paths, bucket
# credentials or a public URL. Storage and SQL use the SAME caller JWT.
GROUP_MEDIA_BUCKET = 'activitymap-chat-media'
GROUP_PHOTO_LIMIT = 40000000
GROUP_VIDEO_LIMIT = 15000000


def _media_storage(method: str, object_path: str, jwt: str, content: bytes | None = None,
                   mime: str = '', seconds: int = 18) -> bytes | dict | None:
    base, key = os.getenv('SUPABASE_URL'), os.getenv('SUPABASE_ANON_KEY')
    if not base or not key:
        raise HTTPException(503, 'Private media storage unavailable')
    endpoint = base.rstrip('/') + '/storage/v1/object/'
    if method == 'SIGN':
        url = base.rstrip('/') + '/storage/v1/object/sign/' + GROUP_MEDIA_BUCKET + '/' + object_path
        data = {'expiresIn': 60}
        mode = 'POST'
    else:
        url = endpoint + GROUP_MEDIA_BUCKET + '/' + object_path
        data = None
        mode = method
    headers = {'apikey': key, 'Authorization': 'Bearer ' + jwt}
    if content is not None:
        headers['Content-Type'] = mime
        headers['cache-control'] = 'no-store'
    try:
        with httpx.Client(timeout=seconds, follow_redirects=False) as client:
            response = client.request(mode, url, content=content, json=data, headers=headers)
    except httpx.HTTPError:
        raise HTTPException(503, 'Media storage temporarily unavailable') from None
    if response.status_code == 404:
        raise HTTPException(404, 'Media not available')
    if response.status_code not in (200, 201, 204):
        raise HTTPException(403 if response.status_code in (401, 403) else 503,
                            'Media storage action unavailable')
    if method == 'SIGN':
        try:
            signed = response.json().get('signedURL', '')
        except ValueError:
            signed = ''
        if not isinstance(signed, str) or not signed.startswith('/object/sign/'):
            raise HTTPException(503, 'Video link unavailable')
        return {'url': base.rstrip('/') + '/storage/v1' + signed}
    return response.content if method == 'GET' else None


def _clean_group_photo(raw: bytes) -> bytes:
    if not 128 <= len(raw) <= GROUP_PHOTO_LIMIT:
        raise HTTPException(413, 'Photo exceeds the server safety limit')
    try:
        with PILImage.open(BytesIO(raw)) as source:
            if source.format not in ('JPEG', 'PNG', 'WEBP'):
                raise ValueError('unsupported')
            if source.width < 32 or source.height < 32 or source.width * source.height > 50000000:
                raise ValueError('bad dimensions')
            source.load()
            image = ImageOps.exif_transpose(source).convert('RGB')
            image.thumbnail((6000,6000), PILImage.Resampling.LANCZOS)
            buffer = BytesIO()
            image.save(buffer, format='JPEG', quality=90, optimize=True)
            result = buffer.getvalue()
            if len(result) > GROUP_PHOTO_LIMIT:
                raise ValueError('too large')
            return result
    except (OSError, ValueError, UnidentifiedImageError, PILImage.DecompressionBombError):
        raise HTTPException(422, 'Select a valid JPEG, PNG or WebP photo') from None


@app.get('/api/v1/activities/{activity_id}/group-settings')
def get_group_settings(activity_id: UUID, response: Response,
                       user: Identity = Depends(authenticated_user)):
    response.headers['Cache-Control'] = 'private, no-store'
    return rpc('group_chat_settings', {'p_activity_id': str(activity_id)}, user.token)


@app.put('/api/v1/activities/{activity_id}/group-settings')
def set_group_settings(activity_id: UUID, payload: GroupSettingsUpdate,
                       user: Identity = Depends(authenticated_user)):
    return rpc('group_chat_settings', {
        'p_activity_id': str(activity_id), 'p_photos': payload.allow_photos,
        'p_videos': payload.allow_videos, 'p_review': payload.review_media,
        'p_update': True,
    }, user.token)


@app.post('/api/v1/activities/{activity_id}/pinned')
def pin_group_message(activity_id: UUID, payload: ChatPinUpdate,
                      user: Identity = Depends(authenticated_user)):
    return rpc('chat_pin_message', {
        'p_activity_id': str(activity_id),
        'p_message_id': str(payload.message_id) if payload.message_id else None,
    }, user.token)



def _publish_group_media(activity_id: UUID, caller: Identity, raw: bytes, content_type: str):
    """Both upload transports share authorization, image verification and private storage."""
    settings = rpc('group_chat_settings', {'p_activity_id': str(activity_id)}, caller.token)
    if content_type in ('image/jpeg', 'image/png', 'image/webp'):
        if not settings.get('allow_photos'):
            raise HTTPException(403, 'Photos are disabled in this group')
        body = _clean_group_photo(raw)
        kind, mime, extension = 'photo', 'image/jpeg', 'jpg'
    elif content_type in ('video/mp4', 'video/quicktime'):
        if not settings.get('allow_videos'):
            raise HTTPException(403, 'Videos are disabled in this group')
        if len(raw) < 24 or raw[4:8] != b'ftyp':
            raise HTTPException(422, 'Select a valid MOV or MP4 video')
        body = raw
        kind, mime, extension = 'video', content_type, (
            'mov' if content_type == 'video/quicktime' else 'mp4')
    else:
        raise HTTPException(422, 'Choose a normal photo or MOV/MP4 video')
    object_path = f'{activity_id}/{caller.id}/{uuid4()}.{extension}'
    _media_storage('POST', object_path, caller.token, body, mime, 60)
    return rpc('group_media_publish', {
        'p_activity_id': str(activity_id), 'p_path': object_path,
        'p_kind': kind, 'p_size': len(body),
    }, caller.token)


@app.post('/api/v1/activities/{activity_id}/media', status_code=201)
async def send_group_media(activity_id: UUID, upload: UploadFile = File(...),
                           user: Identity = Depends(authenticated_user)):
    """Legacy multipart upload remains available for existing clients."""
    raw = await upload.read(GROUP_PHOTO_LIMIT + 1)
    await upload.close()
    if not 128 <= len(raw) <= GROUP_PHOTO_LIMIT:
        raise HTTPException(413, 'Media exceeds server safety limit')
    if upload.content_type in ('video/mp4', 'video/quicktime') and len(raw) > GROUP_VIDEO_LIMIT:
        raise HTTPException(413, 'Video exceeds server safety limit')
    return _publish_group_media(activity_id, user, raw, upload.content_type or '')


@app.post('/api/v1/activities/{activity_id}/media/raw', status_code=201)
async def send_group_media_raw(activity_id: UUID, request: HTTPRequest,
                               user: Identity = Depends(authenticated_user)):
    """Modern Expo File uploads a raw native Blob — no fragile FormData required.

    Restrict the content type before streaming and cap the total bytes, even if
    Content-Length is omitted or dishonest. Never log media, JWTs or object paths.
    """
    mime = request.headers.get('content-type', '').split(';', 1)[0].strip().lower()
    if mime not in ('image/jpeg', 'image/png', 'image/webp',
                    'video/mp4', 'video/quicktime'):
        raise HTTPException(422, 'Unsupported media type')
    maximum = GROUP_VIDEO_LIMIT if mime.startswith('video/') else GROUP_PHOTO_LIMIT
    try:
        declared = request.headers.get('content-length')
        if declared is not None and int(declared) > maximum:
            raise HTTPException(413, 'Media exceeds server safety limit')
    except ValueError:
        raise HTTPException(400, 'Invalid upload length') from None
    chunks = []
    size = 0
    async for chunk in request.stream():
        size += len(chunk)
        if size > maximum:
            raise HTTPException(413, 'Media exceeds server safety limit')
        chunks.append(chunk)
    if size < 128:
        raise HTTPException(422, 'Selected file is empty or invalid')
    return _publish_group_media(activity_id, user, b''.join(chunks), mime)


@app.get('/api/v1/activities/{activity_id}/media/{message_id}')
def get_group_media(activity_id: UUID, message_id: UUID,
                    user: Identity = Depends(authenticated_user)):
    item = rpc('group_media_fetch', {
        'p_activity_id': str(activity_id), 'p_message_id': str(message_id),
    }, user.token)
    if not isinstance(item, dict) or item.get('kind') != 'photo':
        raise HTTPException(404, 'Photo unavailable')
    data = _media_storage('GET', item['path'], user.token, seconds=25)
    return Response(content=data, media_type='image/jpeg',
                    headers={'Cache-Control': 'private, no-store',
                             'X-Content-Type-Options': 'nosniff'})


@app.post('/api/v1/activities/{activity_id}/media/{message_id}/video-link')
def get_group_video_link(activity_id: UUID, message_id: UUID,
                         user: Identity = Depends(authenticated_user)):
    item = rpc('group_media_fetch', {
        'p_activity_id': str(activity_id), 'p_message_id': str(message_id),
    }, user.token)
    if not isinstance(item, dict) or item.get('kind') != 'video':
        raise HTTPException(404, 'Video unavailable')
    return _media_storage('SIGN', item['path'], user.token)


@app.post('/api/v1/activities/{activity_id}/media/{message_id}/moderate')
def moderate_group_media(activity_id: UUID, message_id: UUID, action: str,
                         user: Identity = Depends(authenticated_user)):
    if action not in ('approve','remove'):
        raise HTTPException(422, 'Invalid moderation action')
    result = rpc('group_media_moderate', {
        'p_activity_id': str(activity_id), 'p_message_id': str(message_id),
        'p_action': action,
    }, user.token)
    if action == 'remove' and isinstance(result, dict) and result.get('path'):
        try:
            _media_storage('DELETE', result['path'], user.token)
        except HTTPException:
            # Database authorization is revoked immediately, even if remote
            # storage deletion fails. The object remains inaccessible through RLS.
            logger.warning('Private group media cleanup deferred')
    return {'status': result.get('status') if isinstance(result, dict) else 'unavailable'}



@app.get('/api/v1/activities/{activity_id}/messages')
def messages(activity_id: UUID, user: Identity = Depends(authenticated_user)):
    chat = rpc('chat_access', {'p_activity_id': str(activity_id)}, user.token)
    rows = query_data(new_client(user.token).table('messages').select('*').eq('chat_id', chat['chat_id'])
                      .order('sent_at', desc=True).limit(100))
    rows = list(reversed(rows))
    if not rows:
        return rows
    media = rpc('group_media_list', {'p_activity_id': str(activity_id)}, user.token)
    media_by_message = {str(item['message_id']): {
        'kind': item['kind'], 'status': item['status']
    } for item in media if isinstance(item, dict) and
       all(key in item for key in ('message_id', 'kind', 'status'))} if isinstance(media, list) else {}
    # RLS on message_reactions limits visibility to this chat's members.
    # The public response includes only an emoji summary and the caller's
    # own selection; never expose the reacting members' UUIDs.
    reactions = query_data(
        new_client(user.token).table('message_reactions')
        .select('message_id,user_id,emoji')
        .in_('message_id', [str(row['id']) for row in rows]).limit(2000)
    )
    summary = {str(row['id']): {} for row in rows}
    for reaction in reactions:
        message_id = str(reaction.get('message_id', ''))
        if message_id not in summary:
            continue
        emoji = str(reaction.get('emoji', ''))
        if emoji not in ('❤️','😂','👍','🔥','😮','😢'):
            continue
        group = summary[message_id].setdefault(emoji, {'emoji': emoji, 'count': 0, 'mine': False})
        group['count'] += 1
        if str(reaction.get('user_id')) == user.id:
            group['mine'] = True
    return [{**row, 'reactions': list(summary[str(row['id'])].values()),
             **({'media': media_by_message[str(row['id'])]} if str(row['id']) in media_by_message else {})} for row in rows]


@app.post('/api/v1/activities/{activity_id}/messages/reactions', status_code=200)
def toggle_reaction(activity_id: UUID, payload: ReactionInput,
                    user: Identity = Depends(authenticated_user)):
    return rpc('toggle_message_reaction', {
        'p_activity_id': str(activity_id),
        'p_message_id': str(payload.message_id),
        'p_emoji': payload.emoji,
    }, user.token)


@app.post('/api/v1/activities/{activity_id}/messages/reactions/quick-heart', status_code=200)
def ensure_quick_heart(activity_id: UUID, payload: QuickHeartInput,
                       user: Identity = Depends(authenticated_user)):
    """Idempotent quick gesture. Deliberate emoji taps use the original toggle."""
    result = rpc('ensure_message_heart', {
        'p_activity_id': str(activity_id),
        'p_message_id': str(payload.message_id),
    }, user.token)
    if (not isinstance(result, dict) or
        str(result.get('message_id')) != str(payload.message_id) or
        result.get('emoji') != '❤️'):
        raise HTTPException(503, 'Quick heart was not confirmed')
    return {'message_id': str(payload.message_id), 'emoji': '❤️'}


@app.post('/api/v1/activities/{activity_id}/messages', status_code=201)
def send_message(activity_id: UUID, payload: MessageInput, user: Identity = Depends(authenticated_user)):
    # Existing messages continue using the original RPC; a reply uses a
    # dedicated validated RPC that checks chat ownership of the target.
    if payload.reply_to_id is not None:
        return rpc('send_message_reply', {
            'p_activity_id': str(activity_id),
            'p_content': payload.content,
            'p_reply_to_id': str(payload.reply_to_id),
        }, user.token)
    return rpc('send_message', {'p_activity_id': str(activity_id), 'p_content': payload.content}, user.token)



@app.patch('/api/v1/activities/{activity_id}/messages/{message_id}')
def edit_group_message(activity_id: UUID, message_id: UUID, payload: MessageEditInput,
                       user: Identity = Depends(authenticated_user)):
    return rpc('chat_message_edit',{
        'p_activity_id':str(activity_id),'p_message_id':str(message_id),
        'p_content':payload.content,
    },user.token)


@app.delete('/api/v1/activities/{activity_id}/messages/{message_id}')
def delete_group_message(activity_id: UUID, message_id: UUID,
                         user: Identity = Depends(authenticated_user)):
    return rpc('chat_message_delete',{
        'p_activity_id':str(activity_id),'p_message_id':str(message_id),
    },user.token)


@app.get('/api/v1/stations')
def stations(user: Identity = Depends(authenticated_user)):
    return rpc('available_stations', {}, user.token)


@app.put('/api/v1/stations/{station_id}/assignment')
def assign_station(station_id: UUID, payload: StationAssignment, user: Identity = Depends(authenticated_user)):
    return rpc('assign_station', {'p_station_id': str(station_id), 'p_activity_id': str(payload.activity_id)}, user.token)


@app.delete('/api/v1/stations/{station_id}/assignment/{activity_id}')
def unassign_station(station_id: UUID, activity_id: UUID, user: Identity = Depends(authenticated_user)):
    # The database allows the event organizer or the station manager only.
    return rpc('unassign_station', {'p_station_id': str(station_id), 'p_activity_id': str(activity_id)}, user.token)


@app.get('/api/v1/admin/stations')
def admin_stations(response: Response, user: Identity = Depends(authenticated_user)):
    # Contains card UIDs of recent scans: never cache.
    response.headers['Cache-Control'] = 'no-store'
    return rpc('admin_stations', {}, user.token)


@app.put('/api/v1/admin/stations/{station_id}/mode')
def set_station_mode(station_id: UUID, payload: StationModeUpdate, response: Response,
                     user: Identity = Depends(authenticated_user)):
    response.headers['Cache-Control'] = 'no-store'
    return rpc('set_station_mode', {'p_station_id': str(station_id), 'p_mode': payload.mode}, user.token)


@app.post('/api/v1/admin/cards', status_code=201)
def enroll_card(payload: CardEnrollment, response: Response,
                user: Identity = Depends(authenticated_user)):
    response.headers['Cache-Control'] = 'no-store'
    if payload.username is not None:
        return rpc('enroll_card_for_username',
                   {'p_username': payload.username, 'p_card_uid': payload.card_uid}, user.token)
    return rpc('enroll_card', {'p_user_id': str(payload.user_id), 'p_card_uid': payload.card_uid}, user.token)


@app.get('/api/v1/activities/{activity_id}/scan-queue')
def activity_scan_queue(activity_id: UUID, response: Response, user: Identity = Depends(authenticated_user)):
    # Contains card UIDs of unknown cards: never cache. The database allows the organizer only.
    response.headers['Cache-Control'] = 'no-store'
    return rpc('activity_scan_queue', {'p_activity_id': str(activity_id)}, user.token)


@app.post('/api/v1/activities/{activity_id}/scan-queue/{scan_id}/participant', status_code=201)
def add_scanned_participant(activity_id: UUID, scan_id: UUID, user: Identity = Depends(authenticated_user)):
    return rpc('add_scanned_participant',
               {'p_activity_id': str(activity_id), 'p_scan_id': str(scan_id)}, user.token)


@app.post('/api/v1/activities/{activity_id}/scan-queue/{scan_id}/card-link', status_code=201)
def link_scanned_card(activity_id: UUID, scan_id: UUID, payload: ScanCardLink, response: Response,
                      user: Identity = Depends(authenticated_user)):
    response.headers['Cache-Control'] = 'no-store'
    return rpc('link_scanned_card', {'p_activity_id': str(activity_id), 'p_scan_id': str(scan_id),
                                     'p_username': payload.username, 'p_register': payload.register_event}, user.token)


@app.get('/api/v1/me/scan-alerts')
def scan_alerts(response: Response, user: Identity = Depends(authenticated_user)):
    response.headers['Cache-Control'] = 'no-store'
    return rpc('organizer_scan_alerts', {}, user.token)


@app.delete('/api/v1/admin/activities/{activity_id}')
def hide_activity(activity_id: UUID, user: Identity = Depends(authenticated_user)):
    return rpc('hide_activity', {'p_activity_id': str(activity_id)}, user.token)


@app.get('/api/v1/hardware/assignment')
def hardware_assignment(key: str = Depends(device_key)):
    return rpc('hardware_assignment', {'p_device_key': key})


@app.post('/api/v1/hardware/check-in')
def hardware_check_in(payload: HardwareCheckIn, key: str = Depends(device_key)):
    return rpc('hardware_check_in', {'p_activity_id': str(payload.activity_id),
                                   'p_device_key': key, 'p_card_uid': payload.card_uid})


@app.post('/api/v1/hardware/enrollment-scan')
def hardware_enrollment_scan(payload: HardwareEnrollmentScan, key: str = Depends(device_key)):
    return rpc('hardware_enrollment_scan', {'p_device_key': key, 'p_card_uid': payload.card_uid})

# Keep the teammate's Swagger Bearer authorization support, but annotate the
# actual operation security instead of locking public discovery/registration.
# OpenAPI describes auth; FastAPI dependencies and database RLS enforce it.
from fastapi.openapi.utils import get_openapi


def custom_openapi():
    if app.openapi_schema:
        return app.openapi_schema
    schema = get_openapi(
        title=app.title,
        version=app.version,
        description=app.description,
        routes=app.routes,
    )
    schemes = schema.setdefault('components', {}).setdefault('securitySchemes', {})
    schemes['BearerAuth'] = {
        'type': 'http', 'scheme': 'bearer', 'bearerFormat': 'JWT',
    }
    schemes['DeviceKey'] = {
        'type': 'apiKey', 'in': 'header', 'name': 'X-Device-Key',
    }
    public = {
        ('get', '/health'),
        ('get', '/ready'),
        ('get', '/api/v1/activities'),
        ('post', '/api/v1/auth/register'),
        ('post', '/api/v1/auth/login'),
        ('post', '/api/v1/auth/refresh'),
    }
    for path, methods in schema.get('paths', {}).items():
        for method, operation in methods.items():
            if not isinstance(operation, dict):
                continue
            if (method, path) in public:
                operation['security'] = []
            elif path.startswith('/api/v1/hardware/'):
                operation['security'] = [{'DeviceKey': []}]
            elif path.startswith('/api/v1/'):
                operation['security'] = [{'BearerAuth': []}]
    app.openapi_schema = schema
    return schema


app.openapi = custom_openapi
