# Launch ActivityMap in Expo Go on Android or iPhone from Windows.
# Run from repository root:
#   powershell -NoProfile -ExecutionPolicy Bypass -File scripts\start_mobile_demo_windows.ps1
# Add -Tunnel when the phone and PC are not on the same local network.
param(
    [switch]$Tunnel,
    [switch]$SkipInstall,
    # Physical iPhone/Android demo uses HTTPS by default.
    # Local Android emulator or loopback requires an explicit opt-in.
    [switch]$AllowLocalApi,
    [ValidateRange(1024, 65535)]
    [int]$Port = 8093
)

$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest

$root = Split-Path -Parent $PSScriptRoot
$mobile = Join-Path $root 'mobile'

# Check before launching npm or showing a QR; unknown/detached branches must fail.
# Since v131, merged releases are delivered on main, while the original
# organizer feature branch is retained only for legacy demos.
$preferredBranch = 'main'
$expectedBranch = 'feat/mobile-organizer-workflow-20261116'
$chatFeatureBranch192 = 'feat/telegram-inspired-chat-v178-20261122'
$allowedBranches175 = @($preferredBranch, $expectedBranch, $chatFeatureBranch192)
$expectedMarker = 'v98'
$expectedDmMarker = 'v17.0'
$expectedInboxMarker = 'v15.0'
$expectedExploreMarker = 'Explore v18.0'
$expectedSearchMarker = 'Search v20.0'
$expectedMapMarker = 'Map v21.0'
$expectedFitMarker = 'Map v22.0'
$expectedCardsMarker = 'Cards v23.0'
$expectedRefineMarker = 'Filters v24.0'
$expectedCompactMarker = 'Compact Filters v25.0'
$expectedDetailsMarker = 'Activity Details v19.0'
$expectedDirectionsMarker = 'Directions v26.0'
$expectedCalendarMarker = 'Calendar v27.0'
$expectedOrganizerMarker = 'Organizer Dashboard v28.0'
$expectedManageNavMarker = 'Organizer Navigation v29.0'
$expectedOrganizerListMarker = 'Organizer List v30.0'
$expectedOrganizerCardsMarker = 'Organizer Cards v31.0'
$expectedManageCompactMarker = 'Compact Manage v32.0'
$expectedRosterMarker = 'Organizer Roster v33.0'
$expectedRosterNamesMarker = 'Organizer Names v34.0'
$expectedQuickCheckInMarker = 'Organizer Quick Check-in v35.0'
$expectedOrganizerHubMarker = 'Organizer Hub v36.0'
$expectedSocialConnectionsMarker = 'Social Connections v37.0'
$expectedSocialRequestsMarker = 'Social Requests v38.0'
$expectedJoiningJourneyMarker = 'Joining Journey v39.0'
$expectedPinBrowserMarker = 'Pin Browser v40.0'
$expectedMapQuickActionsMarker = 'Map Quick Actions v41.0'
$expectedTodayAgendaMarker = 'Today Agenda v42.0'
$expectedMyEventsSearchMarker = 'My Events Search v43.0'
$expectedQuickActions44Marker = 'My Events Quick Actions v44.0'
$expectedScheduleConflictsMarker = 'Schedule Conflicts v45.0'
$expectedMyCalendarMarker = 'My Calendar v46.0'
$expectedBookingPickerMarker = 'Organizer Booking Picker v47.0'
$expectedSmartCalendarMarker = 'Smart Calendar v48.0'
$expectedNextUpMarker = 'Next Up v49.0'
if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
    throw "Git was not found. Install Git for Windows and reopen CMD."
}
$actualBranch = (& git -C $root branch --show-current 2>$null)
$actualBranchName175 = ($actualBranch -join '').Trim()
if ($LASTEXITCODE -ne 0 -or $actualBranchName175 -notin $allowedBranches175) {
    throw "WRONG ACTIVITYMAP BRANCH: found '$actualBranchName175'. Allowed: $($allowedBranches175 -join ', '). Run 'git branch --show-current' and 'git status --short'. Do not switch branches with uncommitted changes."
}
if ($actualBranchName175 -eq $expectedBranch) {
    Write-Warning "Legacy ActivityMap organizer branch selected. For the latest merged Chats and CI fixes, use 'git switch main' then 'git pull --ff-only origin main' (keep local edits; never reset)."
}
$exploreSource = [System.IO.File]::ReadAllText((Join-Path $mobile 'App.tsx'))
$myEventsSource = [System.IO.File]::ReadAllText((Join-Path $mobile 'MyEventsPanel.tsx'))
$myEventsRules = [System.IO.File]::ReadAllText((Join-Path $mobile 'myEvents.ts'))
$myCalendarSource = [System.IO.File]::ReadAllText((Join-Path $mobile 'MyCalendarPanel46.tsx'))
$smartCalendarRules = [System.IO.File]::ReadAllText((Join-Path $mobile 'calendarAgenda48.ts'))
$nextUpRules = [System.IO.File]::ReadAllText((Join-Path $mobile 'calendarNextUp49.ts'))
$bookingPickerSource = [System.IO.File]::ReadAllText((Join-Path $mobile 'OrganizerDateTimePicker47.tsx'))
$detailsSource = [System.IO.File]::ReadAllText((Join-Path $mobile 'ActivityDetailsPanel.tsx'))
$cardsSource = [System.IO.File]::ReadAllText((Join-Path $mobile 'ExploreActivityCard.tsx'))
$organizerSource = [System.IO.File]::ReadAllText((Join-Path $mobile 'OrganizerPanel.tsx'))
$profileSource = [System.IO.File]::ReadAllText((Join-Path $mobile 'ProfilePanel.tsx'))
$tabsSource = [System.IO.File]::ReadAllText((Join-Path $mobile 'BottomTabs.tsx'))
$friendsSource = [System.IO.File]::ReadAllText((Join-Path $mobile 'FriendsPanel.tsx'))
$inboxSource = [System.IO.File]::ReadAllText((Join-Path $mobile 'UnifiedChatsPanel.tsx'))
$groupSource = [System.IO.File]::ReadAllText((Join-Path $mobile 'ChatScreen.tsx'))
# The old v13.0 header label was intentionally removed in v98. Verify
# actual imports, rendering, and the separate pure model instead of text.
$groupHeader98Path = Join-Path $mobile 'groupChatHeader98.ts'
if (-not (Test-Path $groupHeader98Path)) {
    throw "STALE ACTIVITYMAP FILES: Group Chat v98 header model missing. Run git pull --ff-only, then restart Expo on a NEW port."
}
$groupHeader98Source = [System.IO.File]::ReadAllText($groupHeader98Path)
$dmSource = [System.IO.File]::ReadAllText((Join-Path $mobile 'DirectChatPanel.tsx'))
if ($actualBranchName175 -eq $chatFeatureBranch192) {
    # This draft feature branch must NOT be confused with main's merged release.
    # Verify actual v191 implementation and tests, not a release comment/label.
    $chatRequiredFiles192 = @(
        'photoLoadSession191.ts',
        'groupPhotoGrid189.ts',
        'photoAlbum188.ts',
        'MessageActionPopover180.tsx',
        'tests/photoLoadSession191.test.mjs'
    )
    foreach ($relativePath192 in $chatRequiredFiles192) {
        if (-not (Test-Path (Join-Path $mobile $relativePath192))) {
            throw "STALE CHAT FEATURE BRANCH: missing mobile/$relativePath192. Check 'git status --short' and pull origin/$chatFeatureBranch192."
        }
    }
    if (-not $groupSource.Contains("import {photoLoadIsCurrent191} from './photoLoadSession191';") -or
        -not $groupSource.Contains('photoLoadIsCurrent191(photoLoadEvent191,photoLoadOwner191.current)') -or
        -not $groupSource.Contains('groupPhotoGrid189(photoIds124,BASE_URL,activityId,authToken)') -or
        -not $groupSource.Contains('accessibilityLabel="Browse shared group photos"') -or
        -not $dmSource.Contains('beginDirectReply')) {
        throw "STALE CHAT FEATURE BRANCH: ActivityMap v191 gallery or DM reply integration missing. Check 'git status --short' and pull origin/$chatFeatureBranch192."
    }
}
if (-not $exploreSource.Contains($expectedExploreMarker)) {
    throw "STALE ACTIVITYMAP EXPLORE: Favorites v18.0 missing. Run git pull --ff-only and restart Expo on a NEW port."
}
if (-not $exploreSource.Contains($expectedSearchMarker)) {
    throw "STALE ACTIVITYMAP SEARCH: v20.0 Quick Matches missing. Run git pull --ff-only and restart Expo on a NEW port."
}
if (-not $exploreSource.Contains($expectedMapMarker)) {
    throw "STALE ACTIVITYMAP MAP: List-to-map v21.0 missing. Run git pull --ff-only and restart Expo on a NEW port."
}
if (-not $exploreSource.Contains($expectedFitMarker)) {
    throw "STALE ACTIVITYMAP MAP FIT: Show all pins v22.0 missing. Run git pull --ff-only and restart Expo on a NEW port."
}
if (-not $exploreSource.Contains($expectedCardsMarker) -or -not $cardsSource.Contains('Activity Card v23.0')) {
    throw "STALE ACTIVITYMAP CARDS: Activity Cards v23.0 missing. Run git pull --ff-only and restart Expo on a NEW port."
}
if (-not $exploreSource.Contains($expectedRefineMarker)) {
    throw "STALE ACTIVITYMAP FILTERS: Explore Filters v24.0 missing. Run git pull --ff-only and restart Expo on a NEW port."
}
if (-not $exploreSource.Contains($expectedCompactMarker)) {
    throw "STALE ACTIVITYMAP COMPACT FILTERS: v25.0 is missing. Run git pull --ff-only and restart Expo on a NEW port."
}
if (-not $detailsSource.Contains($expectedDetailsMarker)) {
    throw "STALE ACTIVITYMAP DETAILS: Invite Friends v19.0 missing. Run git pull --ff-only and restart Expo on a NEW port."
}
if (-not $detailsSource.Contains($expectedDirectionsMarker)) {
    throw "STALE ACTIVITYMAP DIRECTIONS: v26.0 is missing. Run git pull --ff-only and restart Expo on a NEW port."
}
if (-not $detailsSource.Contains($expectedCalendarMarker)) {
    throw "STALE ACTIVITYMAP CALENDAR: v27.0 is missing. Run git pull --ff-only and restart Expo on a NEW port."
}
if (-not $organizerSource.Contains($expectedOrganizerMarker)) {
    throw "STALE ACTIVITYMAP ORGANIZER DASHBOARD: v28.0 is missing. Run git pull --ff-only and restart Expo on a NEW port."
}
if (-not $organizerSource.Contains($expectedManageNavMarker)) {
    throw "STALE ACTIVITYMAP MANAGE NAVIGATION: v29.0 is missing. Run git pull --ff-only and restart Expo on a NEW port."
}
if (-not $organizerSource.Contains($expectedOrganizerListMarker)) {
    throw "STALE ACTIVITYMAP ORGANIZER LIST: v30.0 is missing. Run git pull --ff-only and restart Expo on a NEW port."
}
if (-not $organizerSource.Contains($expectedOrganizerCardsMarker)) {
    throw "STALE ACTIVITYMAP ORGANIZER CARDS: v31.0 is missing. Run git pull --ff-only and restart Expo on a NEW port."
}
if (-not $organizerSource.Contains($expectedManageCompactMarker)) {
    throw "STALE ACTIVITYMAP COMPACT MANAGE: v32.0 is missing. Run git pull --ff-only and restart Expo on a NEW port."
}
if (-not $organizerSource.Contains($expectedRosterMarker)) {
    throw "STALE ACTIVITYMAP ORGANIZER ROSTER: v33.0 is missing. Run git pull --ff-only and restart Expo on a NEW port."
}
if (-not $organizerSource.Contains($expectedRosterNamesMarker)) {
    throw "STALE ACTIVITYMAP ORGANIZER NAMES: v34.0 is missing. Run git pull --ff-only and restart Expo on a NEW port."
}
if (-not $organizerSource.Contains($expectedQuickCheckInMarker)) {
    throw "STALE ACTIVITYMAP QUICK CHECK-IN: v35.0 is missing. Run git pull --ff-only and restart Expo on a NEW port."
}
if (-not $organizerSource.Contains($expectedOrganizerHubMarker)) {
    throw "STALE ACTIVITYMAP ORGANIZER HUB: v36.0 is missing. Run git pull --ff-only and restart Expo on a NEW port."
}
if (-not $profileSource.Contains($expectedSocialConnectionsMarker) -or -not $friendsSource.Contains($expectedSocialConnectionsMarker)) {
    throw "STALE ACTIVITYMAP SOCIAL CONNECTIONS: v37.0 is missing. Run git pull --ff-only and restart Expo on a NEW port."
}
if (-not $profileSource.Contains($expectedSocialRequestsMarker) -or -not $friendsSource.Contains($expectedSocialRequestsMarker) -or -not $exploreSource.Contains($expectedSocialRequestsMarker) -or -not $tabsSource.Contains('friendRequestBadge(profileRequests)')) {
    throw "STALE ACTIVITYMAP SOCIAL REQUESTS: v38.0 is missing. Run git pull --ff-only and restart Expo on a NEW port."
}
if (-not $detailsSource.Contains($expectedJoiningJourneyMarker)) {
    throw "STALE ACTIVITYMAP JOINING JOURNEY: v39.0 is missing. Run git pull --ff-only and restart Expo on a NEW port."
}
if (-not $exploreSource.Contains($expectedPinBrowserMarker)) {
    throw "STALE ACTIVITYMAP PIN BROWSER: v40.0 is missing. Run git pull --ff-only and restart Expo on a NEW port."
}
if (-not $exploreSource.Contains($expectedMapQuickActionsMarker) -or
    -not $exploreSource.Contains('Browse visible map activities') -or
    -not $exploreSource.Contains('Save focused activity to favorites')) {
    throw "STALE ACTIVITYMAP MAP QUICK ACTIONS: v41.0 is missing. Run git pull --ff-only and restart Expo on a NEW port."
}
if (-not $myEventsRules.Contains($expectedTodayAgendaMarker) -or
    -not $myEventsSource.Contains("['today', 'Today']") -or
    -not $myEventsSource.Contains('Nothing scheduled for today')) {
    throw "STALE ACTIVITYMAP TODAY AGENDA: v42.0 is missing. Run git pull --ff-only and restart Expo on a NEW port."
}
if (-not $myEventsRules.Contains($expectedMyEventsSearchMarker) -or
    -not $myEventsSource.Contains('Search my events') -or
    -not $myEventsSource.Contains('No matching events')) {
    throw "STALE ACTIVITYMAP MY EVENTS SEARCH: v43.0 is missing. Run git pull --ff-only and restart Expo on a NEW port."
}
if (-not $myEventsSource.Contains($expectedQuickActions44Marker) -or
    -not $myEventsSource.Contains('Directions to event:') -or
    -not $myEventsSource.Contains('Add event to Google Calendar:')) {
    throw "STALE ACTIVITYMAP MY EVENTS QUICK ACTIONS: v44.0 is missing. Run git pull --ff-only and restart Expo on a NEW port."
}
if (-not $myEventsSource.Contains($expectedScheduleConflictsMarker) -or
    -not $myEventsSource.Contains('Show only overlapping events') -or
    -not $myEventsSource.Contains('Schedule overlap')) {
    throw "STALE ACTIVITYMAP SCHEDULE CONFLICTS: v45.0 is missing. Run git pull --ff-only and restart Expo on a NEW port."
}
if (-not $myEventsSource.Contains($expectedMyCalendarMarker) -or
    -not $myCalendarSource.Contains('calendarEntries(joined,organized,saved)') -or
    -not $detailsSource.Contains('Add activity to My Calendar')) {
    throw "STALE ACTIVITYMAP MY CALENDAR: v46.0 is missing. Run git pull --ff-only and restart Expo on a NEW port."
}
if (-not $organizerSource.Contains($expectedBookingPickerMarker) -or
    -not $bookingPickerSource.Contains('BOOKING_MINUTES.map') -or
    -not $organizerSource.Contains('Choose ${label} date from calendar')) {
    throw "STALE ACTIVITYMAP BOOKING PICKER: v47.0 is missing. Run git pull --ff-only and restart Expo on a NEW port."
}
if (-not $smartCalendarRules.Contains($expectedSmartCalendarMarker) -or
    -not $myCalendarSource.Contains('Jump to today') -or
    -not $myCalendarSource.Contains('Jump to next planned event') -or
    -not $myCalendarSource.Contains('dayCounts={dayCounts} conflictKeys={conflictKeys}')) {
    throw "STALE ACTIVITYMAP SMART CALENDAR: v48.0 is missing. Run git pull --ff-only and restart Expo on a NEW port."
}
if (-not $nextUpRules.Contains($expectedNextUpMarker) -or
    -not $myCalendarSource.Contains('NEXT UP') -or
    -not $myCalendarSource.Contains('nextConfirmedEvent49(entries,now)') -or
    -not $myEventsSource.Contains('saved={calendarSaved} now={now}')) {
    throw "STALE ACTIVITYMAP NEXT UP: v49.0 is missing. Run git pull --ff-only and restart Expo on a NEW port."
}
# v196: the unmerged ActivityMap Direct preview intentionally replaced the old
# v15.0 inbox release label. Verify concrete v193 + v195 UI capabilities instead
# of failing a valid feature checkout on a historical string.
if ($actualBranchName175 -eq $chatFeatureBranch192) {
    if (-not $inboxSource.Contains('style={styles.title}>Messages</Text>') -or
        -not $inboxSource.Contains('directQuickPeople193(rows,archivedSet)') -or
        -not $groupSource.Contains('groupOptionsOpen195&&(onLoadMembers||!!activityId)') -or
        -not $groupSource.Contains("ownBubble:{backgroundColor:'#5754D9'")) {
        throw "STALE ACTIVITYMAP DIRECT PREVIEW: missing v193 inbox or v195 group UI. Check current Git branch and fetch the latest feature head before Expo."
    }
} elseif (-not $inboxSource.Contains($expectedInboxMarker)) {
    throw "STALE ACTIVITYMAP CHATS: Archive v14.0 is missing. Run git pull --ff-only and scan the new QR code."
}
# $expectedDmMarker is a release label, not a string rendered in the chat header.
# Check concrete capabilities instead: v17 emoji reactions and v85 privacy-aware header.
if (-not $dmSource.Contains('REACTION_EMOJIS.map(emoji=>') -or
    -not $dmSource.Contains('reactToDirectMessage(selectedMessage,emoji)') -or
    -not $dmSource.Contains('privateChatSubtitle85(messages.length,loading)')) {
    throw "STALE ACTIVITYMAP DIRECT CHAT: reactions or v85 chat polish missing. Run git pull --ff-only and scan the new QR code."
}
# Fail closed on an incomplete or outdated v98 source checkout before QR.
# A release label/comment is not enough: the group UI must use the header.
if (-not $groupSource.Contains("import {groupChatHeader98} from './groupChatHeader98';") -or
    -not $groupSource.Contains('groupChatHeader98(chat.status,membersOpen,membersLoading,') -or
    -not $groupSource.Contains('{groupHeader98.subtitle}') -or
    -not $groupSource.Contains('onLoadMembers ? <Pressable accessibilityRole="button"') -or
    -not $groupHeader98Source.Contains('export function groupChatHeader98(') -or
    -not $groupHeader98Source.Contains("status==='READ_ONLY'?'Group chat")) {
    throw "STALE ACTIVITYMAP FILES: Group Chat v98 header or participant shortcut missing. Run git pull --ff-only, then restart Expo on a NEW port."
}
# On main, require concrete merged v173/v174 source before printing VERIFIED.
# Legacy organizer demos retain their original v98+ verification path.
if ($actualBranchName175 -eq $preferredBranch -and
    (-not $inboxSource.Contains('chatTitleMatch173') -or
     -not (Test-Path (Join-Path $root 'scripts/repair_mobile_lockfile_v174.cjs')))) {
    throw "STALE ACTIVITYMAP MAIN: missing merged Chats v173 or CI recovery v174. Run 'git pull --ff-only origin main' before showing Expo QR."
}
$localCommit = (& git -C $root rev-parse --short HEAD)
Write-Host "VERIFIED ActivityMap $expectedExploreMarker, $expectedSearchMarker, $expectedMapMarker, $expectedFitMarker, $expectedCardsMarker, $expectedRefineMarker, $expectedCompactMarker, $expectedDetailsMarker, $expectedDirectionsMarker, $expectedCalendarMarker, $expectedOrganizerMarker, $expectedManageNavMarker, $expectedOrganizerListMarker, $expectedOrganizerCardsMarker, $expectedManageCompactMarker, $expectedRosterMarker, $expectedRosterNamesMarker, $expectedQuickCheckInMarker, $expectedOrganizerHubMarker, $expectedSocialConnectionsMarker, $expectedSocialRequestsMarker, $expectedJoiningJourneyMarker, $expectedPinBrowserMarker, $expectedMapQuickActionsMarker, $expectedTodayAgendaMarker, $expectedMyEventsSearchMarker, $expectedQuickActions44Marker, $expectedScheduleConflictsMarker, $expectedMyCalendarMarker, $expectedBookingPickerMarker, $expectedSmartCalendarMarker, $expectedNextUpMarker, Chats $expectedInboxMarker, DM $expectedDmMarker and Chat $expectedMarker on $actualBranchName175 ($localCommit)" -ForegroundColor Green
if (-not (Test-Path (Join-Path $mobile 'package.json'))) {
    throw 'ActivityMap mobile/package.json is missing; run from the project checkout.'
}
# A missing executable normally causes a confusing PowerShell CommandNotFoundException.
# Catch it early and explain the environment prerequisite.
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    throw "Node.js is not installed or not in PATH. Install Node.js 22 (winget install --id OpenJS.NodeJS.22 --exact), close ALL CMD/PowerShell windows, reopen one, and verify node -v and npm -v."
}
if (-not (Get-Command npm -ErrorAction SilentlyContinue)) {
    throw "npm is not in PATH. Repair/reinstall Node.js 22 with npm and open a new terminal."
}
$version = (& node --version).Trim()
if ($LASTEXITCODE -ne 0 -or $version -notmatch '^v22\.') {
    throw "Node.js 22 is required for this project. Found: $version. Install Node.js 22, then restart the terminal."
}

