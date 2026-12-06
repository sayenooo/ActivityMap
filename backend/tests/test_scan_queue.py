"""Organizer scan queue and alert routes. The database rules are covered in
database/tests; here rpc() / the Supabase client are faked.
"""
import pytest
from fastapi.testclient import TestClient
from postgrest.exceptions import APIError

from app import db, main
from app.main import app
from app.schemas import Identity

client = TestClient(app)
USER = '00000000-0000-0000-0000-000000000002'
EVENT = '00000000-0000-0000-0000-000000000001'
SCAN = '00000000-0000-0000-0000-0000000000bb'
QUEUE = f'/api/v1/activities/{EVENT}/scan-queue'
ALERTS = '/api/v1/me/scan-alerts'


@pytest.fixture(autouse=True)
def clean_overrides():
    app.dependency_overrides.clear()
    yield
    app.dependency_overrides.clear()


@pytest.fixture
def organizer():
    app.dependency_overrides[db.authenticated_user] = lambda: Identity(id=USER, token='caller-jwt')


@pytest.fixture
def calls(monkeypatch):
    recorded = []

    def mock_rpc(name, params, jwt=None):
        recorded.append((name, params, jwt))
        return {'ok': True}
    monkeypatch.setattr(main, 'rpc', mock_rpc)
    return recorded


def test_scan_queue_lists_with_caller_jwt_and_no_store(organizer, calls):
    response = client.get(QUEUE)
    assert response.status_code == 200
    assert response.headers['cache-control'] == 'no-store'
    assert calls == [('activity_scan_queue', {'p_activity_id': EVENT}, 'caller-jwt')]


def test_add_participant_calls_rpc(organizer, calls):
    response = client.post(f'{QUEUE}/{SCAN}/participant')
    assert response.status_code == 201
    assert calls == [('add_scanned_participant', {'p_activity_id': EVENT, 'p_scan_id': SCAN}, 'caller-jwt')]


@pytest.mark.parametrize('register', [True, False])
def test_card_link_calls_rpc_and_normalizes_username(organizer, calls, register):
    response = client.post(f'{QUEUE}/{SCAN}/card-link', json={'username': ' @Alice_1 ', 'register': register})
    assert response.status_code == 201
    assert response.headers['cache-control'] == 'no-store'
    assert calls == [('link_scanned_card', {'p_activity_id': EVENT, 'p_scan_id': SCAN,
                                            'p_username': 'alice_1', 'p_register': register}, 'caller-jwt')]


def test_scan_alerts_calls_rpc_and_no_store(organizer, calls):
    response = client.get(ALERTS)
    assert response.status_code == 200
    assert response.headers['cache-control'] == 'no-store'
    assert calls == [('organizer_scan_alerts', {}, 'caller-jwt')]


def test_routes_require_session(calls):
    assert client.get(QUEUE).status_code == 401
    assert client.post(f'{QUEUE}/{SCAN}/participant').status_code == 401
    assert client.post(f'{QUEUE}/{SCAN}/card-link', json={'username': 'alice_1', 'register': True}).status_code == 401
    assert client.get(ALERTS).status_code == 401
    assert calls == []


@pytest.mark.parametrize('method,path,body', [
    ('get', '/api/v1/activities/not-a-uuid/scan-queue', None),
    ('post', f'/api/v1/activities/{EVENT}/scan-queue/not-a-uuid/participant', None),
    ('post', f'/api/v1/activities/{EVENT}/scan-queue/not-a-uuid/card-link',
     {'username': 'alice_1', 'register': True}),
    ('post', f'/api/v1/activities/not-a-uuid/scan-queue/{SCAN}/card-link',
     {'username': 'alice_1', 'register': True}),
])
def test_bad_ids_are_rejected_without_rpc(organizer, calls, method, path, body):
    response = client.request(method, path, json=body)
    assert response.status_code == 422
    assert calls == []


@pytest.mark.parametrize('body', [
    {'username': 'alice_1'},
    {'register': True},
    {},
    {'username': '9bob', 'register': True},
    {'username': 'ab', 'register': False},
    {'username': 'bob smith', 'register': False},
    {'username': '@@alice_1', 'register': True},
    {'username': 'alice_1', 'register': True, 'extra': 1},
])
def test_card_link_rejects_invalid_body_without_rpc(organizer, calls, body):
    assert client.post(f'{QUEUE}/{SCAN}/card-link', json=body).status_code == 422
    assert calls == []


@pytest.mark.parametrize('code,status', [('23505', 409), ('42501', 403), ('P0002', 404)])
def test_sql_errors_map_to_http_status(monkeypatch, organizer, code, status):
    error = APIError({'code': code, 'message': 'private details', 'details': None, 'hint': None})

    class Fake:
        def rpc(self, name, params):
            return self

        def execute(self):
            raise error
    monkeypatch.setattr(db, 'new_client', lambda token=None: Fake())
    response = client.post(f'{QUEUE}/{SCAN}/card-link', json={'username': 'alice_1', 'register': True})
    assert response.status_code == status
    assert 'private details' not in response.text


def test_openapi_secures_new_routes_with_bearer():
    app.openapi_schema = None
    paths = app.openapi()['paths']
    for path, method in [('/api/v1/activities/{activity_id}/scan-queue', 'get'),
                         ('/api/v1/activities/{activity_id}/scan-queue/{scan_id}/participant', 'post'),
                         ('/api/v1/activities/{activity_id}/scan-queue/{scan_id}/card-link', 'post'),
                         ('/api/v1/me/scan-alerts', 'get')]:
        assert paths[path][method]['security'] == [{'BearerAuth': []}]
