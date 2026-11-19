"""Offline contracts for the staging smoke-test URL routing."""
import io
import sys
import unittest
import urllib.error
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from smoke_staging import (ApiFailure, RefuseRedirect, endpoint_url, request,
                           validated_base_url, require_isolated_target, main)


class SmokeRoutingTest(unittest.TestCase):
    def test_staging_origin_allows_https_or_local_loopback(self):
        for origin in (
            "https://api.activitymap.example",
            "https://api.activitymap.example:8443/",
            "http://localhost:8000/",
            "http://127.0.0.1:8000",
            "http://[::1]:8000",
        ):
            with self.subTest(origin=origin):
                self.assertEqual(validated_base_url(origin), origin.rstrip("/"))

    def test_staging_origin_blocks_insecure_or_ambiguous_targets(self):
        for origin in (
            "http://192.168.1.23:8000", "http://api.activitymap.example",
            "https://user:password@api.activitymap.example",
            "https://api.activitymap.example?token=secret",
            "https://api.activitymap.example/#fragment",
            "https://api.activitymap.example/api/v1",
            "https://api.activitymap.example/..",
            "https://api.activitymap.example:broken",
            "https://api.activitymap.example:99999",
            "https://api.activitymap.example\\nX-Injected: value",
            "ftp://api.activitymap.example",
            "https://", "",
        ):
            with self.subTest(origin=origin):
                with self.assertRaises(RuntimeError):
                    validated_base_url(origin)

    def test_mutating_smoke_requires_explicit_isolated_project(self):
        base = "https://isolated-test-api.example"
        with self.assertRaisesRegex(RuntimeError, "ISOLATED_TEST_PROJECT"):
            require_isolated_target(base, isolated="", allowed_origin=base)
        with self.assertRaisesRegex(RuntimeError, "TEST_ALLOWED_ORIGIN"):
            require_isolated_target(base, isolated="YES", allowed_origin="")
        with self.assertRaisesRegex(RuntimeError, "does not match"):
            require_isolated_target(base, isolated="YES",
                                    allowed_origin="https://wrong.example")
        require_isolated_target(base, isolated="YES", allowed_origin=base)

    def test_shared_activitymap_staging_cannot_receive_test_writes(self):
        base = "https://activitymap-api-staging.onrender.com"
        with self.assertRaisesRegex(RuntimeError, "shared ActivityMap staging"):
            require_isolated_target(base, isolated="YES", allowed_origin=base)

    def test_invalid_allowlist_never_echoes_token(self):
        with self.assertRaises(RuntimeError) as raised:
            require_isolated_target("https://isolated-test-api.example",
                                    isolated="YES",
                                    allowed_origin="https://user:private-token@example.com")
        self.assertNotIn("private-token", str(raised.exception))

    def test_main_refuses_to_authenticate_when_isolation_not_confirmed(self):
        from unittest.mock import patch
        environ = {
            "ACTIVITYMAP_TEST_ONLY": "YES",
            "ACTIVITYMAP_API_BASE_URL": "https://isolated-test-api.example",
        }
        with patch.dict("os.environ", environ, clear=True):
            with patch("smoke_staging.request") as network:
                with self.assertRaisesRegex(RuntimeError, "ISOLATED_TEST_PROJECT"):
                    main()
                network.assert_not_called()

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
