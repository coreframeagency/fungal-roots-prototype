-- Custom staff roles: a named set of permissions on top of the reviewer login.
create table if not exists roles (
  key text primary key check (key ~ '^[a-z][a-z0-9-]{1,30}$'),
  name text not null,
  perms jsonb not null default '{}',
  builtin boolean not null default false,
  created_at timestamptz not null default now()
);
insert into roles (key, name, perms, builtin) values ('reviewer', 'Reviewer', '{"review":true,"stories":true,"reports":true,"projects":true}', true) on conflict do nothing;
alter table users add column if not exists staff_role text references roles(key) on delete set null;

-- Two-step sign-in with an authenticator app.
alter table users add column if not exists totp_secret text;
alter table users add column if not exists totp_enabled boolean not null default false;
alter table users add column if not exists totp_recovery text[] not null default '{}';

-- Trusted contributors and reviewer assignment.
alter table users add column if not exists trusted boolean not null default false;
alter table observations add column if not exists assigned_to uuid references users(id) on delete set null;
create index if not exists observations_assigned on observations (assigned_to) where assigned_to is not null;
create table if not exists reviewer_districts (
  user_id uuid not null references users(id) on delete cascade,
  district text not null,
  primary key (user_id, district)
);

-- Projects and forays: group finds by a survey, a walk or a long-running project.
create table if not exists projects (
  id text primary key check (id ~ '^[a-z0-9][a-z0-9-]{1,60}$'),
  kind text not null default 'project' check (kind in ('project', 'foray')),
  title text not null,
  summary text not null default '',
  body text not null default '',
  place text not null default '',
  district text not null default '',
  starts_on date,
  ends_on date,
  status text not null default 'open' check (status in ('draft', 'open', 'closed')),
  cover text not null default '',
  created_by uuid references users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table observations add column if not exists project_id text references projects(id) on delete set null;
create index if not exists observations_project on observations (project_id) where project_id is not null;

-- Scheduled email reports.
create table if not exists report_schedules (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  cadence text not null check (cadence in ('weekly', 'monthly')),
  weekday int not null default 1 check (weekday between 0 and 6),
  scope jsonb not null default '{}',
  recipients text[] not null,
  active boolean not null default true,
  last_sent_at timestamptz,
  last_error text,
  created_by uuid references users(id) on delete set null,
  created_at timestamptz not null default now()
);
