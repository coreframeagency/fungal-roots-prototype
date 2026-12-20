-- Answers from the public "Join the community" form (fungalroots.com/join-us).
create table if not exists join_requests (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  phone text not null,
  district text not null default '',
  organisation text not null default '',
  take_part text not null default '',
  experience text not null default '',
  places text[] not null default '{}',
  language text not null default 'en',
  phone_type text not null default '',
  show_name boolean not null default true,
  note text not null default '',
  status text not null default 'new' check (status in ('new', 'login_made', 'done')),
  created_at timestamptz not null default now(),
  handled_by uuid references users(id) on delete set null,
  handled_at timestamptz
);
create index if not exists join_requests_new on join_requests (status, created_at desc);
