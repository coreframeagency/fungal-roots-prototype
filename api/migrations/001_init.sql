create extension if not exists pgcrypto;

create type user_role as enum ('contributor', 'reviewer', 'admin');

create table users (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  name text not null,
  role user_role not null default 'contributor',
  password_hash text not null,
  must_change_password boolean not null default true,
  active boolean not null default true,
  created_by uuid references users(id),
  created_at timestamptz not null default now(),
  last_login_at timestamptz,
  failed_logins int not null default 0,
  locked_until timestamptz
);
create unique index users_email_lower on users (lower(email));

create table sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  token_hash text not null unique,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  user_agent text
);
create index sessions_user on sessions (user_id);

create table audit_log (
  id bigserial primary key,
  at timestamptz not null default now(),
  actor_id uuid references users(id),
  action text not null,
  target_id uuid,
  detail jsonb not null default '{}'
);

create type obs_status as enum ('pending', 'ai_suggested', 'verified', 'needs_info', 'not_fungus', 'rejected');

create table observations (
  id uuid primary key,
  user_id uuid not null references users(id),
  observed_at timestamptz not null,
  lat double precision not null,
  lng double precision not null,
  accuracy_m real,
  hide_location boolean not null default true,
  habitat text,
  substrate text,
  notes text,
  ai_genus text,
  ai_confidence real,
  verified_taxon text,
  status obs_status not null default 'pending',
  created_at timestamptz not null default now()
);
create index observations_user on observations (user_id);
create index observations_status on observations (status);

create table photos (
  id uuid primary key,
  observation_id uuid not null references observations(id) on delete cascade,
  kind text not null check (kind in ('top', 'underside', 'habitat', 'extra')),
  storage_key text not null,
  width int,
  height int,
  created_at timestamptz not null default now()
);
create index photos_obs on photos (observation_id);
