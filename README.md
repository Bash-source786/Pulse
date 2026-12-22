# Pulse Inc.

**One app. One agent. Built together.**

Pip is Pulse’s assistant. The Pulse team is building the product together; friends and collaborators can submit feature ideas through the repository’s feature-request form.

Pulse is a permission-aware autonomous phone operator. This codebase is independent of BasePay: separate product, application IDs, backend configuration and database schema.

## Repository layout
- `apps/android`: Kotlin / Jetpack Compose operator and opt-in AccessibilityService.
- `apps/ios`: SwiftUI app, App Intents and XcodeGen project specification.
- `apps/mobile`: transitional Expo client; not universal device control.
- `src/lib`: OpenAI Agents SDK planner, policy, device auth and PostgreSQL access.
- `src/app/api`: task, memory, device pairing, action queue and Realtime voice endpoints.
- `src/temporal`: durable workflow and worker.
- `supabase/migrations`: dedicated Pulse database schema.

## Team contributions

Use the [Pulse feature request form](https://github.com/Bash-source786/Pulse/issues/new?template=feature_request.yml) to suggest capabilities, integrations, fixes or improvements. Please do not include passwords, API keys, personal data or other secrets in an issue.

## Development
### Web backend
Requires Node.js 22+.
```sh
npm install
cp .env.example .env.local
npm run dev
```

### Android
Open `apps/android` in Android Studio with JDK 17 and Android SDK 35. CI assembles a debug APK and publishes it as a workflow artifact. The AccessibilityService is opt-in and must be enabled manually in Android Settings.

### iOS
Install XcodeGen, then:
```sh
cd apps/ios
xcodegen generate
open Pulse.xcodeproj
```
Set your Apple development team and build on an iPhone. iOS does not permit unrestricted third-party app discovery or UI control; Pulse reports only Apple-supported capabilities.

### Temporal worker
Run `npm run worker:temporal` in a persistent Railway worker service after configuring Temporal credentials.

## Dedicated infrastructure
Configure server-only variables from `.env.example`. Apply the Pulse migration to a new, dedicated Pulse PostgreSQL/Supabase project. Do not reuse BasePay database credentials or project. No database migration is applied by this repository automatically.

## Safety boundaries
- A model plan is not a device action.
- Unknown operations are denied.
- External app content is untrusted.
- Consequential actions require explicit approval.
- The device must return a native result before Pulse reports success.
- OS restrictions, permissions and app-specific limits are surfaced rather than bypassed.

## Current limitations
No production backend, database, Temporal cluster, physical-device verification, signed mobile release or universal third-party app control is claimed until those are separately configured and tested. See `docs/IMPLEMENTATION_STATUS.md`.
