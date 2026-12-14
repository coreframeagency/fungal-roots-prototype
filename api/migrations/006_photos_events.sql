alter table observations drop constraint if exists observations_status_ck;
alter table observations add constraint observations_status_ck check (status in ('ai', 'review', 'verified', 'evidence', 'needs_info', 'rejected', 'duplicate'));
alter table observations
  add column if not exists dup_of text,
  add column if not exists client_id text,
  add column if not exists ai_result jsonb;
create unique index if not exists observations_client on observations (user_id, client_id) where client_id is not null;

alter table photos
  add column if not exists position int,
  add column if not exists data bytea,
  add column if not exists content_type text,
  add column if not exists bytes int;
alter table photos alter column storage_key drop not null;
create unique index if not exists photos_pos on photos (observation_id, position);

create table if not exists observation_events (
  id bigserial primary key,
  observation_id uuid not null references observations(id) on delete cascade,
  at timestamptz not null default now(),
  actor_id uuid references users(id),
  actor_name text not null,
  text text not null
);
create index if not exists observation_events_obs on observation_events (observation_id, at);
