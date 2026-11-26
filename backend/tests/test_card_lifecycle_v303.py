"""API boundary tests for v303. Actual ownership enforced by SQL."""
import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient
from app import db, main
from app.schemas import Identity

client = TestClient(main.app)
USER = '00000000-0000-0000-0000-000000000001'
LINK = '00000000-0000-0000-0000-000000000002'
OTHER = '00000000-0000-0000-0000-000000000003'

@pytest.fixture(autouse=True)
def clean():
    main.app.dependency_overrides.clear()
    yield
    main.app.dependency_overrides.clear()

@pytest.mark.parametrize('method,path', [
    ('GET','/me/card'), ('DELETE',f'/me/card/{LINK}'),
    ('GET',f'/admin/cards/{OTHER}'), ('DELETE',f'/admin/cards/{OTHER}/{LINK}'),
])
def test_requires_auth(method,path):
    assert client.request(method,'/api/v1'+path).status_code==401

def login():
    main.app.dependency_overrides[db.authenticated_user] = lambda: Identity(id=USER,token='caller-jwt')

def test_own_unlink_uses_authenticated_identity_and_link_version(monkeypatch):
    login()
    def call(name,params,token):
        assert name=='revoke_card_v303'
        assert params=={'p_user_id':USER,'p_link_id':LINK}
        assert token=='caller-jwt'
        return {'revoked':True}
    monkeypatch.setattr(main,'rpc',call)
    response=client.delete(f'/api/v1/me/card/{LINK}')
    assert response.status_code==200
    assert response.headers['cache-control']=='no-store'

def test_card_status_uses_only_caller_jwt(monkeypatch):
    login()
    def call(name,params,token):
        assert name=='my_card_v303' and params=={} and token=='caller-jwt'
        return {'linked':False,'link_id':None,'linked_at':None}
    monkeypatch.setattr(main,'rpc',call)
    response=client.get('/api/v1/me/card')
    assert response.status_code==200
    assert response.headers['cache-control']=='no-store'

def test_admin_denial_preserved(monkeypatch):
    login()
    def deny(*args):
        raise HTTPException(403,'Operation rejected')
    monkeypatch.setattr(main,'rpc',deny)
    assert client.get(f'/api/v1/admin/cards/{OTHER}').status_code==403
    assert client.delete(f'/api/v1/admin/cards/{OTHER}/{LINK}').status_code==403
