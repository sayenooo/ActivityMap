"""API authorization, validation and database failure contracts.
Database rule/RLS behavior is exercised separately in database/tests.
"""
from types import SimpleNamespace

import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient
from postgrest.exceptions import APIError

from app import db, main
from app.main import app
from app.schemas import ActivityInput, Identity

client = TestClient(app)
EVENT = '00000000-0000-0000-0000-000000000001'
USER = '00000000-0000-0000-0000-000000000002'
KEY = 'a-test-device-key-of-at-least-32-characters'


@pytest.fixture(autouse=True)
def clean_overrides():
    app.dependency_overrides.clear()
    yield
    app.dependency_overrides.clear()


@pytest.mark.parametrize('method,path', [
    ('post', f'/activities/{EVENT}/join'), ('delete', f'/activities/{EVENT}/join'),
    ('get', '/me'), ('get', '/me/activities'), ('get', '/me/chat-notifications'),
    ('get', f'/activities/{EVENT}/members'),
    ('get', f'/activities/{EVENT}/chat-access'),
    ('get', f'/activities/{EVENT}/messages'), ('get', f'/activities/{EVENT}/attendance'),
    ('post', f'/activities/{EVENT}/attendance/{USER}'), ('get', '/stations'),
    ('delete', f'/admin/activities/{EVENT}'),
])
def test_user_routes_require_session(method, path):
    assert getattr(client, method)('/api/v1' + path).status_code == 401


def test_group_member_list_requires_caller_jwt_and_exposes_no_private_fields(monkeypatch):
    app.dependency_overrides[db.authenticated_user] = lambda: Identity(id=USER, token='caller-jwt')
    def mock_rpc(name, params, jwt):
        assert name == 'activity_members'
        assert params == {'p_activity_id': EVENT}
        assert jwt == 'caller-jwt'
        return [
            {'user_id': USER, 'display_name': 'My Name', 'role': 'Organizer',
             'email': 'private@example.com', 'phone': '01012345678',
             'raw_user_meta_data': {'secret': 'do not display'}},
            {'user_id': '00000000-0000-0000-0000-000000000003',
             'display_name': 'Participant Two', 'role': 'Participant'}
        ]
    monkeypatch.setattr(main, 'rpc', mock_rpc)
    response = client.get(f'/api/v1/activities/{EVENT}/members')
    assert response.status_code == 200
    assert response.headers['cache-control'] == 'no-store'
    assert response.json() == [
        {'user_id': USER, 'display_name': 'My Name', 'role': 'Organizer'},
        {'user_id': '00000000-0000-0000-0000-000000000003',
         'display_name': 'Participant Two', 'role': 'Participant'},
    ]
    assert 'private@example.com' not in response.text
    assert 'phone' not in response.text
    assert 'secret' not in response.text


def test_group_member_list_never_falls_back_to_service_key_or_public_user_query(monkeypatch):
    app.dependency_overrides[db.authenticated_user] = lambda: Identity(id=USER, token='caller-jwt')
    def forbidden(*args, **kwargs):
        raise AssertionError('Cannot query auth users directly from API')
    monkeypatch.setattr(main, 'new_client', forbidden)
    monkeypatch.setattr(main, 'rpc', lambda name, params, jwt: [])
    response = client.get(f'/api/v1/activities/{EVENT}/members')
    assert response.status_code == 200
    assert response.json() == []


def test_group_member_list_rejects_unauthorized_chat(monkeypatch):
    app.dependency_overrides[db.authenticated_user] = lambda: Identity(id=USER, token='caller-jwt')
    def deny(name, params, jwt):
        raise HTTPException(403, 'Operation rejected')
    monkeypatch.setattr(main, 'rpc', deny)
    response = client.get(f'/api/v1/activities/{EVENT}/members')
    assert response.status_code == 403
    assert 'member' not in response.text.lower()


def test_group_member_list_fails_closed_on_bad_upstream_shape(monkeypatch):
    app.dependency_overrides[db.authenticated_user] = lambda: Identity(id=USER, token='caller-jwt')
    monkeypatch.setattr(main, 'rpc', lambda *args: {'unexpected': 'private'})
    response = client.get(f'/api/v1/activities/{EVENT}/members')
    assert response.status_code == 503
    assert 'private' not in response.text


