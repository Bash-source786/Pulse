create table if not exists pulse_private.integrations (
 id uuid primary key default gen_random_uuid(),
 owner_id text not null,
 provider text not null,
 external_account_id text,
 display_name text,
 status text not null default 'pending' check(status in ('pending','connected','revoked','error')),
 scopes text[] not null default '{}',
 access_token_ciphertext text,
 refresh_token_ciphertext text,
 token_iv text,
 token_tag text,
 token_expires_at timestamptz,
 connected_at timestamptz,
 revoked_at timestamptz,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 unique(owner_id,provider,external_account_id)
);
create index if not exists pulse_integrations_owner_idx on pulse_private.integrations(owner_id,status);

create table if not exists pulse_private.outbound_drafts (
 id uuid primary key default gen_random_uuid(),
 owner_id text not null,
 provider text not null,
 destination text not null check(char_length(destination) between 1 and 500),
 content text not null check(char_length(content) between 1 and 20000),
 content_hash text not null,
 approved_hash text,
 status text not null default 'draft' check(status in ('draft','approved','sending','sent','failed','expired','revoked')),
 created_at timestamptz not null default now(),
 approved_at timestamptz,
 sent_at timestamptz,
 expires_at timestamptz not null,
 result jsonb not null default '{}'::jsonb,
 check(status not in ('approved','sending','sent') or (approved_hash is not null and approved_hash=content_hash and approved_at is not null))
);
create index if not exists pulse_outbound_drafts_owner_idx on pulse_private.outbound_drafts(owner_id,created_at desc);
create index if not exists pulse_outbound_drafts_queue_idx on pulse_private.outbound_drafts(status,expires_at);

revoke all on pulse_private.integrations,pulse_private.outbound_drafts from public,anon,authenticated;

create table if not exists pulse_private.outbound_draft_events (
 id bigint generated always as identity primary key,
 draft_id uuid not null references pulse_private.outbound_drafts(id) on delete cascade,
 event_type text not null check(event_type in ('created','approved','revoked','sent','failed')),
 detail jsonb not null default '{}'::jsonb,
 created_at timestamptz not null default now()
);
create index if not exists pulse_outbound_draft_events_idx on pulse_private.outbound_draft_events(draft_id,created_at);
revoke all on pulse_private.outbound_draft_events from public,anon,authenticated;

create table if not exists pulse_private.device_live_activities (
 id uuid primary key default gen_random_uuid(),
 device_id uuid not null references pulse_private.devices(id) on delete cascade,
 activity_id text not null unique,
 push_token text not null,
 task_id uuid references pulse_private.tasks(id) on delete set null,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 revoked_at timestamptz
);
create index if not exists pulse_live_activities_device_idx on pulse_private.device_live_activities(device_id,revoked_at);
revoke all on pulse_private.device_live_activities from public,anon,authenticated;
