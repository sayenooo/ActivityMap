"""Device-safe error contract; real SQL/firmware integration is a separate gate."""
from types import SimpleNamespace
import pytest
from fastapi.testclient import TestClient
from postgrest.exceptions import APIError
from app import db, main

client = TestClient(main.app)
KEY = 'test-device-key-with-more-than-32-characters'
EVENT = '00000000-0000-0000-0000-000000000001'

@pytest.mark.parametrize('code,message,status,expected', [
    ('P0001','unknown card',409,'CARD_NOT_LINKED'),
    ('P0001','active membership required',409,'NOT_JOINED'),
    ('P0001','check-in window is closed',409,'WINDOW_CLOSED'),
    ('P0001','stale assignment',409,'STALE_ASSIGNMENT'),
    ('42501','device denied',403,'DEVICE_DENIED'),
    ('22023','invalid UID',422,'INVALID_CARD'),
    ('P0001','private SQL error',409,'Operation rejected; check permissions, event rules and current state'),
])
def test_station_error_is_allowlisted(monkeypatch,code,message,status,expected):
    class Fake:
        def rpc(self,name,params):
            assert name=='hardware_check_in'
            return self
        def execute(self):
            raise APIError({'code':code,'message':message,'details':'PRIVATE_DETAIL','hint':'PRIVATE_HINT'})
    monkeypatch.setattr(db,'new_client',lambda *args:Fake())
    r=client.post('/api/v1/hardware/check-in',headers={'X-Device-Key':KEY},
                  json={'activity_id':EVENT,'card_uid':'AB12CD34'})
    assert r.status_code==status
    assert r.json()=={'detail':expected}
    assert 'PRIVATE_' not in r.text
    assert 'checked_in' not in r.json()
