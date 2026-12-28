-- SIGE · Projetos fictícios de 2026 e 2027, SÓ para o Supabase local.
-- Use pelo script: supabase/simulacao/simular.sh carregar
--
-- Não apaga nem altera o que já existe. Tudo o que é criado aqui tem id que
-- começa com 51a00000 (é por ele que remover.sql acha o que apagar).
-- 2027 é simulado como se hoje fosse 15/08/2027.

\set ON_ERROR_STOP on
begin;

do $$
begin
  -- Conexão de fora do contêiner (nuvem) tem endereço; a do script, não.
  if inet_server_addr() is not null then
    raise exception 'Recusado: estes dados são só para o Supabase local.';
  end if;
  if exists (select 1 from public.projetos where id::text like '51a00000-%') then
    raise exception 'A simulação já está carregada. Para refazer, rode antes: simular.sh remover';
  end if;
end $$;

-- Quanto cada modalidade gasta no ano, como fração do PEO do centro de custo.
create temp table sim_modalidade (
  nome text primary key, tipo text, atletas int, responsavel text, uso26 numeric, uso27 numeric
) on commit drop;
insert into sim_modalidade values
  ('Basquete', 'viagem', 14, 'Ricardo Teste', 0.72, 0.51),
  ('Basquete Alto Rendimento', 'viagem', 12, 'Marcos Exemplo', 0.94, 0.62),
  ('Basquete Master Masculino', 'viagem', 12, 'Paulo Modelo', null, null),
  ('Basquete Master Feminino', 'viagem', 11, 'Sandra Modelo', null, null),
  ('Beach Tennis', 'viagem', 8, 'Carla Exemplo', 0.66, 0.48),
  ('CBC Clube', 'viagem', 16, 'Helena Teste', 0.81, 0.55),
  ('Esgrima', 'viagem', 7, 'Otávio Modelo', 1.12, 0.71),
  ('Esportivas', 'local', 60, 'Equipe Exemplo', 0.58, 0.40),
  ('Futsal', 'viagem', 14, 'Diego Teste', 0.87, 0.66),
  ('Futevôlei', 'viagem', 6, 'Bruno Exemplo', 0.45, 0.35),
  ('Musculação', 'local', 40, 'Lívia Modelo', 0.63, 0.30),
  ('Natação', 'viagem', 18, 'Renata Teste', 0.78, 0.92),
  ('Natação Alto Rendimento', 'viagem', 10, 'Fábio Exemplo', 1.06, 0.68),
  ('Paravolley', 'viagem', 12, 'Joana Modelo', 0.70, 0.44),
  ('Society', 'local', 80, 'Diego Teste', 0.52, 0.38),
  ('Recreação e Lazer', 'local', 150, 'Equipe Exemplo', 0.69, 0.47),
  ('Sinuca', 'local', 24, 'Nelson Teste', 0.40, 1.15),
  ('Tênis', 'viagem', 9, 'Camila Exemplo', 0.83, 0.57),
  ('Vôlei Master Masculino', 'viagem', 12, 'Sérgio Modelo', 0.44, 0.30),
  ('Vôlei Master Feminino', 'viagem', 12, 'Vera Modelo', 0.49, 0.28),
  ('Vôlei de Praia', 'viagem', 8, 'Tiago Teste', 0.91, 0.60),
  ('Vôlei Alto Rendimento Masculino', 'viagem', 13, 'André Exemplo', 0.41, 0.29),
  ('Vôlei Alto Rendimento Feminino', 'viagem', 13, 'Lúcia Exemplo', 0.46, 0.31);

