"""v302 API contracts. SQL authorization must be tested separately."""
import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient
from app import db, main
from app.schemas import Identity

client = TestClient(main.app)
EVENT = '00000000-0000-0000-0000-000000000001'
USER = '00000000-0000-0000-0000-000000000002'
ROOT = f'/api/v1/activities/{EVENT}/attendance/{USER}'
BODY = {'expected_revision': 1, 'new_status': 'JOINED', 'reason': 'Incorrect scan'}

@pytest.fixture(autouse=True)
def clean():
    main.app.dependency_overrides.clear()
    yield
    main.app.dependency_overrides.clear()

def login():
    main.app.dependency_overrides[db.authenticated_user] = lambda: Identity(id=USER, token='caller-jwt')

def test_requires_auth():
    assert client.post(ROOT+'/correction',json=BODY).status_code == 401
    assert client.get(ROOT+'/history').status_code == 401

@pytest.mark.parametrize('change',[
    {'reason':'   '}, {'reason':'x'*501}, {'reason':'a\x00b'}, {'expected_revision':-1},
    {'expected_revision':'1'}, {'expected_revision':True}, {'new_status':'NO_SHOW'},
    {'actor_id':USER},
])
def test_invalid_payload_never_calls_database(monkeypatch,change):
    login()
    def forbidden(*args):
        pytest.fail('invalid payload reached RPC')
    monkeypatch.setattr(main,'rpc',forbidden)
    assert client.post(ROOT+'/correction',json={**BODY,**change}).status_code==422

def test_correction_forwards_user_jwt_and_revision(monkeypatch):
    login()
    def call(name,params,token):
        assert name=='correct_attendance_v302'
        assert params=={'p_activity_id':EVENT,'p_user_id':USER,'p_expected_revision':1,
                        'p_new_status':'JOINED','p_reason':'Incorrect scan'}
        assert token=='caller-jwt'
        return {'attendance_status':'JOINED','attendance_revision':2}
    monkeypatch.setattr(main,'rpc',call)
    response=client.post(ROOT+'/correction',json=BODY)
    assert response.status_code==200
    assert response.headers['cache-control']=='no-store'
    assert response.json()['attendance_revision']==2

def test_history_uses_caller_and_cursor(monkeypatch):
    login()
    def call(name,params,token):
        assert name=='attendance_history_v302'
        assert params=={'p_activity_id':EVENT,'p_user_id':USER,'p_before_revision':3}
        assert token=='caller-jwt'
        return []
    monkeypatch.setattr(main,'rpc',call)
    response=client.get(ROOT+'/history?before_revision=3')
    assert response.status_code==200
    assert response.headers['cache-control']=='no-store'
    assert response.json()==[]

def test_database_denial_is_not_hidden(monkeypatch):
    login()
    def deny(*args):
        raise HTTPException(403,'Operation rejected')
    monkeypatch.setattr(main,'rpc',deny)
    assert client.post(ROOT+'/correction',json=BODY).status_code==403
    assert client.get(ROOT+'/history').status_code==403
