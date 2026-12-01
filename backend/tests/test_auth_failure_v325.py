"""Offline classification and API contracts; never contact real Auth."""
from types import SimpleNamespace
import httpx
import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient
from app import db, main
from app.auth_failure_v325 import auth_failure_status

client = TestClient(main.app)


class ProviderError(Exception):
    def __init__(self, status):
        self.status = status
        super().__init__('private-provider-detail')


@pytest.mark.parametrize('error,status', [
    (httpx.ReadTimeout('private-provider-detail'), 503),
    (OSError('private-provider-detail'), 503),
    (ProviderError(503), 503),
    (ProviderError(429), 429),
    (ProviderError(400), 401),
    (ValueError('private-provider-detail'), 401),
])
def test_classifier(error, status):
    code, message = auth_failure_status(error, 'Invalid credentials')
    assert code == status
    assert 'private-provider-detail' not in message


@pytest.mark.parametrize('path,body', [
    ('/api/v1/auth/login', {'email': 'test@example.com', 'password': 'example-password'}),
    ('/api/v1/auth/refresh', {'refresh_token': 'x' * 32}),
    ('/api/v1/auth/refresh', {'refresh_token': 'abc123def456'}),
])
@pytest.mark.parametrize('error,status', [
    (httpx.ConnectError('private-provider-detail'), 503),
    (ProviderError(429), 429),
    (ValueError('private-provider-detail'), 401),
    (HTTPException(503, 'Backend database is not configured'), 503),
])
def test_auth_endpoints_preserve_transient_failure(monkeypatch, path, body, error, status):
    def fail(*args, **kwargs):
        raise error
    monkeypatch.setattr(main, 'new_client', lambda: SimpleNamespace(auth=SimpleNamespace(
        sign_in_with_password=fail, refresh_session=fail)))
    response = client.post(path, json=body)
    assert response.status_code == status
    assert 'private-provider-detail' not in response.text
    assert 'access_token' not in response.json()


@pytest.mark.parametrize('error,status', [
    (httpx.ReadTimeout('private-provider-detail'), 503),
    (ProviderError(429), 429),
    (ProviderError(401), 401),
])
def test_bearer_validation_distinguishes_outage(monkeypatch, error, status):
    def fail(*args):
        raise error
    monkeypatch.setattr(db, 'new_client', lambda: SimpleNamespace(auth=SimpleNamespace(get_user=fail)))
    response = client.get('/api/v1/me', headers={'Authorization': 'Bearer test-token'})
    assert response.status_code == status
    assert 'private-provider-detail' not in response.text


def test_empty_bearer_never_calls_provider(monkeypatch):
    def forbidden():
        pytest.fail('empty token reached Auth')
    monkeypatch.setattr(db, 'new_client', forbidden)
    with pytest.raises(HTTPException) as error:
        db.authenticated_user('Bearer   ')
    assert error.value.status_code == 401


@pytest.mark.parametrize('token', ['', '  ', 'abc def', 'abc\n', '\tabc', 'abc\rdef', 'x' * 8193])
def test_malformed_refresh_never_reaches_provider(monkeypatch, token):
    def forbidden():
        pytest.fail('malformed refresh token reached Auth')
    monkeypatch.setattr(main, 'new_client', forbidden)
    assert client.post('/api/v1/auth/refresh', json={'refresh_token': token}).status_code == 422