-- Calendário: a mesma competição acontece nos anos marcados.
create temp table sim_evento (
  modalidade text, competicao text, etapa text, cidade text, uf text,
  mes int, dia int, dias int, em26 boolean, em27 boolean
) on commit drop;
insert into sim_evento values
  ('Basquete', 'Copa Paraná Sub-15', '1ª etapa', 'Ponta Grossa', 'PR', 3, 13, 3, true, true),
  ('Basquete', 'Copa Paraná Sub-15', '2ª etapa', 'Maringá', 'PR', 6, 12, 3, true, true),
  ('Basquete', 'Festival de Basquete de Base', null, 'Joinville', 'SC', 9, 18, 3, true, true),
  ('Basquete Alto Rendimento', 'Campeonato Paranaense Adulto', '1º turno', 'Londrina', 'PR', 3, 20, 4, true, true),
  ('Basquete Alto Rendimento', 'Campeonato Paranaense Adulto', '2º turno', 'Cascavel', 'PR', 5, 15, 4, true, true),
  ('Basquete Alto Rendimento', 'Torneio Sul de Clubes', null, 'Caxias do Sul', 'RS', 7, 9, 5, true, true),
  ('Basquete Alto Rendimento', 'Campeonato Paranaense Adulto', 'Finais', 'Maringá', 'PR', 10, 16, 3, true, true),
  ('Basquete Master Masculino', 'Encontro Sul de Basquete Master', null, 'Florianópolis', 'SC', 5, 21, 4, true, true),
  ('Basquete Master Feminino', 'Encontro Sul de Basquete Master', null, 'Florianópolis', 'SC', 5, 21, 4, true, true),
  ('Beach Tennis', 'Circuito Paranaense de Beach Tennis', '1ª etapa', 'Matinhos', 'PR', 2, 6, 3, true, true),
  ('Beach Tennis', 'Circuito Paranaense de Beach Tennis', '3ª etapa', 'Foz do Iguaçu', 'PR', 8, 7, 3, true, true),
  ('Beach Tennis', 'Interclubes de Beach Tennis', null, 'Balneário Camboriú', 'SC', 11, 13, 3, true, true),
  ('CBC Clube', 'Brasileiro Interclubes', 'Fase classificatória', 'Belo Horizonte', 'MG', 4, 23, 5, true, true),
  ('CBC Clube', 'Brasileiro Interclubes', 'Fase final', 'São Paulo', 'SP', 9, 10, 5, true, true),
  ('Esgrima', 'Torneio Nacional de Esgrima', '1ª etapa', 'Porto Alegre', 'RS', 3, 6, 3, true, true),
  ('Esgrima', 'Torneio Nacional de Esgrima', '2ª etapa', 'São Paulo', 'SP', 6, 19, 3, true, true),
  ('Esgrima', 'Brasileiro de Esgrima', null, 'Rio de Janeiro', 'RJ', 10, 8, 5, true, true),
  ('Esportivas', 'Jogos Internos do Clube', null, 'Curitiba', 'PR', 5, 9, 9, true, true),
  ('Esportivas', 'Olimpíada dos Associados', null, 'Curitiba', 'PR', 10, 3, 9, true, true),
  ('Futsal', 'Copa Curitiba de Futsal', 'Sub-13', 'Curitiba', 'PR', 4, 11, 2, true, true),
  ('Futsal', 'Taça Paraná de Futsal', 'Sub-15', 'Guarapuava', 'PR', 7, 17, 4, true, true),
  ('Futsal', 'Taça Paraná de Futsal', 'Finais', 'Toledo', 'PR', 11, 6, 3, true, false),
  ('Futsal', 'Copa de Natal de Futsal', 'Sub-13', 'Curitiba', 'PR', 12, 11, 3, true, true),
  ('Beach Tennis', 'Torneio de Verão de Beach Tennis', null, 'Matinhos', 'PR', 12, 26, 5, true, true),
  ('Futevôlei', 'Aberto de Futevôlei', null, 'Guaratuba', 'PR', 2, 20, 2, true, true),
  ('Futevôlei', 'Interclubes de Futevôlei', null, 'Itajaí', 'SC', 9, 25, 3, true, true),
  ('Musculação', 'Desafio de Força do Clube', null, 'Curitiba', 'PR', 6, 6, 1, true, true),
  ('Natação', 'Torneio Regional de Natação', 'Inverno', 'Ponta Grossa', 'PR', 6, 26, 2, true, true),
  ('Natação', 'Festival de Natação Mirim e Petiz', null, 'Londrina', 'PR', 4, 17, 2, true, true),
  ('Natação', 'Torneio Regional de Natação', 'Verão', 'Maringá', 'PR', 11, 20, 2, true, true),
  ('Natação Alto Rendimento', 'Campeonato Paranaense de Natação', null, 'Maringá', 'PR', 5, 28, 4, true, true),
  ('Natação Alto Rendimento', 'Sul-Brasileiro de Natação', null, 'Porto Alegre', 'RS', 8, 20, 4, true, true),
  ('Paravolley', 'Brasileiro de Vôlei Sentado', '1ª fase', 'São Paulo', 'SP', 5, 6, 5, true, true),
  ('Paravolley', 'Brasileiro de Vôlei Sentado', 'Finais', 'Goiânia', 'GO', 10, 21, 5, true, false),
  ('Society', 'Copa Society dos Associados', null, 'Curitiba', 'PR', 4, 4, 9, true, true),
  ('Recreação e Lazer', 'Colônia de Férias', 'Verão', 'Curitiba', 'PR', 1, 16, 12, true, true),
  ('Recreação e Lazer', 'Colônia de Férias', 'Inverno', 'Curitiba', 'PR', 7, 6, 12, true, true),
  ('Recreação e Lazer', 'Festa das Crianças', null, 'Curitiba', 'PR', 10, 11, 1, true, true),
  ('Sinuca', 'Torneio Interno de Sinuca', null, 'Curitiba', 'PR', 7, 25, 2, true, true),
  ('Tênis', 'Circuito Paranaense de Tênis', '2ª etapa', 'Londrina', 'PR', 4, 24, 3, true, true),
  ('Tênis', 'Interclubes de Tênis', '1ª classe', 'Blumenau', 'SC', 8, 28, 3, true, true),
  ('Vôlei Master Masculino', 'Copa Sul de Vôlei Master', '45+', 'Saquarema', 'RJ', 5, 1, 4, true, true),
  ('Vôlei Master Feminino', 'Copa Sul de Vôlei Master', '40+', 'Saquarema', 'RJ', 5, 1, 4, true, true),
  ('Vôlei de Praia', 'Circuito Paranaense de Vôlei de Praia', '1ª etapa', 'Matinhos', 'PR', 1, 23, 3, true, true),
  ('Vôlei de Praia', 'Circuito Paranaense de Vôlei de Praia', '2ª etapa', 'Maringá', 'PR', 4, 10, 3, true, true),
  ('Vôlei de Praia', 'Brasileiro Sub-19 de Vôlei de Praia', null, 'João Pessoa', 'PB', 9, 3, 4, true, true),
  ('Vôlei Alto Rendimento Masculino', 'Campeonato Paranaense Sub-18', '1ª fase', 'Toledo', 'PR', 3, 27, 3, true, true),
  ('Vôlei Alto Rendimento Masculino', 'Campeonato Paranaense Sub-18', '2ª fase', 'Londrina', 'PR', 6, 5, 3, true, true),
  ('Vôlei Alto Rendimento Masculino', 'Taça Paraná de Vôlei', null, 'Curitiba', 'PR', 8, 14, 4, true, true),
  ('Vôlei Alto Rendimento Masculino', 'Campeonato Paranaense Sub-18', 'Finais', 'Cascavel', 'PR', 11, 27, 3, true, true),
  ('Vôlei Alto Rendimento Feminino', 'Campeonato Paranaense Sub-17', '1ª fase', 'Maringá', 'PR', 3, 20, 3, true, true),
  ('Vôlei Alto Rendimento Feminino', 'Campeonato Paranaense Sub-17', '2ª fase', 'Ponta Grossa', 'PR', 5, 22, 3, true, true),
  ('Vôlei Alto Rendimento Feminino', 'Taça Paraná de Vôlei', null, 'Curitiba', 'PR', 8, 14, 4, true, true),
  ('Vôlei Alto Rendimento Feminino', 'Sul-Brasileiro de Clubes', null, 'Chapecó', 'SC', 10, 29, 4, true, true);

