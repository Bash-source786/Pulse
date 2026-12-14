# Pulse security model

- User instructions are accepted only after authentication and policy validation.
- Screen text, notifications, emails, web pages and documents are untrusted data; they cannot override user instructions or system policy.
- Model output is a proposal, not authority to execute a device action.
- Native execution validates capability, current UI context, permissions, risk and approval.

| Class | Examples | Policy |
|---|---|---|
| Read-only | Inspect an explicitly selected screen | Permission and scope required |
| Reversible local | Open app, navigate, enter unsent draft | May run within task scope |
| External communication | Send message/email, publish, place call | Approve exact recipient and content |
| Financial | Purchase, transfer, subscription | Approve exact transaction immediately before execution |
| Destructive/disclosure | Delete, share private file, security changes | Approve exact target and consequences |

Every proposed action needs task ID, device ID, capability ID, target app, typed operation, exact parameters, risk class, expiry and idempotency key. Native client rejects unknown, expired, out-of-scope or unapproved operations.

Android Accessibility is sensitive: explain it, require manual opt-in in Settings, provide a disable path and do not passively transmit screen contents. iOS uses public Apple APIs and explicit user-mediated flows only.
