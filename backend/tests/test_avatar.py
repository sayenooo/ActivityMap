"""Private avatars: strict MIME, EXIF stripping, authenticated storage access."""
from io import BytesIO
import base64
from types import SimpleNamespace

import pytest
from PIL import Image
from fastapi.testclient import TestClient

from app import db, main
from app.main import app
from app.schemas import Identity

client=TestClient(app)
USER='00000000-0000-0000-0000-000000000002'
OTHER='00000000-0000-0000-0000-000000000003'
EVENT='00000000-0000-0000-0000-000000000001'


@pytest.fixture(autouse=True)
def no_session():
    app.dependency_overrides.clear()
    yield
    app.dependency_overrides.clear()


def create_image(kind='PNG', size=(900,700)):
    data=BytesIO()
    Image.new('RGB',size,(10,20,30)).save(data,format=kind)
    return data.getvalue()


def fake_client(rows):
    class Query:
        def select(self,*_): return self
        def eq(self,*_): return self
        def limit(self,*_): return self
        def upsert(self,*_,**__): return self
        def execute(self): return SimpleNamespace(data=rows)
    return SimpleNamespace(table=lambda name: Query())


def test_anonymous_avatar_reads_and_writes_require_auth():
    assert client.get('/api/v1/me/avatar').status_code==401
    assert client.post('/api/v1/me/avatar',json={'base64':'YQ=='*20}).status_code==401
    assert client.delete('/api/v1/me/avatar').status_code==401
    assert client.get(f'/api/v1/activities/{EVENT}/members/{OTHER}/avatar').status_code==401


def test_avatar_normalization_limits_size_and_removes_source_metadata():
    result=main._sanitize_avatar(base64.b64encode(create_image()).decode('ascii'))
    output=Image.open(BytesIO(result))
    assert output.format=='JPEG'
    assert max(output.size)==512
    assert not output.getexif()
    assert len(result)<1000000


def test_avatar_rejects_invalid_images():
    from fastapi import HTTPException
    for value in ['not-base64',base64.b64encode(b'hello world'*15).decode('ascii'),
                  base64.b64encode(create_image('GIF')).decode('ascii')]:
        with pytest.raises(HTTPException) as failure:
            main._sanitize_avatar(value)
        assert failure.value.status_code==422


def test_owner_upload_uses_verified_jwt_and_does_not_share_without_opt_in(monkeypatch):
    app.dependency_overrides[db.authenticated_user]=lambda:Identity(id=USER,token='caller')
    uploads=[]
    def fake_storage(method, owner, jwt, photo=None):
        uploads.append((method,owner,jwt,photo))
    monkeypatch.setattr(main,'_storage_object',fake_storage)
    monkeypatch.setattr(main,'new_client',lambda jwt:fake_client([]))
    result=client.post('/api/v1/me/avatar',json={
        'base64':base64.b64encode(create_image()).decode('ascii')})
    assert result.status_code==503  # metadata must be confirmed before success
    assert len(uploads)==1
    method,owner,jwt,photo=uploads[0]
    assert (method,owner,jwt)==('POST',USER,'caller')
    assert photo.startswith(bytes([0xff, 0xd8]))


def test_private_member_avatar_does_not_read_file_when_not_shared(monkeypatch):
    app.dependency_overrides[db.authenticated_user]=lambda:Identity(id=USER,token='caller')
    monkeypatch.setattr(main,'rpc',lambda *args:None)
    monkeypatch.setattr(main,'_storage_object',
      lambda *args: (_ for _ in ()).throw(AssertionError('No image read')))
    response=client.get(f'/api/v1/activities/{EVENT}/members/{OTHER}/avatar')
    assert response.status_code==404


def test_shared_avatar_authorized_by_named_group_and_current_caller_jwt(monkeypatch):
    app.dependency_overrides[db.authenticated_user]=lambda:Identity(id=USER,token='caller')
    calls=[]
    def lookup(name, params, jwt):
        calls.append((name,params,jwt))
        return {'avatar_version':42}
    def storage(method,owner,jwt,photo=None):
        calls.append((method,owner,jwt))
        return b'fake-jpeg'
    monkeypatch.setattr(main,'rpc',lookup)
    monkeypatch.setattr(main,'_storage_object',storage)
    result=client.get(f'/api/v1/activities/{EVENT}/members/{OTHER}/avatar')
    assert result.status_code==200
    assert result.content==b'fake-jpeg'
    assert result.headers['cache-control']=='private, no-store'
    assert calls==[
      ('activity_member_social_profile',{'p_activity_id':EVENT,'p_member_id':OTHER},'caller'),
      ('GET',OTHER,'caller')
    ]


def test_delete_never_uses_request_supplied_member_id(monkeypatch):
    app.dependency_overrides[db.authenticated_user]=lambda:Identity(id=USER,token='caller')
    seen=[]
    monkeypatch.setattr(main,'_storage_object',
      lambda method,owner,jwt,photo=None:seen.append((method,owner,jwt)))
    monkeypatch.setattr(main,'new_client',lambda jwt:fake_client([{
      'bio':'hello','is_shared':False,'avatar_version':0,'avatar_is_shared':False
    }]))
    result=client.delete('/api/v1/me/avatar')
    assert result.status_code==200
    assert seen==[('DELETE',USER,'caller')]
    assert result.json()=={'avatar_version':0,'avatar_is_shared':False}
