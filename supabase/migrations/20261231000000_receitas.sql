-- SIGE · Receitas recebidas do projeto: aportes dos pais, projetos de receita
-- (ex.: colônia de férias), patrocínio. Com elas o custo CMP real =
-- despesas lançadas − receitas recebidas, como no formulário do clube.
-- A receita prevista continua em projeto_orcamento.

create table public.projeto_receitas (
  id uuid primary key default gen_random_uuid(),
  projeto_id uuid not null references public.projetos(id) on delete cascade,
  -- Item que a receita ajuda a pagar (ex.: Transporte). Vazio = projeto todo.
  categoria_id uuid references public.categorias_despesa(id) on delete restrict,
  origem text not null check (origem in ('pais', 'projeto_receita', 'patrocinio', 'outra')),
  descricao text,
  data date not null,
  valor numeric(14, 2) not null check (valor > 0),
  criado_por uuid default auth.uid() references auth.users(id) on delete set null,
  criado_em timestamptz not null default now()
);

create index on public.projeto_receitas (projeto_id, data);
create index on public.projeto_receitas (categoria_id);

alter table public.projeto_receitas enable row level security;

create policy "logados leem e escrevem" on public.projeto_receitas
  for all to authenticated using (true) with check (true);

-- Mudou uma receita depois da conferência: precisa conferir de novo.
create trigger receita_desfaz_conferencia
  after insert or update or delete on public.projeto_receitas
  for each row execute function public.desfazer_conferencia();
