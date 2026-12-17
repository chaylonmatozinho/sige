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

Pendência de dados: **Basquete Master Masculino/Feminino** ficam sem centro de
custo até o André confirmar a classificação do Financeiro (aparece um aviso na
tela inicial).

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
npm test           # testes (formatação BR, escolha de exercício)
npm run typecheck
npm run lint
npm run build
npx supabase db reset   # recria o banco local com as migrations e os dados iniciais
```

## Estrutura

- `supabase/migrations/` tabelas, segurança (RLS: só logados) e dados iniciais
- `src/proxy.ts` renova a sessão e manda para /login quem não está logado
- `src/app/(app)/` telas internas: início, modalidades, centros de custo, categorias
- `src/app/login/` tela de login
- `src/lib/` acesso a dados, formatação BR, validação

## Produção (Sprint 0, ainda não feito)

1. Criar o projeto no Supabase e rodar `npx supabase link` + `npx supabase db push`.
2. Em Authentication > Sign In / Providers, desligar "Allow new users to sign up".
3. Criar o repositório no GitHub e importar na Vercel com as duas variáveis do `.env.example`.