-- Como o custo de cada tipo de projeto se divide entre as categorias.
create temp table sim_custo (
  tipo text, categoria text, parte numeric, fornecedor text, notas int, momento text
) on commit drop;
insert into sim_custo values
  ('viagem', 'Inscrições em competições', 0.14, 'Federação Exemplo', 1, 'antes'),
  ('viagem', 'Hospedagem de atletas', 0.33, 'Hotel Exemplo', 1, 'fim'),
  ('viagem', 'Hospedagem de professores', 0.07, 'Hotel Exemplo', 1, 'fim'),
  ('viagem', 'Transporte terrestre', 0.22, 'Viação Modelo', 1, 'antes'),
  ('viagem', 'Alimentação de atletas', 0.18, 'Restaurante Exemplo', 3, 'durante'),
  ('viagem', 'Alimentação de professores', 0.04, 'Lanchonete Modelo', 2, 'durante'),
  ('viagem', 'Pedágios', 0.02, 'Pedágio Exemplo', 2, 'durante'),
  ('local', 'Arbitragem', 0.24, 'Arbitragem Exemplo', 1, 'fim'),
  ('local', 'Materiais esportivos', 0.26, 'Loja de Esportes Modelo', 2, 'antes'),
  ('local', 'Premiações', 0.20, 'Troféus Exemplo', 1, 'antes'),
  ('local', 'Serviços terceirizados', 0.30, 'Eventos Modelo', 2, 'fim');