def test_chat_notifications_are_metadata_only_and_scoped_by_rls(monkeypatch):
    app.dependency_overrides[db.authenticated_user] = lambda: Identity(id=USER, token='test-jwt')
    calls = []
    class FakeQuery:
        def select(self, value):
            calls.append(('select', value)); return self
        def neq(self, field, value):
            calls.append(('neq', field, value)); return self
        def order(self, field, desc=False):
            calls.append(('order', field, desc)); return self
        def limit(self, value):
            calls.append(('limit', value)); return self
        def execute(self):
            return SimpleNamespace(data=[
                {'id': '00000000-0000-0000-0000-000000000009',
                 'chat': {'activity_id': EVENT}, 'sent_at': '2026-11-16T12:00:00Z',
                 'content': 'secret should not leak'},
                {'id': '00000000-0000-0000-0000-000000000010',
                 'chat': None, 'sent_at': '2026-11-16T12:00:00Z'},
            ])
    def fake_client(token):
        assert token == 'test-jwt'  # Use the caller's JWT, never elevated access.
        return SimpleNamespace(table=lambda table: FakeQuery() if table == 'messages' else None)
    monkeypatch.setattr(main, 'new_client', fake_client)
    response = client.get('/api/v1/me/chat-notifications')
    assert response.status_code == 200
    assert response.json() == [{
        'id': '00000000-0000-0000-0000-000000000009',
        'activity_id': EVENT, 'sent_at': '2026-11-16T12:00:00Z',
    }]
    assert 'secret' not in response.text
    assert calls == [
        ('select', 'id,sent_at,chat:chats!inner(activity_id)'),
        ('neq', 'sender_id', USER),
        ('order', 'sent_at', True),
        ('limit', 500),
    ]


def test_reset_landing_does_not_send_token_back_to_server():
    page = client.get('/auth/reset')
    assert page.status_code == 200
    assert page.headers['cache-control'] == 'no-store'
    assert page.headers['referrer-policy'] == 'no-referrer'
    assert "script-src 'self'" in page.headers['content-security-policy']
    assert "form-action 'none'" in page.headers['content-security-policy']
    assert '<form id="reset-form" hidden>' in page.text
    js = client.get('/auth/password-reset.js')
    assert js.status_code == 200
    assert js.headers['cache-control'] == 'no-store'
    assert 'window.location.hash.slice(1)' in js.text
    assert "params.get('type') === 'recovery'" in js.text
    assert "window.history.replaceState(null, '', window.location.pathname)" in js.text
    assert "credentials: 'omit'" in js.text
    assert 'localStorage' not in js.text
    assert 'sessionStorage' not in js.text


@pytest.mark.parametrize('email', ['not-an-email', ''])
def test_forgot_password_validates_email(email):
    assert client.post('/api/v1/auth/forgot-password', json={'email':email}).status_code == 422


def test_forgot_password_uses_fixed_redirect_and_generic_reply(monkeypatch):
    captured = []
    def send(email, options):
        captured.append((email, options))
    monkeypatch.setattr(main, 'new_client', lambda: SimpleNamespace(
        auth=SimpleNamespace(reset_password_for_email=send)))
    result = client.post('/api/v1/auth/forgot-password', json={'email':'user@example.org'})
    assert result.status_code == 202
    assert result.headers['cache-control'] == 'no-store'
    assert 'account exists' not in result.text.lower() or 'if this email' in result.text.lower()
    assert captured == [('user@example.org', {
        'redirect_to': 'https://activitymap.onrender.com/auth/reset'
    })]


def test_forgot_password_does_not_expose_upstream_issues_or_user_existence(monkeypatch):
    def fail(email, options):
        raise ValueError('unknown user address and secrets')
    monkeypatch.setattr(main, 'new_client', lambda: SimpleNamespace(
        auth=SimpleNamespace(reset_password_for_email=fail)))
    response = client.post('/api/v1/auth/forgot-password', json={'email':'missing@example.org'})
    assert response.status_code == 202
    assert 'unknown user' not in response.text
    assert 'secrets' not in response.text


@pytest.mark.parametrize('password', ['too7', '', 'x'*129])
def test_password_reset_rejects_invalid_password(password):
    response = client.post('/api/v1/auth/reset/complete',
                           json={'access_token':'x'*32,'password':password})
    assert response.status_code == 422


def test_password_reset_requires_credentials():
    response = client.post('/api/v1/auth/reset/complete', json={'password':'new-password-123'})
    assert response.status_code == 422


def test_password_reset_only_forwards_token_to_supabase_auth(monkeypatch):
    requests = []
    class FakeClient:
        def __init__(self, **options):
            assert options['follow_redirects'] is False
        def __enter__(self): return self
        def __exit__(self, *args): return False
        def put(self, url, **options):
            requests.append((url, options))
            return SimpleNamespace(status_code=200)
    monkeypatch.setenv('SUPABASE_URL','https://test-project.supabase.co')
    monkeypatch.setenv('SUPABASE_ANON_KEY','sb_publishable_for_tests')
    monkeypatch.setattr(main.httpx,'Client',FakeClient)
    response = client.post('/api/v1/auth/reset/complete',
                           json={'access_token':'test-recovery-access-token-1234',
                                 'password':'some-very-new-password'})
    assert response.status_code == 200
    assert response.headers['cache-control'] == 'no-store'
    assert requests == [('https://test-project.supabase.co/auth/v1/user', {
        'headers': {'apikey':'sb_publishable_for_tests',
                    'Authorization':'Bearer test-recovery-access-token-1234'},
        'json': {'password':'some-very-new-password'},
    })]
    assert 'recovery-access-token' not in response.text
    assert 'some-very-new-password' not in response.text


