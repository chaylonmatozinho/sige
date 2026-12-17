-- SIGE · Sprint 1: cadastros básicos (H04, H05, H06)
-- Centros de custo oficiais, PEO por exercício, modalidades/unidades gerenciais
-- e categorias de despesa. Acesso só para usuários logados (H02).

create table public.centros_custo (
  id uuid primary key default gen_random_uuid(),
  codigo text,
  nome text not null unique,
  ativo boolean not null default true,
  criado_em timestamptz not null default now()
);

-- PEO aprovado por centro de custo e ano. Um registro por exercício,
-- preservando o histórico dos anos anteriores.
create table public.orcamentos_peo (
  id uuid primary key default gen_random_uuid(),
  centro_custo_id uuid not null references public.centros_custo(id) on delete cascade,
  ano integer not null check (ano between 2000 and 2100),
  valor_peo numeric(14, 2) not null default 0 check (valor_peo >= 0),
  atualizado_em timestamptz not null default now(),
  unique (centro_custo_id, ano)
);

-- Modalidades e unidades de acompanhamento gerencial (ex.: Vôlei Alto
-- Rendimento Feminino). Cada uma consolida num centro de custo oficial.
create table public.modalidades (
  id uuid primary key default gen_random_uuid(),
  numero integer,
  nome text not null unique,
  centro_custo_id uuid references public.centros_custo(id) on delete set null,
  ativo boolean not null default true,
  criado_em timestamptz not null default now()
);

-- Categorias de despesa, com subcategorias opcionais (parent_id).
create table public.categorias_despesa (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  parent_id uuid references public.categorias_despesa(id) on delete restrict,
  ordem integer not null default 0,
  ativo boolean not null default true,
  criado_em timestamptz not null default now(),
  unique nulls not distinct (parent_id, nome)
);

create index on public.orcamentos_peo (ano);
create index on public.modalidades (centro_custo_id);
create index on public.categorias_despesa (parent_id);

-- Segurança: só quem está logado lê e escreve. O cadastro público de contas
-- fica desligado no Supabase (Authentication > Sign In / Providers), então só
-- entram usuários convidados pelo administrador.
alter table public.centros_custo enable row level security;
alter table public.orcamentos_peo enable row level security;
alter table public.modalidades enable row level security;
alter table public.categorias_despesa enable row level security;

create policy "logados leem e escrevem" on public.centros_custo
  for all to authenticated using (true) with check (true);
create policy "logados leem e escrevem" on public.orcamentos_peo
  for all to authenticated using (true) with check (true);
create policy "logados leem e escrevem" on public.modalidades
  for all to authenticated using (true) with check (true);
create policy "logados leem e escrevem" on public.categorias_despesa
  for all to authenticated using (true) with check (true);
