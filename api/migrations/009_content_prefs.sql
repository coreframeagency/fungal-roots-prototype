-- Stories and site pages (about, privacy, terms) edited in the blog editor.
create table if not exists content (
  id text primary key check (id ~ '^[a-z0-9][a-z0-9-]{1,60}$'),
  kind text not null check (kind in ('story', 'page')),
  title text not null,
  dek text not null default '',
  cat text not null default '',
  cover text not null default '',
  mins int,
  blocks jsonb not null default '[]',
  status text not null default 'draft' check (status in ('draft', 'published')),
  author_id uuid references users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz
);
create index if not exists content_kind on content (kind, status);

-- Images uploaded in the blog editor. JPEG only, metadata removed.
create table if not exists media (
  id uuid primary key default gen_random_uuid(),
  data bytea not null,
  content_type text not null,
  bytes int not null,
  width int, height int,
  created_by uuid references users(id) on delete set null,
  created_at timestamptz not null default now()
);

-- Per-person privacy choices.
alter table users add column if not exists prefs jsonb not null default '{}';

-- "Forgot password" requests from the sign-in page. An admin resets and passes the temporary password on.
create table if not exists help_requests (
  id uuid primary key default gen_random_uuid(),
  kind text not null default 'password' check (kind in ('password')),
  email text not null,
  note text not null default '',
  user_id uuid references users(id) on delete cascade,
  created_at timestamptz not null default now(),
  handled_at timestamptz,
  handled_by uuid references users(id) on delete set null
);
create index if not exists help_open on help_requests (handled_at) where handled_at is null;
