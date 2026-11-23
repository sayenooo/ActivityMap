"""Offline tests for a credential-free staging endpoint probe."""
import io
from pathlib import Path
import sys
import unittest
from urllib import error, request

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from check_deployed_api import RefuseRedirect, origin, probe, V107_ROUTES, V245_REACTION_ROUTES


class Reply:
    def __init__(self, body, status=200):
        self.status, self.body = status, body
    def __enter__(self):
        return self
    def __exit__(self, *args):
        return False
    def read(self, _max):
        return self.body


class FakeOpener:
    def __init__(self, responses):
        self.responses = iter(responses)
        self.requests = []
    def open(self, req, timeout):
        self.requests.append((req, timeout))
        response = next(self.responses)
        if isinstance(response, Exception):
            raise response
        return response


def success():
    return [Reply(b'{"status":"ok"}'), Reply(b'{"status":"ready"}'), Reply(b'[]'),
            error.HTTPError('https://example.com/api/v1/me', 401, 'Unauthorized', {}, io.BytesIO(b'')),
            error.HTTPError('https://example.com/api/v1/me/chat-notifications', 401, 'Unauthorized', {}, io.BytesIO(b'')),
            Reply(b'{"paths":{"/api/v1/activities":{}}}')]


class DeployedApiProbeTests(unittest.TestCase):
    def test_https_only_and_no_embedded_url_parts(self):
        self.assertEqual(origin(' https://example.com/ '), 'https://example.com')
        for bad in ('http://example.com', 'https://me:secret@example.com',
                    'https://example.com/api/v1', 'https://example.com?secret=value',
                    'https://example.com/#frag', ''):
            with self.subTest(bad=bad), self.assertRaises(ValueError):
                origin(bad)

    def test_reads_only_six_probes_and_checks_private_me_and_notifications(self):
        mock = FakeOpener(success())
        output = probe('https://example.com', opener=mock)
        self.assertEqual(len(output), 6)
        self.assertEqual(output[3], ('/api/v1/me', 401))
        self.assertEqual(output[4], ('/api/v1/me/chat-notifications', 401))
        self.assertTrue(all(req.get_method() == 'GET' for req, _ in mock.requests))
        self.assertTrue(all('Authorization' not in req.headers for req, _ in mock.requests))
        self.assertEqual(mock.requests[0][1], 75)

    def test_deployed_v107_contract_can_be_confirmed_without_auth_or_writes(self):
        import json
        replies = success()
        methods = {route: {verb: {}} for route, verb in V107_ROUTES.items()}
        replies[5] = Reply(json.dumps({'paths': {'/api/v1/activities': {}, **methods}}).encode())
        mock = FakeOpener(replies)
        output = probe('https://example.com', opener=mock, require_group_admin_v107=True)
        self.assertEqual(len(output), 6)
        self.assertTrue(all(req.get_method() == 'GET' for req, _ in mock.requests))
        self.assertTrue(all('Authorization' not in req.headers for req, _ in mock.requests))

    def test_deployed_old_api_cannot_masquerade_as_v107(self):
        with self.assertRaisesRegex(RuntimeError, 'missing required v107'):
            probe('https://example.com', opener=FakeOpener(success()),
                  require_group_admin_v107=True)

    def test_moderation_route_must_support_correct_http_method(self):
        import json
        replies = success()
        methods = {route: {verb: {}} for route, verb in V107_ROUTES.items()}
        first = next(iter(V107_ROUTES))
        methods[first] = {'get': {}}
        replies[5] = Reply(json.dumps({'paths': {'/api/v1/activities': {}, **methods}}).encode())
        with self.assertRaisesRegex(RuntimeError, 'missing required v107'):
            probe('https://example.com', opener=FakeOpener(replies),
                  require_group_admin_v107=True)


    def test_v245_route_and_legacy_toggle_appear_together(self):
        import json
        replies = success()
        paths = {route: {method: {}} for route, method in V245_REACTION_ROUTES.items()}
        replies[5] = Reply(json.dumps({'paths': {'/api/v1/activities': {}, **paths}}).encode())
        mock = FakeOpener(replies)
        self.assertEqual(len(probe('https://example.com', opener=mock,
                                   require_quick_heart_v245=True)), 6)
        self.assertTrue(all(req.get_method() == 'GET' for req, _ in mock.requests))
        self.assertTrue(all('Authorization' not in req.headers for req, _ in mock.requests))

    def test_v245_old_api_is_explicitly_rejected(self):
        with self.assertRaisesRegex(RuntimeError, 'missing required v245'):
            probe('https://example.com', opener=FakeOpener(success()),
                  require_quick_heart_v245=True)

    def test_v245_wrong_http_method_fails(self):
        import json
        replies = success()
        paths = {route: {method: {}} for route, method in V245_REACTION_ROUTES.items()}
        path = '/api/v1/activities/{activity_id}/messages/reactions/quick-heart'
        paths[path] = {'get': {}}
        replies[5] = Reply(json.dumps({'paths': {'/api/v1/activities': {}, **paths}}).encode())
        with self.assertRaisesRegex(RuntimeError, 'missing required v245'):
            probe('https://example.com', opener=FakeOpener(replies),
                  require_quick_heart_v245=True)

    def test_v245_missing_legacy_toggle_fails(self):
        import json
        replies = success()
        path = '/api/v1/activities/{activity_id}/messages/reactions/quick-heart'
        replies[5] = Reply(json.dumps({'paths': {'/api/v1/activities': {},
                                                 path: {'post': {}}}}).encode())
        with self.assertRaisesRegex(RuntimeError, 'missing required v245'):
            probe('https://example.com', opener=FakeOpener(replies),
                  require_quick_heart_v245=True)

    def test_v245_optional_flag_preserves_legacy_probe(self):
        self.assertEqual(len(probe('https://example.com',
                                  opener=FakeOpener(success()))), 6)

    def test_private_notifications_must_reject_anonymous_caller(self):
        replies = success()
        replies[4] = Reply(b'[]')
        with self.assertRaisesRegex(RuntimeError, 'expected HTTP 401'):
            probe('https://example.com', opener=FakeOpener(replies))

    def test_failed_database_readiness_is_not_reported_as_success(self):
        mock = FakeOpener([Reply(b'{"status":"ok"}'),
                           error.HTTPError('https://example.com/ready', 503, 'Error', {}, io.BytesIO(b'secret'))])
        with self.assertRaisesRegex(RuntimeError, 'expected HTTP 200, received HTTP 503') as raised:
            probe('https://example.com', opener=mock)
        self.assertNotIn('secret', str(raised.exception))

    def test_public_discovery_must_be_a_list(self):
        mock = FakeOpener([Reply(b'{"status":"ok"}'), Reply(b'{"status":"ready"}'), Reply(b'{}')])
        with self.assertRaisesRegex(RuntimeError, 'expected activity list'):
            probe('https://example.com', opener=mock)

    def test_redirects_are_not_followed(self):
        self.assertIsNone(RefuseRedirect().redirect_request(
            request.Request('https://example.com/health'), None, 302, 'Found', {},
            'https://example.org/other'))

    def test_unexpected_authenticated_endpoint_is_not_accepted(self):
        replies = success()
        replies[3] = Reply(b'{}')
        with self.assertRaisesRegex(RuntimeError, 'expected HTTP 401'):
            probe('https://example.com', opener=FakeOpener(replies))


if __name__ == '__main__':
    unittest.main()
