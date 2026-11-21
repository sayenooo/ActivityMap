"""Media and group safety contracts are enforced before storage and through JWT-scoped RPCs."""
from io import BytesIO
from uuid import UUID
from fastapi.testclient import TestClient
from PIL import Image
import pytest
from app import db, main
from app.main import app
from app.schemas import Identity

EVENT='00000000-0000-0000-0000-000000000001'
USER='00000000-0000-0000-0000-000000000002'
MESSAGE='00000000-0000-0000-0000-000000000003'
client=TestClient(app)

@pytest.fixture(autouse=True)
def clean():
    app.dependency_overrides.clear()
    yield
    app.dependency_overrides.clear()

def sign_in():
    app.dependency_overrides[db.authenticated_user]=lambda: Identity(id=USER,token='caller-jwt')

def test_all_new_routes_require_a_session():
    assert client.get(f'/api/v1/activities/{EVENT}/group-settings').status_code==401
    assert client.post(f'/api/v1/activities/{EVENT}/pinned',json={'message_id':MESSAGE}).status_code==401
    assert client.post(f'/api/v1/activities/{EVENT}/media',files={'upload':('a.jpg',b'data','image/jpeg')}).status_code==401
    assert client.get(f'/api/v1/activities/{EVENT}/media/{MESSAGE}').status_code==401
    assert client.post(f'/api/v1/activities/{EVENT}/media/{MESSAGE}/video-link').status_code==401
    assert client.post(f'/api/v1/activities/{EVENT}/media/{MESSAGE}/moderate?action=remove').status_code==401

def test_pin_only_forwards_jwt_activity_and_uuid(monkeypatch):
    sign_in();calls=[]
    def fake_rpc(name,params,token):
        calls.append((name,params,token))
        return {'message_id':MESSAGE}
    monkeypatch.setattr(main,'rpc',fake_rpc)
    assert client.post(f'/api/v1/activities/{EVENT}/pinned',json={'message_id':MESSAGE}).json()=={'message_id':MESSAGE}
    assert calls==[('chat_pin_message',{'p_activity_id':EVENT,'p_message_id':MESSAGE},'caller-jwt')]
    assert client.post(f'/api/v1/activities/{EVENT}/pinned',json={'message_id':'invalid'}).status_code==422

def test_group_settings_updates_enforce_boolean_schema_and_auth_scoped_rpc(monkeypatch):
    sign_in();calls=[]
    def fake_rpc(name,params,token):
        calls.append((name,params,token));return {'allow_photos':True,'allow_videos':False,'review_media':True}
    monkeypatch.setattr(main,'rpc',fake_rpc)
    good={'allow_photos':True,'allow_videos':False,'review_media':True}
    assert client.put(f'/api/v1/activities/{EVENT}/group-settings',json=good).status_code==200
    assert calls==[('group_chat_settings',{
      'p_activity_id':EVENT,'p_photos':True,'p_videos':False,
      'p_review':True,'p_update':True},'caller-jwt')]
    assert client.put(f'/api/v1/activities/{EVENT}/group-settings',
      json={'allow_photos':'invalid','allow_videos':False,'review_media':True}).status_code==422

