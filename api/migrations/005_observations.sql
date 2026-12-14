create sequence if not exists observation_code_seq start 1;

alter table observations
  add column if not exists code text,
  add column if not exists place text,
  add column if not exists district text,
  add column if not exists species text,
  add column if not exists ai_alts text[] not null default '{}',
  add column if not exists conf text,
  add column if not exists sensitive boolean not null default false,
  add column if not exists exact boolean not null default false,
  add column if not exists review_note text,
  add column if not exists reviewed_by uuid references users(id),
  add column if not exists reviewed_at timestamptz,
  add column if not exists deleted_at timestamptz;

update observations set code = 'FR-' || lpad(nextval('observation_code_seq')::text, 4, '0') where code is null;
alter table observations alter column code set default ('FR-' || lpad(nextval('observation_code_seq')::text, 4, '0'));
alter table observations alter column code set not null;
create unique index if not exists observations_code on observations (code);

alter table observations alter column status drop default;
alter table observations alter column status type text using status::text;
alter table observations alter column status set default 'review';
alter table observations add constraint observations_status_ck check (status in ('ai', 'review', 'verified', 'evidence', 'needs_info', 'rejected'));
create index if not exists observations_district on observations (district);
create index if not exists observations_when on observations (observed_at desc);
