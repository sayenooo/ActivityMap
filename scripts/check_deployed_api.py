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
V107_ROUTES = {
    '/api/v1/activities/{activity_id}/members/{member_id}/admin': 'put',
    '/api/v1/activities/{activity_id}/members/{member_id}': 'delete',
    '/api/v1/activities/{activity_id}/removed-members': 'get',
    '/api/v1/activities/{activity_id}/members/{member_id}/allow-rejoin': 'post',
}

V245_REACTION_ROUTES = {
    '/api/v1/activities/{activity_id}/messages/reactions/quick-heart': 'post',
    '/api/v1/activities/{activity_id}/messages/reactions': 'post',
}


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


def probe(base: str = DEFAULT_BASE, *, opener=None, require_group_admin_v107=False, require_quick_heart_v245=False) -> list[tuple[str, int]]:
    base = origin(base)
    http = opener or request.build_opener(RefuseRedirect())
    results = []
    endpoints = [
        ('/health', 200, 75),
        ('/ready', 200, 25),
        ('/api/v1/activities', 200, 25),
        ('/api/v1/me', 401, 25),
        ('/api/v1/me/chat-notifications', 401, 25),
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
            if path == '/openapi.json' and require_group_admin_v107:
                routes = payload.get('paths', {}) if isinstance(payload, dict) else {}
                for route, method in V107_ROUTES.items():
                    if not isinstance(routes.get(route), dict) or method not in routes[route]:
                        raise RuntimeError('Deployed API is missing required v107 group moderation route')
            if path == '/openapi.json' and require_quick_heart_v245:
                routes = payload.get('paths', {}) if isinstance(payload, dict) else {}
                for route, method in V245_REACTION_ROUTES.items():
                    if not isinstance(routes.get(route), dict) or method not in routes[route]:
                        raise RuntimeError('Deployed API is missing required v245 quick-heart or legacy toggle route')
        results.append((path, status))
    return results


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--base-url', default=os.environ.get('ACTIVITYMAP_API_BASE_URL', DEFAULT_BASE))
    parser.add_argument('--require-group-admin-v107', action='store_true',
                        help='Require deployed API schema with v107 group moderation routes')
    parser.add_argument('--require-quick-heart-v245', action='store_true',
                        help='Require both v245 add-only heart and legacy toggle POST routes')
    args = parser.parse_args()
    results = probe(args.base_url, require_group_admin_v107=args.require_group_admin_v107,
                    require_quick_heart_v245=args.require_quick_heart_v245)
    for path, status in results:
        print(f'PASS HTTP {status}: {path}')
    print('PASS: deployed API liveness, database readiness, public data and authentication guard')
    if args.require_group_admin_v107:
        print('PASS: required v107 moderation routes are available in the OpenAPI contract')
    if args.require_quick_heart_v245:
        print('PASS: v245 add-only quick heart and legacy reaction toggle routes published')
    print('NOTE: no authenticated notifications, login, join, chat or check-in were tested')


if __name__ == '__main__':
    try:
        main()
    except (RuntimeError, ValueError) as exc:
        print('FAIL: ' + str(exc))
        raise SystemExit(1) from None
