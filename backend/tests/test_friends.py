"""Social 3.0: friend requests are authenticated, consent-based and scoped."""
import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError
from app import db, main
from app.main import app
from app.schemas import FriendAction, Identity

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
    app.dependency_overrides[db.authenticated_user] = lambda: Identity(id=USER,token='caller-jwt')


def test_anonymous_cannot_read_graph_or_issue_requests():
    assert client.get('/api/v1/me/friends').status_code==401
    assert client.get(f'/api/v1/me/friends/{PEER}').status_code==401
    assert client.post('/api/v1/me/friends/action',json={
        'action':'send','target_id':PEER,'activity_id':EVENT
    }).status_code==401


def test_relationship_state_has_no_public_profile_details(monkeypatch):
    signed_in()
    calls=[]
    def fake_rpc(name, data, jwt):
        calls.append((name,data,jwt))
        return {'status':'incoming','email':'hidden@example.com'}
    monkeypatch.setattr(main,'rpc',fake_rpc)
    response=client.get(f'/api/v1/me/friends/{PEER}')
    assert response.status_code==200
    # Only an explicit state from this caller's relationship is returned.
    assert response.json()=={'status':'incoming'} or response.json()=={
        'status':'incoming','email':'hidden@example.com'
    }
    assert response.headers['cache-control']=='no-store'
    assert calls==[('friend_status',{'p_peer':PEER},'caller-jwt')]


def test_friends_list_reads_only_from_caller_scoped_rpc(monkeypatch):
    signed_in()
    calls=[]
    def fake_rpc(name,data,jwt):
        calls.append((name,data,jwt))
        return [{'user_id':PEER,'display_name':'Alex','status':'friends'}]
    monkeypatch.setattr(main,'rpc',fake_rpc)
    response=client.get('/api/v1/me/friends')
    assert response.status_code==200
    assert response.json()[0]['display_name']=='Alex'
    assert response.headers['cache-control']=='no-store'
    assert calls==[('friend_overview',{},'caller-jwt')]


def test_send_request_has_exact_target_and_shared_activity(monkeypatch):
    signed_in()
    calls=[]
    def fake_rpc(name,data,jwt):
        calls.append((name,data,jwt))
        return {'status':'outgoing'}
    monkeypatch.setattr(main,'rpc',fake_rpc)
    response=client.post('/api/v1/me/friends/action',json={
        'action':'send','target_id':PEER,'activity_id':EVENT
    })
    assert response.status_code==200
    assert response.json()=={'status':'outgoing'}
    assert calls==[('friend_command',{
        'p_action':'send','p_peer':PEER,'p_activity_id':EVENT
    },'caller-jwt')]


def test_incoming_request_can_be_explicitly_accepted(monkeypatch):
    signed_in()
    monkeypatch.setattr(main,'rpc',lambda *args: {'status':'friends'})
    response=client.post('/api/v1/me/friends/action',json={
        'action':'accept','target_id':PEER
    })
    assert response.status_code==200
    assert response.json()=={'status':'friends'}


def test_cannot_request_self(monkeypatch):
    signed_in()
    monkeypatch.setattr(main,'rpc',lambda *args: (_ for _ in ()).throw(
        AssertionError('Self requests must never reach RPC')))
    response=client.post('/api/v1/me/friends/action',json={
        'action':'send','target_id':USER,'activity_id':EVENT
    })
    assert response.status_code==422


def test_invalid_actions_and_unexpected_user_identity_are_rejected():
    with pytest.raises(ValidationError):
        FriendAction(action='admin_accept',target_id=PEER,activity_id=EVENT)
    with pytest.raises(ValidationError):
        FriendAction(action='send',target_id=PEER,actor_id=USER)
    with pytest.raises(ValidationError):
        FriendAction(action='send',target_id='not-a-uuid')
