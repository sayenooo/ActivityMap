"""Offline contracts for the staging smoke-test URL routing."""
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from smoke_staging import endpoint_url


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

    def test_invalid_relative_and_protocol_relative_paths_are_rejected(self):
        for path in ("ready", "//other-host.example/secret", ""):
            with self.subTest(path=path):
                with self.assertRaises(ValueError):
                    endpoint_url("https://staging.example", path)


if __name__ == "__main__":
    unittest.main()