def test_photo_reencoded_and_upload_confirmed_by_storage_and_rpc(monkeypatch):
    sign_in();calls=[]
    def fake_rpc(name,params,token):
        calls.append((name,params,token))
        if name=='group_chat_settings': return {'allow_photos':True,'allow_videos':True,'review_media':True}
        if name=='group_media_publish':
            return {'id':MESSAGE,'content':'📷 Photo','media':{'kind':'photo','status':'pending'}}
        raise AssertionError(name)
    def fake_store(method,path,jwt,content=None,mime='',seconds=18):
        assert method=='POST' and path.startswith(EVENT+'/'+USER+'/')
        assert path.endswith('.jpg') and jwt=='caller-jwt' and mime=='image/jpeg'
        with Image.open(BytesIO(content)) as image:
            assert image.size==(90,90) and image.format=='JPEG'
            assert not image.getexif()
        return None
    monkeypatch.setattr(main,'rpc',fake_rpc)
    monkeypatch.setattr(main,'_media_storage',fake_store)
    image=Image.new('RGB',(90,90),'red');buf=BytesIO();image.save(buf,format='PNG')
    response=client.post(f'/api/v1/activities/{EVENT}/media',
        files={'upload':('picture.png',buf.getvalue(),'image/png')})
    assert response.status_code==201,response.text
    assert response.json()['media']['status']=='pending'
    assert calls[-1][0]=='group_media_publish'
    assert calls[-1][1]['p_kind']=='photo'
    assert calls[-1][1]['p_size']>128

def test_invalid_video_never_reaches_storage(monkeypatch):
    sign_in()
    monkeypatch.setattr(main,'rpc',lambda *args: {'allow_photos':True,'allow_videos':True})
    monkeypatch.setattr(main,'_media_storage',lambda *args,**kwargs: (_ for _ in ()).throw(
      AssertionError('bad video never stored')))
    response=client.post(f'/api/v1/activities/{EVENT}/media',
        files={'upload':('bad.mp4',b'<html>'*100,'video/mp4')})
    assert response.status_code==422

def test_disallowed_photo_rejected_before_storage(monkeypatch):
    sign_in()
    monkeypatch.setattr(main,'rpc',lambda *args:{'allow_photos':False,'allow_videos':True})
    monkeypatch.setattr(main,'_media_storage',lambda *args,**kwargs: (_ for _ in ()).throw(
      AssertionError('disallowed photo never stored')))
    image=Image.new('RGB',(90,90),'red');buf=BytesIO();image.save(buf,format='PNG')
    assert client.post(f'/api/v1/activities/{EVENT}/media',
        files={'upload':('p.png',buf.getvalue(),'image/png')}).status_code==403

def test_media_reads_get_path_only_from_scoped_rpc(monkeypatch):
    sign_in();calls=[]
    def fake_rpc(name,params,jwt):
        calls.append((name,params,jwt))
        return {'path':EVENT+'/'+USER+'/'+MESSAGE+'.jpg','kind':'photo','mime':'image/jpeg'}
    monkeypatch.setattr(main,'rpc',fake_rpc)
    monkeypatch.setattr(main,'_media_storage',lambda *args,**kwargs:b'jpg')
    response=client.get(f'/api/v1/activities/{EVENT}/media/{MESSAGE}')
    assert response.status_code==200
    assert response.content==b'jpg'
    assert response.headers['cache-control']=='private, no-store'
    assert calls==[('group_media_fetch',{'p_activity_id':EVENT,'p_message_id':MESSAGE},'caller-jwt')]

def test_moderator_removal_revokes_db_access_and_attempts_storage_cleanup(monkeypatch):
    sign_in();called=[]
    monkeypatch.setattr(main,'rpc',lambda *args: {'status':'removed','path':'safe.jpg'})
    monkeypatch.setattr(main,'_media_storage',lambda *args,**kwargs: called.append(args))
    result=client.post(f'/api/v1/activities/{EVENT}/media/{MESSAGE}/moderate?action=remove')
    assert result.status_code==200
    assert result.json()=={'status':'removed'}
    assert called[0][0:2]==('DELETE','safe.jpg')
    assert client.post(f'/api/v1/activities/{EVENT}/media/{MESSAGE}/moderate?action=other').status_code==422

