"""Offline contracts for the staging smoke-test URL routing."""
import io
import sys
import unittest
import urllib.error
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from smoke_staging import ApiFailure, RefuseRedirect, endpoint_url, request


class SmokeRoutingTest(unittest.TestCase):
    def test_liveness_and_readiness_are_at_root(self):
        base = "https://staging.example"
        self.assertEqual(endpoint_url(base, "/health"), base + "/health")
        self.assertEqual(endpoint_url(base, "/ready"), base + "/ready")

    def test_application_routes_keep_v1_prefix(self):
        self.assertEqual(endpoint_url("https://staging.example", "/auth/login"),
                         "https://staging.example/api/v1/auth/login")
        self.assertEqual(endpoint_url("https://staging.example", "/activities"),
                         "https://staging.example/api/v1/activities")

    def test_http_error_does_not_leak_backend_response(self):
        error = urllib.error.HTTPError(
            "https://staging.example/api/v1/auth/login",
            403, "Forbidden", {},
            io.BytesIO(b'{"detail":"private password=never-print-me"}'),
        )
        with patch("smoke_staging.urllib.request.build_opener") as build:
            build.return_value.open.side_effect = error
            with self.assertRaises(ApiFailure) as result:
                request("https://staging.example", "POST", "/auth/login",
                        data={"email":"test@example.com","password":"sensitive"})
        self.assertEqual(result.exception.status, 403)
        self.assertEqual(str(result.exception), "HTTP 403: Request rejected")
        self.assertNotIn("never-print-me", str(result.exception))

    def test_redirects_are_refused_before_forwarding_credentials(self):
        original = urllib.request.Request(
            "https://staging.example/api/v1/auth/login",
            headers={"Authorization": "Bearer secret"},
        )
        redirected = RefuseRedirect().redirect_request(
            original, None, 302, "Found", {},
            "https://unexpected.example/capture",
        )
        self.assertIsNone(redirected)

    def test_invalid_relative_and_protocol_relative_paths_are_rejected(self):
        for path in ("ready", "//other-host.example/secret", ""):
            with self.subTest(path=path):
                with self.assertRaises(ValueError):
                    endpoint_url("https://staging.example", path)


if __name__ == "__main__":
    unittest.main()
