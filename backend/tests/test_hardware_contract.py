"""Firmware <-> backend contract.

The ESP32 sketch cannot be flashed in CI, so these tests read it as text and
compare it with the FastAPI app and database/schema.sql. No network, no database.
Skipped when hardware/ or database/ is absent (e.g. backend-only Docker build).
"""
import re
from pathlib import Path

import pytest

from app.main import app
from app.schemas import HardwareCheckIn, HardwareEnrollmentScan

ROOT = Path(__file__).resolve().parents[2]
HARDWARE = ROOT / 'hardware'
FIRMWARE_DIR = HARDWARE / 'esp32' / 'activitymap_checkin'
FIRMWARE = FIRMWARE_DIR / 'activitymap_checkin.ino'
CONFIG_EXAMPLE = FIRMWARE_DIR / 'config.example.h'
SCHEMA = ROOT / 'database' / 'schema.sql'
GITIGNORE = ROOT / '.gitignore'


def read(path):
    return path.read_text(encoding='utf-8', errors='replace')


def strip_comments(source):
    source = re.sub(r'/\*.*?\*/', '', source, flags=re.DOTALL)
    return re.sub(r'//[^\n]*', '', source)


@pytest.fixture(scope='module')
def firmware():
    if not HARDWARE.is_dir() or not SCHEMA.is_file():
        pytest.skip('hardware/ absent (image Docker)')
    if not FIRMWARE.is_file():
        pytest.fail(f'firmware introuvable : {FIRMWARE}')
    return read(FIRMWARE)


@pytest.fixture(scope='module')
def schema():
    if not HARDWARE.is_dir() or not SCHEMA.is_file():
        pytest.skip('hardware/ absent (image Docker)')
    return read(SCHEMA)


def function_body(sql, qualified_name):
    """Body of the FIRST definition of a function (the schema may hold copies)."""
    start = re.search(
        r'create\s+(?:or\s+replace\s+)?function\s+' + re.escape(qualified_name) + r'\s*\(',
        sql, flags=re.IGNORECASE)
    assert start, f'{qualified_name} absent de database/schema.sql'
    end = re.search(r'\bend\s*\$\$\s*;', sql[start.end():], flags=re.IGNORECASE)
    assert end, f'fin de {qualified_name} introuvable'
    return sql[start.start():start.end() + end.end()]


def test_firmware_paths_exist_in_api(firmware):
    paths = set(re.findall(r'"(/api/v1/hardware/[^"]*)"', firmware))
    assert paths == {
        '/api/v1/hardware/assignment',
        '/api/v1/hardware/check-in',
        '/api/v1/hardware/enrollment-scan',
    }
    methods = {}
    for route in app.routes:
        for method in getattr(route, 'methods', None) or ():
            methods.setdefault(route.path, set()).add(method)
    for path in paths:
        assert path in methods, f'{path} appelé par le firmware mais absent de l\'API'
    assert 'GET' in methods['/api/v1/hardware/assignment']
    assert 'POST' in methods['/api/v1/hardware/check-in']
    assert 'POST' in methods['/api/v1/hardware/enrollment-scan']
    # Le firmware appelle l'assignation sans corps (GET) et le check-in avec un corps (POST).
    assert re.search(r'request\(\s*"/api/v1/hardware/assignment"\s*,\s*nullptr', firmware)
    assert re.search(r'request\(\s*"/api/v1/hardware/check-in"\s*,\s*&', firmware)
    assert re.search(r'request\(\s*"/api/v1/hardware/enrollment-scan"\s*,\s*&', firmware)


def test_firmware_sends_device_key_header(firmware):
    assert re.search(r'addHeader\(\s*"X-Device-Key"', firmware)
    scheme = app.openapi()['components']['securitySchemes']['DeviceKey']
    assert scheme['name'] == 'X-Device-Key'
    assert scheme['in'] == 'header'


def test_firmware_payload_matches_model(firmware):
    sent = set(re.findall(r'payload\[\s*"(\w+)"\s*\]', firmware))
    model = set(HardwareCheckIn.model_fields)
    # `sent` is the union of both payloads (check-in: both keys; enrollment-scan: card_uid only).
    assert sent == model == {'activity_id', 'card_uid'}
    assert set(HardwareEnrollmentScan.model_fields) == {'card_uid'}


def test_firmware_reads_existing_response_keys(firmware, schema):
    assignment = function_body(schema, 'public.hardware_assignment')
    for key in ('activity_id', 'title', 'check_in_open', 'mode'):
        assert f"'{key}'" in assignment, f'{key} absent de hardware_assignment'
        assert f'"{key}"' in firmware, f'{key} non lu par le firmware'
    # Mono-event stations: the firmware must not depend on a multi-event `events` list.
    assert '"events"' not in firmware
    assert '"accepted"' not in firmware
    arrival = function_body(schema, 'private.record_arrival')
    for key in ('checked_in', 'duplicate'):
        assert f"'{key}'" in arrival, f'{key} absent de record_arrival'
        assert f'"{key}"' in firmware, f'{key} non lu par le firmware'


def test_firmware_handles_refusal_reasons_and_capture(firmware, schema):
    check_in = function_body(schema, 'public.hardware_check_in')
    for token in ('reason', 'UNKNOWN_CARD', 'NOT_REGISTERED'):
        assert token in check_in, f'{token} absent de hardware_check_in'
        assert token in firmware, f'{token} non géré par le firmware'
    scan = function_body(schema, 'public.hardware_enrollment_scan')
    assert 'captured' in scan
    assert '"captured"' in firmware
    assert '"ENROLLMENT"' in firmware


def test_firmware_has_no_compile_time_enrollment_mode(firmware):
    assert 'ENROLLMENT_MODE' not in firmware
    assert 'ENROLLMENT_MODE' not in read(CONFIG_EXAMPLE)


def test_firmware_never_prints_or_shows_uid(firmware):
    code = strip_comments(firmware)
    assert not re.search(r'Serial\.print(ln)?\(\s*uid', code)
    assert not re.search(r'show\([^;]*\buid\b', code)


def test_sketches_never_disable_tls(firmware):
    sketches = sorted((HARDWARE / 'esp32').glob('*/*.ino'))
    assert FIRMWARE in sketches
    for sketch in sketches:
        assert 'setInsecure(' not in strip_comments(read(sketch)), f'{sketch.name} désactive TLS'
    assert 'setCACert(' in strip_comments(firmware)


def test_example_config_is_safe(firmware):
    config = read(CONFIG_EXAMPLE)
    key_lines = [line for line in config.splitlines() if 'DEVICE_KEY' in line]
    assert key_lines and all('REPLACE_WITH' in line for line in key_lines)
    # ROOT_CA : le littéral PEM s'étend sur plusieurs lignes, le placeholder est dans le bloc.
    pem = re.search(r'ROOT_CA\s*=\s*R"PEM\((.*?)\)PEM"', config, flags=re.DOTALL)
    assert pem, 'bloc ROOT_CA introuvable'
    assert 'REPLACE_WITH' in pem.group(1)
    assert 'hardware/**/config.h' in [line.strip() for line in read(GITIGNORE).splitlines()]
