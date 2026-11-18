-- Demo account: sign in with SUNet ID "demo" (any capitalization).
-- Three goals with plans, reminders and about a month of check-off history. Dates are
-- relative to today, so re-run this file before a demo to reset and refresh the account.

-- SUNet IDs are case-insensitive.
create or replace function public.sunet_id() returns text
language sql stable as $$
  select nullif(lower(current_setting('request.headers', true)::json ->> 'x-sunet-id'), '')
$$;

delete from public.completions where user_id = 'demo';
delete from public.reminders   where user_id = 'demo';
delete from public.plans       where user_id = 'demo';
delete from public.settings    where user_id = 'demo';

-- A date n days from today as YYYY-MM-DD (negative = in the past).
create function pg_temp.d(n int) returns text language sql as $$
  select to_char(current_date + n, 'YYYY-MM-DD')
$$;
create function pg_temp.step(id text, title text, detail text, due int) returns jsonb
language sql as $$
  select jsonb_build_object('id', id, 'title', title, 'detail', detail, 'dueDate', pg_temp.d(due))
$$;

insert into public.settings (user_id, name) values ('demo', 'Alex');

insert into public.plans (id, user_id, goal, deadline, goal_type, commitment, created_at, steps) values
(
  'demo-half-marathon', 'demo', 'Run a half marathon', current_date + 60, 'General', '30 min/day',
  now() - interval '24 days',
  jsonb_build_array(
    pg_temp.step('step-1', 'Get set up', 'Running shoes, a running app and a 1-mile loop near home.', -20),
    pg_temp.step('step-2', 'Weeks 1–3', 'Run/walk 1 mile, 3 times a week.', -3),
    pg_temp.step('step-3', 'Weeks 4–6', 'Build up to 3 miles, 3 runs a week.', 18),
    pg_temp.step('step-4', 'Weeks 7–9', 'Reach 6 miles on your long Saturday run.', 35),
    pg_temp.step('step-5', 'Weeks 10–11', 'Long run up to 10 miles; keep weekday runs easy.', 50),
    pg_temp.step('step-6', 'Race day', 'Taper for a week, then run all 13.1 miles.', 60)
  )
),
(
  'demo-japan-trip', 'demo', 'Save for a Japan trip', current_date + 120, 'Saving', '$50/week',
  now() - interval '35 days',
  jsonb_build_array(
    pg_temp.step('step-7', 'Open a savings account', 'Separate account with an automatic weekly transfer.', -30),
    pg_temp.step('step-8', 'First $250', 'Save $50 a week by skipping one takeout meal.', 5),
    pg_temp.step('step-9', 'Flight fund', 'Reach $500 for a round-trip flight to Tokyo.', 40),
    pg_temp.step('step-10', 'Rail pass and stays', 'Reach $800 for a JR Pass and hostels.', 85),
    pg_temp.step('step-11', 'Spending money', 'Reach $1,000 for food and day trips.', 120)
  )
),
(
  'demo-spanish', 'demo', 'Learn conversational Spanish', current_date + 80, 'General', '15 min/day',
  now() - interval '10 days',
  jsonb_build_array(
    pg_temp.step('step-12', 'Pick your tools', 'Download a language app and a beginner podcast.', -8),
    pg_temp.step('step-13', 'The basics', 'Greetings, numbers and the present tense.', 10),
    pg_temp.step('step-14', 'Everyday phrases', 'Order food, ask directions, talk about your day.', 35),
    pg_temp.step('step-15', 'First conversation', 'Book a 30-minute session with a tutor.', 60),
    pg_temp.step('step-16', 'Chat with confidence', 'Hold a 10-minute conversation in Spanish.', 80)
  )
);

insert into public.reminders (goal_id, user_id, days, hour, minute) values
  ('demo-half-marathon', 'demo', '{M,W,F}', 6, 30),
  ('demo-japan-trip',    'demo', '{Su}', 10, 0),
  ('demo-spanish',       'demo', '{M,T,W,Th,F,Sa,Su}', 20, 0);

-- History: a 6-day streak ending yesterday (today is left for the demo to check off),
-- a few missed days earlier on, and one savings check-in per week.
insert into public.completions (goal_id, user_id, done_on)
select 'demo-half-marathon', 'demo', current_date - n
  from generate_series(1, 24) n where n not in (7, 12, 13, 19)
union all
select 'demo-spanish', 'demo', current_date - n
  from generate_series(1, 10) n where n not in (3, 7)
union all
select 'demo-japan-trip', 'demo', current_date - n
  from unnest(array[2, 9, 16, 23, 30]) n;
