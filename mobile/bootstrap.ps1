$ErrorActionPreference = "Stop"

Write-Host "Creating Android Flutter platform scaffold..."
flutter create --project-name activitymap_mobile --platforms=android .

Write-Host "Restoring ActivityMap tracked Flutter source files..."
git restore -- pubspec.yaml analysis_options.yaml .gitignore README.md bootstrap.ps1 lib

$manifestPath = "android/app/src/main/AndroidManifest.xml"
if (Test-Path $manifestPath) {
    $manifest = Get-Content $manifestPath -Raw

    if ($manifest -notmatch "android.permission.INTERNET") {
        $manifest = $manifest -replace "<manifest([^>]*)>", '<manifest$1>' + [Environment]::NewLine + '    <uses-permission android:name="android.permission.INTERNET" />'
    }

    if ($manifest -notmatch "usesCleartextTraffic") {
        $manifest = $manifest -replace "<application", '<application android:usesCleartextTraffic="true"'
    }

    Set-Content -Path $manifestPath -Value $manifest -Encoding UTF8
}

Write-Host "Resolving packages..."
flutter pub get

Write-Host ""
Write-Host "Flutter foundation is ready for local FastAPI development."
Write-Host "Run:"
Write-Host "flutter run --dart-define=ACTIVITYMAP_API_BASE_URL=http://10.0.2.2:8000/api/v1"
