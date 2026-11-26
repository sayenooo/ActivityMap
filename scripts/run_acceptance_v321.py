"""Run ActivityMap's offline acceptance gates; never deploy or launch Expo."""
import argparse
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile


def offline_env():
    # Tests use mock services/isolated SQL. Never inherit project credentials.
    prefixes = ('SUPABASE_', 'EXPO_PUBLIC_', 'ACTIVITYMAP_', 'RENDER_', 'DATABASE_', 'PG')
    return {key: value for key, value in os.environ.items()
            if not key.upper().startswith(prefixes)}


def execute_plan(steps, run, report):
    for label, command, cwd in steps:
        print(f'\n=== {label} ===', flush=True)
        try:
            code = run(command, cwd)
        except OSError:
            code = 127
        report['steps'].append({'name': label, 'exit_code': code})
        if code:
            return code
    return 0


def build_plan(root, npm, python, install):
    db, mobile, backend = (root / name for name in ('database', 'mobile', 'backend'))
    venv = backend / '.venv'
    backend_python = venv / ('Scripts/python.exe' if os.name == 'nt' else 'bin/python')
    steps = [('mobile syntax', [npm, 'run', 'test:syntax'], mobile),
             ('mobile smoke', [npm, 'run', 'test:smoke'], mobile),
             ('mobile lockfile', ['node', str(root / 'scripts' / 'verify_mobile_lockfile_v120.cjs'), '--strict'], root)]
    if install:
        for label, cwd in [('database', db), ('mobile', mobile)]:
            steps.append((f'{label} dependencies', [npm, 'ci', '--ignore-scripts', '--no-audit', '--no-fund'], cwd))
        steps.extend([('backend venv', [python, '-m', 'venv', str(venv)], backend),
                      ('backend dependencies', [str(backend_python), '-m', 'pip', 'install', '-r', 'requirements-dev.txt'], backend)])
    steps.extend([('database baseline', [npm, 'test'], db),
                  ('database proposal', [npm, 'run', 'test:proposal'], db),
                  ('mobile typecheck', [npm, 'run', 'typecheck'], mobile),
                  ('mobile regression', [npm, 'test'], mobile),
                  ('backend regression', [str(backend_python), '-m', 'pytest', '-q'], backend),
                  ('offline routing', [python, '-m', 'unittest', 'discover', '-s', 'scripts/tests', '-v'], root)])
    return steps


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--install', action='store_true', help='Install locked npm dependencies and backend test requirements first.')
    args = parser.parse_args()
    root = Path(__file__).resolve().parents[1]
    report_dir = Path(tempfile.mkdtemp(prefix='activitymap-v321-'))
    report_file = report_dir / 'acceptance.json'
    report = {'head': None, 'status': 'BLOCKED', 'steps': [], 'reason': None}
    env = offline_env()
    try:
        if not all((root / path).is_file() for path in ('mobile/package.json', 'database/package.json', 'backend/requirements-dev.txt')):
            raise RuntimeError('Run only from the ActivityMap checkout.')
        def capture(*command):
            return subprocess.check_output(command, cwd=root, env=env, text=True).strip()
        report['head'] = capture('git', 'rev-parse', 'HEAD')
        if capture('git', 'status', '--porcelain'):
            raise RuntimeError('Checkout is not clean. Use a separate clean checkout; no files were reset.')
        npm = shutil.which('npm.cmd' if os.name == 'nt' else 'npm')
        if not npm or not shutil.which('node'):
            raise RuntimeError('Node.js and npm are required.')
        report['node'] = capture('node', '--version')
        report['python'] = sys.version.split()[0]
        if report['node'].split('.')[0] != 'v22' or sys.version_info[:2] != (3, 12):
            raise RuntimeError('Use Node 22 and Python 3.12 to match CI.')
        def run(command, cwd):
            return subprocess.run(command, cwd=cwd, env=env, check=False).returncode
        code = execute_plan(build_plan(root, npm, sys.executable, args.install), run, report)
        if code:
            report['reason'] = 'A required offline gate failed; later gates were not executed.'
        elif capture('git', 'status', '--porcelain') or capture('git', 'rev-parse', 'HEAD') != report['head']:
            code = 1
            report['reason'] = 'Checkout changed during verification; results are not attributable to one commit.'
        else:
            report['status'] = 'OFFLINE_GATES_PASS'
        return code
    except (OSError, RuntimeError, subprocess.SubprocessError) as error:
        report['reason'] = str(error)
        return 1
    finally:
        report_file.write_text(json.dumps(report, indent=2) + '\n', encoding='utf-8')
        print(f"\n{report['status']}: {report_file}", flush=True)
        print('Device, native exports and actual database integration are separate gates.', flush=True)


if __name__ == '__main__':
    raise SystemExit(main())
