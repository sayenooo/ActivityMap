import importlib.util
import os
from pathlib import Path
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location('acceptance', Path(__file__).resolve().parents[1] / 'run_acceptance_v321.py')
acceptance = importlib.util.module_from_spec(spec)
spec.loader.exec_module(acceptance)


class AcceptanceTests(unittest.TestCase):
    def test_failure_stops_and_records_only_executed_gates(self):
        steps = [(name, [name], Path('.')) for name in ('first', 'second', 'third')]
        report = {'steps': []}
        calls = []
        def run(command, cwd):
            calls.append(command[0])
            return 7 if command[0] == 'second' else 0
        self.assertEqual(acceptance.execute_plan(steps, run, report), 7)
        self.assertEqual(calls, ['first', 'second'])
        self.assertEqual(report['steps'], [{'name': 'first', 'exit_code': 0}, {'name': 'second', 'exit_code': 7}])

    def test_missing_executable_blocks(self):
        report = {'steps': []}
        def run(command, cwd):
            raise FileNotFoundError()
        self.assertEqual(acceptance.execute_plan([('missing', ['missing'], Path('.'))], run, report), 127)
        self.assertEqual(report['steps'][0]['exit_code'], 127)

    def test_no_install_plan_has_all_required_offline_gates(self):
        plan = acceptance.build_plan(Path('/repo'), 'npm', 'python', False)
        self.assertEqual([step[0] for step in plan], ['mobile syntax', 'mobile smoke', 'mobile lockfile', 'database baseline', 'database proposal', 'mobile typecheck', 'mobile regression', 'backend regression', 'offline routing'])
        self.assertFalse(any('ci' in command or 'install' in command for _, command, _ in plan))

    def test_install_plan_orders_dependencies_before_tests(self):
        plan = acceptance.build_plan(Path('/repo'), 'npm', 'python', True)
        names = [step[0] for step in plan]
        self.assertLess(names.index('database dependencies'), names.index('database proposal'))
        self.assertLess(names.index('mobile lockfile'), names.index('mobile dependencies'))
        self.assertLess(names.index('mobile dependencies'), names.index('mobile typecheck'))
        lock_step=plan[names.index('mobile lockfile')]
        self.assertEqual(lock_step[1][-1], '--strict')
        self.assertLess(names.index('backend venv'), names.index('backend dependencies'))
        self.assertLess(names.index('backend dependencies'), names.index('backend regression'))

    def test_project_credentials_are_not_inherited(self):
        with patch.dict(os.environ, {'SUPABASE_URL': 'secret', 'EXPO_PUBLIC_API_URL': 'secret', 'PGPASSWORD': 'secret', 'PATH': 'keep'}, clear=True):
            self.assertEqual(acceptance.offline_env(), {'PATH': 'keep'})


if __name__ == '__main__':
    unittest.main()