Push-Location $mobile
try {
    if (-not (Test-Path '.env')) {
        Copy-Item '.env.example' '.env'
        Write-Host 'Created mobile/.env from safe staging example.'
    } else {
        Write-Host 'Keeping existing mobile/.env. Checking API settings safely.'
    }

    # v114 phone-demo gate: fail BEFORE npm/Expo/QR for a stale mixed checkout,
    # local-emulator URLs on physical phones, malformed API origins, or leaked
    # public credential keys. Never output .env values.
    $demoGate114 = Join-Path $root 'scripts\demo_readiness_v114.cjs'
    if (-not (Test-Path $demoGate114)) {
        throw 'ACTIVITYMAP v114 PRECHECK MISSING. Run git pull --ff-only before Expo.'
    }
    if ($AllowLocalApi) {
        & node $demoGate114 $root '--allow-local-api'
    } else {
        & node $demoGate114 $root
    }
    if ($LASTEXITCODE -ne 0) {
        throw 'ActivityMap v114 demo preflight failed. Fix mobile/.env or pull the latest branch before scanning QR.'
    }

    # Node.js inspects the npm lockfile and installed Expo major version.
    # Windows PowerShell 5.1 cannot decode npm's empty-string root key.
    $sdkState = & node (Join-Path $root 'scripts\check_mobile_sdk.cjs') $mobile
    if ($LASTEXITCODE -ne 0) { throw 'Expo SDK alignment inspection failed' }
    $migrationNeeded = $sdkState -eq 'UPGRADE'
    if ($sdkState -ne 'UPGRADE' -and $sdkState -ne 'READY') {
        throw "Unexpected SDK check result: $sdkState"
    }
    if ($migrationNeeded) {
        if ($actualBranchName175 -eq $chatFeatureBranch192) {
            throw "Expo SDK 58 on the chat feature branch is out of sync. Preserve package.json and lockfile: inspect 'git status --short', then run 'npm ci' from mobile. Do not auto-upgrade the unmerged feature branch."
        }
        Write-Host 'Expo SDK 58 upgrade: synchronizing stale lockfile and dependencies...' -ForegroundColor Yellow
        Write-Host 'Even with -SkipInstall, this one-time migration is required to open the app in iPhone Expo Go.'
        & npm install --no-audit --no-fund
        if ($LASTEXITCODE -ne 0) { throw 'Expo 58 npm install failed' }
        & npx expo install --fix --npm
        if ($LASTEXITCODE -ne 0) { throw 'Expo 58 dependency alignment failed' }
    } elseif (-not $SkipInstall) {
        & npm ci --no-audit --no-fund
        if ($LASTEXITCODE -ne 0) { throw 'npm ci failed' }
    } else {
        Write-Host 'Expo SDK 58 is already installed with a synchronized lockfile.'
    }

    # Social 2.0 introduces the official Expo image picker. The package
    # is only installed once, even when the developer normally uses -SkipInstall.
    # npm synchronizes package-lock.json locally to preserve repeatable installs.
    if (-not (Test-Path 'node_modules/expo-image-picker/package.json')) {
        if ($actualBranchName175 -eq $chatFeatureBranch192 -or $SkipInstall) {
            throw "Expo image-picker is not installed. From mobile run 'npm ci --no-audit --no-fund', then retry; this demo script will not silently change the feature branch dependencies."
        }
        Write-Host 'Installing Expo SDK 58 photo picker (one-time npm install)...' -ForegroundColor Yellow
        & npm install --no-audit --no-fund
        if ($LASTEXITCODE -ne 0) { throw 'Expo image picker installation failed' }
    }

    # Refuse to show an incompatible iPhone QR code even if npm install
    # appears to finish successfully. Never silently run SDK 57 again.
    $verifiedSdk = & node (Join-Path $root 'scripts\check_mobile_sdk.cjs') $mobile
    if ($LASTEXITCODE -ne 0 -or $verifiedSdk -ne 'READY') {
        throw 'Expo SDK 58 is not fully installed (or lockfile is stale). Do NOT scan the QR code. Check npm install errors and node_modules/expo/package.json.'
    }
    $actualSdk = & node -p "require('./node_modules/expo/package.json').version"
    if ($LASTEXITCODE -ne 0 -or $actualSdk -notmatch '^58\.') {
        throw "Expected Expo Go SDK 58. Found installed Expo $actualSdk. Installation did not finish correctly."
    }
    Write-Host "Verified local Expo SDK $actualSdk; compatible with Expo Go SDK 58." -ForegroundColor Green

    & npm run typecheck
    if ($LASTEXITCODE -ne 0) { throw 'Mobile TypeScript check failed' }
    & npm test
    if ($LASTEXITCODE -ne 0) { throw 'Mobile unit tests failed' }
    & npx expo install --check
    if ($LASTEXITCODE -ne 0) { throw 'Expo dependency validation failed' }


    # Print the exact checked-out code before showing a QR. This helps
    # distinguish a stale Expo Go session from a missing feature.
    if (Get-Command git -ErrorAction SilentlyContinue) {
        $checkedOut = (& git -C $root rev-parse --short HEAD 2>$null)
        if ($LASTEXITCODE -eq 0) {
            Write-Host "ActivityMap checkout: $checkedOut" -ForegroundColor Cyan
        }
    }
    Write-Host "After scanning, Explore: $expectedExploreMarker, Search: $expectedSearchMarker, Map: $expectedMapMarker, Map Fit: $expectedFitMarker, Cards: $expectedCardsMarker, Filters: $expectedRefineMarker, Compact: $expectedCompactMarker, Details: $expectedDetailsMarker, Directions: $expectedDirectionsMarker, Chats: $expectedInboxMarker, direct chat: $expectedDmMarker, group chat: $expectedMarker." -ForegroundColor Yellow
    Write-Host ''
    Write-Host 'Open Expo Go on Android or iPhone and scan ONLY the NEW QR code.' -ForegroundColor Green
    Write-Host "Using a fresh Metro port $Port so the previous SDK 57 server on port 8081 cannot be reused." -ForegroundColor Yellow
    Write-Host 'v114 offline readiness passed. This is a dev preview, not an APK or a validated end-to-end server journey.'
    # A separate port prevents an old Metro process on :8081 or cached
    # exp:// IP:8081 history entries from being mistaken for this SDK 58 app.
    if ($Tunnel) {
        & npx expo start --clear --port $Port --tunnel
    } else {
        & npx expo start --clear --port $Port
    }
    if ($LASTEXITCODE -ne 0) { throw 'Expo server exited with an error' }
}
finally {
    Pop-Location
}
