# ActivityMap — Development Environment Plan

**Version:** 1.0  
**Status:** Final — Week 6

## 1. Purpose

This document defines the development environments, required tools, configuration rules, and environment boundaries for ActivityMap.

## 2. Technology Baseline

### Mobile

- Flutter
- Dart
- Android emulator or physical Android device for primary development
- iOS support may be validated later where macOS tooling is available

### Backend

- Python 3.x
- FastAPI
- Uvicorn development server
- SQLAlchemy
- Alembic migrations
- pytest

### Database

- PostgreSQL

### API / Realtime Communication

- REST over HTTP/HTTPS for standard application operations
- WebSocket or equivalent server-supported realtime channel for activity chat

### Version Control

- Git
- GitHub

## 3. Environment Types

### Local Development

Purpose: daily coding and developer testing.

Components may run locally:

```text
Flutter emulator/device
      ↓
Local FastAPI backend
      ↓
Local PostgreSQL database
```

Each developer may maintain their own local database instance or use an agreed shared development database when necessary.

### Integration / Demo Environment

Purpose: validate the whole system using one agreed backend/database instance.

Used for:

- end-to-end integration;
- Week 8 MVP demonstration;
- release candidate checks;
- final presentation rehearsal.

### Production-Like / Final Deployment

Purpose: final packaged/deployed project demonstration.

It should use configuration separate from local developer secrets and follow the deployment instructions prepared in Week 14.

## 4. Required Developer Tools

Each developer should have access to the tools relevant to their role.

### Shared

- Git
- GitHub access
- code editor/IDE
- repository clone

### Backend / Data

- Python environment manager (`venv` or equivalent)
- PostgreSQL client/server access
- API client such as Swagger UI or equivalent testing tool

### Mobile

- Flutter SDK
- Dart SDK through Flutter
- Android Studio / Android SDK where Android is the target
- emulator or supported physical device

## 5. Configuration Variables

The backend should use environment variables rather than hard-coded credentials.

Example variables:

```text
APP_ENV=development
DATABASE_URL=postgresql+...://...
AUTH_SECRET=<secret>
ACCESS_TOKEN_EXPIRE_MINUTES=<value>
CORS_ALLOWED_ORIGINS=<value>
```

The mobile client may require non-secret runtime/build configuration such as:

```text
API_BASE_URL=<backend-url>
MAP_PROVIDER_KEY=<configured-provider-key-if-required>
```

Actual secret values shall not be committed to Git.

## 6. `.env` Policy

Repository:

```text
.env.example     ← allowed, placeholder values only
.env             ← local/private, ignored by Git
```

The `.env.example` file should document all required variables without containing usable secrets.

## 7. Local Backend Setup Target

Week 7 implementation should support a setup similar to:

```text
1. Create Python virtual environment
2. Install backend dependencies
3. Configure .env
4. Start PostgreSQL
5. Apply database migrations
6. Start FastAPI/Uvicorn
7. Open API documentation / health endpoint
```

Exact commands will be written once the backend package files exist.

## 8. Local Flutter Setup Target

Week 7 implementation should support:

```text
1. Install Flutter dependencies
2. Configure API base URL
3. Configure selected map provider if required
4. Start Android emulator / connect device
5. Run Flutter application
6. Confirm application can call backend health endpoint
```

## 9. Database Environments

At minimum:

- `activitymap_dev` — local/development data;
- `activitymap_test` — automated/integration testing where practical;
- final/demo database — integration/final demonstration.

Tests should not depend on manually prepared developer data.

## 10. Dependency Management

Backend dependencies shall be recorded in the repository using the selected Python dependency file.

Flutter dependencies shall be defined in `pubspec.yaml`.

Dependency additions should be justified by a concrete project need and reviewed for licensing, maintenance, security, and unnecessary coupling.

## 11. Environment Consistency

To reduce "works on my machine" problems:

- document supported runtime versions;
- keep dependency files committed;
- use migrations rather than manual schema recreation;
- keep setup steps in repository documentation;
- validate integration on an agreed emulator/device and backend environment before major demonstrations.

## 12. Logging and Debugging

Development environments may enable detailed logs useful for debugging.

Final/demo environments shall not expose:

- plaintext passwords;
- authentication secrets;
- database credentials;
- sensitive authorization tokens.

## 13. Week 7 Readiness Check

Before Core Implementation begins, the team should be able to answer:

- Which Flutter and Python versions are being used?
- How is the backend started?
- How is PostgreSQL reached?
- Which configuration variables are required?
- How does Flutter discover the backend URL?
- Where are migrations stored?
- Which secrets must remain outside Git?

Week 7 will convert this environment plan into actual runnable project configuration.