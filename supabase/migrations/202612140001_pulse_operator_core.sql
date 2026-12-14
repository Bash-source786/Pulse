create schema if not exists pulse_private;
revoke all on schema pulse_private from public, anon, authenticated;
create table if not exists pulse_private.devices (
 id uuid primary key default gen_random_uuid(), owner_id text not null, name text not null check(char_length(name) between 1 and 120),
 platform text not null check(platform in ('android','ios')), token_hash text not null unique, created_at timestamptz not null default now(),
 last_seen_at timestamptz, revoked_at timestamptz, capability_manifest jsonb not null default '{}'::jsonb
);
create table if not exists pulse_private.tasks (
 id uuid primary key default gen_random_uuid(), owner_id text not null, device_id uuid references pulse_private.devices(id) on delete set null,
 instruction text not null check(char_length(instruction) between 1 and 4000), summary text not null default '',
 status text not null default 'planning' check(status in ('planning','awaiting_approval','queued','running','completed','failed','cancelled')),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(), completed_at timestamptz, result jsonb not null default '{}'::jsonb
);
create index if not exists pulse_tasks_owner_created_idx on pulse_private.tasks(owner_id,created_at desc);
create table if not exists pulse_private.actions (
 id uuid primary key default gen_random_uuid(), task_id uuid not null references pulse_private.tasks(id) on delete cascade,
 sequence integer not null, operation text not null, package_name text, parameters jsonb not null default '{}'::jsonb,
 risk text not null check(risk in ('read_only','reversible','communication','financial','destructive','privacy','unknown')),
 reason text not null default '', status text not null default 'proposed' check(status in ('proposed','approved','claimed','completed','failed','rejected','cancelled')),
 approval_fingerprint text, approved_at timestamptz, claimed_at timestamptz, result jsonb not null default '{}'::jsonb, unique(task_id,sequence)
);
create index if not exists pulse_actions_queue_idx on pulse_private.actions(status,task_id,sequence);
create table if not exists pulse_private.memories (
 id uuid primary key default gen_random_uuid(), owner_id text not null, category text not null default 'preference',
 content text not null check(char_length(content) between 1 and 2000), source text not null default 'user',
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists pulse_memories_owner_idx on pulse_private.memories(owner_id,updated_at desc);
create table if not exists pulse_private.task_events (
 id bigint generated always as identity primary key, task_id uuid not null references pulse_private.tasks(id) on delete cascade,
 event_type text not null, detail jsonb not null default '{}'::jsonb, created_at timestamptz not null default now()
);
create index if not exists pulse_task_events_task_idx on pulse_private.task_events(task_id,created_at);
