-- A Aventura do Gabriel — schema Supabase
-- Rodar inteiro no SQL Editor do projeto novo.
-- Depois: Authentication > Providers > Email: desligar "Allow new users to sign up".
-- Criar manualmente o(s) usuário(s) dos pais em Authentication > Users.

create table if not exists public.completions (
  id bigint generated always as identity primary key,
  phase int not null check (phase between 1 and 30),
  task int not null check (task between 1 and 3),
  photo_path text not null,
  accompanied_by text not null check (accompanied_by in ('Júlio','Adriana','Júlio e Adriana')),
  created_at timestamptz not null default now(),
  unique (phase, task)
);

create table if not exists public.events (
  id bigint generated always as identity primary key,
  kind text not null check (kind in ('slip','repair')),
  description text not null default '',
  registered_by text not null check (registered_by in ('Júlio','Adriana')),
  slip_id bigint references public.events(id),
  created_at timestamptz not null default now()
);

create table if not exists public.game_plays (
  id bigint generated always as identity primary key,
  phase int not null unique check (phase between 1 and 30),
  score int not null check (score between 0 and 10),
  xp_earned int not null default 0,
  diamond_earned boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.app_settings (
  id int primary key check (id = 1),
  pin_hash text
);
insert into public.app_settings (id) values (1) on conflict (id) do nothing;

alter table public.completions enable row level security;
alter table public.events enable row level security;
alter table public.game_plays enable row level security;
alter table public.app_settings enable row level security;

-- Sem login: nenhum acesso. Autenticado (pais): acesso total às tabelas da família.
do $$
declare t text;
begin
  foreach t in array array['completions','events','game_plays','app_settings'] loop
    execute format('drop policy if exists "pais autenticados" on public.%I', t);
    execute format('create policy "pais autenticados" on public.%I for all to authenticated using (true) with check (true)', t);
  end loop;
end $$;

-- Grants da Data API (obrigatórios: o projeto foi criado sem concessão
-- automática; RLS sozinha não libera acesso e o insert falha com 42501).
-- Só authenticated (pais logados); anon continua sem nenhum acesso.
grant select, insert, update, delete on public.completions to authenticated;
grant select, insert, update, delete on public.events to authenticated;
grant select, insert, update, delete on public.game_plays to authenticated;
grant select, insert, update, delete on public.app_settings to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- Bucket privado de fotos
insert into storage.buckets (id, name, public)
values ('gabriel-fotos','gabriel-fotos', false)
on conflict (id) do update set public = false;

drop policy if exists "fotos pais autenticados" on storage.objects;
create policy "fotos pais autenticados" on storage.objects
  for all to authenticated
  using (bucket_id = 'gabriel-fotos')
  with check (bucket_id = 'gabriel-fotos');
