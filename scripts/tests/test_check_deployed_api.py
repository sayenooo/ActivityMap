"""Offline tests for a credential-free staging endpoint probe."""
import io
from pathlib import Path
import sys
import unittest
from urllib import error, request

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from check_deployed_api import RefuseRedirect, origin, probe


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
            Reply(b'{"paths":{"/api/v1/activities":{}}}')]


class DeployedApiProbeTests(unittest.TestCase):
    def test_https_only_and_no_embedded_url_parts(self):
        self.assertEqual(origin(' https://example.com/ '), 'https://example.com')
        for bad in ('http://example.com', 'https://me:secret@example.com',
                    'https://example.com/api/v1', 'https://example.com?secret=value',
                    'https://example.com/#frag', ''):
            with self.subTest(bad=bad), self.assertRaises(ValueError):
                origin(bad)

    def test_reads_only_five_probes_and_checks_unauthorized_me(self):
        mock = FakeOpener(success())
        output = probe('https://example.com', opener=mock)
        self.assertEqual(len(output), 5)
        self.assertEqual(output[3], ('/api/v1/me', 401))
        self.assertTrue(all(req.get_method() == 'GET' for req, _ in mock.requests))
        self.assertTrue(all('Authorization' not in req.headers for req, _ in mock.requests))
        self.assertEqual(mock.requests[0][1], 75)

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
