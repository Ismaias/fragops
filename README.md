# FragOps

Sistema corporativo para ingestão e processamento de logs de partidas FPS, com arquitetura de monólito modular em NestJS.

## Stack

- Node.js 22 LTS
- NestJS 11
- TypeScript
- PostgreSQL
- TypeORM
- Jest + Supertest

## Requisitos

- Node.js 22
- npm
- PostgreSQL disponível localmente ou remoto

## Configuração

1. Instale dependências:

```bash
npm install
```

2. Configure variáveis de ambiente:

```bash
cp .env.example .env
```

3. Ajuste o arquivo `.env` conforme seu banco PostgreSQL.

## Execução API

```bash
npm run start:dev
```

A API sobe por padrão em `http://localhost:3000/api/v1`.

## Execução Web

Em outro terminal, com a API em execução:

```bash
npx nx serve web
```

A aplicação web sobe em `http://localhost:4200`.

O frontend usa proxy local (`apps/web/proxy.conf.json`) e encaminha `/api/*` para `http://localhost:3000`.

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

## Estrutura modular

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
  web/
```

## Documentação funcional

As regras de produto, milestones e backlog estão em `specs.md`.
