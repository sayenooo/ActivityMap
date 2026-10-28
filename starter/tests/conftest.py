import os
from datetime import UTC, datetime, timedelta

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import text

from activitymap.config import Settings
from activitymap.main import create_app
from activitymap.models import Base


@pytest.fixture
def now():
    return datetime(2030, 5, 10, 9, 0, tzinfo=UTC)


@pytest.fixture
def app(tmp_path, now):
    database_url = os.getenv("TEST_DATABASE_URL", f"sqlite:///{tmp_path / 'test.db'}")
    app = create_app(Settings(auth_mode="demo", database_url=database_url))
    app.state.clock = lambda: now
    if not database_url.startswith("sqlite"):
        with app.state.engine.begin() as connection:
            connection.execute(text("CREATE SCHEMA IF NOT EXISTS activitymap"))
        Base.metadata.drop_all(app.state.engine)
    with TestClient(app) as client:
        app.state.test_client = client
        yield app
    if not database_url.startswith("sqlite"):
        Base.metadata.drop_all(app.state.engine)


@pytest.fixture
def client(app):
    return app.state.test_client


@pytest.fixture
def organizer():
    return {"Authorization": "Bearer demo-organizer"}


@pytest.fixture
def participant():
    return {"Authorization": "Bearer demo-participant"}


@pytest.fixture
def other():
    return {"Authorization": "Bearer demo-other"}


@pytest.fixture
def payload(now):
    return {
        "title": "Campus algorithms meetup",
        "description": "Solve a few problems together",
        "category": "study",
        "location_name": "Sejong campus",
        "latitude": 37.5509,
        "longitude": 127.0743,
        "starts_at": (now + timedelta(hours=1)).isoformat(),
        "ends_at": (now + timedelta(hours=3)).isoformat(),
        "capacity": 2,
        "attendance_mode": "manual",
        "check_in_opens_at": (now - timedelta(minutes=1)).isoformat(),
    }


@pytest.fixture
def activity(client, organizer, payload):
    response = client.post("/activities", headers=organizer, json=payload)
    assert response.status_code == 201, response.text
    return response.json()
