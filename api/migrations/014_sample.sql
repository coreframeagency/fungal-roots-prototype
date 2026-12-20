-- Sample data an admin can add and remove with one button. Only rows tied to a sample login are ever removed.
alter table users add column if not exists is_sample boolean not null default false;
create index if not exists users_sample on users (is_sample) where is_sample;
