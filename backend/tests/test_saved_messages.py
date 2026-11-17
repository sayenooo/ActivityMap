"""Saved Messages: authenticated API proxies, request validation, no text spoofing."""
import pytest
from fastapi.testclient import TestClient
from app import db, main
from app.main import app
from app.schemas import Identity
client=TestClient(app)
ACTIVITY='11111111-1111-4111-8111-111111111111'
MSG='22222222-2222-4222-8222-222222222222'
PEER='33333333-3333-4333-8333-333333333333'
USER='44444444-4444-4444-8444-444444444444'
SAVE='55555555-5555-4555-8555-555555555555'

@pytest.fixture(autouse=True)
def auth_reset():
    app.dependency_overrides.clear()
    yield
    app.dependency_overrides.clear()

def sign_in():
    app.dependency_overrides[db.authenticated_user]=lambda: Identity(id=USER,token='caller-jwt')

@pytest.mark.parametrize('method,path,payload',[
 ('GET','/api/v1/me/saved-messages',None),
 ('POST','/api/v1/me/saved-messages/group',{'activity_id':ACTIVITY,'message_id':MSG}),
 ('POST','/api/v1/me/saved-messages/direct',{'peer_id':PEER,'message_id':MSG}),
 ('DELETE',f'/api/v1/me/saved-messages/{SAVE}',None),
])
def test_all_saved_message_routes_require_auth(method,path,payload):
    assert client.request(method,path,json=payload).status_code==401

def test_group_save_uses_only_uuids_and_the_caller_jwt(monkeypatch):
    sign_in();calls=[]
    def fake_rpc(name,args,token):
        calls.append((name,args,token));return {'id':SAVE,'already_saved':False}
    monkeypatch.setattr(main,'rpc',fake_rpc)
    r=client.post('/api/v1/me/saved-messages/group',
       json={'activity_id':ACTIVITY,'message_id':MSG})
    assert r.status_code==201
    assert r.json()['id']==SAVE
    assert calls==[('saved_message_add_group',
      {'p_activity_id':ACTIVITY,'p_message_id':MSG},'caller-jwt')]
    assert client.post('/api/v1/me/saved-messages/group',
       json={'activity_id':ACTIVITY,'message_id':MSG,'body':'spoofed'}).status_code==422
    assert client.post('/api/v1/me/saved-messages/group',
       json={'activity_id':'not-a-uuid','message_id':MSG}).status_code==422

def test_direct_save_only_forwards_authorized_peer_and_message(monkeypatch):
    sign_in();calls=[]
    monkeypatch.setattr(main,'rpc',lambda name,args,token:
      (calls.append((name,args,token)) or {'id':SAVE,'already_saved':True}))
    result=client.post('/api/v1/me/saved-messages/direct',
       json={'peer_id':PEER,'message_id':MSG})
    assert result.status_code==201
    assert result.json()['already_saved']
    assert calls==[('saved_message_add_direct',
        {'p_peer':PEER,'p_message_id':MSG},'caller-jwt')]
    assert client.post('/api/v1/me/saved-messages/direct',
      json={'peer_id':PEER,'message_id':MSG,'owner_id':USER}).status_code==422

def test_private_list_and_remove_are_jwt_scoped(monkeypatch):
    sign_in();calls=[]
    def fake_rpc(name,args,token):
        calls.append((name,args,token))
        if name=='saved_messages_list':return [{'id':SAVE,'body':'Saved'}]
        return {'removed':True}
    monkeypatch.setattr(main,'rpc',fake_rpc)
    result=client.get('/api/v1/me/saved-messages')
    assert result.status_code==200
    assert result.headers['cache-control']=='private, no-store'
    assert result.json()==[{'id':SAVE,'body':'Saved'}]
    removed=client.delete(f'/api/v1/me/saved-messages/{SAVE}')
    assert removed.status_code==200 and removed.json()=={'removed':True}
    assert calls==[
      ('saved_messages_list',{},'caller-jwt'),
      ('saved_message_remove',{'p_saved_id':SAVE},'caller-jwt')]
    assert client.delete('/api/v1/me/saved-messages/invalid').status_code==422

def test_bad_saved_list_response_does_not_leak_database_details(monkeypatch):
    sign_in()
    monkeypatch.setattr(main,'rpc',lambda *_: {'private':'wrong'})
    response=client.get('/api/v1/me/saved-messages')
    assert response.status_code==503
    assert 'private' not in response.text
