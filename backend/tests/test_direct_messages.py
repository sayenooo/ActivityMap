"""Social 4.0: private friend-only messaging API boundaries."""
from fastapi.testclient import TestClient
from pydantic import ValidationError
from app import main, db
from app.main import app
from app.schemas import DirectMessageInput, Identity
import pytest

client=TestClient(app)
USER='00000000-0000-0000-0000-000000000002'
PEER='00000000-0000-0000-0000-000000000003'


@pytest.fixture(autouse=True)
def clean_auth():
    app.dependency_overrides.clear()
    yield
    app.dependency_overrides.clear()


def signed_in():
    app.dependency_overrides[db.authenticated_user]=lambda: Identity(id=USER,token='my-jwt')


def test_anonymous_cannot_read_or_send_direct_messages():
    assert client.get('/api/v1/me/direct-messages').status_code==401
    assert client.get(f'/api/v1/me/direct-messages/{PEER}').status_code==401
    assert client.post(f'/api/v1/me/direct-messages/{PEER}',json={'content':'hi'}).status_code==401
    assert client.post(f'/api/v1/me/direct-messages/{PEER}/read').status_code==401


def test_inbox_uses_caller_identity_and_whitelists_fields(monkeypatch):
    signed_in()
    calls=[]
    def fake_rpc(name,data,jwt):
        calls.append((name,data,jwt))
        return [{'user_id':PEER,'display_name':'Friend','last_message':'Hi',
                 'last_sent_at':'2026-11-17T00:00:00Z','unread_count':2,
                 'email':'private@example.com'}]
    monkeypatch.setattr(main,'rpc',fake_rpc)
    result=client.get('/api/v1/me/direct-messages')
    assert result.status_code==200
    assert result.headers['cache-control']=='no-store'
    assert result.json()==[{'user_id':PEER,'display_name':'Friend',
      'last_message':'Hi','last_sent_at':'2026-11-17T00:00:00Z','unread_count':2}]
    assert 'private@example.com' not in result.text
    assert calls==[('dm_inbox',{},'my-jwt')]


def test_thread_returns_only_approved_message_fields(monkeypatch):
    signed_in()
    def fake_rpc(name,data,jwt):
        assert (name,data,jwt)==('dm_thread',{'p_peer':PEER},'my-jwt')
        return [{'id':USER,'sender_id':PEER,'content':'Hello',
                 'sent_at':'2026-11-17T00:00:00Z','read_at':None,
                 'email':'not-allowed@example.com'}]
    monkeypatch.setattr(main,'rpc',fake_rpc)
    response=client.get(f'/api/v1/me/direct-messages/{PEER}')
    assert response.status_code==200
    assert len(response.json())==1
    assert set(response.json()[0])=={'id','sender_id','content','sent_at','read_at'}
    assert 'not-allowed@example.com' not in response.text


def test_send_only_via_friend_scoped_rpc_not_requester_selected_sender(monkeypatch):
    signed_in()
    calls=[]
    def fake_rpc(name,data,jwt):
        calls.append((name,data,jwt))
        return {'id':USER,'sender_id':USER,'content':'Hello friend',
                'sent_at':'2026-11-17T00:00:00Z','read_at':None,
                'phone':'confidential'}
    monkeypatch.setattr(main,'rpc',fake_rpc)
    response=client.post(f'/api/v1/me/direct-messages/{PEER}',
       json={'content':'  Hello friend  '})
    assert response.status_code==201
    assert response.json()['content']=='Hello friend'
    assert 'confidential' not in response.text
    assert calls==[('dm_send',{'p_peer':PEER,'p_body':'Hello friend'},'my-jwt')]
    assert client.post(f'/api/v1/me/direct-messages/{PEER}',
       json={'content':'hello','sender_id':PEER}).status_code==422


def test_read_receipt_only_for_current_peer_via_rpc(monkeypatch):
    signed_in()
    calls=[]
    def fake_rpc(name,data,jwt):
        calls.append((name,data,jwt))
        return {'updated':3,'private_data':'secret'}
    monkeypatch.setattr(main,'rpc',fake_rpc)
    response=client.post(f'/api/v1/me/direct-messages/{PEER}/read')
    assert response.status_code==200
    assert response.json()=={'updated':3}
    assert calls==[('dm_mark_read',{'p_peer':PEER},'my-jwt')]


def test_direct_message_content_validation():
    for content in ('','  ','a'*2001,('bad' + chr(0) + 'message')):
        with pytest.raises(ValidationError):
            DirectMessageInput(content=content)
    assert DirectMessageInput(content=' hi ').content=='hi'


def test_v76_inbox_returns_only_confirmed_unread_invitation_metadata(monkeypatch):
    signed_in()

    def fake_rpc(name, data, jwt):
        assert (name, data, jwt) == ('dm_inbox', {}, 'my-jwt')
        return [
            {'user_id': PEER, 'display_name': 'Friend', 'last_message': 'hello',
             'last_sent_at': '2026-11-18T09:00:00Z', 'unread_count': 4,
             'unread_invitation_count': 2, 'sender_id': USER,
             'access_token': 'secret-value'},
            {'user_id': USER, 'display_name': 'Other', 'last_message': 'message',
             'last_sent_at': '2026-11-18T09:00:00Z', 'unread_count': 1,
             'unread_invitation_count': 'not-an-integer'},
        ]

    monkeypatch.setattr(main, 'rpc', fake_rpc)
    response = client.get('/api/v1/me/direct-messages')
    assert response.status_code == 200
    payload = response.json()
    assert payload[0]['unread_invitation_count'] == 2
    assert payload[0]['last_message'] == 'hello'
    assert payload[1].get('unread_invitation_count') is None
    assert 'access_token' not in response.text
    assert 'sender_id' not in response.text


def test_v76_inbox_rejects_bool_and_negative_invitation_counts(monkeypatch):
    signed_in()
    rows = [
        {'user_id': PEER, 'display_name': 'Friend', 'last_message': 'hi',
         'last_sent_at': '2026-11-18T09:00:00Z', 'unread_count': 0,
         'unread_invitation_count': value}
        for value in (True, -3, None)
    ]
    monkeypatch.setattr(main, 'rpc', lambda *_args: rows)
    response = client.get('/api/v1/me/direct-messages')
    assert response.status_code == 200
    assert all('unread_invitation_count' not in row for row in response.json())
