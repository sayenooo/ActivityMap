"""Loopback-only HTTP acceptance for the restored ActivityMap lab.
Uses synthetic accounts, normal caller JWTs and actual Storage.
Cancels its own event in finally; synthetic records remain in the disposable lab.
Never use this script with a backend configured for a shared/hosted database.
"""
import base64
import io
import os
import secrets
import sys
from datetime import datetime, timedelta, timezone
from uuid import uuid4
from urllib.parse import urlsplit

import httpx
from PIL import Image

BASE = "http://127.0.0.1:8098"
stage = "preflight"
# Synthetic 1-second 64x64 H.264 MP4, generated with FFmpeg and inspected with ffprobe.
VIDEO_FIXTURE = (
    "AAAAIGZ0eXBpc29tAAACAGlzb21pc28yYXZjMW1wNDEAAAN1bW9vdgAAAGxtdmhkAAAAAAAAAAAAAAAA"
    "AAAD6AAAA+gAAQAAAQAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAABAAAAA"
    "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgAAAqB0cmFrAAAAXHRraGQAAAADAAAAAAAAAAAAAAAB"
    "AAAAAAAAA+gAAAAAAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAABAAAAA"
    "AEAAAABAAAAAAAAkZWR0cwAAABxlbHN0AAAAAAAAAAEAAAPoAAAQAAABAAAAAAIYbWRpYQAAACBtZGhk"
    "AAAAAAAAAAAAAAAAAAAoAAAAKABVxAAAAAAALWhkbHIAAAAAAAAAAHZpZGUAAAAAAAAAAAAAAABWaWRl"
    "b0hhbmRsZXIAAAABw21pbmYAAAAUdm1oZAAAAAEAAAAAAAAAAAAAACRkaW5mAAAAHGRyZWYAAAAAAAAA"
    "AQAAAAx1cmwgAAAAAQAAAYNzdGJsAAAAv3N0c2QAAAAAAAAAAQAAAK9hdmMxAAAAAAAAAAEAAAAAAAAA"
    "AAAAAAAAAAAAAEAAQABIAAAASAAAAAAAAAABFUxhdmM2MS4xOS4xMDEgbGlieDI2NAAAAAAAAAAAAAAA"
    "GP//AAAANWF2Y0MBZAAK/+EAGGdkAAqs2UQmwEQAAAMABAAAAwAoPEiWWAEABmjr48siwP34+AAAAAAQ"
    "cGFzcAAAAAEAAAABAAAAFGJ0cnQAAAAAAAAYeAAAAvAAAAAYc3R0cwAAAAAAAAABAAAABQAACAAAAAAU"
    "c3RzcwAAAAAAAAABAAAAAQAAADhjdHRzAAAAAAAAAAUAAAABAAAQAAAAAAEAACgAAAAAAQAAEAAAAAAB"
    "AAAAAAAAAAEAAAgAAAAAHHN0c2MAAAAAAAAAAQAAAAEAAAAFAAAAAQAAAChzdHN6AAAAAAAAAAAAAAAF"
    "AAAALAAAAA4AAAAMAAAADAAAAAwAAAAUc3RjbwAAAAAAAAABAAADpQAAAGF1ZHRhAAAAWW1ldGEAAAAA"
    "AAAAIWhkbHIAAAAAAAAAAG1kaXJhcHBsAAAAAAAAAAAAAAAALGlsc3QAAAAkqXRvbwAAABxkYXRhAAAA"
    "AQAAAABMYXZmNjEuNy4xMDMAAAAIZnJlZQAAAGZtZGF0AAAAKGWIhAAS//7oyfzLLXnmdRqJlloPlacc"
    "wj0dI/65B2ZLyCHBWQeLicEAAAAKQZokbEP//qmdNAAAAAhBnkJ4gh8CxwAAAAgBnmF0Q/8ExAAAAAgB"
    "nmNqQ/8ExQ=="
)


def check(condition, label):
    if not condition:
        raise RuntimeError(label)


