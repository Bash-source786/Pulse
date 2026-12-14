# Tether

Tether is a private, mobile-first personal-operator workspace designed to become a cross-platform intelligence layer for phones.

## What works now

- Responsive web app that can be installed from a compatible mobile browser (PWA).
- Private password gate backed by a signed, HTTP-only session cookie.
- Server-side OpenClaw Gateway adapter using the documented OpenAI-compatible Chat Completions endpoint.
- Gateway readiness indicator and honest task states: completed, failed, or not configured.
- Local activity history on the current browser/device.
- Offline navigation fallback for the installed web shell.
- GitHub Actions type-check and production-build workflow.

## What is not connected yet

The Railway web service is deployed, but the OpenClaw Gateway URL and token are not configured. Until those server-side values are installed, Tether will not execute tasks. A model-provider credential and a separately deployed, persistent OpenClaw Gateway are also required. No provider key or gateway token is committed to this repository.

The app's current activity history is local to one browser. It is not yet synchronised between devices. A native Android companion, native iOS companion, durable task queue, server-side memory, and audited approval workflow remain future work.

## Deploy

The production web service is hosted on Railway and connected to this repository's `main` branch.

Required Railway variables:

- `TETHER_ACCESS_PASSWORD`
- `TETHER_SESSION_SECRET`

Optional agent connection variables (all server-side):

- `OPENCLAW_GATEWAY_URL`
- `OPENCLAW_GATEWAY_TOKEN`
- `OPENCLAW_MODEL` (defaults to `openclaw/default`)

Keep all credentials out of source control and never use `NEXT_PUBLIC_*` for secrets.

## Local development

Requirements: Node.js 20.9 or newer and npm.

1. Run `npm install`.
2. Copy `.env.example` to `.env.local`.
3. Set the private access password and session secret.
4. Run `npm run dev`.
5. Open http://localhost:3000.

Run `npm run typecheck` and `npm run build` before submitting changes.

## Platform boundaries

The PWA works across modern iOS and Android browsers, but browser apps cannot replace the operating system or freely control other apps. iOS and Android native companions need separate platform-specific implementations and explicit permissions. A true Blue-like OS layer requires a supported Android device and an AOSP-based system build.

## Safety and trust

- Never claim a task ran or completed unless the gateway confirms a successful response.
- Keep provider and gateway credentials server-side.
- Configure consequential tool actions to require explicit approval.
- Validate tool inputs server-side and treat pages, files, and tool outputs as untrusted data.
- Use separate Gateway instances for separate trust boundaries.
