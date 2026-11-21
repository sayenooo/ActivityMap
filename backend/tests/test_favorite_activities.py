"""Favorites: JWT-only endpoints, bounded UUIDs and no cross-account body fields."""
import pytest
from fastapi.testclient import TestClient
from app import db, main
from app.main import app
from app.schemas import Identity

client=TestClient(app)
ACCOUNT='11111111-1111-4111-8111-111111111111'
ACTIVITY='22222222-2222-4222-8222-222222222222'

@pytest.fixture(autouse=True)
def reset():
    app.dependency_overrides.clear()
    yield
    app.dependency_overrides.clear()

def signed_in():
    app.dependency_overrides[db.authenticated_user] = lambda: Identity(id=ACCOUNT,token='user-jwt')

@pytest.mark.parametrize('method,path',[
    ('GET','/api/v1/me/favorite-activities'),
    ('POST',f'/api/v1/me/favorite-activities/{ACTIVITY}/toggle'),
    ('DELETE','/api/v1/me/favorite-activities/unavailable'),
])
def test_all_favorite_operations_require_auth(method,path):
    assert client.request(method,path).status_code==401

def test_list_returns_only_scoped_uuid_ids_not_activity_or_account_fields(monkeypatch):
    signed_in(); calls=[]
    def fake(name,args,token):
        calls.append((name,args,token))
        return [ACTIVITY]
    monkeypatch.setattr(main,'rpc',fake)
    result=client.get('/api/v1/me/favorite-activities')
    assert result.status_code==200
    assert result.headers['cache-control']=='private, no-store'
    assert result.json()==[ACTIVITY]
    assert calls==[('favorite_activities_list',{},'user-jwt')]

def test_bad_list_response_fails_closed(monkeypatch):
    signed_in()
    for payload in [{'owner_id':ACCOUNT},['not-uuid'],[ACTIVITY]*101]:
        monkeypatch.setattr(main,'rpc',lambda *_:payload)
        assert client.get('/api/v1/me/favorite-activities').status_code==503

def test_toggle_uses_only_activity_uuid_and_current_jwt(monkeypatch):
    signed_in(); calls=[]
    def fake(name,args,token):
        calls.append((name,args,token))
        return {'activity_id':ACTIVITY,'favorite':True,'owner_id':ACCOUNT,'secret':'hidden'}
    monkeypatch.setattr(main,'rpc',fake)
    response=client.post(f'/api/v1/me/favorite-activities/{ACTIVITY}/toggle')
    assert response.status_code==200
    assert response.json()=={'activity_id':ACTIVITY,'favorite':True}
    assert 'secret' not in response.text
    assert calls==[('favorite_activity_toggle',{'p_activity_id':ACTIVITY},'user-jwt')]
    assert client.post('/api/v1/me/favorite-activities/invalid/toggle').status_code==422

def test_toggle_rejects_unconfirmed_or_foreign_activity_reply(monkeypatch):
    signed_in()
    for payload in [None,{'activity_id':ACCOUNT,'favorite':True},
                    {'activity_id':ACTIVITY,'favorite':1}]:
        monkeypatch.setattr(main,'rpc',lambda *_:payload)
        assert client.post(f'/api/v1/me/favorite-activities/{ACTIVITY}/toggle').status_code==503

def test_clear_unavailable_runs_as_current_account_only(monkeypatch):
    signed_in();calls=[]
    def fake(name,args,token):
        calls.append((name,args,token));return {'removed':2,'email':'hidden'}
    monkeypatch.setattr(main,'rpc',fake)
    response=client.delete('/api/v1/me/favorite-activities/unavailable')
    assert response.status_code==200
    assert response.json()=={'removed':2}
    assert calls==[('favorite_activities_clear_unavailable',{},'user-jwt')]
    monkeypatch.setattr(main,'rpc',lambda *_:{'removed':-2})
    assert client.delete('/api/v1/me/favorite-activities/unavailable').status_code==503
