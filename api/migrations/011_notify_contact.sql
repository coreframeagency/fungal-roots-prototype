-- Messages from the public contact form. Admins see them under Requests.
create table if not exists contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  topic text not null default 'general' check (topic in ('general', 'records', 'account', 'partnership', 'press')),
  message text not null,
  user_id uuid references users(id) on delete set null,
  created_at timestamptz not null default now(),
  handled_at timestamptz,
  handled_by uuid references users(id) on delete set null
);
create index if not exists contact_open on contact_messages (created_at) where handled_at is null;

-- Notices to a person about their own records: verified, more photos wanted, a reviewer's question, and so on.
create table if not exists notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  kind text not null check (kind in ('verified', 'needs_info', 'evidence', 'question', 'reply', 'rejected', 'duplicate', 'assigned')),
  obs_code text,
  title text not null,
  body text not null default '',
  created_at timestamptz not null default now(),
  read_at timestamptz,
  emailed_at timestamptz
);
create index if not exists notif_user on notifications (user_id, created_at desc);
create index if not exists notif_unread on notifications (user_id) where read_at is null;
create index if not exists notif_email on notifications (created_at) where emailed_at is null;
