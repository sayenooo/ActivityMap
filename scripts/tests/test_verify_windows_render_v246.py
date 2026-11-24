"""v246: Windows preflight must reject a healthy but incompatible old backend.

These are source-contract tests for the PowerShell orchestration; the separate
check_deployed_api tests execute the actual read-only HTTP probe against fakes.
A native Windows invocation remains a distinct acceptance requirement.
"""
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[2]
SOURCE = (ROOT / 'scripts' / 'verify_windows.ps1').read_text(encoding='utf-8')
PROBE = (ROOT / 'scripts' / 'check_deployed_api.py').read_text(encoding='utf-8')


class WindowsRenderGateV246Tests(unittest.TestCase):
    def test_v245_option_exposed_but_does_not_alter_mobile_only(self):
        self.assertIn('[switch]$RequireQuickHeartV245', SOURCE)
        self.assertIn('$MobileOnly -and ($CheckSupabase -or $CheckRender -or $RequireQuickHeartV245)', SOURCE)
        self.assertIn('-MobileOnly for full verification', SOURCE)

    def test_explicit_v245_flag_never_succeeds_without_render_probe(self):
        self.assertIn('if ($RequireQuickHeartV245 -and -not $CheckRender)', SOURCE)
        self.assertIn('requires -CheckRender', SOURCE)

    def test_v245_automatically_required_for_chat_feature_branch(self):
        self.assertIn("$chatFeatureBranch192 = 'feat/telegram-inspired-chat-v178-20261122'", SOURCE)
        self.assertIn('$requireQuickHeart246 = $RequireQuickHeartV245 -or', SOURCE)
        self.assertIn('($branchName246 -eq $chatFeatureBranch192)', SOURCE)
        self.assertIn('git -C $root branch --show-current', SOURCE)
        self.assertIn("$branchName246 = ($branch246 -join '').Trim()", SOURCE)
        self.assertNotIn('$actualBranchName175', SOURCE)

    def test_release_check_verifies_local_rpc_and_migration_exist(self):
        self.assertIn('20261123_group_quick_heart_add_only.sql', SOURCE)
        self.assertIn('backend\\app\\main.py', SOURCE)
        self.assertIn("rpc('ensure_message_heart'", SOURCE)
        self.assertIn('STALE v245 BACKEND:', SOURCE)

    def test_read_only_probe_requires_both_v245_and_existing_admin_routes(self):
        self.assertIn('--require-quick-heart-v245 --require-group-admin-v107', SOURCE)
        self.assertIn("Live Render v245 quick heart AND legacy toggle contract (GET only)", SOURCE)
        self.assertIn("'--require-quick-heart-v245'", PROBE)
        self.assertIn('V245_REACTION_ROUTES', PROBE)
        self.assertIn("method='GET'", PROBE)
        self.assertNotIn("method='POST'", PROBE)

    def test_other_branches_can_still_use_original_read_only_check(self):
        self.assertIn("Live Render FastAPI + Supabase readiness (read only)", SOURCE)
        self.assertIn('if ($requireQuickHeart246)', SOURCE)
        self.assertIn('} else {\n                Invoke-Checked \'Live Render FastAPI + Supabase readiness (read only)\'', SOURCE)

    def test_powershell_check_is_separate_from_demo_qr_launcher(self):
        render_block = SOURCE.split('if ($CheckRender) {')[1].split(
            "        Push-Location (Join-Path $root 'database')")[0]
        self.assertNotIn('start_mobile_demo_windows.ps1', render_block)
        self.assertNotIn('expo start', SOURCE)


if __name__ == '__main__':
    unittest.main()
