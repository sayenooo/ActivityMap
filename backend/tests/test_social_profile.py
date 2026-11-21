"""Social 1.0: consent, same-activity boundaries and owner-only persistence."""
from types import SimpleNamespace

from fastapi.testclient import TestClient
from app import db, main
from app.main import app
from app.schemas import Identity, SocialProfileUpdate
from pydantic import ValidationError
import pytest

client=TestClient(app)
USER='00000000-0000-0000-0000-000000000002'
OTHER='00000000-0000-0000-0000-000000000003'
EVENT='00000000-0000-0000-0000-000000000001'


@pytest.fixture(autouse=True)
def clean_overrides():
    app.dependency_overrides.clear()
    yield
    app.dependency_overrides.clear()


def fake_client(calls, records=None):
    class Query:
        def select(self, columns):
            calls.append(('select',columns))
            return self
        def eq(self, column, value):
            calls.append(('eq',column,value))
            return self
        def limit(self, count):
            calls.append(('limit',count))
            return self
        def upsert(self, row, on_conflict):
            calls.append(('upsert',row,on_conflict))
            return self
        def execute(self):
            return SimpleNamespace(data=records if records is not None else [])
    class Client:
        def table(self, name):
            calls.append(('table',name))
            return Query()
    return Client()


def test_anonymous_users_cannot_view_or_edit_social_profile():
    assert client.get('/api/v1/me/social-profile').status_code==401
    assert client.put('/api/v1/me/social-profile',json={
        'bio':'hello','is_shared':True
    }).status_code==401
    assert client.get(f'/api/v1/activities/{EVENT}/members/{OTHER}/social-profile').status_code==401


def test_only_own_profile_can_be_upserted_and_never_accept_user_uuid(monkeypatch):
    app.dependency_overrides[db.authenticated_user]=lambda: Identity(id=USER,token='my-jwt')
    calls=[]
    def request_client(jwt):
        assert jwt=='my-jwt'
        return fake_client(calls,[{'bio':'Love hiking','is_shared':True,
            'avatar_version':0,'avatar_is_shared':False}])
    monkeypatch.setattr(main,'new_client',request_client)
    response=client.put('/api/v1/me/social-profile',json={
        'bio':'Love hiking','is_shared':True
    })
    assert response.status_code==200
    assert response.json()=={'bio':'Love hiking','is_shared':True,
                              'avatar_version':0,'avatar_is_shared':False}
    assert response.headers['cache-control']=='no-store'
    inserts=[call[1] for call in calls if call[0]=='upsert']
    assert len(inserts)==1
    assert inserts[0]['user_id']==USER
    assert inserts[0]['is_shared'] is True
    assert client.put('/api/v1/me/social-profile',json={
        'bio':'hello','is_shared':True,'user_id':OTHER
    }).status_code==422


def test_new_profile_has_private_defaults(monkeypatch):
    app.dependency_overrides[db.authenticated_user]=lambda: Identity(id=USER,token='my-jwt')
    monkeypatch.setattr(main,'new_client',lambda jwt: fake_client([],[]))
    response=client.get('/api/v1/me/social-profile')
    assert response.status_code==200
    assert response.json()=={'bio':'','is_shared':False,
                             'avatar_version':0,'avatar_is_shared':False}


def test_member_social_card_uses_caller_jwt_and_never_leaks_private_fields(monkeypatch):
    app.dependency_overrides[db.authenticated_user]=lambda: Identity(id=USER,token='my-jwt')
    calls=[]
    def caller_rpc(name,params,token):
        calls.append((name,params,token))
        return {'bio':'Public bio','email':'private@example.com','phone':'secret'}
    monkeypatch.setattr(main,'rpc',caller_rpc)
    response=client.get(f'/api/v1/activities/{EVENT}/members/{OTHER}/social-profile')
    assert response.status_code==200
    assert response.headers['cache-control']=='no-store'
    assert response.json()=={'bio':'Public bio','avatar_version':None}
    assert calls==[('activity_member_social_profile',{
        'p_activity_id':EVENT,'p_member_id':OTHER
    },'my-jwt')]
    assert 'private@example.com' not in response.text


def test_private_member_bio_fails_closed(monkeypatch):
    app.dependency_overrides[db.authenticated_user]=lambda: Identity(id=USER,token='my-jwt')
    monkeypatch.setattr(main,'rpc',lambda *args: None)
    response=client.get(f'/api/v1/activities/{EVENT}/members/{OTHER}/social-profile')
    assert response.json()=={'bio':None,'avatar_version':None}


def test_bio_rejects_control_characters_and_overlong_text():
    with pytest.raises(ValidationError):
        SocialProfileUpdate(bio='a'*161,is_shared=False)
    with pytest.raises(ValidationError):
        SocialProfileUpdate(bio='hi\nthere',is_shared=True)
    assert SocialProfileUpdate(bio='  hi  ',is_shared=False).bio=='hi'
