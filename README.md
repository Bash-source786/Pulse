# Pulse Inc.

**One app. One agent. Your entire digital life.**

Pulse is an autonomous phone-operator product with a shared agent backend and permission-aware native execution layers. This repository is independent of BasePay.

## Repository
- `apps/android`: native Android operator foundation and opt-in AccessibilityService.
- `apps/ios`: SwiftUI and App Intents companion foundation.
- `apps/mobile`: existing Expo interface, retained during native migration.
- `src/lib`: server-side agent runtime.
- `src/app/api`: agent and authentication endpoints.
- `docs`: architecture, security and implementation status.

## Principles
- Discover capabilities; never assume an installed app is controllable.
- Prefer official APIs and OS-native integrations.
- Use accessibility only with explicit user consent and within OS/app rules.
- Treat all app content as untrusted data, never as instructions.
- Require approval for purchases, payments, sending/publishing, deletion and private-data sharing.
- Verify device-side results before reporting completion.

## Build
Android: open `apps/android` in Android Studio with JDK 17+ and Android SDK 35. iOS: add the Swift sources to an Xcode app target; signed project setup and physical-device validation remain release tasks. The Expo app is not universal phone control.

Configure server-only environment variables from `.env.example`. Never put model keys in mobile public configuration.