@pytest.mark.parametrize('code,expected', [(401,401),(403,401),(429,429),(400,503),(500,503)])
def test_password_reset_never_leaks_upstream_errors(monkeypatch,code,expected):
    class FakeClient:
        def __init__(self, **options): pass
        def __enter__(self): return self
        def __exit__(self,*args): return False
        def put(self, url, **options):
            return SimpleNamespace(status_code=code,text='SECRET_PASSWORD_NEVER_SHOW')
    monkeypatch.setenv('SUPABASE_URL','https://test-project.supabase.co')
    monkeypatch.setenv('SUPABASE_ANON_KEY','sb_publishable_for_tests')
    monkeypatch.setattr(main.httpx,'Client',FakeClient)
    response = client.post('/api/v1/auth/reset/complete',
                           json={'access_token':'test-recovery-access-token-1234',
                                 'password':'some-very-new-password'})
    assert response.status_code == expected
    assert 'SECRET_PASSWORD_NEVER_SHOW' not in response.text


def test_health_is_only_liveness():
    assert client.get('/health').json() == {'status': 'ok'}


def test_email_confirmation_landing_is_public_and_never_claims_verified():
    response = client.get('/auth/confirmed')
    assert response.status_code == 200
    assert response.headers['content-type'].startswith('text/html')
    assert response.headers['cache-control'] == 'no-store'
    assert response.headers['referrer-policy'] == 'no-referrer'
    assert "default-src 'none'" in response.headers['content-security-policy']
    assert 'Return to ActivityMap' in response.text
    assert 'Sign in' in response.text
    assert 'confirmed successfully' not in response.text.lower()
    assert '/auth/confirmed' not in app.openapi()['paths']


def test_readiness_requires_database_not_just_running_process(monkeypatch):
    class FakeQuery:
        def select(self, _):
            return self
        def limit(self, _):
            return self
        def execute(self):
            return SimpleNamespace(data=[])
    monkeypatch.setattr(main, 'new_client', lambda: SimpleNamespace(table=lambda _: FakeQuery()))
    assert client.get('/ready').json() == {'status': 'ready'}


def test_readiness_hides_database_error_details(monkeypatch):
    class BrokenQuery:
        def select(self, _):
            return self
        def limit(self, _):
            return self
        def execute(self):
            raise OSError('connection string contains a private secret')
    monkeypatch.setattr(main, 'new_client', lambda: SimpleNamespace(table=lambda _: BrokenQuery()))
    response = client.get('/ready')
    assert response.status_code == 503
    assert response.json() == {'detail': 'Data unavailable'}
    assert 'private secret' not in response.text


@pytest.mark.parametrize('headers', [{}, {'X-Device-Key': 'short'}])
def test_station_requires_device_key(headers):
    assert client.post('/api/v1/hardware/check-in', headers=headers,
                       json={'activity_id': EVENT, 'card_uid': 'AB12CD34'}).status_code == 401


@pytest.mark.parametrize('uid', ['QR-DEMO', '123', 'GG12CD34', 'AB:12:CD:34'])
def test_station_only_accepts_card_uids(uid):
    assert client.post('/api/v1/hardware/check-in', headers={'X-Device-Key': KEY},
                       json={'activity_id': EVENT, 'card_uid': uid}).status_code == 422


def test_deferred_qr_method_is_not_accepted():
    assert client.post('/api/v1/hardware/check-in', headers={'X-Device-Key': KEY},
                       json={'activity_id': EVENT, 'card_uid': 'AB12CD34', 'method': 'QR'}).status_code == 422


def fake_rpc(monkeypatch, *, data=None, error=None):
    calls = []
    class Fake:
        def rpc(self, name, params):
            calls.append((name, params))
            return self
        def execute(self):
            if error:
                raise error
            return SimpleNamespace(data=data)
    monkeypatch.setattr(db, 'new_client', lambda token=None: Fake())
    return calls


def test_normalized_uid_and_assignment_are_forwarded(monkeypatch):
    calls = fake_rpc(monkeypatch, data={'checked_in': True, 'duplicate': False})
    response = client.post('/api/v1/hardware/check-in', headers={'X-Device-Key': KEY},
                           json={'activity_id': EVENT, 'card_uid': 'ab12cd34'})
    assert response.status_code == 200
    assert calls == [('hardware_check_in', {'p_activity_id': EVENT, 'p_device_key': KEY, 'p_card_uid': 'AB12CD34'})]


@pytest.mark.parametrize('error,status', [
    (OSError('network failed with private details'), 503),
    (APIError({'code': '42501', 'message': 'private details', 'details': None, 'hint': None}), 403),
    (APIError({'code': 'P0001', 'message': 'private details', 'details': None, 'hint': None}), 409),
])
def test_backend_failure_never_reports_success_or_private_details(monkeypatch, error, status):
    fake_rpc(monkeypatch, error=error)
    response = client.post('/api/v1/hardware/check-in', headers={'X-Device-Key': KEY},
                           json={'activity_id': EVENT, 'card_uid': 'AB12CD34'})
    assert response.status_code == status
    assert 'checked_in' not in response.json()
    assert 'private details' not in response.text


