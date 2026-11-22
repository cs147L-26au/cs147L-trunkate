-- SUNet IDs are case-insensitive: "Demo", "DEMO" and "demo" are the same account.
-- (The demo account's data now lives in supabase/demo_seed.sql.)
create or replace function public.sunet_id() returns text
language sql stable as $$
  select nullif(lower(current_setting('request.headers', true)::json ->> 'x-sunet-id'), '')
$$;
