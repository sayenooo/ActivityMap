from datetime import datetime

from pydantic import BaseModel, ConfigDict


class ActivityRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    organizer_id: int
    title: str
    description: str
    category: str
    latitude: float
    longitude: float
    location_name: str
    start_at: datetime
    end_at: datetime
    capacity: int | None
    status: str
    created_at: datetime
    updated_at: datetime