def test_iphone_quicktime_mov_supported_as_private_video(monkeypatch):
    sign_in()
    paths=[]
    def fake_rpc(name,params,jwt):
        if name=='group_chat_settings':
            return {'allow_photos':True,'allow_videos':True}
        assert name=='group_media_publish' and params['p_kind']=='video'
        assert params['p_path'].endswith('.mov')
        return {'id':MESSAGE,'content':'🎬 Video','media':{'kind':'video','status':'visible'}}
    monkeypatch.setattr(main,'rpc',fake_rpc)
    def fake_storage(method,path,jwt,body,mime,seconds):
        paths.append((path,mime));assert body[4:8]==b'ftyp'
    monkeypatch.setattr(main,'_media_storage',fake_storage)
    video=b'0000ftyp'+b'0'*200
    response=client.post(f'/api/v1/activities/{EVENT}/media',
       files={'upload':('clip.mov',video,'video/quicktime')})
    assert response.status_code==201
    assert response.json()['media']['kind']=='video'
    assert paths[0][0].endswith('.mov') and paths[0][1]=='video/quicktime'

def test_native_raw_photo_accepts_jpeg_without_formdata(monkeypatch):
    sign_in()
    calls=[]
    def fake_rpc(name, params, token):
        calls.append((name,params,token))
        if name=='group_chat_settings':
            return {'allow_photos':True,'allow_videos':True}
        return {'id':MESSAGE,'media':{'kind':'photo','status':'visible'}}
    monkeypatch.setattr(main,'rpc',fake_rpc)
    def fake_store(method,path,token,content,mime,seconds):
        assert method=='POST' and mime=='image/jpeg'
        with Image.open(BytesIO(content)) as photo:
            assert photo.format=='JPEG'
        return None
    monkeypatch.setattr(main,'_media_storage',fake_store)
    buffer=BytesIO()
    Image.new('RGB',(240,240),'blue').save(buffer,'JPEG',quality=97)
    resp=client.post(f'/api/v1/activities/{EVENT}/media/raw',
        content=buffer.getvalue(),headers={'content-type':'image/jpeg'})
    assert resp.status_code==201,resp.text
    assert resp.json()['media']['kind']=='photo'
    assert calls[-1][0]=='group_media_publish'


def test_raw_file_upload_requires_auth_and_safely_rejects_invalid_media(monkeypatch):
    assert client.post(f'/api/v1/activities/{EVENT}/media/raw',
        content=b'a'*500,headers={'content-type':'image/jpeg'}).status_code==401
    sign_in()
    monkeypatch.setattr(main,'rpc',lambda *args: (_ for _ in ()).throw(
        AssertionError('unsupported files must never reach database')))
    assert client.post(f'/api/v1/activities/{EVENT}/media/raw',
        content=b'no'*500,headers={'content-type':'application/octet-stream'}).status_code==422
    assert client.post(f'/api/v1/activities/{EVENT}/media/raw',
        content=b'a'*12,headers={'content-type':'image/jpeg'}).status_code==422


def test_raw_file_upload_does_not_bypass_group_photo_permissions(monkeypatch):
    sign_in()
    monkeypatch.setattr(main,'rpc',lambda *args: {'allow_photos':False})
    monkeypatch.setattr(main,'_media_storage',lambda *args,**kwargs: (_ for _ in ()).throw(
        AssertionError('no media storage on forbidden photo')))
    buffer=BytesIO()
    Image.new('RGB',(60,60),'red').save(buffer,'JPEG')
    result=client.post(f'/api/v1/activities/{EVENT}/media/raw',
        content=buffer.getvalue(),headers={'content-type':'image/jpeg'})
    assert result.status_code==403


def test_raw_file_upload_rejects_forged_oversize_without_allocating(monkeypatch):
    sign_in()
    monkeypatch.setattr(main,'rpc',lambda *args: (_ for _ in ()).throw(
        AssertionError('oversize request must fail before DB')))
    monkeypatch.setattr(main,'GROUP_PHOTO_LIMIT',180)
    resp=client.post(f'/api/v1/activities/{EVENT}/media/raw',
        content=b'a'*200,headers={'content-type':'image/jpeg'})
    assert resp.status_code==413
