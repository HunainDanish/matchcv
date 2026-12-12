-- MatchCV: per-user CVs, checks and job tracker, synced from the app.
-- Every row belongs to the signed-in user; row level security keeps users apart.

create table public.cvs (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null default '',
  text text not null default '',
  updated_at timestamptz not null default now()
);

create table public.checks (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  cv_id uuid,
  cv_title text not null default '',
  cv_text text not null default '',
  job_title text not null default '',
  company text not null default '',
  job_text text not null default '',
  score integer not null default 0,
  result jsonb not null,
  ai jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.jobs (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null default '',
  company text not null default '',
  url text not null default '',
  status text not null default 'saved' check (status in ('saved', 'applied', 'interview', 'offer', 'rejected')),
  notes text not null default '',
  check_id uuid,
  score integer,
  applied_on date,
  updated_at timestamptz not null default now()
);

-- One row per AI review, used for the daily limit.
create table public.ai_runs (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create index cvs_user_idx on public.cvs (user_id);
create index checks_user_idx on public.checks (user_id);
create index jobs_user_idx on public.jobs (user_id);
create index ai_runs_user_time_idx on public.ai_runs (user_id, created_at);

alter table public.cvs enable row level security;
alter table public.checks enable row level security;
alter table public.jobs enable row level security;
alter table public.ai_runs enable row level security;

do $$
declare t text;
begin
  foreach t in array array['cvs', 'checks', 'jobs'] loop
    execute format('create policy "own rows: select" on public.%I for select to authenticated using ((select auth.uid()) = user_id)', t);
    execute format('create policy "own rows: insert" on public.%I for insert to authenticated with check ((select auth.uid()) = user_id)', t);
    execute format('create policy "own rows: update" on public.%I for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
    execute format('create policy "own rows: delete" on public.%I for delete to authenticated using ((select auth.uid()) = user_id)', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;

-- Users can log and count their own AI runs, but not delete them.
create policy "own runs: select" on public.ai_runs for select to authenticated using ((select auth.uid()) = user_id);
create policy "own runs: insert" on public.ai_runs for insert to authenticated with check ((select auth.uid()) = user_id);
grant select, insert on public.ai_runs to authenticated;
