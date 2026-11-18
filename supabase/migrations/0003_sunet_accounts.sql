-- Simple accounts: the app sends the user's SUNET ID in an `x-sunet-id` header and each
-- row belongs to one SUNET ID. Row level security only shows and accepts that user's rows.
-- There is no password, so anyone who enters a SUNET ID can see its data (prototype only).
-- Rows saved before this migration have no owner and are no longer shown.

create or replace function public.sunet_id() returns text
language sql stable as $$
  select nullif(current_setting('request.headers', true)::json ->> 'x-sunet-id', '')
$$;

alter table public.plans       add column if not exists user_id text default public.sunet_id();
alter table public.reminders   add column if not exists user_id text default public.sunet_id();
alter table public.completions add column if not exists user_id text default public.sunet_id();

-- Settings becomes one row per user instead of one shared row.
delete from public.settings;
alter table public.settings drop constraint if exists settings_pkey;
alter table public.settings drop column if exists id;
alter table public.settings add column if not exists user_id text not null default public.sunet_id();
alter table public.settings add primary key (user_id);

do $$
declare t text;
begin
  foreach t in array array['plans', 'reminders', 'completions', 'settings'] loop
    execute format('drop policy if exists "shared state" on public.%I', t);
    execute format('drop policy if exists "own rows" on public.%I', t);
    execute format(
      'create policy "own rows" on public.%I for all to anon
         using (user_id = public.sunet_id()) with check (user_id = public.sunet_id())', t);
  end loop;
end $$;
