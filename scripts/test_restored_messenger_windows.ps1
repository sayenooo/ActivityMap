# Run exclusively against the isolated Docker lab, never against the team project.
$ErrorActionPreference = 'Stop'
$db = 'supabase_db_ActivityMap-Restore-Lab'
$repo = Split-Path -Parent $PSScriptRoot
$sql = Join-Path $repo 'database\tests\restoredMessengerAcceptance.sql'
$running = docker inspect --format '{{.State.Running}}' $db
if ($LASTEXITCODE -ne 0 -or $running -ne 'true') { throw 'Restore Lab container not running.' }
docker cp $sql "$($db):/tmp/restoredMessengerAcceptance.sql"
if ($LASTEXITCODE -ne 0) { throw 'SQL test copy failed.' }
docker exec $db psql -X -U postgres -d postgres --set=ON_ERROR_STOP=1 --file=/tmp/restoredMessengerAcceptance.sql
if ($LASTEXITCODE -ne 0) { throw 'Restored messenger acceptance failed; transaction rolled back when psql exited.' }