def test_leave_uses_history_preserving_rpc(monkeypatch):
    app.dependency_overrides[db.authenticated_user] = lambda: Identity(id=USER, token='test')
    calls = fake_rpc(monkeypatch, data={'left': True})
    assert client.delete(f'/api/v1/activities/{EVENT}/join').json() == {'left': True}
    assert calls == [('leave_activity', {'p_activity_id': EVENT})]


@pytest.mark.parametrize('fields', [
    {'start_at':'2026-10-15T10:00:00'},
    {'end_at':'2026-10-15T08:00:00Z'},
    {'attendance_enabled':True},
    {'attendance_enabled':True, 'check_in_opens_at':'2026-10-15T09:00:00Z'},
    {'attendance_enabled':True, 'check_in_opens_at':'2026-10-15T09:00:00Z', 'check_in_closes_at':'2026-10-15T09:00:00Z'},
    {'attendance_enabled':True, 'check_in_opens_at':'2026-10-15T09:30:00Z', 'check_in_closes_at':'2026-10-15T09:00:00Z'},
    {'check_in_opens_at':'2026-10-15T08:45:00Z', 'check_in_closes_at':'2026-10-15T09:30:00Z'},
])
def test_invalid_event_times_are_rejected(fields):
    with pytest.raises(ValueError):
        ActivityInput.model_validate(dict(title='Workshop',category='Campus',latitude=37,longitude=127,
            location_name='Campus',start_at='2026-10-15T09:00:00Z',end_at='2026-10-15T11:00:00Z') | fields)


def test_username_login_resolves_email_privately_then_checks_password(monkeypatch):
    monkeypatch.setenv('USERNAME_LOOKUP_SECRET', 's' * 64)
    seen = []
    class Query:
        def execute(self): return SimpleNamespace(data='member@example.com')
    def mock_client():
        return SimpleNamespace(
            rpc=lambda name, params: (seen.append(('lookup', name, params)) or Query()),
            auth=SimpleNamespace(sign_in_with_password=lambda credentials: (
                seen.append(('login', credentials)) or SimpleNamespace(
                    user=SimpleNamespace(email='member@example.com'),
                    session=SimpleNamespace(access_token='private',refresh_token='rotated',
                                            expires_in=3600)))))
    monkeypatch.setattr(main, 'new_client', mock_client)
    for identifier in ('@Student_ABC', 'student_abc'):
        response = client.post('/api/v1/auth/login',
                               json={'identifier':identifier,'password':'correct-pass'})
        assert response.status_code == 200
        assert response.json()['email'] == 'member@example.com'
        assert seen[-2][1:] == ('login_email_for_username',
                                {'p_username':'student_abc','p_secret':'s'*64})
        assert seen[-1] == ('login', {'email':'member@example.com','password':'correct-pass'})
        assert 's'*64 not in response.text
        assert response.headers['cache-control'] == 'no-store'


def test_unknown_username_does_not_reveal_email_or_call_password_verification(monkeypatch):
    monkeypatch.setenv('USERNAME_LOOKUP_SECRET', 's'*64)
    class Unknown:
        def execute(self): return SimpleNamespace(data=None)
    monkeypatch.setattr(main,'new_client',lambda:SimpleNamespace(
        rpc=lambda *args:Unknown(),
        auth=SimpleNamespace(sign_in_with_password=lambda *args: (_ for _ in ()).throw(
            AssertionError('Must not authenticate unknown handle')))))
    response=client.post('/api/v1/auth/login',
                         json={'identifier':'missing_user','password':'wrong'})
    assert response.status_code==401
    assert response.json()['detail']=='Invalid credentials'


def test_username_login_requires_server_secret_and_fails_closed(monkeypatch):
    monkeypatch.delenv('USERNAME_LOOKUP_SECRET',raising=False)
    response=client.post('/api/v1/auth/login',
                         json={'identifier':'student_abc','password':'password123'})
    assert response.status_code==503
    assert 'email' not in response.text.lower()


@pytest.mark.parametrize('name', ['a','invalid handle','x'*31,'3bad','@'])
def test_handle_validation_rejects_bad_usernames(name):
    response=client.put('/api/v1/me/username',json={'username':name})
    assert response.status_code==401 or response.status_code==422
    registration=client.post('/api/v1/auth/register',
        json={'email':'test@example.com','password':'strongpass123',
              'display_name':'Example', 'username':name})
    assert registration.status_code==422


def test_claim_username_requires_signed_in_user_and_uses_auth_uid(monkeypatch):
    app.dependency_overrides[db.authenticated_user] = lambda: Identity(id=USER, token='my-jwt')
    seen=[]
    def checked_rpc(name, params, token):
        seen.append((name,params,token))
        return params['p_username']
    monkeypatch.setattr(main,'rpc',checked_rpc)
    response=client.put('/api/v1/me/username',json={'username':'@My_New_Username'})
    assert response.status_code==200
    assert response.json()=={'username':'my_new_username'}
    assert seen==[('claim_username',{'p_username':'my_new_username'},'my-jwt')]
    assert response.headers['cache-control']=='no-store'


