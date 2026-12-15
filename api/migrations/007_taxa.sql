-- Species library edits made by admins. Built-in genera live in the web app; a row here adds a genus or overrides one.
create table if not exists taxa (
  key text primary key check (key ~ '^[a-z][a-z-]{1,40}$'),
  name text not null,
  common text not null default '',
  sinhala text not null default '',
  tamil text not null default '',
  grp text not null default '',
  sensitive boolean not null default false,
  hidden boolean not null default false,
  created_by uuid references users(id) on delete set null,
  updated_at timestamptz not null default now()
);
