"""DM replies are true same-thread message references; legacy sends still work."""
import pytest
from fastapi.testclient import TestClient
from app import main,db
from app.main import app
from app.schemas import Identity
client=TestClient(app)
USER='00000000-0000-4000-8000-000000000011'
PEER='00000000-0000-4000-8000-000000000022'
SOURCE='00000000-0000-4000-8000-000000000033'

@pytest.fixture(autouse=True)
def cleanup():
 app.dependency_overrides.clear()
 yield
 app.dependency_overrides.clear()

def sign_in():
 app.dependency_overrides[db.authenticated_user]=lambda: Identity(id=USER,token='caller-jwt')

@pytest.mark.parametrize('body',[
 {'content':'Hello','reply_to_id':SOURCE},
 {'content':'Hello'},
])
def test_anonymous_reply_and_ordinary_send_are_denied(body):
 assert client.post(f'/api/v1/me/direct-messages/{PEER}',json=body).status_code==401

def test_reply_uses_only_authenticated_same_thread_rpc(monkeypatch):
 sign_in();seen=[]
 def rpc(name,args,jwt):
  seen.append((name,args,jwt))
  return {'id':USER,'sender_id':USER,'content':'answer','sent_at':'2026-11-17T02:00:00Z',
    'read_at':None,'reply_to_id':SOURCE,'phone':'secret'}
 monkeypatch.setattr(main,'rpc',rpc)
 response=client.post(f'/api/v1/me/direct-messages/{PEER}',
   json={'content':' answer ','reply_to_id':SOURCE})
 assert response.status_code==201
 assert response.json()['reply_to_id']==SOURCE
 assert response.json()['content']=='answer'
 assert 'secret' not in response.text
 assert seen==[('dm_send_reply',
   {'p_peer':PEER,'p_body':'answer','p_reply_to_id':SOURCE},'caller-jwt')]

def test_invalid_reply_id_and_client_sender_cannot_be_spoofed(monkeypatch):
 sign_in();seen=[]
 monkeypatch.setattr(main,'rpc',lambda *a:seen.append(a))
 for body in [
  {'content':'hi','reply_to_id':'fake-source'},
  {'content':'hi','reply_to_id':SOURCE,'sender_id':PEER},
  {'content':'hi','reply_to_id':SOURCE,'user_low':PEER},
 ]:
  assert client.post(f'/api/v1/me/direct-messages/{PEER}',json=body).status_code==422
 assert seen==[]

def test_legacy_send_keeps_legacy_rpc_and_response_shape(monkeypatch):
 sign_in();seen=[]
 def rpc(name,args,jwt):
  seen.append((name,args,jwt))
  return {'id':USER,'sender_id':USER,'content':'hello','sent_at':'2026-11-17T02:00:00Z','read_at':None}
 monkeypatch.setattr(main,'rpc',rpc)
 r=client.post(f'/api/v1/me/direct-messages/{PEER}',json={'content':'hello'})
 assert r.status_code==201
 assert 'reply_to_id' not in r.json()
 assert seen==[('dm_send',{'p_peer':PEER,'p_body':'hello'},'caller-jwt')]

def test_thread_returns_only_approved_reply_reference_without_private_data(monkeypatch):
 sign_in()
 def rpc(name,args,jwt):
  return [{'id':USER,'sender_id':PEER,'content':'answer','sent_at':'2026-11-17T02:00:00Z',
    'read_at':None,'reply_to_id':SOURCE,'private_email':'secret'}]
 monkeypatch.setattr(main,'rpc',rpc)
 r=client.get(f'/api/v1/me/direct-messages/{PEER}')
 assert r.status_code==200
 assert r.json()[0]['reply_to_id']==SOURCE
 assert 'secret' not in r.text
 assert 'private_email' not in r.json()[0]
