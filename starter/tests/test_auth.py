import time
from types import SimpleNamespace

import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric import rsa

from activitymap.config import Settings


def test_missing_invalid_auth_and_demo_users(client):
    assert client.get("/health").status_code == 200
    assert client.get("/me").status_code == 401
    assert client.get("/me", headers={"Authorization": "Bearer arbitrary"}).status_code == 401
    assert client.get("/activities", headers={"Authorization": "Basic demo"}).status_code == 401


def test_demo_cannot_start_in_production():
    with pytest.raises(ValueError, match="Demo authentication"):
        Settings(auth_mode="demo", environment="production").validate()


def test_supabase_requires_config():
    with pytest.raises(ValueError, match="SUPABASE_URL"):
        Settings().validate()


@pytest.fixture
def jwt_environment(app):
    private_key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    public_key = private_key.public_key()
    app.state.settings = Settings(auth_mode="supabase", supabase_url="https://example.supabase.co")
    app.state.jwt_keys = SimpleNamespace(
        get_signing_key_from_jwt=lambda _token: SimpleNamespace(key=public_key)
    )
    claims = {
        "sub": "00000000-0000-4000-8000-000000000050",
        "iss": "https://example.supabase.co/auth/v1",
        "aud": "authenticated",
        "role": "authenticated",
        "iat": int(time.time()) - 10,
        "exp": int(time.time()) + 3600,
    }
    return private_key, claims


def test_valid_supabase_jwt(client, jwt_environment):
    key, claims = jwt_environment
    token = jwt.encode(claims, key, algorithm="RS256")
    response = client.get("/me", headers={"Authorization": f"Bearer {token}"})
    assert response.status_code == 200
    assert response.json()["id"] == claims["sub"]


@pytest.mark.parametrize(
    "changes",
    [
        {"iss": "https://different.supabase.co/auth/v1"},
        {"aud": "anon"},
        {"role": "service_role"},
        {"exp": 1},
        {"sub": "not-a-uuid"},
        {"iat": 9999999999},
    ],
)
def test_invalid_claims(client, jwt_environment, changes):
    key, claims = jwt_environment
    claims.update(changes)
    token = jwt.encode(claims, key, algorithm="RS256")
    assert client.get("/me", headers={"Authorization": f"Bearer {token}"}).status_code == 401


def test_wrong_signature_and_demo_token_rejected_in_supabase_mode(client, jwt_environment):
    _key, claims = jwt_environment
    attacker_key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    token = jwt.encode(claims, attacker_key, algorithm="RS256")
    assert client.get("/me", headers={"Authorization": f"Bearer {token}"}).status_code == 401
    assert client.get("/me", headers={"Authorization": "Bearer demo-organizer"}).status_code == 401
