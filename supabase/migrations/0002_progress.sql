-- Daily check-offs and the user's name. Run after 0001_init.sql.

-- One row per goal per day the user checked off that goal's step on Home.
-- The streak, week and journey on Home are all worked out from these rows.
create table if not exists public.completions (
  goal_id    text not null,
  done_on    date not null,
  created_at timestamptz not null default now(),
  primary key (goal_id, done_on)
);

alter table public.completions enable row level security;
create policy "shared state" on public.completions for all to anon using (true) with check (true);
grant select, insert, update, delete on public.completions to anon;

-- Name for the Home greeting, set on the Account screen ('' = "Hi there").
alter table public.settings add column if not exists name text not null default '';
