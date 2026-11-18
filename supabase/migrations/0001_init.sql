-- Trunkate app state. There is no sign-in: the app holds one shared set of
-- plans, reminders and settings, read and written with the public anon key.
-- Paste this into the Supabase SQL editor (or run `supabase db push`).

create table if not exists public.plans (
  id          text primary key,            -- "goal-<timestamp>"
  goal        text not null,
  deadline    date not null,
  goal_type   text not null check (goal_type in ('General', 'Saving')),
  commitment  text not null,
  steps       jsonb not null default '[]', -- [{ id, title, detail, dueDate }]
  created_at  timestamptz not null default now()
);

-- Keyed by goal id with no foreign key, so the sample goals can have reminders too.
create table if not exists public.reminders (
  goal_id          text primary key,
  days             text[] not null,        -- ["mon", "wed", ...]
  hour             smallint not null,
  minute           smallint not null,
  notification_ids text[] not null default '{}'
);

-- A single row (id = 1).
create table if not exists public.settings (
  id                    smallint primary key default 1 check (id = 1),
  notifications_enabled boolean not null default true,
  quiet_hours           jsonb not null
    default '{"start":{"hour":22,"minute":0},"end":{"hour":7,"minute":0}}',
  show_streaks          boolean not null default true
);

-- Anyone with the anon key can read and write everything (prototype, single shared state).
alter table public.plans     enable row level security;
alter table public.reminders enable row level security;
alter table public.settings  enable row level security;

create policy "shared state" on public.plans     for all to anon using (true) with check (true);
create policy "shared state" on public.reminders for all to anon using (true) with check (true);
create policy "shared state" on public.settings  for all to anon using (true) with check (true);

grant select, insert, update, delete on public.plans, public.reminders, public.settings to anon;
