create table if not exists invites (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null unique,
  role user_role not null default 'contributor' check (role in ('contributor', 'reviewer')),
  email text,
  note text not null default '',
  created_by uuid references users(id) on delete set null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  used_at timestamptz,
  used_by uuid references users(id) on delete set null,
  revoked_at timestamptz
);
