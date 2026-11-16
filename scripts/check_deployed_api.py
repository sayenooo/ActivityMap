#!/usr/bin/env python3
"""Read-only, no-credentials acceptance check for the deployed ActivityMap API.

Run from repository root:
    python scripts/check_deployed_api.py

No user accounts, writes or credentials are required. The live server may
need extra time on the first request if the free-tier host was sleeping.
"""
import argparse
import json
import os
from urllib import error, parse, request

DEFAULT_BASE = 'https://activitymap-api-staging.onrender.com'


class RefuseRedirect(request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def origin(value: str) -> str:
    try:
        parsed = parse.urlsplit(value.strip())
        hostname = parsed.hostname
        _ = parsed.port
    except ValueError:
        raise ValueError('Invalid API origin') from None
    if (parsed.scheme != 'https' or not hostname or parsed.username is not None or
            parsed.password is not None or parsed.path not in ('', '/') or
            parsed.query or parsed.fragment):
        raise ValueError('API must be a bare HTTPS origin without credentials or paths')
    return parsed.scheme + '://' + parsed.netloc


def probe(base: str = DEFAULT_BASE, *, opener=None) -> list[tuple[str, int]]:
    base = origin(base)
    http = opener or request.build_opener(RefuseRedirect())
    results = []
    endpoints = [
        ('/health', 200, 75),
        ('/ready', 200, 25),
        ('/api/v1/activities', 200, 25),
        ('/api/v1/me', 401, 25),
        ('/openapi.json', 200, 25),
    ]
    for path, expected, timeout in endpoints:
        req = request.Request(base + path, method='GET', headers={
            'Accept': 'application/json',
            'User-Agent': 'ActivityMap-staging-api-check/1.0',
        })
        try:
            with http.open(req, timeout=timeout) as resp:
                status = resp.status
                body = resp.read(2_000_001)
        except error.HTTPError as exc:
            status, body = exc.code, b''
        except (error.URLError, TimeoutError, OSError):
            raise RuntimeError(f'{path}: network unavailable or request timed out') from None
        if status != expected:
            raise RuntimeError(f'{path}: expected HTTP {expected}, received HTTP {status}')
        if len(body) > 2_000_000:
            raise RuntimeError(f'{path}: unexpectedly large JSON payload')
        if status == 200:
            try:
                payload = json.loads(body)
            except (TypeError, ValueError):
                raise RuntimeError(f'{path}: response was not JSON') from None
            if path == '/health' and payload != {'status': 'ok'}:
                raise RuntimeError(f'{path}: unexpected health response')
            if path == '/ready' and payload != {'status': 'ready'}:
                raise RuntimeError(f'{path}: database readiness not confirmed')
            if path == '/api/v1/activities' and not isinstance(payload, list):
                raise RuntimeError(f'{path}: expected activity list')
            if path == '/openapi.json' and (
                    not isinstance(payload, dict) or
                    '/api/v1/activities' not in payload.get('paths', {})):
                raise RuntimeError(f'{path}: API contract missing activities')
        results.append((path, status))
    return results


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--base-url', default=os.environ.get('ACTIVITYMAP_API_BASE_URL', DEFAULT_BASE))
    args = parser.parse_args()
    results = probe(args.base_url)
    for path, status in results:
        print(f'PASS HTTP {status}: {path}')
    print('PASS: deployed API liveness, database readiness, public data and authentication guard')
    print('NOTE: no login/join/chat or device check-in was performed')


if __name__ == '__main__':
    try:
        main()
    except (RuntimeError, ValueError) as exc:
        print('FAIL: ' + str(exc))
        raise SystemExit(1) from None
