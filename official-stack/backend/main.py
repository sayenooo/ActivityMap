"""Proposed official-stack FastAPI MVP API. Requires Supabase schema and security tests.

Uses the PUBLIC/ANON key and forwards the authenticated user's JWT to PostgREST
so RLS can enforce user-level access. Never use a service-role key in the app.
"""
import os
from typing import Literal
from uuid import UUID

from fastapi import Depends, FastAPI, Header, HTTPException
from pydantic import BaseModel, EmailStr, Field
from supabase import Client, create_client

app = FastAPI(title="ActivityMap — Proposed Supabase API")


def new_client(jwt: str | None = None) -> Client:
    url = os.getenv("SUPABASE_URL")
    key = os.getenv("SUPABASE_ANON_KEY")
    if not url or not key:
        raise RuntimeError("Set SUPABASE_URL and SUPABASE_ANON_KEY")
    client = create_client(url, key)
    if jwt:
        client.postgrest.auth(jwt)
    return client


class Register(BaseModel):
    display_name: str = Field(min_length=1, max_length=80)
    email: EmailStr
    password: str = Field(min_length=8)


class Login(BaseModel):
    email: EmailStr
    password: str


class Identity(BaseModel):
    id: str
    token: str


class HardwareCheckIn(BaseModel):
    activity_id: UUID
    credential_value: str = Field(min_length=4, max_length=256)
    method: Literal["NFC", "QR"] = "NFC"


def authenticated_user(authorization: str | None = Header(default=None)) -> Identity:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Sign in required")
    token = authorization.removeprefix("Bearer ").strip()
    try:
        result = new_client().auth.get_user(token)
        if not result.user:
            raise ValueError("No authenticated user")
        return Identity(id=str(result.user.id), token=token)
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid session")


@app.get("/health")
def health():
    return {"status": "ok", "stack": "FastAPI + Supabase (proposal prototype)"}


@app.post("/api/v1/auth/register")
def register(payload: Register):
    try:
        new_client().auth.sign_up(
            {
                "email": payload.email,
                "password": payload.password,
                "options": {"data": {"display_name": payload.display_name}},
            }
        )
        return {"message": "Registration requested. Verify email if prompted."}
    except Exception:
        raise HTTPException(status_code=400, detail="Unable to register")


@app.post("/api/v1/auth/login")
def login(payload: Login):
    try:
        result = new_client().auth.sign_in_with_password(
            {"email": payload.email, "password": payload.password}
        )
        if not result.session:
            raise ValueError("No session")
        return {"access_token": result.session.access_token, "token_type": "bearer"}
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid credentials")


@app.get("/api/v1/activities")
def list_activities():
    try:
        result = new_client().table("activities").select(
            "id,title,description,category,latitude,longitude,location_name,start_at,end_at,capacity,status"
        ).eq("status", "ACTIVE").execute()
        return result.data
    except Exception:
        raise HTTPException(status_code=503, detail="Activity data unavailable")


@app.get("/api/v1/activities/{activity_id}")
def activity_details(activity_id: UUID):
    try:
        result = new_client().table("activities").select("*").eq("id", str(activity_id)).limit(1).execute()
        if not result.data:
            raise HTTPException(status_code=404, detail="Activity not found")
        return result.data[0]
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(status_code=503, detail="Activity data unavailable")


@app.post("/api/v1/activities/{activity_id}/join")
def join_activity(activity_id: UUID, user: Identity = Depends(authenticated_user)):
    # Atomic capacity/duplicate checks happen in the SQL RPC transaction, NOT here.
    try:
        new_client(user.token).rpc("join_activity", {"p_activity_id": str(activity_id)}).execute()
        return {"joined": True, "activity_id": str(activity_id)}
    except Exception:
        raise HTTPException(status_code=409, detail="Unable to join; check status, capacity or membership")


@app.delete("/api/v1/activities/{activity_id}/join")
def leave_activity(activity_id: UUID, user: Identity = Depends(authenticated_user)):
    try:
        result = new_client(user.token).table("participations").delete().eq(
            "activity_id", str(activity_id)
        ).eq("user_id", user.id).execute()
        if not result.data:
            raise HTTPException(status_code=404, detail="Not a participant")
        return {"left": True}
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(status_code=503, detail="Unable to leave")


@app.get("/api/v1/activities/{activity_id}/chat-access")
def chat_access(activity_id: UUID, user: Identity = Depends(authenticated_user)):
    try:
        c = new_client(user.token)
        membership = c.table("participations").select("user_id").eq(
            "user_id", user.id
        ).eq("activity_id", str(activity_id)).limit(1).execute()
        if not membership.data:
            raise HTTPException(status_code=403, detail="Participant access required")
        chat = c.table("chats").select("id,status").eq(
            "activity_id", str(activity_id)
        ).limit(1).execute()
        if not chat.data:
            raise HTTPException(status_code=404, detail="Chat not found")
        return {"chat_id": chat.data[0]["id"], "status": chat.data[0]["status"]}
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(status_code=503, detail="Chat unavailable")



@app.post("/api/v1/hardware/check-in")
def hardware_check_in(
    payload: HardwareCheckIn,
    x_device_key: str | None = Header(default=None, alias="X-Device-Key"),
):
    """Instructor-requested ESP32 check-in boundary.

    The ESP32 owns only its revocable device secret. Supabase validates the
    device, activity, credential and existing participation atomically.
    """
    if not x_device_key:
        raise HTTPException(status_code=401, detail="Device key required")

    try:
        result = new_client().rpc(
            "hardware_check_in",
            {
                "p_activity_id": str(payload.activity_id),
                "p_device_key": x_device_key,
                "p_credential_value": payload.credential_value,
                "p_method": payload.method,
            },
        ).execute()

        if result.data is None:
            raise ValueError("No check-in result")
        return result.data
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(
            status_code=409,
            detail="Check-in rejected; verify device, credential, activity and membership",
        )
