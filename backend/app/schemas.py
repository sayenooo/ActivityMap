"""Validated request models for the campus pilot."""
from datetime import datetime, timedelta
import re
import unicodedata
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator, model_validator


class Request(BaseModel):
    model_config = ConfigDict(extra='forbid')


USERNAME_PATTERN = re.compile(r'^[a-z][a-z0-9_]{2,29}

class Refresh(Request):
    refresh_token: str = Field(min_length=16, max_length=8192)


class ForgotPassword(Request):
    email: EmailStr


class CompletePasswordReset(Request):
    access_token: str = Field(min_length=20, max_length=8192)
    password: str = Field(min_length=8, max_length=128)


class Identity(BaseModel):
    id: str
    token: str
    display_name: str | None = None


class ProfileUpdate(Request):
    display_name: str = Field(min_length=1, max_length=80)

    @field_validator('display_name')
    @classmethod
    def validate_display_name(cls, value: str) -> str:
        trimmed = value.strip()
        if not trimmed or len(trimmed) > 80:
            raise ValueError('Enter a display name between 1 and 80 characters')
        if any(unicodedata.category(char).startswith('C') for char in trimmed):
            raise ValueError('Display name cannot include control characters')
        return trimmed


class ActivityInput(Request):
    title: str = Field(min_length=1, max_length=120)
    description: str = Field(default='', max_length=3000)
    category: str = Field(min_length=1, max_length=60)
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)
    location_name: str = Field(min_length=1, max_length=200)
    start_at: datetime
    end_at: datetime
    capacity: int | None = Field(default=None, gt=0)
    registration_open: bool = True
    attendance_enabled: bool = False
    check_in_opens_at: datetime | None = None
    check_in_closes_at: datetime | None = None

    @field_validator('start_at', 'end_at', 'check_in_opens_at', 'check_in_closes_at')
    @classmethod
    def timezone_required(cls, value):
        if value is not None and value.tzinfo is None:
            raise ValueError('Include a timezone offset')
        return value

    @model_validator(mode='after')
    def valid_times(self):
        if self.end_at <= self.start_at:
            raise ValueError('End must follow start')
        if self.attendance_enabled:
            if not self.check_in_opens_at or not self.check_in_closes_at:
                raise ValueError('Set a check-in window for attendance-enabled events')
            if not self.check_in_opens_at < self.check_in_closes_at <= self.end_at:
                raise ValueError('Check-in window must close no later than the event end')
            if (self.check_in_opens_at < self.start_at - timedelta(minutes=15) or
                    self.check_in_closes_at > self.start_at + timedelta(minutes=30)):
                raise ValueError('Check-in must be within 15 minutes before to 30 minutes after the event starts')
        elif self.check_in_opens_at or self.check_in_closes_at:
            raise ValueError('Enable attendance before setting a check-in window')
        return self


class ActivityState(Request):
    status: Literal['COMPLETED', 'CANCELLED']


class MessageInput(Request):
    content: str = Field(min_length=1, max_length=3000)


class CardInput(Request):
    card_uid: str

    @field_validator('card_uid')
    @classmethod
    def normalize_uid(cls, value):
        value = value.upper()
        if len(value) not in (8, 14, 20) or any(c not in '0123456789ABCDEF' for c in value):
            raise ValueError('Use the 4, 7 or 10 byte UID as hexadecimal without separators')
        return value


class HardwareCheckIn(CardInput):
    activity_id: UUID


class CardEnrollment(CardInput):
    user_id: UUID


class StationAssignment(Request):
    activity_id: UUID
)


def username_value(raw: str) -> str:
    value = raw.strip().removeprefix('@').lower()
    if not USERNAME_PATTERN.fullmatch(value):
        raise ValueError('Username must be 3–30 letters, digits or underscores and start with a letter')
    return value


class Register(Request):
    display_name: str = Field(min_length=1, max_length=80)
    username: str | None = None
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)

    @field_validator('username')
    @classmethod
    def validate_username(cls, value: str | None) -> str | None:
        return username_value(value) if value is not None else None


