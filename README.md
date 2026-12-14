# Tether

Tether is an independent personal-operator project. It does not use or require OpenClaw.

## Architecture

- `src/lib/agent.ts`: Tether-owned agent runtime, using a configurable model-provider API and a small server-side tool registry.
- `src/app/api/agent`: private task endpoint.
- `apps/mobile`: Expo / React Native client for iOS and Android.
- Next.js PWA: cross-platform fallback client.
- Railway: hosts the private agent API and web workspace.

## Current capabilities

- Private workspace password login.
- Tether-owned model orchestration, not an OpenClaw gateway.
- Bounded tool loop with a read-only current-time tool.
- Native iOS/Android application shell using Expo.
- PWA installability and offline navigation fallback.
- Device-local browser activity history.

## Required server configuration

The web workspace needs `TETHER_ACCESS_PASSWORD` and `TETHER_SESSION_SECRET`.

The agent also needs a model-provider account/API key configured server-side (any compatible provider):

- `TETHER_MODEL_API_URL`: full HTTPS chat-completions endpoint, the full chat-completions endpoint URL.
- `TETHER_MODEL_API_KEY`: secret provider key.
- `TETHER_MODEL`: model name supported by that provider.

These are not OpenClaw credentials. Do not commit secrets or expose them through `EXPO_PUBLIC_*`.

## Important platform limits

The Expo app is a native iOS/Android client, but it is not a replacement operating system. iOS does not allow third-party apps unrestricted control of other apps or system-wide messages. Android supports deeper integrations only through explicit user-granted permissions. Native device capabilities are not claimed until implemented and tested on physical devices.

## Build the native app

```bash
cd apps/mobile
npm install
npx expo start
```

Before store distribution, test authentication cookie persistence, app lifecycle, network failure, and permission prompts on actual iPhone and Android devices.
