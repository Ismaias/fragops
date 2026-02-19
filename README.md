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

## Execução

```bash
npm run start:dev
```

A API sobe por padrão em `http://localhost:3000/api/v1`.

## Testes

```bash
npm test
npm run test:e2e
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
```

## Documentação funcional

As regras de produto, milestones e backlog estão em `specs.md`.