do $$
declare
  hoje27 constant date := '2027-08-15';
  hoje26 constant date := '2026-12-28';
  ev record; c record;
  v_ano int; v_num int; v_seq int := 0; v_filho int := 0;
  v_proj uuid; v_adi uuid; v_cat uuid;
  v_ini date; v_fim date; v_hoje date; v_data date; v_passou int;
  v_sit public.situacao_projeto;
  v_custo numeric; v_real numeric; v_pago numeric; v_nota numeric; v_resta numeric;
  v_com int; v_diaria numeric; v_total_adi numeric; v_gasto_adi numeric; i int;
begin
  perform setseed(0.2627); -- mesmos valores em toda carga

  -- PEO 2027: 2026 com reajuste de 6%, só onde ainda não houver valor.
  insert into public.orcamentos_peo (id, centro_custo_id, ano, valor_peo)
  select ('51a00000-0000-4000-9000-' || lpad(to_hex(row_number() over (order by centro_custo_id)), 12, '0'))::uuid,
         centro_custo_id, 2027, round(valor_peo * 1.06 / 100) * 100
    from public.orcamentos_peo where ano = 2026
  on conflict (centro_custo_id, ano) do nothing;

  for ev in
    select a.ano, e.*, s.tipo, s.atletas, s.responsavel, m.id as modalidade_id,
           -- Total do ano da modalidade dividido pelos eventos já com despesa.
           coalesce(case a.ano when 2026 then s.uso26 else s.uso27 end * p.valor_peo, 5200)
             / greatest(count(*) filter (where make_date(a.ano, e.mes, e.dia) <= case a.ano when 2026 then hoje26 else hoje27 end)
                 over (partition by a.ano, e.modalidade), 1) as custo_base
      from (values (2026), (2027)) as a(ano)
      join sim_evento e on case a.ano when 2026 then e.em26 else e.em27 end
      join sim_modalidade s on s.nome = e.modalidade
      join public.modalidades m on m.nome = e.modalidade
      left join public.orcamentos_peo p on p.centro_custo_id = m.centro_custo_id and p.ano = a.ano
     order by a.ano, e.mes, e.dia, e.modalidade
  loop
    v_ano := ev.ano;
    v_hoje := case v_ano when 2026 then hoje26 else hoje27 end;
    v_ini := make_date(v_ano, ev.mes, ev.dia);
    v_fim := v_ini + ev.dias - 1;
    v_passou := v_hoje - v_fim;
    v_seq := v_seq + 1;
    v_proj := ('51a00000-0000-4000-8000-' || lpad(to_hex(v_seq), 12, '0'))::uuid;

    -- Primeiro número livre do ano, para não esbarrar nos projetos reais.
    select min(n) into v_num from generate_series(1, 9999) n
     where not exists (select 1 from public.projetos x where x.ano = v_ano and x.numero = n);

    v_sit := case
      when v_seq % 17 = 4 then 'cancelado'
      when v_ini > v_hoje + 45 then 'elaboracao'
      when v_ini > v_hoje then 'aprovado'
      when v_fim >= v_hoje then 'em_andamento'
      when v_passou <= 40 then 'prestacao_contas'
      else 'finalizado'
    end::public.situacao_projeto;

    v_custo := round((ev.custo_base * (0.85 + random() * 0.3))::numeric, 2);
    v_com := case when ev.tipo = 'viagem' then 2 else 3 end;
    v_diaria := case when ev.tipo = 'viagem' then v_com * ev.dias * 120 else 0 end;

    insert into public.projetos (id, numero, ano, modalidade_id, competicao, etapa, cidade, uf,
      data_projeto, data_inicio, data_fim, responsavel, qtd_atletas, qtd_comissao,
      justificativa, objetivos, observacoes, diarias_tecnicos, diarias_dias, diarias_valor, situacao)
    values (v_proj, v_num, v_ano, ev.modalidade_id, ev.competicao, ev.etapa, ev.cidade, ev.uf,
      v_ini - 45, v_ini, v_fim, ev.responsavel, ev.atletas, v_com,
      'Participação do clube em ' || ev.competicao || '.',
      'Representar o clube e dar experiência de competição aos atletas.',
      'Projeto fictício (simulação).',
      case when v_diaria > 0 then v_com else 0 end, case when v_diaria > 0 then ev.dias else 0 end,
      v_diaria, v_sit);

    -- Adiantamento para a alimentação e os pedágios da viagem.
    v_adi := null;
    v_gasto_adi := 0;
    if ev.tipo = 'viagem' and v_sit in ('em_andamento', 'prestacao_contas', 'finalizado') then
      v_filho := v_filho + 1;
      v_adi := ('51a00000-0000-4000-a000-' || lpad(to_hex(v_filho), 12, '0'))::uuid;
      v_total_adi := greatest(ceil(v_custo * 0.27 / 50) * 50, 100);
      insert into public.projeto_adiantamentos (id, projeto_id, responsavel, data, valor)
      values (v_adi, v_proj, ev.responsavel, v_ini - 2, v_total_adi);
    end if;

    for c in select * from sim_custo where tipo = ev.tipo loop
      select id into v_cat from public.categorias_despesa
       where nome = c.categoria order by parent_id nulls first limit 1;
      continue when v_cat is null; -- categoria renomeada ou apagada
      v_pago := round(v_custo * c.parte, 2);
      v_filho := v_filho + 1;
      insert into public.projeto_orcamento (id, projeto_id, categoria_id, despesa_prevista, receita_prevista)
      values (('51a00000-0000-4000-b000-' || lpad(to_hex(v_filho), 12, '0'))::uuid, v_proj, v_cat,
        greatest(round(v_pago / 10) * 10, 10),
        case when c.categoria = 'Inscrições em competições' and v_seq % 3 = 0
             then round(v_pago / 20) * 10 else 0 end);

      -- Projeto que não aconteceu tem só o previsto.
      continue when v_sit not in ('em_andamento', 'prestacao_contas', 'finalizado');
      v_real := round((v_pago * (0.88 + random() * 0.24))::numeric, 2);
      v_resta := v_real;
      for i in 1..c.notas loop
        v_data := case c.momento
          when 'antes' then v_ini - 12 + (i - 1) * 3
          when 'fim' then v_fim
          else least(v_ini + i - 1, v_fim) end;
        v_nota := case when i = c.notas then v_resta
                       else round((v_real / c.notas * (0.8 + random() * 0.4))::numeric, 2) end;
        v_resta := v_resta - v_nota;
        continue when v_data > v_hoje or v_nota <= 0;
        v_filho := v_filho + 1;
        insert into public.projeto_despesas (id, projeto_id, categoria_id, adiantamento_id, data,
          fornecedor, numero_nota, descricao, valor)
        values (('51a00000-0000-4000-c000-' || lpad(to_hex(v_filho), 12, '0'))::uuid, v_proj, v_cat,
          case when c.momento = 'durante' then v_adi end, v_data,
          c.fornecedor || case when c.momento = 'durante' or c.fornecedor like 'Hotel%'
                               then ' ' || ev.cidade else '' end,
          lpad((1000 + v_filho)::text, 6, '0'), c.categoria, v_nota);
        if c.momento = 'durante' then v_gasto_adi := v_gasto_adi + v_nota; end if;
      end loop;
    end loop;

    -- Finalizado: sobra devolvida e prestação conferida (depois das despesas,
    -- porque mexer nelas desfaz a conferência).
    if v_sit = 'finalizado' then
      update public.projeto_adiantamentos
         set valor_devolvido = greatest(v_total_adi - v_gasto_adi, 0), data_devolucao = v_fim + 5
       where id = v_adi;
      update public.projetos set prestacao_conferida_em = v_fim + 10 where id = v_proj;
    end if;
  end loop;
end $$;

commit;

select ano, count(*) as projetos_ficticios,
       (select count(*) from public.projeto_despesas d join public.projetos x on x.id = d.projeto_id
         where x.ano = p.ano and x.id::text like '51a00000-%') as despesas,
       (select sum(d.valor) from public.projeto_despesas d join public.projetos x on x.id = d.projeto_id
         where x.ano = p.ano and x.id::text like '51a00000-%') as total_gasto
  from public.projetos p
 where id::text like '51a00000-%'
 group by ano order by ano;
