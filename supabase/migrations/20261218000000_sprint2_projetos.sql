-- SIGE · Sprint 2: projetos (H07), orçamento previsto (H08), Kanban (H09)
-- e anexos (H10). Segue o "Formulário Projeto Esportes" do clube (ex.: 171-26).

create type public.situacao_projeto as enum (
  'elaboracao',
  'aprovado',
  'em_andamento',
  'prestacao_contas',
  'finalizado',
  'cancelado'
);

create table public.projetos (
  id uuid primary key default gen_random_uuid(),
  -- Número sequencial dentro do ano: 171 + ano 2026 aparece como "171-26".
  numero integer not null check (numero > 0),
  ano integer not null check (ano between 2000 and 2100),
  modalidade_id uuid not null references public.modalidades(id) on delete restrict,
  competicao text not null,
  etapa text,
  cidade text,
  uf text check (uf is null or uf ~ '^[A-Z]{2}$'),
  data_projeto date,
  data_inicio date,
  data_fim date,
  responsavel text,
  qtd_atletas integer check (qtd_atletas is null or qtd_atletas >= 0),
  qtd_comissao integer check (qtd_comissao is null or qtd_comissao >= 0),
  atletas text, -- nomes, um por linha (opcional)
  justificativa text,
  objetivos text,
  observacoes text,
  -- Diárias pagas pelo clube aos técnicos (linha "Diárias" do formulário).
  diarias_tecnicos integer not null default 0 check (diarias_tecnicos >= 0),
  diarias_dias integer not null default 0 check (diarias_dias >= 0),
  diarias_valor numeric(14, 2) not null default 0 check (diarias_valor >= 0),
  situacao public.situacao_projeto not null default 'elaboracao',
  criado_por uuid default auth.uid() references auth.users(id) on delete set null,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (ano, numero),
  check (data_fim is null or data_inicio is null or data_fim >= data_inicio)
);

-- Orçamento previsto por categoria: despesa e receita previstas (H08).
create table public.projeto_orcamento (
  id uuid primary key default gen_random_uuid(),
  projeto_id uuid not null references public.projetos(id) on delete cascade,
  categoria_id uuid not null references public.categorias_despesa(id) on delete restrict,
  despesa_prevista numeric(14, 2) not null default 0 check (despesa_prevista >= 0),
  receita_prevista numeric(14, 2) not null default 0 check (receita_prevista >= 0),
  unique (projeto_id, categoria_id)
);

-- Arquivos do projeto (H10). O arquivo fica no Storage, bucket "projetos",
-- no caminho <projeto_id>/<uuid>-<nome>.
create table public.projeto_anexos (
  id uuid primary key default gen_random_uuid(),
  projeto_id uuid not null references public.projetos(id) on delete cascade,
  nome text not null,
  caminho text not null unique,
  tipo text not null default 'outro'
    check (tipo in ('formulario', 'orcamento', 'comprovante', 'federacao', 'outro')),
  mime text,
  tamanho bigint,
  criado_por uuid default auth.uid() references auth.users(id) on delete set null,
  criado_em timestamptz not null default now()
);

create index on public.projetos (ano, situacao);
create index on public.projetos (modalidade_id);
create index on public.projeto_orcamento (projeto_id);
create index on public.projeto_orcamento (categoria_id);
create index on public.projeto_anexos (projeto_id);

alter table public.projetos enable row level security;
alter table public.projeto_orcamento enable row level security;
alter table public.projeto_anexos enable row level security;

create policy "logados leem e escrevem" on public.projetos
  for all to authenticated using (true) with check (true);
create policy "logados leem e escrevem" on public.projeto_orcamento
  for all to authenticated using (true) with check (true);
create policy "logados leem e escrevem" on public.projeto_anexos
  for all to authenticated using (true) with check (true);

-- Bucket privado para os anexos (até 20 MB por arquivo).
insert into storage.buckets (id, name, public, file_size_limit)
values ('projetos', 'projetos', false, 20971520)
on conflict (id) do nothing;

create policy "logados leem anexos de projetos" on storage.objects
  for select to authenticated using (bucket_id = 'projetos');
create policy "logados enviam anexos de projetos" on storage.objects
  for insert to authenticated with check (bucket_id = 'projetos');
create policy "logados apagam anexos de projetos" on storage.objects
  for delete to authenticated using (bucket_id = 'projetos');
