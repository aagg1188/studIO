create table public.materie (
  slug text primary key,
  nome text not null,
  descrizione text not null default '',
  ordine int not null
);

-- Un contenuto è un quiz (dati = elenco di domande) o una presentazione (dati = elenco di schede).
create table public.contenuti (
  id uuid primary key default gen_random_uuid(),
  materia text not null references public.materie (slug) on update cascade,
  argomento text not null,
  tipo text not null check (tipo in ('quiz', 'presentazione')),
  titolo text not null,
  descrizione text not null default '',
  dati jsonb not null check (jsonb_typeof(dati) = 'array'),
  quanti int generated always as (jsonb_array_length(dati)) stored,
  ordine int not null default 0,
  unique (materia, titolo)
);

create table public.risultati (
  id bigint generated always as identity primary key,
  utente uuid not null default auth.uid() references auth.users (id) on delete cascade,
  contenuto uuid not null references public.contenuti (id) on delete cascade,
  punti int not null check (punti >= 0),
  totale int not null check (totale > 0 and punti <= totale),
  sbagliate int[] not null default '{}',
  finito_il timestamptz not null default now()
);
create index on public.risultati (utente, contenuto, finito_il desc);

alter table public.materie enable row level security;
alter table public.contenuti enable row level security;
alter table public.risultati enable row level security;

create policy "Chi ha un account legge le materie" on public.materie for select to authenticated using (true);
create policy "Chi ha un account legge i contenuti" on public.contenuti for select to authenticated using (true);
create policy "Ognuno legge i propri risultati" on public.risultati
  for select to authenticated using ((select auth.uid()) = utente);
create policy "Ognuno salva i propri risultati" on public.risultati
  for insert to authenticated with check ((select auth.uid()) = utente);

revoke all on public.materie, public.contenuti, public.risultati from anon, authenticated;
grant select on public.materie, public.contenuti, public.risultati to authenticated;
grant insert (contenuto, punti, totale, sbagliate) on public.risultati to authenticated;

insert into public.materie (slug, nome, descrizione, ordine) values
  ('inglese', 'Inglese', 'Grammatica delle Units 1, 2, 3, 5, 6 e 7, present perfect, modali, conditional e letteratura inglese.', 1),
  ('latino', 'Latino', 'Ablativo assoluto, dimostrativi hic, ille e iste, congiuntivo nelle finali con ut e ne, forme verbali da tradurre.', 2),
  ('italiano', 'Italiano', '', 3),
  ('matematica', 'Matematica', '', 4),
  ('storia', 'Storia', '', 5),
  ('geografia', 'Geografia', '', 6),
  ('scienze', 'Scienze', '', 7),
  ('fisica', 'Fisica', '', 8),
  ('arte', 'Arte', '', 9);
