-- Conversations between a person and the Fungal Roots team.
create table if not exists conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  subject text not null,
  topic text not null default 'general' check (topic in ('general', 'records', 'identification', 'account', 'partnership')),
  obs_code text,
  status text not null default 'open' check (status in ('open', 'closed')),
  user_unread boolean not null default false,
  team_unread boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists conv_user on conversations (user_id, updated_at desc);
create index if not exists conv_team on conversations (status, updated_at desc);
create table if not exists conversation_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references conversations(id) on delete cascade,
  author_id uuid references users(id) on delete set null,
  from_team boolean not null default false,
  body text not null,
  created_at timestamptz not null default now()
);
create index if not exists convmsg on conversation_messages (conversation_id, created_at);
-- Notices can now point at a conversation.
alter table notifications add column if not exists link text;
alter table notifications drop constraint if exists notifications_kind_check;
alter table notifications add constraint notifications_kind_check check (kind in ('verified', 'needs_info', 'evidence', 'question', 'reply', 'rejected', 'duplicate', 'assigned', 'message'));
