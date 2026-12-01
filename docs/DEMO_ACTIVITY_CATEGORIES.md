# Activity category demo

The ten fixed categories remain visible even when no public activities exist.
The demo generator has one synthetic, clearly labeled activity per category.
It never automatically seeds production or shared staging.

From the repository root, preview without network calls:

```powershell
python scripts/demo_activity_catalog.py
```

For a separately provisioned **isolated** test backend and organizer,
configure the test-only variables described in [DEMO_RUNBOOK.md](DEMO_RUNBOOK.md)
and then run:

```powershell
python scripts/demo_activity_catalog.py --apply
```

The generator uses the real authenticated API and skips existing discoverable
demo titles on serial repeats. It does not cancel or overwrite existing events.
Partial failures may leave some demo events; repeat only in the isolated environment.
Shared staging is explicitly rejected. Coordinates are illustrative.

Acceptance: select each category in All Activities and Map, check the event
and count, clear the filter, and verify a standard and custom category can be
selected in Create Activity. No live publication or device verification is implied.
