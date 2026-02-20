# FragOps

Sistema corporativo para ingestão e processamento de logs de partidas FPS, com arquitetura de monólito modular (NestJS + Angular em monorepo Nx).

## Stack

- Node.js 22
- Nx (monorepo)
- NestJS 11 (API)
- Angular 21 (Dashboard Web)
- TypeScript
- PostgreSQL
- TypeORM
- Jest + Supertest

## Status do Projeto (Observações)

### Implementado

- Ingestão de logs via upload multipart (`.log` e `.txt`) com limite de 10 MB.
- Parser para múltiplas partidas no mesmo arquivo.
- Persistência relacional em PostgreSQL com TypeORM.
- Idempotência por hash do arquivo (`processed`, `skipped`, `failed`).
- Listagem de partidas com paginação/filtros.
- Ranking por partida válida.
- Dashboard web com upload, histórico de importações, lista de partidas e ranking.

### Observações técnicas importantes

- Frags de `<WORLD>` não somam score para nenhum jogador.
- Toda morte incrementa `deaths` da vítima.
- Limite de 20 jogadores únicos por partida (partida fica inválida se exceder).
- Ranking da partida ordena por: `frags desc`, `deaths asc`, `nickname asc`.

### Pendente / roadmap no código atual

- Módulos `identity-access`, `awards`, `teams` e `audit` estão estruturados, mas ainda sem regras de negócio implementadas.
- Ainda não há setup de OpenAPI/Swagger no bootstrap da API.

## Requisitos

- Node.js `>=22 <23`
- npm
- PostgreSQL local ou remoto

## Configuração de Ambiente

1. Instale dependências:

```bash
npm install
```

2. Crie seu arquivo de ambiente:

```bash
cp .env.example .env
```

3. Ajuste variáveis no `.env`:

```env
NODE_ENV=dev
PORT=3000
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=postgres
DB_NAME=fragops
DB_SSL=false
```

## Como Rodar

### API (NestJS)

```bash
npm run start:dev
```

Base local: `http://localhost:3000/api/v1`

### Web (Angular)

Em outro terminal, com a API em execução:

```bash
npx nx serve web
```

Base local: `http://localhost:4200`

O frontend usa proxy local em `apps/web/proxy.conf.json` e encaminha `/api/*` para `http://localhost:3000`.

## Dashboard Web

Tela principal com fluxo de upload, histórico de importações, lista de partidas e ranking por partida selecionada.

![Dashboard do FragOps](./dashboard.png)

## Endpoints Principais da API

### `POST /api/v1/logs/import`

- Upload de arquivo `.log` ou `.txt` via `multipart/form-data` no campo `file`.
- Regras principais: valida presença do arquivo, extensão e tamanho máximo (10 MB).
- Resposta: `importId`, `status`, `matchesProcessed`, `matchesInvalid`.

### `GET /api/v1/logs/imports/history?limit=5`

- Lista importações recentes.
- `limit` é opcional (mínimo `1`, máximo `20`, padrão `5`).

### `GET /api/v1/matches?page=1&limit=10&matchId=&status=`

- Lista partidas com paginação e filtros.
- Parâmetros:
  - `page` opcional (padrão `1`).
  - `limit` opcional (padrão `10`, máximo `100`).
  - `matchId` opcional.
  - `status` opcional (`valid` ou `invalid`).

### `GET /api/v1/matches/:matchId/ranking`

- Retorna ranking da partida quando válida.
- Para partida inválida, retorna erro de regra de negócio.

## Regras de Negócio Implementadas

- `New match <id> has started` inicia partida.
- `Match <id> has ended` encerra partida.
- `<Killer> killed <Victim> using <Weapon>` soma frag/score para o killer e death para a vítima.
- `<WORLD> killed <Victim> by <Cause>` soma death para a vítima, sem frag para ninguém.
- Partida com eventos fora de ordem temporal é marcada como inválida.
- Partida sem encerramento explícito pode ser fechada forçadamente como inválida (`missing_match_end`).

## Testes

```bash
npm test
npm run test:e2e
npx nx test web
```

## Migrações

```bash
npm run migration:create --name=NomeDaMigracao
npm run migration:generate --name=NomeDaMigracao
npm run migration:run
npm run migration:revert
```

## Estrutura Modular

```text
apps/
  api/
    src/
      modules/
        identity-access/
        log-ingestion/
        matches/
        ranking/
        awards/
        teams/
        audit/
      shared/
        config/
        kernel/
        infra/
  web/
libs/
  shared/
    contracts/
    utils/
  web/
    data-access-api/
    feature-upload/
    feature-matches/
    feature-ranking/
    ui/
```

## Documentação Funcional

As regras de produto, milestones e backlog estão em `specs.md`.
