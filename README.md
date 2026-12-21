# Pulse

**One app. One agent. Your digital life, under your control.**

Pulse is a permission-aware phone operator. This repository is independent of BasePay, with separate application IDs, backend configuration and database schema.

> **Status: engineering preview, not a public multi-user release.** The current backend uses a single shared workspace identity. Do not expose it to multiple users until tenant isolation and account authentication are implemented and independently tested.

## Repository layout
- `apps/android`: Kotlin / Jetpack Compose operator and opt-in AccessibilityService.
- `apps/ios`: SwiftUI foundation, App Intents and XcodeGen project specification.
- `apps/mobile`: transitional Expo client; not universal device control.
- `src/lib`: task planning, action policy, device authentication and PostgreSQL access.
- `src/app/api`: task, memory, device pairing, action queue and Realtime voice endpoints.
- `src/temporal`: durable workflow and worker source.
- `supabase/migrations`: dedicated Pulse database schema.

## Development
Requires Node.js 22+.
```sh
npm install
cp .env.example .env.local
npm run dev
```

Run checks:
```sh
npm run typecheck
npm run test
npm run build
```

## Android
Open `apps/android` in Android Studio with JDK 17 and Android SDK 35. CI assembles a debug APK. The AccessibilityService is opt-in and must be enabled manually in Android Settings.

## iOS
Install XcodeGen, then:
```sh
cd apps/ios
xcodegen generate
open Pulse.xcodeproj
```
Set an Apple development team and test on a physical iPhone. iOS does not permit unrestricted third-party app discovery or UI control; Pulse must report only Apple-supported capabilities.

## Dedicated infrastructure
Configure server-only variables from `.env.example`. Apply the Pulse migration only to a new, dedicated Pulse PostgreSQL/Supabase project. Never reuse BasePay database credentials. The repository does not apply migrations automatically.

## Integrations and approval
See [docs/INTEGRATIONS.md](docs/INTEGRATIONS.md) for provider-specific API constraints and the exact-content approval model. A provider in the catalogue is not automatically connected; OAuth adapters, developer approvals and per-user credentials are still required. Draft approval does not send or publish content.

See [docs/NOTIFICATIONS.md](docs/NOTIFICATIONS.md) for Android lock-screen controls and iOS Live Activity/APNs setup.

## Safety boundaries
- A model plan is a proposal, never proof that an action happened.
- Unknown or unsupported operations are not queued.
- Device capabilities are read from the paired device's stored manifest, not supplied by the browser.
- The device must return a verified native result before Pulse reports success.
- OS restrictions, permissions and app-specific limits must be surfaced, never bypassed.

## Release criteria
See [docs/IMPLEMENTATION_STATUS.md](docs/IMPLEMENTATION_STATUS.md). A successful CI run does not mean production infrastructure, multi-user security, mobile signing or real-device acceptance testing is complete.
