<p align="center"><img src="public/icon.svg" alt="Ignitra" width="96" /></p>

# Ignitra

[![Testes](https://github.com/yanpablo-dev/ignitra/actions/workflows/testes.yml/badge.svg)](https://github.com/yanpablo-dev/ignitra/actions/workflows/testes.yml)

Controle financeiro pessoal no estilo app de banco digital: contas e cartões, lançamentos, categorias, orçamento mensal, gráficos interativos e **importação de extrato OFX ou CSV com categorização automática por regras**.

> Projeto de portfólio. Todos os dados de demonstração são fictícios.
> Demonstração: `demo@ignitra.local` / `demo1234`

## O problema

Quem controla as finanças em planilha gasta mais tempo digitando lançamentos do que analisando. O Ignitra lê o extrato que o banco já exporta, reconhece o que já foi importado, sugere a categoria de cada lançamento pelas regras do usuário e mostra para onde o dinheiro está indo.

## O que faz

- **Login e cadastro** com senha criptografada (bcrypt) e sessão JWT (Auth.js). Cada usuário só vê os próprios dados.
- **Contas e cartões**: conta corrente, poupança, dinheiro, investimento e cartão de crédito com limite, dia de fechamento e vencimento. A fatura atual é calculada pela data de fechamento.
- **Lançamentos** de receita, despesa e **transferência entre contas** (pagar a fatura não conta como despesa duas vezes).
- **Categorias e regras**: "contém", "começa com", "é igual a" ou expressão regular, sem diferença de maiúsculas e acentos, com prioridade.
- **Importação de extrato**:
  - OFX 1.x (SGML) e 2.x (XML); CSV com `;`, `,` ou tab, valor único ou colunas de crédito e débito, datas `dd/mm/aaaa` ou `aaaa-mm-dd`, arquivos em UTF-8 ou Latin-1;
  - pré-visualização com a categoria sugerida em cada linha, editável antes de confirmar;
  - detecção de duplicados pelo FITID do OFX ou por data + valor + descrição;
  - histórico de importações com **desfazer**.
- **Orçamento mensal** por categoria, com alerta a partir de 80% e cópia do mês anterior.
- **Painel interativo**:
  - botão de olho que esconde todos os valores;
  - rosca de despesas clicável que abre as compras da categoria;
  - gráfico de 6 meses em que cada barra leva ao mês;
  - simulador **"E se eu economizar?"**: cortes por categoria e projeção de 12 meses até uma meta.

## Telas

![Painel com saldo e contas](docs/tela-1.jpg)
![Simulador "E se eu economizar?"](docs/tela-2.jpg)
![Importação de extrato com categoria sugerida](docs/tela-3.jpg)

## Tecnologias

- **Next.js 16** (App Router, Server Components e Server Actions) e **TypeScript** strict
- **Prisma 7** com **PostgreSQL** (driver adapter `pg`)
- **Auth.js v5** (credenciais + JWT), **Zod** para validação
- **Tailwind CSS 4** e **Recharts**
- **Vitest** para testes, **GitHub Actions** para CI
- **Firebase App Hosting** (Cloud Run) + **Neon** (PostgreSQL gerenciado) em produção
- **PGlite** para rodar o PostgreSQL localmente sem instalar nada

## Como rodar

Requer Node.js 20 ou mais novo.

```bash
npm install
cp .env.example .env          # ajuste DATABASE_URL e AUTH_SECRET
npm run db:local              # (opcional) PostgreSQL via PGlite na porta 5433; deixe aberto
npm run db:migrate            # cria as tabelas
npm run db:seed               # usuário demo com 6 meses de dados fictícios
npm run dev                   # http://localhost:3300
```

Arquivos de extrato de exemplo para testar a importação: [`public/exemplos`](public/exemplos).

## Testes

```bash
npm test            # 43 testes: OFX, CSV, valores e datas, regras, duplicados, orçamento, fatura e simulador
npm run typecheck
```

O CI roda tipos, testes e build no Ubuntu e no Windows (Node 20 e 22), e aplica as migrações e o seed num PostgreSQL 16 real.

## Publicação (Firebase App Hosting + Neon)

1. Crie o banco no [Neon](https://neon.tech) e copie a connection string (com `?sslmode=require`).
2. Aplique o schema e os dados de demonstração: `DATABASE_URL=... npm run db:migrate && npm run db:seed`.
3. Grave os segredos usados pelo [`apphosting.yaml`](apphosting.yaml):
   ```bash
   firebase apphosting:secrets:set ignitra-database-url
   firebase apphosting:secrets:set ignitra-auth-secret
   ```
4. Crie o backend no console do Firebase (App Hosting) ligado a este repositório. Cada envio para `main` publica uma nova versão.

## Estrutura

```
prisma/              schema, migrações e seed de demonstração
src/app/(auth)/      login e cadastro
src/app/(app)/       telas logadas e actions.ts (todas as gravações)
src/components/      componentes de interface (gráficos, simulador, formulários)
src/lib/             regras de negócio puras e testadas:
  import/            leitores de OFX e CSV
  rules.ts           categorização automática
  dedupe.ts          detecção de duplicados
  budget.ts, card.ts orçamento e fatura do cartão
  simulator.ts       projeção do simulador de economia
tests/               testes do Vitest
```

## Autor

**Yan Pablo**: [GitHub](https://github.com/yanpablo-dev) · [LinkedIn](https://www.linkedin.com/in/yanpablo-dev)

Projeto criado em parceria com **Guilherme Alfeu**.

## Licença

[MIT](LICENSE)
