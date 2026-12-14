create table settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by uuid references users(id)
);

alter table users
  add column approval text not null default 'approved' check (approval in ('pending', 'approved', 'rejected'));
create index users_pending on users (created_at) where approval = 'pending';
