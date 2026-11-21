#!/usr/bin/env python3
"""Read-only Data API preflight for the isolated ActivityMap Supabase project.

No user login, writes or service-role credentials. The key is never printed.
Run from the repository root after configuring backend/.env.
"""
import base64
import json
import os
from pathlib import Path
import sys
from urllib import error, parse, request


class RefuseRedirect(request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def env_values(path: Path):
    """Read only the three expected .env keys without evaluating file content."""
    result = {}
    if not path.exists():
        return result
    for line in path.read_text(encoding='utf-8-sig').splitlines():
        stripped = line.strip()
        if not stripped or stripped.startswith('#') or '=' not in stripped:
            continue
        name, value = stripped.split('=', 1)
        name = name.strip()
        if name in ('SUPABASE_URL', 'SUPABASE_ANON_KEY', 'SUPABASE_PUBLISHABLE_KEY'):
            value = value.strip()
            if len(value) >= 2 and value[0] == value[-1] and value[0] in ('"', "'"):
                value = value[1:-1]
            result[name] = value
    return result


def validate_origin(raw: str) -> str:
    try:
        parsed = parse.urlsplit(raw.strip())
        hostname = parsed.hostname
        _ = parsed.port
    except ValueError:
        raise ValueError('Invalid Supabase project URL') from None
    if (parsed.scheme != 'https' or not hostname or
            not hostname.endswith('.supabase.co') or hostname == '.supabase.co' or
            parsed.username is not None or parsed.password is not None or
            parsed.path not in ('', '/') or parsed.query or parsed.fragment):
        raise ValueError('Expected a bare HTTPS *.supabase.co project origin')
    return f'https://{hostname}' + (f':{parsed.port}' if parsed.port else '')


def validate_key(key: str) -> str:
    value = key.strip()
    if value.startswith('sb_publishable_') and len(value) >= 32:
        return value
    if value.startswith('sb_secret_'):
        raise ValueError('Use a publishable/anon key, never a secret key')
    parts = value.split('.')
    if len(parts) == 3:
        try:
            payload = parts[1] + '=' * (-len(parts[1]) % 4)
            claims = json.loads(base64.urlsafe_b64decode(payload))
        except (ValueError, TypeError):
            raise ValueError('Unrecognized Supabase public API key') from None
        if claims.get('role') == 'anon':
            return value
    raise ValueError('Use a publishable key or a legacy anon key (never service_role)')


def check_data_api(origin: str, key: str, opener=None):
    base = validate_origin(origin)
    public_key = validate_key(key)
    url = base + '/rest/v1/activities?select=id&limit=1'
    req = request.Request(url, headers={
        'apikey': public_key,
        'Accept': 'application/json',
        'User-Agent': 'ActivityMap-staging-preflight/1.0',
    })
    try:
        http = opener or request.build_opener(RefuseRedirect())
        with http.open(req, timeout=12) as response:
            if response.status != 200:
                raise RuntimeError('Supabase Data API returned a non-200 response')
            body = response.read(262144)
    except error.HTTPError as exc:
        # Do not print response bodies, URLs or headers: they might contain tokens.
        raise RuntimeError(f'Supabase Data API rejected the request (HTTP {exc.code})') from None
    except (error.URLError, TimeoutError, OSError):
        raise RuntimeError('Supabase Data API unavailable; check network and project configuration') from None
    try:
        rows = json.loads(body)
    except (ValueError, TypeError):
        raise RuntimeError('Supabase Data API did not return JSON') from None
    if not isinstance(rows, list):
        raise RuntimeError('Expected an activity list; check exposed schema and SELECT grants')
    return len(rows)


def main():
    defaults = env_values(Path(__file__).resolve().parents[1] / 'backend' / '.env')
    origin = os.environ.get('SUPABASE_URL') or defaults.get('SUPABASE_URL', '')
    key = (os.environ.get('SUPABASE_PUBLISHABLE_KEY') or
           os.environ.get('SUPABASE_ANON_KEY') or
           defaults.get('SUPABASE_PUBLISHABLE_KEY') or defaults.get('SUPABASE_ANON_KEY', ''))
    if not origin or not key:
        raise RuntimeError('Set SUPABASE_URL and a public API key in backend/.env')
    check_data_api(origin, key)
    print('PASS: HTTPS Supabase Data API reachable; anonymous activity SELECT returned JSON')
    print('NOTE: Auth, backend deployment, Android and RFID still require separate tests')


if __name__ == '__main__':
    try:
        main()
    except (RuntimeError, ValueError) as exc:
        print('FAIL: ' + str(exc), file=sys.stderr)
        raise SystemExit(1) from None