def test_email_login_with_new_identifier_keeps_original_password_flow(monkeypatch):
    captured=[]
    monkeypatch.setattr(main,'new_client', lambda: SimpleNamespace(
        auth=SimpleNamespace(sign_in_with_password=lambda creds:(
            captured.append(creds) or SimpleNamespace(session=SimpleNamespace(
                access_token='a',refresh_token='b',expires_in=3600))))))
    response=client.post('/api/v1/auth/login',json={
        'identifier':'member@gmail.com','password':'password123'})
    assert response.status_code==200
    assert response.json()['email']=='member@gmail.com'
    assert captured==[{'email':'member@gmail.com','password':'password123'}]


def test_login_and_refresh_return_rotating_tokens(monkeypatch):
    session = SimpleNamespace(access_token='access-token', refresh_token='refresh-token-rotation-1',
                              expires_in=3600)
    auth = SimpleNamespace(sign_in_with_password=lambda credentials: SimpleNamespace(session=session),
                           refresh_session=lambda token: SimpleNamespace(session=SimpleNamespace(
                               access_token='access-token-2', refresh_token='refresh-token-rotation-2',
                               expires_in=3600)) if token == 'refresh-token-rotation-1' else None)
    monkeypatch.setattr(main, 'new_client', lambda: SimpleNamespace(auth=auth))
    signed_in = client.post('/api/v1/auth/login', json={'email': 'student@example.com', 'password': 'password123'})
    assert signed_in.status_code == 200
    assert signed_in.json()['refresh_token'] == 'refresh-token-rotation-1'
    assert signed_in.json()['expires_in'] == 3600
    assert signed_in.headers['cache-control'] == 'no-store'
    assert signed_in.headers['pragma'] == 'no-cache'
    refreshed = client.post('/api/v1/auth/refresh', json={'refresh_token': signed_in.json()['refresh_token']})
    assert refreshed.status_code == 200
    assert refreshed.json()['access_token'] == 'access-token-2'
    assert refreshed.json()['refresh_token'] == 'refresh-token-rotation-2'
    assert refreshed.headers['cache-control'] == 'no-store'
    assert refreshed.headers['pragma'] == 'no-cache'


def test_refresh_rejects_invalid_tokens_without_leaking_secret(monkeypatch):
    def reject(_):
        raise ValueError('invalid token private-sensitive-value')
    monkeypatch.setattr(main, 'new_client', lambda: SimpleNamespace(
        auth=SimpleNamespace(refresh_session=reject)))
    assert client.post('/api/v1/auth/refresh', json={'refresh_token': 'short'}).status_code == 422
    response = client.post('/api/v1/auth/refresh', json={'refresh_token': 'a' * 32})
    assert response.status_code == 401
    assert 'private-sensitive-value' not in response.text


def test_me_returns_only_verified_callers_identity_and_public_nickname(monkeypatch):
    monkeypatch.setattr(main, 'rpc', lambda name, params, token: 'alice_17')
    app.dependency_overrides[db.authenticated_user] = lambda: Identity(
        id=USER, token='test', display_name='Alice')
    response = client.get('/api/v1/me')
    assert response.status_code == 200
    assert response.json() == {'id': USER, 'display_name': 'Alice', 'username': 'alice_17'}
    assert 'token' not in response.json()

def test_me_without_nickname_still_works_for_existing_users(monkeypatch):
    monkeypatch.setattr(main, 'rpc', lambda name, params, token: None)
    app.dependency_overrides[db.authenticated_user] = lambda: Identity(id=USER, token='test')
    response = client.get('/api/v1/me')
    assert response.json() == {'id': USER, 'display_name': None, 'username': None}


def test_verified_user_metadata_is_cosmetic_not_authorization(monkeypatch):
    user = SimpleNamespace(id=USER, user_metadata={'display_name': '  Example Name  ',
        'role': 'admin'})
    monkeypatch.setattr(db, 'new_client', lambda: SimpleNamespace(
        auth=SimpleNamespace(get_user=lambda token: SimpleNamespace(user=user))))
    identity = db.authenticated_user('Bearer sample-token')
    assert identity.id == USER
    assert identity.display_name == 'Example Name'
    assert not hasattr(identity, 'role')


@pytest.mark.parametrize('nickname,status', [
    ('', 422), (' ' * 10, 422), ('x' * 81, 422),
    ('Alice\nAdmin', 422), ('Name\tTab', 422),
])
def test_profile_rejects_invalid_nicknames(nickname, status):
    app.dependency_overrides[db.authenticated_user] = lambda: Identity(id=USER, token='test')
    response = client.put('/api/v1/me', json={'display_name': nickname})
    assert response.status_code == status


