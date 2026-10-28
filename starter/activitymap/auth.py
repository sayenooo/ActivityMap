from uuid import UUID

import jwt
from fastapi import HTTPException, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jwt import PyJWKClient
from sqlalchemy.exc import IntegrityError

from activitymap.models import User

bearer = HTTPBearer(auto_error=False)
DEMO_USERS = {
    "demo-organizer": ("00000000-0000-4000-8000-000000000001", "Demo Organizer"),
    "demo-participant": ("00000000-0000-4000-8000-000000000002", "Demo Participant"),
    "demo-other": ("00000000-0000-4000-8000-000000000003", "Demo Other"),
}


def unauthorized():
    return HTTPException(
        status_code=401,
        detail={"code": "invalid_token", "message": "A valid access token is required"},
        headers={"WWW-Authenticate": "Bearer"},
    )


def resolve_identity(request: Request, credentials: HTTPAuthorizationCredentials | None):
    if credentials is None:
        raise unauthorized()
    token = credentials.credentials
    settings = request.app.state.settings
    if settings.auth_mode == "demo":
        if token not in DEMO_USERS:
            raise unauthorized()
        return DEMO_USERS[token]
    try:
        key = request.app.state.jwt_keys.get_signing_key_from_jwt(token)
        claims = jwt.decode(
            token,
            key.key,
            algorithms=["RS256", "ES256"],
            issuer=f"{settings.supabase_url}/auth/v1",
            audience="authenticated",
            options={"require": ["exp", "iat", "sub", "iss", "aud"]},
        )
        user_id = str(UUID(claims["sub"]))
        if claims.get("role") != "authenticated":
            raise unauthorized()
        # Do not expose the email or arbitrary token fields to other API users.
        name = "Member"
        return user_id, name
    except (jwt.InvalidTokenError, ValueError, TypeError, KeyError) as exc:
        raise unauthorized() from exc
    except jwt.PyJWKClientConnectionError as exc:
        raise HTTPException(503, detail={"code": "auth_unavailable"}) from exc
    except jwt.PyJWKClientError as exc:
        raise unauthorized() from exc


def make_jwks_client(supabase_url):
    return PyJWKClient(
        f"{supabase_url}/auth/v1/.well-known/jwks.json", cache_keys=False, lifespan=300, timeout=5
    )


def ensure_user(db, user_id, display_name, now):
    user = db.get(User, user_id)
    if user is None:
        user = User(id=user_id, display_name=display_name, created_at=now)
        db.add(user)
        try:
            db.commit()
        except IntegrityError:
            # Concurrent first authenticated requests may both try to create the same profile.
            db.rollback()
            user = db.get(User, user_id)
            if user is None:
                raise
    return user
