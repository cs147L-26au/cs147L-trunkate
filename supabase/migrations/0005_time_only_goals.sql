-- Every goal is measured in time now. Deletes money ("Saving") goals with their reminders
-- and check-offs, then drops the goal_type column.
-- The app clears scheduled notifications on sign-in, so reminders for deleted goals stop too.
delete from public.reminders
  where goal_id in (select id from public.plans where goal_type = 'Saving');
delete from public.completions
  where goal_id in (select id from public.plans where goal_type = 'Saving');
delete from public.plans where goal_type = 'Saving';
alter table public.plans drop column if exists goal_type;
