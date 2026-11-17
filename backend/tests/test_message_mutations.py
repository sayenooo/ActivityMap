"""Message edits and author-only soft deletes across groups and private chats."""
from fastapi.testclient import TestClient
import pytest
from app import db,main
from app.main import app
from app.schemas import Identity

EVENT='00000000-0000-0000-0000-000000000001'
MESSAGE='00000000-0000-0000-0000-000000000002'
PEER='00000000-0000-0000-0000-000000000003'
USER='00000000-0000-0000-0000-000000000004'
client=TestClient(app)

@pytest.fixture(autouse=True)
def clear_auth():
    app.dependency_overrides.clear()
    yield
    app.dependency_overrides.clear()

def sign_in():
    app.dependency_overrides[db.authenticated_user]=lambda: Identity(id=USER,token='jwt-user')

@pytest.mark.parametrize('method,path,payload',[
    ('PATCH',f'/api/v1/activities/{EVENT}/messages/{MESSAGE}',{'content':'fixed'}),
    ('DELETE',f'/api/v1/activities/{EVENT}/messages/{MESSAGE}',None),
    ('PATCH',f'/api/v1/me/direct-messages/{PEER}/{MESSAGE}',{'content':'fixed'}),
    ('DELETE',f'/api/v1/me/direct-messages/{PEER}/{MESSAGE}',None),
])
def test_edits_and_deletes_require_auth(method,path,payload):
    assert client.request(method,path,json=payload).status_code==401

def test_edit_group_message_validates_content_and_forwards_only_authorized_identity(monkeypatch):
    sign_in();calls=[]
    def mock_rpc(name,params,token):
        calls.append((name,params,token))
        return {'id':MESSAGE,'sender_id':USER,'content':'fixed','edited_at':'2026-11-17T00:00:00Z'}
    monkeypatch.setattr(main,'rpc',mock_rpc)
    path=f'/api/v1/activities/{EVENT}/messages/{MESSAGE}'
    assert client.patch(path,json={'content':' fixed '}).json()['content']=='fixed'
    assert calls==[('chat_message_edit',{
      'p_activity_id':EVENT,'p_message_id':MESSAGE,'p_content':'fixed'},'jwt-user')]
    assert client.patch(path,json={'content':'  '}).status_code==422
    assert client.patch(path,json={'content':'x'*2001}).status_code==422
    assert client.patch(path,json={'content':'hey','sender_id':PEER}).status_code==422

def test_group_soft_delete_forwards_exact_scope_and_no_caller_selected_owner(monkeypatch):
    sign_in();calls=[]
    monkeypatch.setattr(main,'rpc',lambda name,params,token:
      (calls.append((name,params,token)) or {'id':MESSAGE,'content':'Message deleted',
       'deleted_at':'2026-11-17T00:00:00Z'}))
    path=f'/api/v1/activities/{EVENT}/messages/{MESSAGE}'
    assert client.delete(path).json()['content']=='Message deleted'
    assert calls==[('chat_message_delete',{'p_activity_id':EVENT,
      'p_message_id':MESSAGE},'jwt-user')]

def test_dm_edit_delete_return_only_expected_public_message_fields(monkeypatch):
    sign_in();calls=[]
    def rpc(name,params,token):
        calls.append((name,params,token))
        return {'id':MESSAGE,'sender_id':USER,'content':'Message deleted' if 'delete' in name else 'new',
                'sent_at':'2026-11-17T00:00:00Z','edited_at':'2026-11-17T00:01:00Z',
                'deleted_at':'2026-11-17T00:02:00Z' if 'delete' in name else None,
                'email':'private@example.org'}
    monkeypatch.setattr(main,'rpc',rpc)
    path=f'/api/v1/me/direct-messages/{PEER}/{MESSAGE}'
    edit=client.patch(path,json={'content':' new '})
    assert edit.status_code==200 and edit.json()['content']=='new'
    assert 'email' not in edit.text
    deleted=client.delete(path)
    assert deleted.json()['deleted_at'] is not None and 'email' not in deleted.text
    assert calls==[
      ('dm_message_edit',{'p_peer':PEER,'p_message_id':MESSAGE,'p_content':'new'},'jwt-user'),
      ('dm_message_delete',{'p_peer':PEER,'p_message_id':MESSAGE},'jwt-user'),
    ]
