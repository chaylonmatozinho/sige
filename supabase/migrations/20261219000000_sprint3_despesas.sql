-- SIGE · Sprint 3: despesas do projeto (H11), nota anexada (H12),
-- adiantamentos e valor a devolver (H13). O previsto x realizado (H14) é
-- calculado na tela a partir de projeto_orcamento e projeto_despesas.

-- Dinheiro entregue ao professor/responsável antes da viagem (H13).
-- A devolver = valor − despesas pagas com este adiantamento.
create table public.projeto_adiantamentos (
  id uuid primary key default gen_random_uuid(),
  projeto_id uuid not null references public.projetos(id) on delete cascade,
  responsavel text not null,
  data date,
  valor numeric(14, 2) not null check (valor > 0),
  -- Devolução da sobra ao clube (preenchida quando o professor devolve).
  valor_devolvido numeric(14, 2) check (valor_devolvido is null or valor_devolvido >= 0),
  data_devolucao date,
  observacoes text,
  criado_por uuid default auth.uid() references auth.users(id) on delete set null,
  criado_em timestamptz not null default now()
);

-- Despesas realizadas (H11). Sem adiantamento = paga direto pelo clube
-- (ex.: inscrição na federação). A nota fica no Storage, bucket "projetos",
-- em <projeto_id>/despesas/<uuid>-<nome> (H12).
create table public.projeto_despesas (
  id uuid primary key default gen_random_uuid(),
  projeto_id uuid not null references public.projetos(id) on delete cascade,
  categoria_id uuid not null references public.categorias_despesa(id) on delete restrict,
  adiantamento_id uuid references public.projeto_adiantamentos(id) on delete set null,
  data date not null,
  fornecedor text not null,
  cnpj text check (cnpj is null or cnpj ~ '^(\d{11}|\d{14})$'), -- só dígitos (CNPJ ou CPF)
  numero_nota text,
  descricao text,
  valor numeric(14, 2) not null check (valor > 0),
  nota_caminho text unique,
  nota_nome text,
  nota_mime text,
  nota_tamanho bigint,
  criado_por uuid default auth.uid() references auth.users(id) on delete set null,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create index on public.projeto_adiantamentos (projeto_id);
create index on public.projeto_despesas (projeto_id, data);
create index on public.projeto_despesas (categoria_id);
create index on public.projeto_despesas (adiantamento_id);

alter table public.projeto_adiantamentos enable row level security;
alter table public.projeto_despesas enable row level security;

create policy "logados leem e escrevem" on public.projeto_adiantamentos
  for all to authenticated using (true) with check (true);
create policy "logados leem e escrevem" on public.projeto_despesas
  for all to authenticated using (true) with check (true);

-- O bucket "projetos" e suas políticas já existem desde a Sprint 2.
