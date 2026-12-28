-- SIGE · Sprint 5: prestação de contas conferida (H20) e gasto por centro de
-- custo (H21). O PDF da prestação (H19) é montado no navegador, sem tabela.

alter table public.projetos
  add column prestacao_conferida_em timestamptz,
  add column prestacao_conferida_por uuid references auth.users(id) on delete set null;

-- Mudou uma despesa ou um adiantamento depois da conferência: precisa conferir
-- de novo. Registrar a devolução da sobra não desfaz a conferência, porque ela
-- normalmente acontece depois.
create function public.desfazer_conferencia() returns trigger
language plpgsql set search_path = '' as $$
begin
  update public.projetos
     set prestacao_conferida_em = null, prestacao_conferida_por = null
   where id = case when tg_op = 'DELETE' then old.projeto_id else new.projeto_id end
     and prestacao_conferida_em is not null;
  return null;
end $$;

create trigger despesa_desfaz_conferencia
  after insert or update or delete on public.projeto_despesas
  for each row execute function public.desfazer_conferencia();

create trigger adiantamento_desfaz_conferencia
  after insert or delete or update of valor, responsavel, data on public.projeto_adiantamentos
  for each row execute function public.desfazer_conferencia();

-- Gasto por modalidade no ano da nota. O centro de custo vem do cadastro da
-- modalidade. security_invoker: valem as regras de acesso de quem consulta.
create view public.gastos_por_modalidade with (security_invoker = true) as
  select extract(year from d.data)::integer as ano,
         p.modalidade_id,
         sum(d.valor) as total,
         count(*)::integer as despesas
    from public.projeto_despesas d
    join public.projetos p on p.id = d.projeto_id
   group by 1, 2;

grant select on public.gastos_por_modalidade to authenticated;
