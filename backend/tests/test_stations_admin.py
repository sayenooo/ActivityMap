"""Admin station routes, card association by username and enrollment scans.
The database rules are covered in database/tests; here rpc() is monkeypatched.
"""
import pytest
from fastapi.testclient import TestClient

from app import db, main
from app.main import app
from app.schemas import Identity

client = TestClient(app)
STATION = '00000000-0000-0000-0000-0000000000aa'
USER = '00000000-0000-0000-0000-000000000002'
EVENT = '00000000-0000-0000-0000-000000000001'
KEY = 'a-test-device-key-of-at-least-32-characters'
DEVICE = {'X-Device-Key': KEY}


@pytest.fixture(autouse=True)
def clean_overrides():
    app.dependency_overrides.clear()
    yield
    app.dependency_overrides.clear()


@pytest.fixture
def admin():
    app.dependency_overrides[db.authenticated_user] = lambda: Identity(id=USER, token='caller-jwt')


@pytest.fixture
def calls(monkeypatch):
    """Records every rpc call and returns a canned payload."""
    recorded = []

    def mock_rpc(name, params, jwt=None):
        recorded.append((name, params, jwt))
        return {'ok': True}
    monkeypatch.setattr(main, 'rpc', mock_rpc)
    return recorded


def test_admin_routes_require_session():
    assert client.get('/api/v1/admin/stations').status_code == 401
    assert client.put(f'/api/v1/admin/stations/{STATION}/mode', json={'mode': 'EVENT'}).status_code == 401
    assert client.post('/api/v1/admin/cards', json={'card_uid': '04A1B2C3', 'username': 'alice_1'}).status_code == 401


def test_admin_stations_uses_caller_jwt_and_is_not_cached(admin, calls):
    response = client.get('/api/v1/admin/stations')
    assert response.status_code == 200
    assert response.headers['cache-control'] == 'no-store'
    assert calls == [('admin_stations', {}, 'caller-jwt')]


def test_set_mode_enrollment_calls_rpc(admin, calls):
    response = client.put(f'/api/v1/admin/stations/{STATION}/mode', json={'mode': 'ENROLLMENT'})
    assert response.status_code == 200
    assert calls == [('set_station_mode', {'p_station_id': STATION, 'p_mode': 'ENROLLMENT'}, 'caller-jwt')]


@pytest.mark.parametrize('body', [{'mode': 'FOO'}, {'mode': 'enrollment'}, {}, {'mode': 'EVENT', 'x': 1}])
def test_set_mode_rejects_invalid_body_without_rpc(admin, calls, body):
    assert client.put(f'/api/v1/admin/stations/{STATION}/mode', json=body).status_code == 422
    assert calls == []


def test_set_mode_rejects_bad_station_id(admin, calls):
    assert client.put('/api/v1/admin/stations/not-a-uuid/mode', json={'mode': 'EVENT'}).status_code == 422
    assert calls == []


def test_enroll_by_username_normalizes_and_uses_username_rpc(admin, calls):
    response = client.post('/api/v1/admin/cards', json={'card_uid': '04a1b2c3', 'username': ' Alice_1 '})
    assert response.status_code == 201
    assert response.headers['cache-control'] == 'no-store'
    assert calls == [('enroll_card_for_username',
                      {'p_username': 'alice_1', 'p_card_uid': '04A1B2C3'}, 'caller-jwt')]


def test_enroll_by_username_strips_leading_at(admin, calls):
    response = client.post('/api/v1/admin/cards', json={'card_uid': '04a1b2c3', 'username': ' @Alice_1 '})
    assert response.status_code == 201
    assert calls == [('enroll_card_for_username',
                      {'p_username': 'alice_1', 'p_card_uid': '04A1B2C3'}, 'caller-jwt')]


def test_enroll_rejects_double_at(admin, calls):
    response = client.post('/api/v1/admin/cards', json={'card_uid': '04A1B2C3', 'username': '@@alice_1'})
    assert response.status_code == 422
    assert calls == []


def test_enroll_by_user_id_keeps_existing_rpc(admin, calls):
    response = client.post('/api/v1/admin/cards', json={'card_uid': '04a1b2c3', 'user_id': USER})
    assert response.status_code == 201
    assert calls == [('enroll_card', {'p_user_id': USER, 'p_card_uid': '04A1B2C3'}, 'caller-jwt')]


