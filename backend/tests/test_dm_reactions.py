"""DM reactions: authenticated toggles, aggregated-only data and strict emoji validation."""
import pytest
from fastapi.testclient import TestClient
from app import db,main
from app.main import app
from app.schemas import Identity

client=TestClient(app)
USER='11111111-1111-4111-8111-111111111111'
PEER='22222222-2222-4222-8222-222222222222'
MESSAGE='33333333-3333-4333-8333-333333333333'
API=f'/api/v1/me/direct-messages/{PEER}/reactions'

@pytest.fixture(autouse=True)
def clear_auth():
 app.dependency_overrides.clear()
 yield
 app.dependency_overrides.clear()

def login():
 app.dependency_overrides[db.authenticated_user]=lambda: Identity(id=USER,token='user-jwt')

def test_reaction_requires_authenticated_user():
 assert client.post(API,json={'message_id':MESSAGE,'emoji':'❤️'}).status_code==401

@pytest.mark.parametrize('payload',[
 {'message_id':'invalid','emoji':'❤️'},
 {'message_id':MESSAGE,'emoji':'💀'},
 {'message_id':MESSAGE,'emoji':'❤️','user_id':PEER},
 {'message_id':MESSAGE,'emoji':'❤️','peer_id':USER},
 {'message_id':MESSAGE,'emoji':{'value':'❤️'}},
])
def test_reactions_reject_spoofed_sender_and_unsupported_emoji(payload,monkeypatch):
 login();calls=[]
 monkeypatch.setattr(main,'rpc',lambda *args:calls.append(args))
 r=client.post(API,json=payload)
 assert r.status_code==422
 assert calls==[]

def test_toggle_routes_only_peer_message_and_enum_to_authenticated_rpc(monkeypatch):
 login();calls=[]
 def fake_rpc(name,data,jwt):
  calls.append((name,data,jwt))
  return {'message_id':MESSAGE,'reactions':[{'emoji':'❤️','count':2,'mine':True}],
    'user_id':PEER,'private':'secret'}
 monkeypatch.setattr(main,'rpc',fake_rpc)
 r=client.post(API,json={'message_id':MESSAGE,'emoji':'❤️'})
 assert r.status_code==200
 assert r.headers['cache-control']=='private, no-store'
 assert r.json()=={'message_id':MESSAGE,
   'reactions':[{'emoji':'❤️','count':2,'mine':True}]}
 assert 'secret' not in r.text
 assert calls==[('dm_toggle_reaction',
   {'p_peer':PEER,'p_message_id':MESSAGE,'p_emoji':'❤️'},'user-jwt')]

def test_unconfirmed_or_cross_message_reaction_is_rejected(monkeypatch):
 login()
 monkeypatch.setattr(main,'rpc',lambda *_:{'message_id':USER,'reactions':[]})
 assert client.post(API,json={'message_id':MESSAGE,'emoji':'👍'}).status_code==503
 monkeypatch.setattr(main,'rpc',lambda *_:None)
 assert client.post(API,json={'message_id':MESSAGE,'emoji':'👍'}).status_code==503

def test_thread_whitelists_aggregates_and_discards_reactor_identifiers(monkeypatch):
 login()
 monkeypatch.setattr(main,'rpc',lambda *_:[{
   'id':MESSAGE,'sender_id':PEER,'content':'Hi','sent_at':'2026-11-17T09:00:00Z',
   'read_at':None,'reactions':[
     {'emoji':'😂','count':1,'mine':False,'user_id':PEER},
     {'emoji':'❤️','count':2,'mine':True},
     {'emoji':'❌','count':1,'mine':True},
     {'emoji':'👍','count':3,'mine':True},
     {'emoji':{'value':'🔥'},'count':1,'mine':True},
   ],'secret':'never expose'
 }])
 r=client.get(f'/api/v1/me/direct-messages/{PEER}')
 assert r.status_code==200
 assert r.json()[0]['reactions']==[
   {'emoji':'😂','count':1,'mine':False},{'emoji':'❤️','count':2,'mine':True}]
 assert 'user_id' not in r.text
 assert 'never expose' not in r.text

def test_legacy_thread_without_reactions_still_returns_legacy_fields(monkeypatch):
 login()
 monkeypatch.setattr(main,'rpc',lambda *_:[{
   'id':MESSAGE,'sender_id':PEER,'content':'Hi',
   'sent_at':'2026-11-17T09:00:00Z','read_at':None}])
 r=client.get(f'/api/v1/me/direct-messages/{PEER}')
 assert r.status_code==200
 assert 'reactions' not in r.json()[0]
