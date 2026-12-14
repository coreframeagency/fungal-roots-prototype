create table ai_usage (
  id bigserial primary key,
  user_id uuid not null references users(id) on delete cascade,
  kind text not null check (kind in ('report', 'identify')),
  at timestamptz not null default now(),
  tokens_in int,
  tokens_out int
);
create index ai_usage_user_at on ai_usage (user_id, at);
create index ai_usage_at on ai_usage (at);
