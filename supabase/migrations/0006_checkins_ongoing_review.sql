-- Richer check-ins, ongoing goals and the weekly review date.

-- How a day went for a goal: 'done' (the full step), 'short' (a quick 5-minute version,
-- counts for the streak) or 'moved' (pushed to tomorrow; doesn't count, doesn't break it).
alter table public.completions
  add column if not exists kind text not null default 'done'
  check (kind in ('done', 'short', 'moved'));

-- Ongoing goals (habits) have no end date.
alter table public.plans alter column deadline drop not null;

-- When the weekly review was last finished, so Today can show "Reviewed this week".
alter table public.settings add column if not exists last_reviewed date;
