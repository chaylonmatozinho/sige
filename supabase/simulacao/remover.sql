-- SIGE · Remove só o que carregar.sql criou (ids 51a00000-...). O que foi
-- lançado à mão dentro de um projeto fictício sai junto com ele.

\set ON_ERROR_STOP on
begin;

do $$
declare n_proj int; n_peo int;
begin
  if inet_server_addr() is not null then
    raise exception 'Recusado: este script é só para o Supabase local.';
  end if;
  delete from public.projetos where id::text like '51a00000-%';
  get diagnostics n_proj = row_count;
  delete from public.orcamentos_peo where id::text like '51a00000-%';
  get diagnostics n_peo = row_count;
  raise notice 'Removidos % projetos fictícios e % valores de PEO 2027.', n_proj, n_peo;
end $$;

commit;
