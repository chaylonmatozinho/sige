-- SIGE · Sprint 1: dados iniciais do documento do André (seções 4.1, 4.2 e 9)
-- PEO 2026 conforme Relatório de Acompanhamento do Orçamento das Despesas – Esportes/2026 (total R$ 601.375,00).

insert into public.centros_custo (nome) values
  ('Basquete'),
  ('Basquete Alto Rendimento'),
  ('Beach Tennis'),
  ('CBC Clube'),
  ('Esgrima'),
  ('Esportivas'),
  ('Fisioterapia'),
  ('Futsal'),
  ('Futevôlei'),
  ('Hidroginástica'),
  ('Musculação'),
  ('Natação'),
  ('Natação Alto Rendimento'),
  ('Paravolley'),
  ('Padel'),
  ('Society'),
  ('Projeto Giro'),
  ('Recreação e Lazer'),
  ('Sinuca'),
  ('Tênis'),
  ('Vôlei Master'),
  ('Vôlei de Praia'),
  ('Vôlei Alto Rendimento');

insert into public.orcamentos_peo (centro_custo_id, ano, valor_peo)
select c.id, 2026, v.valor
from (values
  ('Basquete', 15800.00),
  ('Basquete Alto Rendimento', 92435.00),
  ('Beach Tennis', 15400.00),
  ('CBC Clube', 37900.00),
  ('Esgrima', 33350.00),
  ('Esportivas', 12100.00),
  ('Fisioterapia', 8800.00),
  ('Futsal', 16500.00),
  ('Futevôlei', 5500.00),
  ('Hidroginástica', 3000.00),
  ('Musculação', 7200.00),
  ('Natação', 7700.00),
  ('Natação Alto Rendimento', 21240.00),
  ('Paravolley', 9350.00),
  ('Padel', 1000.00),
  ('Society', 2200.00),
  ('Projeto Giro', 6600.00),
  ('Recreação e Lazer', 106600.00),
  ('Sinuca', 3630.00),
  ('Tênis', 13900.00),
  ('Vôlei Master', 12800.00),
  ('Vôlei de Praia', 25400.00),
  ('Vôlei Alto Rendimento', 142970.00)
) as v(nome, valor)
join public.centros_custo c on c.nome = v.nome;

-- Basquete Master Masculino/Feminino ficam sem centro de custo: o documento pede
-- que o vínculo siga a classificação do Financeiro, ainda não informada.
insert into public.modalidades (numero, nome, centro_custo_id)
select v.numero, v.nome, c.id
from (values
  (1, 'Basquete', 'Basquete'),
  (2, 'Basquete Alto Rendimento', 'Basquete Alto Rendimento'),
  (3, 'Basquete Master Masculino', null),
  (4, 'Basquete Master Feminino', null),
  (5, 'Beach Tennis', 'Beach Tennis'),
  (6, 'CBC Clube', 'CBC Clube'),
  (7, 'Esgrima', 'Esgrima'),
  (8, 'Esportivas', 'Esportivas'),
  (9, 'Fisioterapia', 'Fisioterapia'),
  (10, 'Futsal', 'Futsal'),
  (11, 'Futevôlei', 'Futevôlei'),
  (12, 'Hidroginástica', 'Hidroginástica'),
  (13, 'Musculação', 'Musculação'),
  (14, 'Natação', 'Natação'),
  (15, 'Natação Alto Rendimento', 'Natação Alto Rendimento'),
  (16, 'Paravolley', 'Paravolley'),
  (17, 'Padel', 'Padel'),
  (18, 'Society', 'Society'),
  (19, 'Projeto Giro', 'Projeto Giro'),
  (20, 'Recreação e Lazer', 'Recreação e Lazer'),
  (21, 'Sinuca', 'Sinuca'),
  (22, 'Tênis', 'Tênis'),
  (23, 'Vôlei Master Masculino', 'Vôlei Master'),
  (24, 'Vôlei Master Feminino', 'Vôlei Master'),
  (25, 'Vôlei de Praia', 'Vôlei de Praia'),
  (26, 'Vôlei Alto Rendimento Masculino', 'Vôlei Alto Rendimento'),
  (27, 'Vôlei Alto Rendimento Feminino', 'Vôlei Alto Rendimento')
) as v(numero, nome, centro)
left join public.centros_custo c on c.nome = v.centro;

insert into public.categorias_despesa (nome, ordem) values
  ('Alimentação de atletas', 1),
  ('Alimentação de professores', 2),
  ('Hospedagem de atletas', 3),
  ('Hospedagem de professores', 4),
  ('Transporte terrestre', 5),
  ('Passagens aéreas', 6),
  ('Combustível', 7),
  ('Pedágios', 8),
  ('Estacionamento', 9),
  ('Inscrições em competições', 10),
  ('Arbitragem', 11),
  ('Anuidades', 12),
  ('Filiações', 13),
  ('Registro de atletas', 14),
  ('Taxas de federações', 15),
  ('Taxas de confederações', 16),
  ('Uniformes esportivos', 17),
  ('Materiais esportivos', 18),
  ('Premiações', 19),
  ('Seguros', 20),
  ('Serviços terceirizados', 21),
  ('Cursos e capacitações', 22),
  ('Despesas administrativas', 23),
  ('Outras despesas', 24);
