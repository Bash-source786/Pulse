# Pulse implementation status
Last updated: 2026-12-14.

| Capability | Status | Notes |
|---|---|---|
| Conversational interface | Implemented in code | Existing Expo client; native shells started. |
| Server-side model orchestration | Implemented in code | Provider-compatible endpoint; durable workflows remain. |
| Secure mobile session storage | Implemented in code | Existing Expo client uses SecureStore. |
| Android installed-app discovery | Implemented in code | Launcher-query results only; Android package visibility applies. |
| Android app launch | Implemented in code | Launch intents for discoverable apps. |
| Android screen inspection | Permission required | Opt-in AccessibilityService; user enables it in Settings. |
| Android UI interaction | Permission required | Not wired to an authenticated task executor yet. |
| iOS App Intents | Partially implemented | Intent foundation only; no universal app control. |
| Dynamic multi-app execution | Not implemented | Requires capability transport, policy enforcement and durable orchestration. |
| Voice / Realtime | Not implemented | No live voice capability is claimed. |
| Cross-device memory | Not implemented | Database schema and user controls remain. |
| Background durable workflows | Not implemented | Temporal and native worker integration remain. |
| Consequential actions | Approval required | Exact-action approval must precede execution. |
| Physical-device tests | Device verification pending | No real-device test is claimed. |

## Release gates
1. Authenticated device channel and typed capability registry.
2. External content isolated from user instructions.
3. Exact-parameter approval for consequential actions.
4. Native action result and independent verification.
5. Physical Android and iPhone test coverage.