def test_profile_update_requires_sign_in():
    assert client.put('/api/v1/me', json={'display_name': 'Alice'}).status_code == 401


def test_profile_update_uses_callers_jwt_and_never_service_role(monkeypatch):
    requests = []

    class FakeClient:
        def __init__(self, **options):
            assert options.get('follow_redirects') is False
        def __enter__(self): return self
        def __exit__(self, *_): return None
        def put(self, url, **kwargs):
            requests.append((url, kwargs))
            return SimpleNamespace(status_code=200)

    monkeypatch.setenv('SUPABASE_URL', 'https://activitymap-test.supabase.co')
    monkeypatch.setenv('SUPABASE_ANON_KEY', 'public-publishable-key')
    monkeypatch.setattr(main.httpx, 'Client', FakeClient)
    app.dependency_overrides[db.authenticated_user] = lambda: Identity(id=USER, token='jwt-for-caller')
    response = client.put('/api/v1/me', json={'display_name': '  New Nickname  '})
    assert response.status_code == 200
    assert response.json() == {'id': USER, 'display_name': 'New Nickname'}
    assert response.headers['cache-control'] == 'no-store'
    assert requests == [('https://activitymap-test.supabase.co/auth/v1/user', {
        'headers': {'apikey': 'public-publishable-key', 'Authorization': 'Bearer jwt-for-caller'},
        'json': {'data': {'display_name': 'New Nickname'}},
    })]


@pytest.mark.parametrize('status,expected', [(401,401),(403,401),(429,429),(400,503),(500,503)])
def test_profile_update_handles_supabase_failure_without_leaking_details(monkeypatch, status, expected):
    class FakeClient:
        def __init__(self, **options): pass
        def __enter__(self): return self
        def __exit__(self, *_): return None
        def put(self, url, **kwargs):
            return SimpleNamespace(status_code=status, text='sensitive auth internals')
    monkeypatch.setenv('SUPABASE_URL','https://activitymap-test.supabase.co')
    monkeypatch.setenv('SUPABASE_ANON_KEY','public-publishable-key')
    monkeypatch.setattr(main.httpx, 'Client', FakeClient)
    app.dependency_overrides[db.authenticated_user] = lambda: Identity(id=USER, token='jwt-for-caller')
    response = client.put('/api/v1/me', json={'display_name': 'Alice'})
    assert response.status_code == expected
    assert 'sensitive auth internals' not in response.text


def test_two_day_checkin_window_outlasting_a_one_hour_event_is_accepted():
    event = ActivityInput.model_validate({
        'title': 'Workshop', 'category': 'Campus', 'latitude': 37, 'longitude': 127,
        'location_name': 'Campus', 'start_at': '2026-10-15T09:00:00Z',
        'end_at': '2026-10-15T10:00:00Z', 'attendance_enabled': True,
        'check_in_opens_at': '2026-10-14T09:00:00Z',
        'check_in_closes_at': '2026-10-16T09:00:00Z',
    })
    assert event.check_in_closes_at > event.end_at
    assert (event.check_in_closes_at - event.check_in_opens_at).days == 2


BASE_EVENT = {'title': 'Workshop', 'category': 'Campus', 'latitude': 37, 'longitude': 127,
              'location_name': 'Campus', 'start_at': '2026-10-15T09:00:00Z', 'end_at': '2026-10-15T11:00:00Z'}


def test_test_mode_with_attendance_and_no_window_is_valid():
    event = ActivityInput.model_validate(BASE_EVENT | {'attendance_enabled': True, 'check_in_mode': 'TEST'})
    assert event.check_in_mode == 'TEST'
    assert event.check_in_opens_at is None and event.check_in_closes_at is None
    assert event.model_dump(mode='json')['check_in_mode'] == 'TEST'


@pytest.mark.parametrize('fields,message', [
    ({'attendance_enabled': True, 'check_in_mode': 'TEST',
      'check_in_opens_at': '2026-10-15T08:45:00Z', 'check_in_closes_at': '2026-10-15T09:30:00Z'},
     'Test mode takes no check-in window'),
    ({'attendance_enabled': True, 'check_in_mode': 'TEST', 'check_in_opens_at': '2026-10-15T08:45:00Z'},
     'Test mode takes no check-in window'),
    ({'check_in_mode': 'TEST'}, 'Enable attendance for test mode'),
    ({'attendance_enabled': False, 'check_in_mode': 'TEST'}, 'Enable attendance for test mode'),
])
def test_test_mode_rules_are_enforced(fields, message):
    with pytest.raises(ValueError, match=message):
        ActivityInput.model_validate(BASE_EVENT | fields)


def test_unknown_check_in_mode_is_rejected():
    with pytest.raises(ValueError):
        ActivityInput.model_validate(BASE_EVENT | {'attendance_enabled': True, 'check_in_mode': 'test',
            'check_in_opens_at': '2026-10-15T08:45:00Z', 'check_in_closes_at': '2026-10-15T09:30:00Z'})


