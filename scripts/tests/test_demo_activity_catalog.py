import sys
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from demo_activity_catalog import make_drafts, main

class DemoCatalogTest(unittest.TestCase):
    def test_ten_unique_categories_match_mobile_catalog(self):
        now = datetime(2026, 11, 29, tzinfo=timezone.utc)
        drafts = make_drafts(now)
        self.assertEqual(len(drafts), 10)
        categories = {item["category"] for item in drafts}
        self.assertEqual(len(categories), 10)
        source = (Path(__file__).resolve().parents[2] / "mobile/categoryCounts109.ts").read_text(encoding="utf-8")
        catalog = source.split("export const ACTIVITY_CATEGORIES = [", 1)[1].split("] as const", 1)[0]
        import re
        self.assertEqual(categories, set(re.findall(r"'([^']+)'", catalog)))
        for draft in drafts:
            self.assertTrue(draft["title"].startswith("[DEMO] "))
            start = datetime.fromisoformat(draft["start_at"])
            end = datetime.fromisoformat(draft["end_at"])
            self.assertTrue(now < start < end < now + timedelta(days=14))
            self.assertFalse(draft["attendance_enabled"])

    def test_preview_does_not_call_api(self):
        with patch("sys.argv", ["demo_activity_catalog.py"]), patch("builtins.print"), patch("demo_activity_catalog.request") as api:
            main()
            api.assert_not_called()

    def test_apply_without_opt_in_refuses_before_network(self):
        with patch("sys.argv", ["demo_activity_catalog.py", "--apply"]), patch.dict("os.environ", {}, clear=True), patch("demo_activity_catalog.request") as api:
            with self.assertRaises(RuntimeError):
                main()
            api.assert_not_called()

    def test_apply_refuses_shared_staging(self):
        env = {"ACTIVITYMAP_TEST_ONLY": "YES", "ACTIVITYMAP_ISOLATED_TEST_PROJECT": "YES",
               "ACTIVITYMAP_API_BASE_URL": "https://activitymap-api-staging.onrender.com",
               "ACTIVITYMAP_TEST_ALLOWED_ORIGIN": "https://activitymap-api-staging.onrender.com"}
        with patch("sys.argv", ["demo_activity_catalog.py", "--apply"]), patch.dict("os.environ", env, clear=True), patch("demo_activity_catalog.request") as api:
            with self.assertRaises(RuntimeError):
                main()
            api.assert_not_called()
