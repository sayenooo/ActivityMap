$ErrorActionPreference = "Stop"

Write-Host "Creating Android Flutter platform scaffold..."
flutter create --project-name activitymap_mobile --platforms=android .

Write-Host "Restoring ActivityMap tracked Flutter source files..."
git restore -- pubspec.yaml analysis_options.yaml .gitignore README.md bootstrap.ps1 lib

Write-Host "Resolving packages..."
flutter pub get

Write-Host ""
Write-Host "Flutter foundation is ready."
Write-Host "Run:"
Write-Host "flutter run --dart-define=ACTIVITYMAP_API_BASE_URL=http://10.0.2.2:8000/api/v1"
