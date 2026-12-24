-- Chi può cambiare la password degli altri. Si aggiunge solo dal pannello di Supabase.
create table public.gestori (
  utente uuid primary key references auth.users (id) on delete cascade
);
alter table public.gestori enable row level security;
create policy "Ognuno sa se è gestore" on public.gestori
  for select to authenticated using ((select auth.uid()) = utente);
revoke all on public.gestori from anon, authenticated;
grant select on public.gestori to authenticated, service_role;