def main():
    global stage
    check(os.environ.get("ACTIVITYMAP_RESTORED_LAB_ONLY") == "YES",
          "Confirm the running API uses the isolated Restore Lab")
    with httpx.Client(base_url=BASE, timeout=30, trust_env=False,
                      follow_redirects=False) as client:
        def call(method, path, status=200, token=None, body=None, raw=None, mime="image/jpeg"):
            global stage
            stage = method + " " + path
            headers = {"Authorization": "Bearer " + token} if token else {}
            if raw is not None:
                headers["Content-Type"] = mime
            response = client.request(method, path, headers=headers,
                                      json=body, content=raw)
            check(response.status_code == status,
                  f"expected HTTP {status}, got HTTP {response.status_code}")
            if status >= 400:
                return None
            if response.headers.get("content-type", "").startswith("image/"):
                return response.content
            return response.json()

        def api(method, path, **kwargs):
            return call(method, "/api/v1" + path, **kwargs)

        check(call("GET", "/health")["status"] == "ok", "health")
        check(call("GET", "/ready")["status"] == "ready", "readiness")
        api("GET", "/me", status=401)
        nonce = uuid4().hex[:16]

        def account(suffix):
            email = f"amtest{nonce}{suffix}@example.com"
            password = secrets.token_urlsafe(24)
            username = f"amtest{nonce}{suffix}"
            api("POST", "/auth/register", body={
                "email": email, "password": password,
                "display_name": "HTTP acceptance " + suffix,
                "username": username,
            })
            session = api("POST", "/auth/login", body={
                "email": email, "password": password,
            })
            token = session["access_token"]
            me = api("GET", "/me", token=token)
            check(me["username"] == username, "signup username")
            check("email" not in me and "token" not in me, "profile privacy")
            return me["id"], session

        a, first = account("a")
        b, second = account("b")
        check(a != b, "distinct fixture accounts")
        refreshed = api("POST", "/auth/refresh", body={
            "refresh_token": first["refresh_token"],
        })
        owner = refreshed["access_token"]
        member = second["access_token"]
        check(api("GET", "/me", token=owner)["id"] == a, "refresh identity")
        print("PASS: registration, login, username, refresh and anonymous denial", flush=True)

        event = None
        cancelled = False
        try:
            now = datetime.now(timezone.utc)
            draft = {
                "title": "HTTP acceptance " + nonce, "description": "Synthetic local fixture",
                "category": "Study", "latitude": 37.55, "longitude": 127.07,
                "location_name": "Fixture campus",
                "start_at": (now + timedelta(hours=1)).isoformat(),
                "end_at": (now + timedelta(hours=2)).isoformat(),
                "capacity": 5, "registration_open": True, "attendance_enabled": False,
            }
            result = api("POST", "/activities", status=201, token=owner, body=draft)
            event = result["id"]
            check(result["organizer_id"] == a, "organizer identity")
            path = "/activities/" + event
            check(any(row["id"] == event for row in api("GET", "/activities")), "discovery")
            api("GET", path + "/messages", status=403, token=member)
            api("POST", path + "/messages", status=403, token=member, body={"content": "denied"})
            api("POST", path + "/join", token=member)
            check(api("GET", path + "/chat-access", token=member)["status"] == "ACTIVE", "member access")
            check(any(row["activity_id"] == event for row in api("GET", "/me/activities", token=member)), "My Events")
            fav = api("POST", "/me/favorite-activities/" + event + "/toggle", token=member)
            check(fav["favorite"] is True, "favorite toggle")
            check(event in api("GET", "/me/favorite-activities", token=member), "favorite list")
            check(event not in api("GET", "/me/favorite-activities", token=owner), "favorite isolation")
            print("PASS: discovery, join, outsider denial and favorites isolation", flush=True)

            original = api("POST", path + "/messages", status=201, token=owner, body={"content": "HTTP group original"})
            reply = api("POST", path + "/messages", status=201, token=member,
                        body={"content": "HTTP group reply", "reply_to_id": original["id"]})
            check(reply["reply_to_id"] == original["id"], "reply reference")
            check(any(row["id"] == reply["id"] for row in api("GET", path + "/messages", token=owner)), "group delivery")
            api("PATCH", path + "/messages/" + original["id"], status=403, token=member,
                body={"content": "denied edit"})
            edited = api("PATCH", path + "/messages/" + reply["id"], token=member, body={"content": "HTTP edited"})
            check(edited["content"] == "HTTP edited", "own edit")
            print("PASS: real group send, reply, history and edit authorization", flush=True)

            dm = "/me/direct-messages/"
            api("POST", dm + a, status=403, token=member, body={"content": "denied DM"})
            check(api("POST", "/me/friends/action", token=member, body={
                "target_id": a, "action": "send", "activity_id": event,
            })["status"] == "outgoing", "friend request")
            check(api("POST", "/me/friends/action", token=owner, body={
                "target_id": b, "action": "accept",
            })["status"] == "friends", "friend accept")
            direct = api("POST", dm + b, status=201, token=owner, body={"content": "HTTP direct"})
            check(any(row["id"] == direct["id"] for row in api("GET", dm + a, token=member)), "DM delivery")
            api("POST", "/me/blocks/action", token=member, body={"target_id": a, "action": "block", "activity_id": event})
            api("GET", dm + b, status=403, token=owner)
            api("POST", dm + a, status=403, token=member, body={"content": "denied after block"})
            print("PASS: friendship, direct messaging and bidirectional block", flush=True)

            api("PUT", path + "/group-settings", token=owner, body={
                "allow_photos": True, "allow_videos": False, "review_media": False,
            })
            picture = io.BytesIO()
            Image.new("RGB", (96, 96), (40, 80, 120)).save(picture, format="JPEG")
            media = api("POST", path + "/media/raw", status=201, token=owner, raw=picture.getvalue())
            check(media["media"]["status"] == "visible", "published photo")
            media_path = path + "/media/" + media["id"]
            downloaded = api("GET", media_path, token=member)
            with Image.open(io.BytesIO(downloaded)) as image:
                check(image.format == "JPEG", "real JPEG response")
                image.verify()
            api("GET", media_path, status=401)
            print("PASS: actual JPEG upload, Storage download and anonymous denial", flush=True)

            video = base64.b64decode(VIDEO_FIXTURE, validate=True)
            api("POST", path + "/media/raw", status=403, token=owner,
                raw=video, mime="video/mp4")
            api("PUT", path + "/group-settings", token=owner, body={
                "allow_photos": True, "allow_videos": True, "review_media": False,
            })
            clip = api("POST", path + "/media/raw", status=201, token=owner,
                       raw=video, mime="video/mp4")
            check(clip["media"]["kind"] == "video" and clip["media"]["status"] == "visible",
                  "published video")
            video_path = path + "/media/" + clip["id"] + "/video-link"
            api("POST", video_path, status=401)
            signed = api("POST", video_path, token=member)["url"]
            parsed = urlsplit(signed)
            check(parsed.scheme == "http" and parsed.netloc == "127.0.0.1:54321"
                  and parsed.path.startswith("/storage/v1/object/sign/")
                  and not parsed.fragment and bool(parsed.query), "local signed storage URL")
            stage = "GET signed local video (URL hidden)"
            video_response = client.get(signed)
            check(video_response.status_code == 200, "signed video download status")
            check(video_response.content == video, "downloaded MP4 bytes match")
            print("PASS: real MP4 upload, signed download, disabled-video and anonymous denial", flush=True)

            api("DELETE", path + "/join", token=member)
            api("GET", path + "/chat-access", status=403, token=member)
            api("GET", media_path, status=403, token=member)
            api("POST", video_path, status=403, token=member)
            api("PATCH", path + "/state", token=owner, body={"status": "CANCELLED"})
            cancelled = True
            api("GET", path + "/chat-access", status=403, token=owner)
            api("POST", path + "/messages", status=403, token=owner, body={"content": "denied after cancel"})
            api("GET", media_path, status=403, token=owner)
            api("POST", video_path, status=403, token=owner)
            check(not any(row["id"] == event for row in api("GET", "/activities")), "cancelled event undiscoverable")
            print("PASS: leave and immediate cancellation revoke chat and media", flush=True)
        finally:
            if event and not cancelled:
                failed_stage = stage
                try:
                    api("PATCH", "/activities/" + event + "/state", token=owner, body={"status": "CANCELLED"})
                    print("Cleanup: synthetic event cancelled", flush=True)
                except Exception:
                    print("WARNING: synthetic event cancellation not confirmed", flush=True)
                stage = failed_stage
        print("PASS: local HTTP E2E; synthetic accounts and cancelled fixture retained only in Restore Lab")


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        # No response bodies, tokens, passwords or provider exception details.
        print("BLOCKED:", stage, "|", str(error) if type(error) is RuntimeError else type(error).__name__,
              file=sys.stderr)
        raise SystemExit(1) from None