class Login(Request):
    # Keep the legacy 'email' parameter working for older installed clients.
    identifier: str | None = Field(default=None, min_length=3, max_length=254)
    email: EmailStr | None = None
    password: str

    @model_validator(mode='after')
    def require_identifier(self):
        if (self.identifier is None) == (self.email is None):
            raise ValueError('Supply either identifier or email')
        if self.identifier is not None:
            self.identifier = self.identifier.strip()
            if not self.identifier:
                raise ValueError('Email or username is required')
        return self


class UsernameUpdate(Request):
    username: str

    @field_validator('username')
    @classmethod
    def validate_username(cls, value: str) -> str:
        return username_value(value)


class Refresh(Request):
    refresh_token: str = Field(min_length=16, max_length=8192)


class ForgotPassword(Request):
    email: EmailStr


class CompletePasswordReset(Request):
    access_token: str = Field(min_length=20, max_length=8192)
    password: str = Field(min_length=8, max_length=128)


class Identity(BaseModel):
    id: str
    token: str
    display_name: str | None = None


class ProfileUpdate(Request):
    display_name: str = Field(min_length=1, max_length=80)

    @field_validator('display_name')
    @classmethod
    def validate_display_name(cls, value: str) -> str:
        trimmed = value.strip()
        if not trimmed or len(trimmed) > 80:
            raise ValueError('Enter a display name between 1 and 80 characters')
        if any(unicodedata.category(char).startswith('C') for char in trimmed):
            raise ValueError('Display name cannot include control characters')
        return trimmed


class ActivityInput(Request):
    title: str = Field(min_length=1, max_length=120)
    description: str = Field(default='', max_length=3000)
    category: str = Field(min_length=1, max_length=60)
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)
    location_name: str = Field(min_length=1, max_length=200)
    start_at: datetime
    end_at: datetime
    capacity: int | None = Field(default=None, gt=0)
    registration_open: bool = True
    attendance_enabled: bool = False
    check_in_opens_at: datetime | None = None
    check_in_closes_at: datetime | None = None

    @field_validator('start_at', 'end_at', 'check_in_opens_at', 'check_in_closes_at')
    @classmethod
    def timezone_required(cls, value):
        if value is not None and value.tzinfo is None:
            raise ValueError('Include a timezone offset')
        return value

    @model_validator(mode='after')
    def valid_times(self):
        if self.end_at <= self.start_at:
            raise ValueError('End must follow start')
        if self.attendance_enabled:
            if not self.check_in_opens_at or not self.check_in_closes_at:
                raise ValueError('Set a check-in window for attendance-enabled events')
            if not self.check_in_opens_at < self.check_in_closes_at <= self.end_at:
                raise ValueError('Check-in window must close no later than the event end')
            if (self.check_in_opens_at < self.start_at - timedelta(minutes=15) or
                    self.check_in_closes_at > self.start_at + timedelta(minutes=30)):
                raise ValueError('Check-in must be within 15 minutes before to 30 minutes after the event starts')
        elif self.check_in_opens_at or self.check_in_closes_at:
            raise ValueError('Enable attendance before setting a check-in window')
        return self


class ActivityState(Request):
    status: Literal['COMPLETED', 'CANCELLED']


class MessageInput(Request):
    content: str = Field(min_length=1, max_length=3000)


class CardInput(Request):
    card_uid: str

    @field_validator('card_uid')
    @classmethod
    def normalize_uid(cls, value):
        value = value.upper()
        if len(value) not in (8, 14, 20) or any(c not in '0123456789ABCDEF' for c in value):
            raise ValueError('Use the 4, 7 or 10 byte UID as hexadecimal without separators')
        return value


class HardwareCheckIn(CardInput):
    activity_id: UUID


class CardEnrollment(CardInput):
    user_id: UUID


class StationAssignment(Request):
    activity_id: UUID
