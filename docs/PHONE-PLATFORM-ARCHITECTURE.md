# Pulse phone platform strategy

Pulse is a cross-platform personal operator, not a claim that one web app can replace every manufacturer's operating system.

## Product architecture

- **Shared operator core:** model orchestration, task queue, memory, approvals, integrations and audit history live in the server-side Pulse backend.
- **Universal phone surface:** an installable Progressive Web App (PWA) provides the common interface on iOS, Android and desktop browsers.
- **iOS companion:** a native iOS client can use supported system APIs, Shortcuts/App Intents, share sheets, document pickers, microphone and user-approved notifications. iOS does not let a third-party app read all other apps' messages or notifications, freely automate arbitrary apps, or replace the operating system.
- **Android companion:** a native Android client can offer deeper, explicitly permissioned integrations such as notification access, share targets, intents and accessibility-based UI assistance. Permissions are sensitive, vary by device and Android release, and must remain visible and user-controlled.
- **Optional Android OS build:** a true Blue-style OS requires an AOSP-derived build, supported device trees, bootloader-unlockable hardware, signing/update infrastructure, security review and device-specific testing. It cannot be installed universally on every Android phone, and it cannot replace iOS on iPhones.

## Capability policy

1. Use official APIs and user-granted permissions first.
2. Never collect credentials or private app content without clear, informed consent.
3. Require approval for sending, publishing, purchases, destructive actions and security changes.
4. Log actions and show what data each integration can access.
5. Fail closed when a platform blocks an operation. Never pretend an action succeeded.

## Current clients and native execution foundations

The Next.js client is installable as a PWA. Its offline page is only a fallback shell; agent execution still requires a network connection. The Android native foundation now discovers launchable apps and contains an explicitly opt-in AccessibilityService snapshot reader. It does not yet execute AI-generated actions or transmit screen content. The iOS SwiftUI and App Intents source foundation is present, but a signed Xcode project and device validation remain. The Expo client remains transitional.
