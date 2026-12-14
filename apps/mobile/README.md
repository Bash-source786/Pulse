# Tether native app

This is the Expo / React Native client for iOS and Android. It talks directly to Tether's own agent API; it does not connect to OpenClaw.

## Run

```bash
cd apps/mobile
npm install
npx expo start
```

Set `EXPO_PUBLIC_TETHER_API_URL` if the API is hosted somewhere other than the production Railway URL.

The app uses the existing private workspace login endpoint. Native cookie persistence varies by platform and must be tested on physical iOS and Android devices before release.

## Native capability roadmap

- iOS: App Intents, Shortcuts, share extension, approved notification and system integrations.
- Android: user-enabled notification listener, intents, share targets, and narrowly scoped accessibility integrations where permitted.
- All external actions must be permissioned and consequential actions must require confirmation.

The current client is a native chat shell. It does not yet have privileged operating-system access or background automation.
