from datetime import datetime
from typing import Literal

from pydantic import AwareDatetime, BaseModel, ConfigDict, Field, model_validator


class StrictModel(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True, from_attributes=True)


class ActivityCreate(StrictModel):
    title: str = Field(min_length=1, max_length=120)
    description: str = Field(default="", max_length=5000)
    category: str = Field(min_length=1, max_length=40)
    location_name: str = Field(min_length=1, max_length=200)
    latitude: float = Field(ge=-90, le=90, allow_inf_nan=False)
    longitude: float = Field(ge=-180, le=180, allow_inf_nan=False)
    starts_at: AwareDatetime
    ends_at: AwareDatetime
    capacity: int = Field(ge=1, le=10000, strict=True)
    attendance_mode: Literal["none", "manual"] = "none"
    check_in_opens_at: AwareDatetime | None = None
    check_in_closes_at: AwareDatetime | None = None

    @model_validator(mode="after")
    def validate_times(self):
        if self.ends_at <= self.starts_at:
            raise ValueError("ends_at must be later than starts_at")
        if self.attendance_mode == "none" and (
            self.check_in_opens_at is not None or self.check_in_closes_at is not None
        ):
            raise ValueError("Check-in window requires attendance_mode=manual")
        return self


class ManualConfirmation(StrictModel):
    reason: str = Field(min_length=1, max_length=500)


class UserOut(StrictModel):
    id: str
    display_name: str


class ParticipationOut(StrictModel):
    id: str
    activity_id: str
    user_id: str
    membership: str
    joined_at: datetime
    updated_at: datetime
    checked_in_at: datetime | None
    check_in_method: str | None
    confirmed_by: str | None


class ActivityOut(StrictModel):
    id: str
    organizer_id: str
    title: str
    description: str
    category: str
    location_name: str
    latitude: float
    longitude: float
    starts_at: datetime
    ends_at: datetime
    capacity: int
    attendance_mode: str
    check_in_opens_at: datetime | None
    check_in_closes_at: datetime | None
    status: str
    joined_count: int
    checked_in_count: int
    my_participation: ParticipationOut | None


class ConfirmationOut(StrictModel):
    participation: ParticipationOut
    already_confirmed: bool


class AuditOut(StrictModel):
    id: str
    participation_id: str
    actor_id: str
    action: str
    reason: str
    previous_checked_in_at: datetime | None
    created_at: datetime
