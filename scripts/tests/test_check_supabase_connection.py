"""Offline regressions for the read-only Supabase staging preflight."""
import io
from pathlib import Path
import sys
import tempfile
import unittest
from urllib import error, request

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from check_supabase_connection import (
    RefuseRedirect, check_data_api, env_values, validate_key, validate_origin,
)


class DummyResponse:
    status = 200
    def __enter__(self):
        return self
    def __exit__(self, *args):
        return False
    def read(self, limit):
        return b'[]'


class DummyOpener:
    def __init__(self):
        self.req = None
    def open(self, req, timeout):
        self.req = req
        assert timeout == 12
        return DummyResponse()


class SupabasePreflightTests(unittest.TestCase):
    def test_safe_project_origin(self):
        self.assertEqual(validate_origin('https://test-project.supabase.co/'),
                         'https://test-project.supabase.co')
        for uri in ('http://test.supabase.co', 'https://evil.example',
                    'https://test.supabase.co@evil.example',
                    'https://user:pass@test.supabase.co',
                    'https://test.supabase.co/rest/v1',
                    'https://test.supabase.co?key=secret'):
            with self.subTest(uri=uri), self.assertRaises(ValueError):
                validate_origin(uri)

    def test_rejects_secret_or_service_key(self):
        for key in ('sb_secret_' + 'x' * 48, '', 'not-a-key'):
            with self.subTest(key=key[:8]), self.assertRaises(ValueError):
                validate_key(key)
        self.assertEqual(validate_key('sb_publishable_' + 'x' * 48), 'sb_publishable_' + 'x' * 48)

    def test_data_api_request_is_read_only(self):
        opener = DummyOpener()
        self.assertEqual(check_data_api('https://demo.supabase.co',
                                        'sb_publishable_' + 'x' * 48, opener), 0)
        req = opener.req
        self.assertEqual(req.get_method(), 'GET')
        self.assertEqual(req.full_url, 'https://demo.supabase.co/rest/v1/activities?select=id&limit=1')
        self.assertNotIn('Authorization', req.headers)
        self.assertTrue(req.get_header('Apikey').startswith('sb_publishable_'))

    def test_redirect_is_refused(self):
        req = request.Request('https://test.supabase.co/rest/v1/activities')
        self.assertIsNone(RefuseRedirect().redirect_request(
            req, None, 302, 'Found', {}, 'https://unexpected.example/key'))

    def test_http_error_does_not_echo_secrets(self):
        class Rejected:
            def open(self, req, timeout):
                raise error.HTTPError(req.full_url, 401, 'secret detail', {}, io.BytesIO(b'private-value'))
        with self.assertRaises(RuntimeError) as raised:
            check_data_api('https://demo.supabase.co', 'sb_publishable_' + 'x' * 48, Rejected())
        self.assertIn('HTTP 401', str(raised.exception))
        self.assertNotIn('private-value', str(raised.exception))

    def test_env_file_does_not_evaluate_values(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / '.env'
            path.write_text('SUPABASE_URL="https://demo.supabase.co"\n'
                            'SUPABASE_ANON_KEY=public\nOTHER=private\n')
            self.assertEqual(env_values(path), {
                'SUPABASE_URL': 'https://demo.supabase.co', 'SUPABASE_ANON_KEY': 'public'})


if __name__ == '__main__':
    unittest.main()