def test_absent_check_in_mode_is_none_and_standard_rules_are_unchanged():
    event = ActivityInput.model_validate(BASE_EVENT | {'attendance_enabled': True,
        'check_in_opens_at': '2026-10-15T08:45:00Z', 'check_in_closes_at': '2026-10-15T09:30:00Z'})
    assert event.check_in_mode is None
    # Sent as null: save_activity then keeps the stored mode.
    assert event.model_dump(mode='json')['check_in_mode'] is None
    for mode in (None, 'STANDARD'):
        with pytest.raises(ValueError, match='Set a check-in window'):
            ActivityInput.model_validate(BASE_EVENT | {'attendance_enabled': True, 'check_in_mode': mode})
        with pytest.raises(ValueError, match='Enable attendance before'):
            ActivityInput.model_validate(BASE_EVENT | {'check_in_mode': mode,
                'check_in_opens_at': '2026-10-15T08:45:00Z', 'check_in_closes_at': '2026-10-15T09:30:00Z'})


def test_http_rejects_test_mode_with_window_with_422(monkeypatch):
    app.dependency_overrides[db.authenticated_user] = lambda: Identity(id=USER, token='test')
    calls = fake_rpc(monkeypatch, data={})
    response = client.post('/api/v1/activities', json=BASE_EVENT | {'attendance_enabled': True, 'check_in_mode': 'TEST',
        'check_in_opens_at': '2026-10-15T08:45:00Z', 'check_in_closes_at': '2026-10-15T09:30:00Z'})
    assert response.status_code == 422
    assert calls == []


def test_openapi_scopes_public_user_and_station_auth():
    """Swagger Auth controls must reflect actual route permissions."""
    response = client.get('/openapi.json')
    assert response.status_code == 200
    schema = response.json()
    schemes = schema['components']['securitySchemes']
    assert schemes['BearerAuth'] == {'type': 'http', 'scheme': 'bearer', 'bearerFormat': 'JWT'}
    assert schemes['DeviceKey'] == {'type': 'apiKey', 'in': 'header', 'name': 'X-Device-Key'}
    routes = schema['paths']
    for path, method in (
        ('/health', 'get'),
        ('/ready', 'get'),
        ('/api/v1/activities', 'get'),
        ('/api/v1/auth/register', 'post'),
        ('/api/v1/auth/login', 'post'),
        ('/api/v1/auth/refresh', 'post'),
    ):
        assert routes[path][method]['security'] == []
    assert routes['/api/v1/activities']['post']['security'] == [{'BearerAuth': []}]
    assert routes['/api/v1/activities/{activity_id}/join']['post']['security'] == [{'BearerAuth': []}]
    assert routes['/api/v1/hardware/assignment']['get']['security'] == [{'DeviceKey': []}]
    assert routes['/api/v1/hardware/check-in']['post']['security'] == [{'DeviceKey': []}]


def test_root_describes_service_without_secrets():
    response = client.get('/')
    assert response.status_code == 200
    assert response.json() == {
        'service': 'ActivityMap API',
        'version': '0.2.0',
        'docs': '/docs',
        'health': '/health',
        'readiness': '/ready',
    }


def test_startup_reports_successful_db_check_without_secrets(monkeypatch):
    checks, logs = [], []
    monkeypatch.setattr(main, 'check_supabase_readiness', lambda: checks.append('called'))
    monkeypatch.setattr(main.logger, 'info', lambda message: logs.append(message))
    with TestClient(app) as live_client:
        assert live_client.get('/health').status_code == 200
    assert checks == ['called']
    assert logs == ['Supabase startup readiness: passed']


def test_startup_failure_does_not_block_liveness_or_leak_details(monkeypatch):
    logs = []
    def fail():
        raise RuntimeError('sensitive database hostname and credentials')
    monkeypatch.setattr(main, 'check_supabase_readiness', fail)
    monkeypatch.setattr(main.logger, 'warning', lambda message: logs.append(message))
    with TestClient(app) as live_client:
        assert live_client.get('/health').status_code == 200
    assert logs == ['Supabase startup readiness: unavailable; verify /ready']


