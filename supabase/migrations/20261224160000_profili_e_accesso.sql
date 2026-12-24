-- Un profilo per ogni account. Lo username è sempre minuscolo.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null unique
    constraint username_valido check (username ~ '^[a-z0-9][a-z0-9_.]{2,19}$'),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Ognuno legge il proprio profilo" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);
create policy "Ognuno modifica il proprio profilo" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (username) on public.profiles to authenticated;
grant select on public.profiles to service_role;

-- Il profilo nasce insieme all'account, nella stessa transazione:
-- se lo username è già preso, l'account non viene creato.
create function public.crea_profilo() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, username)
  values (new.id, lower(new.raw_user_meta_data ->> 'username'));
  return new;
end $$;
revoke execute on function public.crea_profilo() from public, anon, authenticated;

create trigger nuovo_account after insert on auth.users
  for each row execute function public.crea_profilo();

create function public.username_libero(nome text) returns boolean
language sql stable security definer set search_path = '' as $$
  select not exists (select 1 from public.profiles where username = lower(nome));
$$;
revoke execute on function public.username_libero(text) from public;
grant execute on function public.username_libero(text) to anon, authenticated;

-- Tentativi fatti con lo username, per frenare chi prova password a caso.
-- Nessuna policy: ci arriva solo la funzione "accesso".
create table public.tentativi_accesso (
  id bigint generated always as identity primary key,
  username text not null,
  azione text not null check (azione in ('entra', 'recupera')),
  creato_il timestamptz not null default now()
);
create index on public.tentativi_accesso (username, azione, creato_il);
alter table public.tentativi_accesso enable row level security;
revoke all on public.tentativi_accesso from anon, authenticated;

-- Registra il tentativo e dice se è ancora entro il limite (15 minuti).
create function public.registra_tentativo(nome text, tipo text, massimo int) returns boolean
language plpgsql security definer set search_path = '' as $$
declare quanti int;
begin
  perform pg_advisory_xact_lock(hashtextextended(tipo || ':' || nome, 0));
  delete from public.tentativi_accesso where creato_il < now() - interval '15 minutes';
  select count(*) into quanti from public.tentativi_accesso
    where username = nome and azione = tipo;
  if quanti >= massimo then return false; end if;
  insert into public.tentativi_accesso (username, azione) values (nome, tipo);
  return true;
end $$;
revoke execute on function public.registra_tentativo(text, text, int) from public, anon, authenticated;
grant execute on function public.registra_tentativo(text, text, int) to service_role;
