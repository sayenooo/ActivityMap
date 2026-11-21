"""Social 7.0: blocked users are caller-owned and all writes use JWT-scoped RPCs."""
from fastapi.testclient import TestClient
from pydantic import ValidationError
from app import db, main
from app.main import app
from app.schemas import BlockAction, Identity
import pytest

client=TestClient(app)
USER='00000000-0000-0000-0000-000000000002'
PEER='00000000-0000-0000-0000-000000000003'
EVENT='00000000-0000-0000-0000-000000000001'


@pytest.fixture(autouse=True)
def clean_overrides():
    app.dependency_overrides.clear()
    yield
    app.dependency_overrides.clear()


def signed_in():
    app.dependency_overrides[db.authenticated_user]=lambda: Identity(id=USER,token='my-jwt')


def test_anonymous_cannot_list_blocks_or_block_other_people():
    assert client.get('/api/v1/me/blocks').status_code==401
    assert client.post('/api/v1/me/blocks/action',json={
        'action':'block','target_id':PEER,'activity_id':EVENT
    }).status_code==401


def test_block_list_returns_only_caller_scoped_display_fields(monkeypatch):
    signed_in()
    calls=[]
    def fake_rpc(name,data,jwt):
        calls.append((name,data,jwt))
        return [{'user_id':PEER,'display_name':'Some Member',
                 'blocked_at':'2026-11-17T00:00:00Z',
                 'email':'never-expose@example.com','phone':'hidden'}]
    monkeypatch.setattr(main,'rpc',fake_rpc)
    response=client.get('/api/v1/me/blocks')
    assert response.status_code==200
    assert response.headers['cache-control']=='no-store'
    assert response.json()==[{'user_id':PEER,'display_name':'Some Member',
                               'blocked_at':'2026-11-17T00:00:00Z'}]
    assert 'never-expose@example.com' not in response.text
    assert calls==[('block_overview',{},'my-jwt')]


def test_block_passes_only_peer_and_verified_activity_to_database(monkeypatch):
    signed_in()
    calls=[]
    def fake_rpc(name,data,jwt):
        calls.append((name,data,jwt))
        return {'status':'blocked','private':'not-public'}
    monkeypatch.setattr(main,'rpc',fake_rpc)
    response=client.post('/api/v1/me/blocks/action',json={
        'action':'block','target_id':PEER,'activity_id':EVENT})
    assert response.status_code==200
    assert response.headers['cache-control']=='no-store'
    assert response.json()=={'status':'blocked'}
    assert calls==[('block_command',{
        'p_action':'block','p_peer':PEER,'p_activity_id':EVENT
    },'my-jwt')]


def test_unblock_does_not_suggest_automatic_friendship(monkeypatch):
    signed_in()
    monkeypatch.setattr(main,'rpc',lambda *args: {'status':'none'})
    response=client.post('/api/v1/me/blocks/action',json={
        'action':'unblock','target_id':PEER})
    assert response.status_code==200
    assert response.json()=={'status':'none'}


def test_self_block_and_unrecognized_actions_rejected_before_database(monkeypatch):
    signed_in()
    monkeypatch.setattr(main,'rpc',lambda *args: (_ for _ in ()).throw(
        AssertionError('self block must not touch RPC')))
    response=client.post('/api/v1/me/blocks/action',json={
        'action':'block','target_id':USER,'activity_id':EVENT})
    assert response.status_code==422
    with pytest.raises(ValidationError):
        BlockAction(action='delete',target_id=PEER,activity_id=EVENT)
    with pytest.raises(ValidationError):
        BlockAction(action='block',target_id=PEER,blocker_id=USER)


def test_friend_status_can_safely_report_blocked_without_exposing_who_blocked(monkeypatch):
    signed_in()
    calls=[]
    def fake_rpc(name,data,jwt):
        calls.append((name,data,jwt))
        return {'status':'blocked','blocker_id':USER}
    monkeypatch.setattr(main,'rpc',fake_rpc)
    response=client.get(f'/api/v1/me/friends/{PEER}')
    assert response.status_code==200
    assert response.json()=={'status':'blocked'}
    assert calls==[('friend_status',{'p_peer':PEER},'my-jwt')]
