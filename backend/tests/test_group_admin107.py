"""v107: API routes pass the authenticated caller JWT to database-enforced roles."""
import pytest
from fastapi.testclient import TestClient
from fastapi import HTTPException

from app import db,main
from app.main import app
from app.schemas import Identity

EVENT='11111111-1111-4111-8111-111111111111'
MEMBER='22222222-2222-4222-8222-222222222222'
ACTOR='33333333-3333-4333-8333-333333333333'

client=TestClient(app)

@pytest.fixture(autouse=True)
def reset():
    app.dependency_overrides.clear()
    yield
    app.dependency_overrides.clear()

@pytest.mark.parametrize('method,path,payload',[
 ('put',f'/activities/{EVENT}/members/{MEMBER}/admin',{'admin':True}),
 ('delete',f'/activities/{EVENT}/members/{MEMBER}',None),
 ('get',f'/activities/{EVENT}/removed-members',None),
 ('post',f'/activities/{EVENT}/members/{MEMBER}/allow-rejoin',None),
])
def test_group_moderation_requires_authentication(method,path,payload):
    response=getattr(client,method)('/api/v1'+path,**({'json':payload} if payload else {}))
    assert response.status_code==401

def test_organizer_assign_and_remove_admin_rpc_are_token_scoped(monkeypatch):
    app.dependency_overrides[db.authenticated_user]=lambda:Identity(id=ACTOR,token='current-user-jwt')
    calls=[]
    def fake_rpc(name,args,jwt):
        calls.append((name,args,jwt))
        return {'role':'Admin' if args.get('p_admin') else 'Participant'}
    monkeypatch.setattr(main,'rpc',fake_rpc)
    path=f'/api/v1/activities/{EVENT}/members/{MEMBER}/admin'
    assert client.put(path,json={'admin':True}).json()=={'role':'Admin'}
    assert client.put(path,json={'admin':False}).json()=={'role':'Participant'}
    assert calls==[
      ('group_chat_set_admin107',{'p_activity_id':EVENT,'p_target_id':MEMBER,'p_admin':True},'current-user-jwt'),
      ('group_chat_set_admin107',{'p_activity_id':EVENT,'p_target_id':MEMBER,'p_admin':False},'current-user-jwt')
    ]

@pytest.mark.parametrize('payload',[
 {},{'admin':'notabool'},{'admin':None},{'admin':True,'is_organizer':True},
])
def test_admin_role_write_validation(monkeypatch,payload):
    app.dependency_overrides[db.authenticated_user]=lambda:Identity(id=ACTOR,token='jwt')
    called=[]
    monkeypatch.setattr(main,'rpc',lambda *args:called.append(args))
    result=client.put(f'/api/v1/activities/{EVENT}/members/{MEMBER}/admin',json=payload)
    assert result.status_code==422
    assert called==[]

def test_remove_member_routes_to_server_permissions(monkeypatch):
    app.dependency_overrides[db.authenticated_user]=lambda:Identity(id=ACTOR,token='jwt')
    called=[]
    def fake(name,args,jwt):
        called.append((name,args,jwt))
        return {'removed':True,'user_id':MEMBER}
    monkeypatch.setattr(main,'rpc',fake)
    response=client.delete(f'/api/v1/activities/{EVENT}/members/{MEMBER}')
    assert response.status_code==200
    assert response.json()['removed'] is True
    assert called==[('group_chat_remove_member107',
       {'p_activity_id':EVENT,'p_target_id':MEMBER},'jwt')]

def test_removed_members_directory_exposes_public_name_only(monkeypatch):
    app.dependency_overrides[db.authenticated_user]=lambda:Identity(id=ACTOR,token='jwt')
    def fake(name,args,jwt):
        assert name=='group_chat_removed_members107'
        assert args=={'p_activity_id':EVENT} and jwt=='jwt'
        return [{'user_id':MEMBER,'display_name':'Alex','email':'private@example.com','phone':'123'}]
    monkeypatch.setattr(main,'rpc',fake)
    result=client.get(f'/api/v1/activities/{EVENT}/removed-members')
    assert result.status_code==200
    assert result.headers['cache-control']=='private, no-store'
    assert result.json()==[{'user_id':MEMBER,'display_name':'Alex'}]
    assert 'private@example.com' not in result.text

def test_remove_and_restore_database_denials_are_not_bypassed(monkeypatch):
    app.dependency_overrides[db.authenticated_user]=lambda:Identity(id=ACTOR,token='jwt')
    def deny(*_):
        raise HTTPException(403,'Operation rejected')
    monkeypatch.setattr(main,'rpc',deny)
    remove=client.delete(f'/api/v1/activities/{EVENT}/members/{MEMBER}')
    restore=client.post(f'/api/v1/activities/{EVENT}/members/{MEMBER}/allow-rejoin')
    promote=client.put(f'/api/v1/activities/{EVENT}/members/{MEMBER}/admin',json={'admin':True})
    assert [remove.status_code,restore.status_code,promote.status_code]==[403,403,403]

def test_restore_only_unblocks_future_join_not_auto_membership(monkeypatch):
    app.dependency_overrides[db.authenticated_user]=lambda:Identity(id=ACTOR,token='jwt')
    calls=[]
    def fake(name,args,jwt):
        calls.append((name,args,jwt))
        return {'allow_rejoin':True,'user_id':MEMBER}
    monkeypatch.setattr(main,'rpc',fake)
    response=client.post(f'/api/v1/activities/{EVENT}/members/{MEMBER}/allow-rejoin')
    assert response.json()['allow_rejoin'] is True
    assert calls==[('group_chat_allow_rejoin107',
       {'p_activity_id':EVENT,'p_target_id':MEMBER},'jwt')]

def test_approved_member_roles_serve_no_contact_details(monkeypatch):
    app.dependency_overrides[db.authenticated_user]=lambda:Identity(id=ACTOR,token='jwt')
    monkeypatch.setattr(main,'rpc',lambda *_:[{'user_id':ACTOR,'display_name':'Organizer',
      'role':'Organizer','email':'private@example.com'},
      {'user_id':MEMBER,'display_name':'Delegate','role':'Admin'}])
    response=client.get(f'/api/v1/activities/{EVENT}/members')
    assert response.status_code==200
    assert [r['role'] for r in response.json()]==['Organizer','Admin']
    assert 'private@example.com' not in response.text
