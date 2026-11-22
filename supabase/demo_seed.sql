-- Demo account: sign in with SUNet ID "demo" (any capitalization).
-- Run after all files in migrations/. Three time-based goals with plans, reminders and
-- about a month of check-off history. Dates are relative to today, so re-run this before
-- a demo to reset and refresh the account.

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

insert into public.plans (id, user_id, goal, deadline, commitment, created_at, steps) values
(
  'demo-half-marathon', 'demo', 'Run a half marathon', current_date + 60, '30 min/day',
  now() - interval '24 days',
  jsonb_build_array(
    pg_temp.step('step-1', 'Get set up', 'Get fitted for running shoes, install Strava and map a flat 1-mile loop.', -20),
    pg_temp.step('step-2', 'Weeks 1–3', 'Run/walk 1 mile three times a week: 2 min jog, 1 min walk.', -3),
    pg_temp.step('step-3', 'Weeks 4–6', 'Run 3 miles nonstop, three runs a week at a pace you can talk at.', 18),
    pg_temp.step('step-4', 'Weeks 7–9', 'Add a long Saturday run, building from 4 to 6 miles.', 35),
    pg_temp.step('step-5', 'Weeks 10–11', 'Long run up to 10 miles; keep weekday runs to an easy 3 miles.', 50),
    pg_temp.step('step-6', 'Race day', 'Taper to two 2-mile runs, then finish all 13.1 miles.', 60)
  )
),
(
  'demo-novels', 'demo', 'Read 6 novels', current_date + 120, '15 min/day',
  now() - interval '35 days',
  jsonb_build_array(
    pg_temp.step('step-7', 'Build a reading list', 'Pick 6 novels, borrow the first two on Libby and set a 9 PM reading spot.', -30),
    pg_temp.step('step-8', 'Book one', 'Finish "Project Hail Mary" at about 20 pages a night.', 5),
    pg_temp.step('step-9', 'Books two and three', 'Read "Circe" and "The Remains of the Day" before bed.', 40),
    pg_temp.step('step-10', 'Books four and five', 'Finish "Pachinko" and "Klara and the Sun"; jot a 3-line note on each.', 85),
    pg_temp.step('step-11', 'Book six', 'Read "Middlemarch" in daily sessions to complete all six.', 120)
  )
),
(
  'demo-spanish', 'demo', 'Learn conversational Spanish', current_date + 80, '15 min/day',
  now() - interval '10 days',
  jsonb_build_array(
    pg_temp.step('step-12', 'Pick your tools', 'Install Duolingo and subscribe to the Coffee Break Spanish podcast.', -8),
    pg_temp.step('step-13', 'The basics', 'Learn greetings, numbers 1–100 and present-tense ser, estar and tener.', 10),
    pg_temp.step('step-14', 'Everyday phrases', 'Practise ordering food, asking directions and describing your day aloud.', 35),
    pg_temp.step('step-15', 'First conversation', 'Book a 30-minute iTalki session and talk only in Spanish.', 60),
    pg_temp.step('step-16', 'Chat with confidence', 'Hold a 10-minute Spanish conversation with a tutor or friend.', 80)
  )
);

insert into public.reminders (goal_id, user_id, days, hour, minute) values
  ('demo-half-marathon', 'demo', '{M,W,F}', 6, 30),
  ('demo-novels',        'demo', '{M,T,W,Th,F,Sa,Su}', 21, 0),
  ('demo-spanish',       'demo', '{M,T,W,Th,F,Sa,Su}', 20, 0);

-- History: a 6-day streak ending yesterday (today is left for the demo to check off)
-- and a few missed days earlier on.
insert into public.completions (goal_id, user_id, done_on)
select 'demo-half-marathon', 'demo', current_date - n
  from generate_series(1, 24) n where n not in (7, 12, 13, 19)
union all
select 'demo-spanish', 'demo', current_date - n
  from generate_series(1, 10) n where n not in (3, 7)
union all
select 'demo-novels', 'demo', current_date - n
  from generate_series(1, 35) n where n not in (4, 7, 8, 15, 21, 22, 28);
