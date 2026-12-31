# SIGE – Sistema Integrado de Gestão Esportiva

Controle dos projetos de viagem e competição do esporte do Círculo Militar do
Paraná e dos gastos por modalidade e centro de custo.

Stack: Next.js 16 (App Router) + Supabase (Postgres e login), pensado para
hospedar na Vercel.

## Sprint 1 (entregue)

| História | O que faz |
| --- | --- |
| H02 | Login com e-mail e senha. Cadastro público desligado: só entra quem o administrador criar. |
| H03 | Layout responsivo com menu lateral (gaveta no celular), PT-BR, R$, DD/MM/AAAA, instalável no celular (PWA). |
| H04 | Modalidades e unidades gerenciais: as 27 do documento já carregadas, com vínculo ao centro de custo oficial. |
| H05 | Centros de custo oficiais com PEO por exercício. PEO 2026 carregado (R$ 601.375,00). Novo exercício pode copiar o PEO do anterior. |
| H06 | Categorias de despesa (24 iniciais) com subcategorias. Desativar em vez de apagar. |

## Sprint 2 (entregue)

| História | O que faz |
| --- | --- |
| H07 | Cadastro de projeto no padrão do Formulário Projeto Esportes: número 171-26 (sugere o próximo do ano), modalidade, competição, etapa, cidade/UF, datas, responsável, atletas e comissão técnica, justificativa e objetivos. |
| H08 | Orçamento previsto por categoria (despesa e receita), diárias dos técnicos e os totais do formulário: custo CMP previsto = despesas − receitas; custo do clube = custo CMP + diárias. |
| H09 | Kanban por situação (em elaboração, aprovado, em andamento, prestação de contas, finalizado, cancelado), com arrastar e soltar no computador e "Mover para" no celular. Filtro por ano e modalidade. |
| H10 | Anexos do projeto (formulário assinado, orçamentos, documentos da federação…) no Supabase Storage, bucket privado `projetos`, até 20 MB por arquivo. O envio vai direto do navegador ao Storage. |

## Sprint 6 (esta entrega)

| História | O que faz |
| --- | --- |
| H22 | Tela Gastos: total por modalidade e por categoria (com subcategorias), por ano, mês ou entre duas datas, e gráfico de janeiro a dezembro. Conta pela data da nota, como o saldo do PEO. |
| H23 | Tocar num valor mostra as despesas que o formam, e cada despesa abre para conferir. Vale também para o Realizado no Início e em Centros de custo. |
| H24 | Exportar em Excel: em Centros de custo, PEO, gasto de cada mês, realizado, saldo e percentuais; em Gastos, o período e os filtros da tela. Gerado no navegador (`src/lib/planilhas.ts`). |

Sem migration: usa as tabelas das sprints anteriores.

## Receitas do projeto

Receitas recebidas (pais, projeto de receita como colônia de férias, patrocínio,
outra), ligadas a um item do orçamento ou ao projeto todo. A tela do projeto e o
PDF mostram despesa e receita, previstas e realizadas, por item, e o custo CMP
real = despesas lançadas − receitas recebidas. Regras em `src/lib/receitas.ts`,
tabela `projeto_receitas`. O saldo do PEO e a tela Gastos continuam contando só
as despesas.

## Sprint 5 (entregue)

| História | O que faz |
| --- | --- |
| H18 | Aviso de nota possivelmente repetida ao salvar uma despesa (CNPJ e número, ou valor, data e fornecedor). |
| H19 | PDF da prestação de contas: resumo, previsto x realizado, adiantamentos e saldo a devolver, despesas numeradas, assinaturas e cada nota numa folha com espaço para o carimbo. Montado no navegador (`src/lib/prestacao-pdf.ts`), sem o limite de tamanho de resposta do servidor. |
| H20 | Marcar a prestação como conferida e finalizar o projeto. Mudar uma despesa ou um adiantamento desfaz a conferência (gatilho no banco). |
| H21 | PEO, realizado, saldo e percentual usado por centro de custo, no Início e em Centros de custo. Conta pelo ano da nota; diárias e receitas ainda não entram. |

A leitura de notas por IA (Sprint 4) ficou para o final do projeto.

Pendência de dados: **Basquete Master Masculino/Feminino** ficam sem centro de
custo até o André confirmar a classificação do Financeiro (aparece um aviso na
tela inicial).

## Visual

Inspirado no piso de ginásio: verde do piso, linhas das quadras e amarelo da
bola, com o número do projeto como número de camisa. Fonte Archivo. As cores e
os utilitários (`letreiro`, `faixa`) ficam em `src/app/globals.css`; a faixa do
título vem de `PageHeader` (`src/components/ui.tsx`). A navegação fica no topo
no computador e embaixo no celular (`src/components/sidebar.tsx`: item com
`curto` aparece na barra do celular, sem `curto` vai para "Mais"). O mapa do PEO
no Início usa `src/lib/mapa.ts`.

## Rodar no computador

Pré-requisitos: Node 20+ e Docker (para o Supabase local).

```bash
npm install
npx supabase start          # sobe Postgres + Auth e aplica as migrations
cp .env.example .env.local  # preencha com a URL e a publishable key mostradas pelo comando acima
npm run dev                 # http://localhost:3000
```

Criar um usuário (local): abra o Studio em http://127.0.0.1:54323 >
Authentication > Add user, marcando "Auto confirm". Ou pela API:

```bash
curl -X POST http://127.0.0.1:54321/auth/v1/admin/users \
  -H "apikey: <SECRET_KEY>" -H "Authorization: Bearer <SECRET_KEY>" \
  -H "Content-Type: application/json" \
  -d '{"email":"andre@exemplo.com","password":"troque-esta-senha","email_confirm":true}'
```

## Comandos

```bash
npm test           # testes (formatação BR, exercício, número e totais do projeto)
npm run typecheck
npm run lint
npm run build
npx supabase db reset   # recria o banco local com as migrations e os dados iniciais
```

## Estrutura

- `supabase/migrations/` tabelas, segurança (RLS: só logados) e dados iniciais
- `src/proxy.ts` renova a sessão e manda para /login quem não está logado
- `src/app/(app)/` telas internas: início, projetos (Kanban, cadastro, anexos), gastos, modalidades, centros de custo, categorias
- `src/app/login/` tela de login
- `src/lib/` acesso a dados, formatação BR, validação

## Produção (Sprint 0, ainda não feito)

1. Criar o projeto no Supabase e rodar `npx supabase link` + `npx supabase db push`.
2. Em Authentication > Sign In / Providers, desligar "Allow new users to sign up".
3. Criar o repositório no GitHub e importar na Vercel com as duas variáveis do `.env.example`.