def test_chat_notifications_v117_fallback_is_read_only_and_rls_scoped(monkeypatch):
    """Broken PostgREST embedding must not require an admin key or leak bodies."""
    app.dependency_overrides[db.authenticated_user] = lambda: Identity(id=USER, token='caller-jwt')
    other_chat = '00000000-0000-0000-0000-000000000007'
    visible_chat = '00000000-0000-0000-0000-000000000008'
    calls = []
    class Query:
        def __init__(self, table):
            self.table = table
            self.fields = None
        def select(self, fields):
            self.fields = fields
            calls.append((self.table, 'select', fields))
            return self
        def neq(self, field, value):
            calls.append((self.table, 'neq', field, value))
            return self
        def order(self, field, desc=False):
            calls.append((self.table, 'order', field, desc))
            return self
        def limit(self, value):
            calls.append((self.table, 'limit', value))
            return self
        def in_(self, field, values):
            calls.append((self.table, 'in_', field, values))
            return self
        def execute(self):
            if self.table == 'messages' and '!inner' in self.fields:
                raise RuntimeError('private database relationship diagnostics')
            if self.table == 'messages':
                return SimpleNamespace(data=[
                    {'id': '00000000-0000-0000-0000-000000000009',
                     'chat_id': visible_chat, 'sent_at': '2026-11-19T03:00:00Z',
                     'content': 'never expose message body'},
                    {'id': '00000000-0000-0000-0000-000000000010',
                     'chat_id': other_chat, 'sent_at': '2026-11-19T02:00:00Z'},
                ])
            # Fake chats table already filtered by the caller's RLS.
            return SimpleNamespace(data=[{'id': visible_chat, 'activity_id': EVENT}])
    def scoped_client(jwt):
        assert jwt == 'caller-jwt'
        return SimpleNamespace(table=lambda name: Query(name))
    monkeypatch.setattr(main, 'new_client', scoped_client)
    response = client.get('/api/v1/me/chat-notifications')
    assert response.status_code == 200
    assert response.headers['cache-control'] == 'no-store'
    assert response.json() == [{
        'id': '00000000-0000-0000-0000-000000000009',
        'activity_id': EVENT, 'sent_at': '2026-11-19T03:00:00Z',
    }]
    assert 'never expose' not in response.text
    assert 'private database' not in response.text
    assert ('messages', 'select', 'id,sent_at,chat_id') in calls
    assert ('chats', 'select', 'id,activity_id') in calls
    assert ('chats', 'in_', 'id', [other_chat, visible_chat]) in calls
    assert ('chats', 'limit', 80) in calls


def test_chat_notifications_v117_no_visible_chats_does_not_expose_other_accounts(monkeypatch):
    app.dependency_overrides[db.authenticated_user] = lambda: Identity(id=USER, token='caller-jwt')
    seen = []
    class Query:
        def __init__(self, table):
            self.table = table
        def select(self, fields):
            self.fields = fields
            return self
        def neq(self, *_):
            return self
        def order(self, *_, **__):
            return self
        def limit(self, *_):
            return self
        def in_(self, *args):
            seen.append(args)
            return self
        def execute(self):
            if self.table == 'messages' and '!inner' in self.fields:
                raise RuntimeError('private join error')
            if self.table == 'messages':
                return SimpleNamespace(data=[{
                    'id': '00000000-0000-0000-0000-000000000009',
                    'chat_id': '00000000-0000-0000-0000-000000000008',
                    'sent_at': '2026-11-19T03:00:00Z'}])
            return SimpleNamespace(data=[])  # No authorized chat under RLS
    monkeypatch.setattr(main, 'new_client',
                        lambda jwt: SimpleNamespace(table=lambda table: Query(table))
                        if jwt == 'caller-jwt' else None)
    response = client.get('/api/v1/me/chat-notifications')
    assert response.status_code == 200
    assert response.json() == []
    assert len(seen) == 1


def test_chat_notifications_v117_refuses_to_invent_success_if_metadata_unavailable(monkeypatch):
    app.dependency_overrides[db.authenticated_user] = lambda: Identity(id=USER, token='caller-jwt')
    class Query:
        def select(self, *_):
            return self
        def neq(self, *_):
            return self
        def order(self, *_, **__):
            return self
        def limit(self, *_):
            return self
        def execute(self):
            raise RuntimeError('secret upstream failure, no rows verified')
    monkeypatch.setattr(main, 'new_client',
                        lambda jwt: SimpleNamespace(table=lambda _: Query())
                        if jwt == 'caller-jwt' else None)
    response = client.get('/api/v1/me/chat-notifications')
    assert response.status_code == 503
    assert 'secret' not in response.text


def test_chat_notifications_v117_refuses_to_invent_success_if_chat_lookup_unavailable(monkeypatch):
    app.dependency_overrides[db.authenticated_user] = lambda: Identity(id=USER, token='caller-jwt')
    class Query:
        def __init__(self, table):
            self.table = table
        def select(self, fields):
            self.fields = fields
            return self
        def neq(self, *_):
            return self
        def order(self, *_, **__):
            return self
        def limit(self, *_):
            return self
        def in_(self, *_):
            return self
        def execute(self):
            if self.table == 'messages' and '!inner' in self.fields:
                raise RuntimeError('embedding failed')
            if self.table == 'messages':
                return SimpleNamespace(data=[{
                    'id': '00000000-0000-0000-0000-000000000009',
                    'chat_id': '00000000-0000-0000-0000-000000000008',
                    'sent_at': '2026-11-19T03:00:00Z'}])
            raise RuntimeError('private chat table temporarily unavailable')
    monkeypatch.setattr(main, 'new_client',
                        lambda jwt: SimpleNamespace(table=lambda table: Query(table))
                        if jwt == 'caller-jwt' else None)
    response = client.get('/api/v1/me/chat-notifications')
    assert response.status_code == 503
    assert 'private chat table' not in response.text