@pytest.mark.parametrize('body', [
    {'card_uid': '04A1B2C3', 'user_id': USER, 'username': 'alice_1'},
    {'card_uid': '04A1B2C3'},
    {'card_uid': '04A1B2C3', 'username': '9bob'},
    {'card_uid': '04A1B2C3', 'username': 'ab'},
    {'card_uid': '04A1B2C3', 'username': 'a' * 31},
    {'card_uid': '04A1B2C3', 'username': 'bob smith'},
    {'card_uid': '04A1B2C3', 'username': ''},
    {'card_uid': 'ZZ112233', 'username': 'alice_1'},
    {'card_uid': '04A1B2C3', 'username': 'alice_1', 'extra': True},
])
def test_enroll_rejects_invalid_payload_without_rpc(admin, calls, body):
    assert client.post('/api/v1/admin/cards', json=body).status_code == 422
    assert calls == []


def test_unassign_requires_session(calls):
    assert client.delete(f'/api/v1/stations/{STATION}/assignment/{EVENT}').status_code == 401
    assert calls == []


def test_unassign_calls_rpc_with_caller_jwt(admin, calls):
    response = client.delete(f'/api/v1/stations/{STATION}/assignment/{EVENT}')
    assert response.status_code == 200
    assert calls == [('unassign_station', {'p_station_id': STATION, 'p_activity_id': EVENT}, 'caller-jwt')]


@pytest.mark.parametrize('path', [
    f'/api/v1/stations/not-a-uuid/assignment/{EVENT}',
    f'/api/v1/stations/{STATION}/assignment/not-a-uuid',
])
def test_unassign_rejects_bad_ids_without_rpc(admin, calls, path):
    assert client.delete(path).status_code == 422
    assert calls == []


def test_assign_still_calls_rpc_with_caller_jwt(admin, calls):
    response = client.put(f'/api/v1/stations/{STATION}/assignment', json={'activity_id': EVENT})
    assert response.status_code == 200
    assert calls == [('assign_station', {'p_station_id': STATION, 'p_activity_id': EVENT}, 'caller-jwt')]


def test_openapi_secures_unassign_with_bearer():
    app.openapi_schema = None
    schema = app.openapi()
    operation = schema['paths']['/api/v1/stations/{station_id}/assignment/{activity_id}']['delete']
    assert operation['security'] == [{'BearerAuth': []}]


def test_enrollment_scan_requires_device_key(calls):
    response = client.post('/api/v1/hardware/enrollment-scan', json={'card_uid': '04A1B2C3'})
    assert response.status_code == 401
    assert calls == []


def test_enrollment_scan_rejects_short_device_key(calls):
    response = client.post('/api/v1/hardware/enrollment-scan', json={'card_uid': '04A1B2C3'},
                           headers={'X-Device-Key': 'too-short'})
    assert response.status_code == 401
    assert calls == []


def test_enrollment_scan_calls_rpc_with_device_key(monkeypatch):
    recorded = []

    def mock_rpc(name, params, jwt=None):
        recorded.append((name, params, jwt))
        return {'captured': True}
    monkeypatch.setattr(main, 'rpc', mock_rpc)
    response = client.post('/api/v1/hardware/enrollment-scan', json={'card_uid': '04a1b2c3'}, headers=DEVICE)
    assert response.status_code == 200
    assert response.json() == {'captured': True}
    assert recorded == [('hardware_enrollment_scan', {'p_device_key': KEY, 'p_card_uid': '04A1B2C3'}, None)]


def test_enrollment_scan_accepts_no_other_field(calls):
    response = client.post('/api/v1/hardware/enrollment-scan',
                           json={'card_uid': '04A1B2C3', 'activity_id': EVENT}, headers=DEVICE)
    assert response.status_code == 422
    assert calls == []


@pytest.mark.parametrize('reason', ['UNKNOWN_CARD', 'NOT_REGISTERED'])
def test_check_in_refusal_reason_passes_through_with_200(monkeypatch, reason):
    monkeypatch.setattr(main, 'rpc', lambda name, params, jwt=None: {'checked_in': False, 'reason': reason})
    response = client.post('/api/v1/hardware/check-in',
                           json={'activity_id': EVENT, 'card_uid': '04A1B2C3'}, headers=DEVICE)
    assert response.status_code == 200
    assert response.json() == {'checked_in': False, 'reason': reason}


def test_openapi_secures_enrollment_scan_with_device_key():
    app.openapi_schema = None
    schema = app.openapi()
    operation = schema['paths']['/api/v1/hardware/enrollment-scan']['post']
    assert operation['security'] == [{'DeviceKey': []}]
    assert schema['paths']['/api/v1/admin/stations']['get']['security'] == [{'BearerAuth': []}]
