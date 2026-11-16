"""Reply contract: validated targets and existing send path compatibility."""
from app import db, main
from app.main import app
from app.schemas import Identity
from fastapi.testclient import TestClient
from uuid import UUID

client = TestClient(app)
EVENT = "00000000-0000-0000-0000-000000000001"
TARGET = "00000000-0000-0000-0000-000000000099"
USER = "00000000-0000-0000-0000-000000000002"


def test_reply_requires_login():
    app.dependency_overrides.clear()
    try:
        assert client.post(f"/api/v1/activities/{EVENT}/messages",
                           json={"content": "hi", "reply_to_id": TARGET}).status_code == 401
    finally:
        app.dependency_overrides.clear()


def test_reply_forwards_uuid_and_caller_jwt_to_validating_rpc(monkeypatch):
    app.dependency_overrides[db.authenticated_user] = lambda: Identity(id=USER, token="caller-jwt")
    calls = []

    def mock_rpc(name, params, token):
        calls.append((name, params, token))
        return {"id": "message-1", "reply_to_id": TARGET}
    monkeypatch.setattr(main, "rpc", mock_rpc)
    try:
        response = client.post(f"/api/v1/activities/{EVENT}/messages",
                               json={"content": "a reply", "reply_to_id": TARGET})
        assert response.status_code == 201
        assert response.json()["reply_to_id"] == TARGET
        assert calls == [("send_message_reply", {
            "p_activity_id": EVENT, "p_content": "a reply", "p_reply_to_id": TARGET,
        }, "caller-jwt")]
    finally:
        app.dependency_overrides.clear()


def test_legacy_message_keeps_original_rpc(monkeypatch):
    app.dependency_overrides[db.authenticated_user] = lambda: Identity(id=USER, token="caller-jwt")
    calls = []
    def mock_rpc(name, params, token):
        calls.append((name, params, token))
        return {"id": "message-2"}
    monkeypatch.setattr(main, "rpc", mock_rpc)
    try:
        response = client.post(f"/api/v1/activities/{EVENT}/messages", json={"content": "hello"})
        assert response.status_code == 201
        assert calls == [("send_message", {
            "p_activity_id": EVENT, "p_content": "hello",
        }, "caller-jwt")]
    finally:
        app.dependency_overrides.clear()


def test_reply_id_must_be_valid_uuid(monkeypatch):
    app.dependency_overrides[db.authenticated_user] = lambda: Identity(id=USER, token="caller-jwt")
    monkeypatch.setattr(main, "rpc", lambda *args: (_ for _ in ()).throw(AssertionError("must not call")))
    try:
        response = client.post(f"/api/v1/activities/{EVENT}/messages",
                               json={"content": "reply", "reply_to_id": "outside-chat"})
        assert response.status_code == 422
    finally:
        app.dependency_overrides.clear()
