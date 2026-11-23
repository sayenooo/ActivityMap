"""Emoji reactions: authentication, UUID validation and caller JWT routing."""
from app import db, main
from app.main import app
from app.schemas import Identity
from fastapi.testclient import TestClient

client = TestClient(app)
EVENT = '00000000-0000-0000-0000-000000000001'
USER = '00000000-0000-0000-0000-000000000002'
MESSAGE = '00000000-0000-0000-0000-000000000003'


def test_reaction_requires_auth():
    app.dependency_overrides.clear()
    assert client.post(f'/api/v1/activities/{EVENT}/messages/reactions',
                       json={'message_id': MESSAGE, 'emoji': '❤️'}).status_code == 401


def test_reaction_uses_caller_scoped_rpc(monkeypatch):
    app.dependency_overrides[db.authenticated_user] = lambda: Identity(id=USER, token='caller')
    calls = []
    def fake_rpc(name, params, jwt):
        calls.append((name, params, jwt))
        return {'message_id': MESSAGE, 'emoji': '❤️'}
    monkeypatch.setattr(main, 'rpc', fake_rpc)
    try:
        response = client.post(f'/api/v1/activities/{EVENT}/messages/reactions',
                               json={'message_id': MESSAGE, 'emoji': '❤️'})
        assert response.status_code == 200
        assert calls == [('toggle_message_reaction', {
            'p_activity_id': EVENT, 'p_message_id': MESSAGE, 'p_emoji': '❤️',
        }, 'caller')]
        assert response.json()['emoji'] == '❤️'
    finally:
        app.dependency_overrides.clear()


def test_reaction_disallows_invalid_emoji_and_uuid(monkeypatch):
    app.dependency_overrides[db.authenticated_user] = lambda: Identity(id=USER, token='caller')
    monkeypatch.setattr(main, 'rpc', lambda *args: (_ for _ in ()).throw(AssertionError('No RPC')))
    try:
        for body in ({'message_id': MESSAGE, 'emoji': 'evil'},
                     {'message_id': 'not-a-uuid', 'emoji': '❤️'}):
            response = client.post(f'/api/v1/activities/{EVENT}/messages/reactions',
                                   json=body)
            assert response.status_code == 422
    finally:
        app.dependency_overrides.clear()


def test_messages_aggregate_reactions_without_exposing_other_user_ids(monkeypatch):
    from types import SimpleNamespace

    app.dependency_overrides[db.authenticated_user] = lambda: Identity(id=USER, token='caller')
    monkeypatch.setattr(main, 'rpc', lambda name, params, token: {'chat_id': 'chat-1'})

    class FakeQuery:
        def __init__(self, table):
            self.table = table
        def select(self, *_):
            return self
        def eq(self, *_):
            return self
        def order(self, *_, **__):
            return self
        def limit(self, *_):
            return self
        def in_(self, field, values):
            assert field == 'message_id' and values == [MESSAGE]
            return self
        def execute(self):
            if self.table == 'messages':
                return SimpleNamespace(data=[{
                    'id': MESSAGE, 'chat_id': 'chat-1', 'sender_id': USER,
                    'content': 'hello', 'sent_at': '2026-11-17T10:00:00Z',
                }])
            return SimpleNamespace(data=[
                {'message_id': MESSAGE, 'user_id': USER, 'emoji': '❤️'},
                {'message_id': MESSAGE, 'user_id': '00000000-0000-0000-0000-000000000004',
                 'emoji': '❤️'},
            ])

    monkeypatch.setattr(main, 'new_client',
                        lambda jwt: SimpleNamespace(table=lambda name: FakeQuery(name)))
    try:
        response = client.get(f'/api/v1/activities/{EVENT}/messages')
        assert response.status_code == 200
        row = response.json()[0]
        assert row['reactions'] == [{'emoji': '❤️', 'count': 2, 'mine': True}]
        assert '00000000-0000-0000-0000-000000000004' not in response.text
    finally:
        app.dependency_overrides.clear()

def test_quick_heart_requires_auth():
    app.dependency_overrides.clear()
    assert client.post(f'/api/v1/activities/{EVENT}/messages/reactions/quick-heart',
                       json={'message_id': MESSAGE}).status_code == 401


def test_quick_heart_uses_authenticated_idempotent_rpc(monkeypatch):
    app.dependency_overrides[db.authenticated_user] = lambda: Identity(id=USER, token='caller')
    calls = []
    def fake_rpc(name, params, jwt):
        calls.append((name, params, jwt))
        return {'message_id': MESSAGE, 'emoji': '❤️'}
    monkeypatch.setattr(main, 'rpc', fake_rpc)
    try:
        for _ in range(2):
            response = client.post(f'/api/v1/activities/{EVENT}/messages/reactions/quick-heart',
                                   json={'message_id': MESSAGE})
            assert response.status_code == 200
            assert response.json() == {'message_id': MESSAGE, 'emoji': '❤️'}
        assert calls == [('ensure_message_heart', {
            'p_activity_id': EVENT, 'p_message_id': MESSAGE,
        }, 'caller')] * 2
    finally:
        app.dependency_overrides.clear()


def test_quick_heart_requires_uuid_before_database_access(monkeypatch):
    app.dependency_overrides[db.authenticated_user] = lambda: Identity(id=USER, token='caller')
    monkeypatch.setattr(main, 'rpc', lambda *args: (_ for _ in ()).throw(AssertionError('No RPC')))
    try:
        response = client.post(f'/api/v1/activities/{EVENT}/messages/reactions/quick-heart',
                               json={'message_id': 'not-a-uuid'})
        assert response.status_code == 422
    finally:
        app.dependency_overrides.clear()


def test_quick_heart_rejects_bad_rpc_confirmations(monkeypatch):
    app.dependency_overrides[db.authenticated_user] = lambda: Identity(id=USER, token='caller')
    try:
        for value in [None, [], {}, {'message_id': MESSAGE, 'emoji': None},
                      {'message_id': MESSAGE, 'emoji': '👍'},
                      {'message_id': USER, 'emoji': '❤️'}]:
            monkeypatch.setattr(main, 'rpc', lambda *args, value=value: value)
            response = client.post(f'/api/v1/activities/{EVENT}/messages/reactions/quick-heart',
                                   json={'message_id': MESSAGE})
            assert response.status_code == 503
    finally:
        app.dependency_overrides.clear()
