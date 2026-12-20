-- Field cards: one collectible card per verified species per person.
-- Reviewers can mark a photo as outstanding, which gives that card a showcase finish.
alter table observations add column if not exists standout boolean not null default false;

-- A short public handle for a recorder's page, and the cards they pin to it.
alter table users add column if not exists handle text unique;
alter table users add column if not exists showcase text[] not null default '{}';
update users set handle = substr(md5(id::text || random()::text), 1, 8) where handle is null;

-- Which cards a person has already turned over, so new ones arrive face down.
create table if not exists cards_seen (
  user_id uuid not null references users(id) on delete cascade,
  species text not null,
  seen_at timestamptz not null default now(),
  primary key (user_id, species)
);
alter table users alter column handle set default substr(md5(gen_random_uuid()::text), 1, 8);
