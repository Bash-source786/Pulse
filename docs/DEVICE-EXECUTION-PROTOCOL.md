# Pulse device execution protocol

## Trust boundaries
The model creates a proposed plan, never executable code. The server validates operations against an allowlist and classifies risk. A user approves exact action IDs before a device can claim them. Device tokens are 256-bit random values, stored as SHA-256 hashes server-side and encrypted with Android Keystore on-device.

## Pairing and queue
1. An authenticated workspace session calls POST /api/devices/pair with device name and platform.
2. Save the one-time token in OS secure storage.
3. Device polls GET /api/devices/tasks with its device bearer token.
4. Server atomically claims one approved action using SELECT FOR UPDATE SKIP LOCKED.
5. Native client executes only operations it implements and reports a result.
6. Server writes an audit event. A model proposal is never proof of completion.

## Initial Android adapter
- app.open
- screen.inspect
- ui.back
- ui.scroll
- ui.click_text (exact visible text only)
- ui.set_text (exact visible field selector only)

The native service must be explicitly enabled by the user. This first implementation polls only while a foreground service is running. Background polling is best-effort and remains a later WorkManager/OS scheduling task.

## Consequential actions
Sending, publishing, purchasing, transferring money, deletion, sharing private data and placing calls must not be executed by this first adapter. The server requires approval for these risk classes, but native adapters must also reject them until a separate confirmation flow and operation-specific implementation exist.

## Deployment prerequisites
Apply the dedicated Pulse migration. Configure PULSE_DATABASE_URL, PULSE_MODEL_API_URL, PULSE_MODEL_API_KEY, PULSE_MODEL, PULSE_SESSION_SECRET and PULSE_ACCESS_PASSWORD. Do not point these variables at BasePay.
