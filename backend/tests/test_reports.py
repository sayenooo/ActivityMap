"""Social 8.0 report validation, private response and authenticated RPC contract."""
from fastapi.testclient import TestClient
from pydantic import ValidationError
from app import db, main
from app.main import app
from app.schemas import Identity, MemberReport
import pytest

client = TestClient(app)
USER = '00000000-0000-0000-0000-000000000002'
PEER = '00000000-0000-0000-0000-000000000003'
EVENT = '00000000-0000-0000-0000-000000000001'


@pytest.fixture(autouse=True)
def clean_overrides():
    app.dependency_overrides.clear()
    yield
    app.dependency_overrides.clear()


def sign_in():
    app.dependency_overrides[db.authenticated_user] = lambda: Identity(id=USER, token='signed-jwt')


def test_anonymous_member_report_requires_authentication():
    response = client.post('/api/v1/me/reports', json={
        'target_id': PEER, 'activity_id': EVENT, 'reason': 'spam'})
    assert response.status_code == 401


def test_report_server_sends_only_whitelisted_scoped_fields(monkeypatch):
    sign_in()
    calls = []
    def fake_rpc(name, params, token):
        calls.append((name, params, token))
        return {'status': 'submitted', 'reporter_email': 'private@example.com', 'id': 'secret'}
    monkeypatch.setattr(main, 'rpc', fake_rpc)
    response = client.post('/api/v1/me/reports', json={
        'target_id': PEER, 'activity_id': EVENT,
        'reason': 'harassment', 'details': '  Repeated insulting messages  '})
    assert response.status_code == 201
    assert response.headers['cache-control'] == 'no-store'
    assert response.json() == {'status': 'submitted'}
    assert 'private@example.com' not in response.text
    assert calls == [('member_report_submit', {
        'p_reported': PEER, 'p_activity_id': EVENT, 'p_reason': 'harassment',
        'p_details': 'Repeated insulting messages',
    }, 'signed-jwt')]


def test_self_report_is_rejected_before_database(monkeypatch):
    sign_in()
    monkeypatch.setattr(main, 'rpc', lambda *args: (_ for _ in ()).throw(
        AssertionError('must never call RPC for self-report')))
    response = client.post('/api/v1/me/reports', json={
        'target_id': USER, 'activity_id': EVENT, 'reason': 'spam'})
    assert response.status_code == 422


def test_invalid_categories_control_characters_and_extra_fields_rejected():
    for values in [
        {'reason': 'something-else'},
        {'reason': 'spam', 'details': 'x' * 501},
        {'reason': 'spam', 'details': 'hi' + chr(0) + 'there'},
        {'reason': 'spam', 'reporter_id': USER},
        {'reason': 'spam', 'activity_id': None},
    ]:
        payload = {'target_id': PEER, 'activity_id': EVENT, **values}
        with pytest.raises(ValidationError):
            MemberReport(**payload)


def test_unexpected_rpc_response_does_not_claim_report_was_saved(monkeypatch):
    sign_in()
    monkeypatch.setattr(main, 'rpc', lambda *args: {'status': 'unknown', 'id': 'not-public'})
    response = client.post('/api/v1/me/reports', json={
        'target_id': PEER, 'activity_id': EVENT, 'reason': 'unsafe'})
    assert response.status_code == 503
    assert 'id' not in response.json()
