alter table users
  add column avatar bytea,
  add column avatar_type text,
  add column avatar_at timestamptz;
