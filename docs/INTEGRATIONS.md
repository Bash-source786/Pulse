# Pulse integrations and outbound actions

## Integration model

Pulse uses provider-specific, official OAuth/API adapters where a platform makes them available. The catalogue in `src/lib/integrations/catalog.ts` is a capability and requirements index, not a claim that the accounts are connected or that every action is supported.

The current catalogue includes Instagram, Facebook Pages, Threads, X, LinkedIn, TikTok, YouTube, Reddit, Discord, Mastodon, Bluesky, WhatsApp, Telegram, Slack, Gmail, Google Calendar, Outlook, OneDrive and Dropbox.

## Why "any social media" cannot be one universal connector

Each platform controls its own API, scopes, developer approval, rate limits, account eligibility and allowed actions. Some permit publishing only to professional or organisation accounts; some permit reading but not publishing; some do not expose personal messaging or posting through a public API. iOS also does not allow unrestricted control of other apps. Android accessibility can assist with visible UI only after the user explicitly enables the OS permission, and it is not a substitute for a stable official integration.

Pulse must never request or store a user's social password. Use OAuth, provider-approved delegated permissions and revocable tokens. Never use private endpoints, scrape authenticated sessions, bypass platform limits or silently automate interactions that the provider does not permit.

## Current implementation state

- Provider catalogue and requirements are present.
- The integration listing endpoint is authenticated.
- The database migration defines per-owner integration records for encrypted credentials and provider metadata.
- An AES-256-GCM token vault binds encrypted OAuth tokens to an owner/provider context. Configure a 32-byte base64 key as `PULSE_INTEGRATION_ENCRYPTION_KEY` before any OAuth adapter is allowed to store credentials.
- Provider-specific OAuth adapters and account connection flows are **not yet implemented**.
- The catalogue therefore reports services as not connected. It must not be presented as a working integration directory until the adapters and credentials are configured and tested.
- A generic app-opening capability on Android is not equivalent to account access or permission to send/post.

## Outbound-content approval

The draft endpoint stores the exact provider, destination and content. It calculates a SHA-256 fingerprint over those three fields. The approval endpoint requires the same exact content and destination, checks the fingerprint in constant time, rejects expired or previously approved drafts, and writes an audit event.

Approval is only an approval record. No provider send/publish operation is wired to this draft flow yet. When a provider adapter is implemented, it must:
1. Load an approved, unexpired draft owned by the signed-in user.
2. Recompute and compare the exact provider/destination/content fingerprint.
3. Use only the connected account and scopes belonging to that user.
4. Send the exact stored bytes; never regenerate, edit, shorten or substitute content after approval.
5. Require a new approval if any content, recipient, channel, attachment, visibility or scheduling value changes.
6. Record the provider response and final URL/ID. Never report success without a provider-confirmed result.
7. Make retries idempotent and prevent duplicate posts/messages.

Approval must be explicit and specific. Broad permission such as "manage my socials" is not approval for a particular post or message.

## Public-release blocker

The existing application still uses one shared `workspace` owner and a shared password. Do not connect real customers' social accounts until individual identity, tenant isolation, per-user token encryption/key management, account revocation and audit isolation are implemented and reviewed.
