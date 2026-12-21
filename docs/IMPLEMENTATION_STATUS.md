# Pulse implementation and release status

Updated: 21 December 2026.

## Implemented in the repository
- Next.js operator workspace with task planning, review/approval, task history, task cancellation, paired-device management and editable memory.
- OpenAI Agents SDK structured task planner and browser Realtime voice-session endpoint.
- PostgreSQL schema and APIs for devices, capability manifests, tasks, proposed actions, memory and audit events.
- Device bearer credentials stored as SHA-256 hashes and device credential revocation.
- Android Kotlin/Compose client, launcher discovery, opt-in AccessibilityService, screen snapshots and a limited set of native UI operations.
- iOS SwiftUI foundation, App Intents and XcodeGen project specification.
- Temporal workflow and worker source.
- GitHub Actions checks for TypeScript, automated regression tests, Next.js build and Android debug assembly.

## Hardening changes on the current review branch
- Corrected standard Bearer-token parsing in device authentication.
- Added missing Android-supported UI operations to capability-manifest validation.
- Restricted task planning to operations with an implemented native Android executor.
- Required each planned action to be present in the paired device's stored, available capability manifest.
- Added a second capability check before an Android device can claim an approved action.
- Made multi-action approval transactional to prevent partial approvals on conflicts.
- Removed browser-supplied device capability data from the planning trust path.
- Corrected remaining Tether branding in web authentication screens.
- Required the Expo client to use HTTPS for non-local server connections.
- Added regression tests for bearer parsing, manifest validation and planner capability enforcement.

## Explicit release blockers
- **Not multi-user:** the current authentication and data model use one shared workspace password and the literal owner `workspace`. This is suitable only for a private single-operator test environment. It is not safe for public users or multiple customers.
- **No production infrastructure:** no dedicated Pulse database migration has been applied, no production backend is configured, and no Temporal worker/cluster is deployed.
- **No production secrets:** the OpenAI key, strong session secret, database connection and Temporal credentials are not configured in a verified production environment.
- **Android is not device-certified:** background polling, foreground-service lifecycle, accessibility permissions, app-specific selectors, screen privacy and recovery have not passed physical-device acceptance testing.
- **iOS is not a released operator:** iOS cannot provide unrestricted third-party app inspection or control. The current source is a foundation requiring generation, signing, supported App Intents and real-device tests.
- **No complete end-to-end acceptance suite:** task replanning, interruption recovery, idempotency, stale-claim recovery, rate limiting, abuse controls, audit review and multi-user isolation remain outstanding.

## Release decision
Do not expose this deployment as a public multi-user service. Do not describe Pulse as universally capable of controlling phones. A public launch requires a real per-user identity and tenant-isolation model, production infrastructure, independent security review and physical-device acceptance tests on each supported platform.

## Additional work: integrations, outbound consent and lock-screen status

- Added a provider catalogue for major social, messaging, productivity and storage services, with each platform's approval and permission constraints documented.
- Added an authenticated integration-status endpoint and database schema for per-user provider connections. Provider-specific OAuth flows and live adapters are not yet implemented; catalogue entries are not presented as connected.
- Added AI-assisted social draft generation with a factuality-focused prompt.
- Added outbound draft storage, immutable content/destination/provider fingerprints, exact-content approval, expiry and audit events. Approval does not send or publish; provider send adapters remain a release blocker.
- Added Android foreground-notification actions to pause, resume and stop work that was already approved. Notification permission is requested before starting the operator.
- Added iOS ActivityKit Live Activity widget source, push-token registration endpoint and APNs status-update sender. APNs credentials and signed physical-device validation are required.
- Updated the web interface with a quieter system-font visual style, a provider catalogue, and an outgoing-draft review area.

## Remaining release blockers for this milestone

- Shared `workspace` identity is still not multi-user safe. Per-user accounts and tenant isolation must come before real customer OAuth connections.
- No social provider has a complete, verified OAuth + API adapter in this branch. Platform API access, app review, scopes and account eligibility vary.
- The outbound draft approval path is implemented, but no social post/message is sent because provider execution adapters are not yet wired. This is intentional.
- Android lock-screen controls manage the existing foreground service only. Long-running background work remains subject to OS limits and requires reliable push/wakeup and recovery design.
- iOS Live Activities can display APNs status updates. They do not permit continuous execution or unrestricted control from the lock screen. APNs keys, signing and real-device testing remain required.
- No production APNs key, social provider credentials or production database migration has been configured or verified.
