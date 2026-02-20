# PRD Corporativo
## Sistema de Processamento de Logs FPS com Arquitetura Monólito Modular

## 1) Visão geral
- Nome da aplicação: FragOps.
- Resumo do projeto: Construir um sistema corporativo em Node.js com NestJS para importar arquivos de log de partidas FPS, processar múltiplas rodadas no mesmo arquivo, persistir dados, gerar ranking por partida, estatísticas por jogador e ranking global, com arquitetura obrigatória de monólito modular.
- Problema: Os dados estão em log textual bruto, sem visão consolidada de frags, mortes e desempenho por partida.
- Objetivos:
  - Transformar log bruto em dados estruturados e auditáveis.
  - Exibir ranking por partida com frags e mortes por jogador.
  - Suportar múltiplas partidas por arquivo.
  - Disponibilizar estatísticas e bônus de desempenho em roadmap.
- Impacto esperado:
  - Redução de esforço manual de análise.
  - Melhora de rastreabilidade e governança dos dados.
  - Base para métricas competitivas e analytics.
- Personas e jornadas:
  - Admin: faz upload de logs, reprocessa importações, acompanha saúde e auditoria.
  - Analista: consulta rankings, estatísticas, awards e tendências.
  - Leitor: visualiza resultados e exporta visões permitidas.

## 2) Escopo do produto
- MVP:
  - Upload de arquivo de log.
  - Parser de múltiplas partidas no mesmo arquivo.
  - Persistência relacional em PostgreSQL.
  - Ranking por partida com frags e mortes.
  - Desconsiderar frags do `WORLD`.
  - Limite de 20 jogadores por partida.
  - API REST com documentação OpenAPI.
- v1:
  - Ranking global de jogadores.
  - Arma preferida do vencedor por partida.
  - Streak máxima por jogador na partida.
  - Award de vitória sem morrer.
  - Auditoria operacional e reprocessamento idempotente.
- v2:
  - Award de 5 kills em 1 minuto.
  - Times e regra de Friendly Fire com penalidade de `-1` no score.
  - Painel web corporativo para consulta.
  - Exportações CSV/JSON assíncronas.
- Fora de escopo:
  - Integração em tempo real com servidor do jogo.
  - Chat, matchmaking ou replay.
  - BI avançado externo no MVP.
- Regras de negócio detalhadas:
  - Regra 1: `New match <id> has started` abre partida.
  - Regra 2: `Match <id> has ended` encerra partida.
  - Regra 3: `<Killer> killed <Victim> using <Weapon>` conta `+1 frag` para killer se killer diferente de `WORLD`.
  - Regra 4: `<WORLD> killed <Victim> by <Cause>` incrementa morte de vítima e não soma frag para ninguém.
  - Regra 5: Toda morte incrementa deaths da vítima.
  - Regra 6: Ranking da partida ordena por frags desc, deaths asc, nome asc.
  - Regra 7: Partida aceita no máximo 20 jogadores distintos.
  - Regra 8: Friendly Fire só existe quando módulo de times estiver ativo.
- Exemplos:
  - Input: `Roman killed Nick using M16` -> Output parcial: Roman frags `+1`, Nick deaths `+1`.
  - Input: `<WORLD> killed Nick by DROWN` -> Output parcial: Nick deaths `+1`, ninguém ganha frag.
- Matriz de permissões:
  - Admin: importar log, reprocessar importação, consultar rankings, consultar auditoria, gerenciar usuários e permissões.
  - Analista: consultar rankings por partida, ranking global, estatísticas e awards.
  - Leitor: consultar ranking por partida e ranking global somente leitura.

## 3) Requisitos funcionais (RF)
- RF-01
  - Descrição: Importar arquivo de log via upload multipart.
  - Prioridade: Must.
  - Critérios de aceite: aceitar arquivo `.log` ou `.txt`, validar tamanho, rejeitar arquivo vazio, registrar hash de arquivo para idempotência.
  - Exemplo: input arquivo com 3 partidas -> output `import_id`, status `processed`, total_partidas `3`.
- RF-02
  - Descrição: Processar múltiplas partidas em um único arquivo.
  - Prioridade: Must.
  - Critérios de aceite: parser identifica início e fim de cada partida e não mistura eventos entre partidas.
  - Exemplo: input com matches `11348965`, `11348966` -> output duas partidas independentes.
- RF-03
  - Descrição: Calcular ranking por partida com frags e mortes.
  - Prioridade: Must.
  - Critérios de aceite: frags do `WORLD` desconsideradas; deaths sempre contabilizadas para vítima.
  - Exemplo: `WORLD killed Marcus` -> Marcus deaths `+1`, frags inalteradas.
- RF-04
  - Descrição: Limitar partida a 20 jogadores únicos.
  - Prioridade: Must.
  - Critérios de aceite: ao detectar 21º jogador, marcar erro de domínio para a partida e registrar incidente de dados.
  - Exemplo: input com 21 nomes -> output `match_status=invalid_player_limit`.
- RF-05
  - Descrição: Expor consulta de ranking por partida.
  - Prioridade: Must.
  - Critérios de aceite: endpoint retorna jogadores ordenados e totais da partida.
  - Exemplo: `GET /api/v1/matches/11348961/ranking` -> lista com player, frags, deaths, posição.
- RF-06
  - Descrição: Expor ranking global consolidado.
  - Prioridade: Should.
  - Critérios de aceite: agrega todas as partidas válidas processadas.
  - Exemplo: `GET /api/v1/rankings/global` -> totais por jogador.
- RF-07
  - Descrição: Detectar arma preferida do vencedor da partida.
  - Prioridade: Should.
  - Critérios de aceite: para o primeiro colocado, retornar arma com maior número de kills; empate por ordem alfabética.
  - Exemplo: vencedor Roman com `M16=3`, `AK47=1` -> arma preferida `M16`.
- RF-08
  - Descrição: Detectar maior streak sem morrer por jogador na partida.
  - Prioridade: Should.
  - Critérios de aceite: resetar streak ao morrer; considerar ordem temporal de eventos.
  - Exemplo: sequência `kill, kill, death, kill` -> streak máxima `2`.
- RF-09
  - Descrição: Conceder award de vitória sem morrer.
  - Prioridade: Should.
  - Critérios de aceite: vencedor da partida com `deaths=0` recebe award `UNTOUCHABLE_WINNER`.
- RF-10
  - Descrição: Conceder award por 5 kills em 1 minuto.
  - Prioridade: Could.
  - Critérios de aceite: janela deslizante de 60 segundos por jogador.
- RF-11
  - Descrição: Suportar times e friendly fire.
  - Prioridade: Could.
  - Critérios de aceite: kill em aliado reduz score do atirador em `1`, mantendo deaths da vítima.
- RF-12
  - Descrição: Reprocessar importação de forma idempotente.
  - Prioridade: Should.
  - Critérios de aceite: mesmo hash não duplica eventos e reaproveita resultado.

## 4) Arquitetura obrigatória: Monólito Modular
### 4.1 Princípios
- Módulos por domínio com ownership claro:
  - `identity-access`: segurança e RBAC.
  - `log-ingestion`: upload, parser e validação de arquivo.
  - `matches`: ciclo de vida de partida e eventos de kill.
  - `ranking`: cálculos de ranking por partida e global.
  - `awards`: regras de premiação.
  - `teams`: classificação por time e friendly fire.
  - `audit`: trilhas e conformidade.
- Dependências permitidas:
  - `api -> application -> domain`.
  - `infra` implementa interfaces definidas em `application` ou `domain`.
  - módulo consumidor depende de contrato público do módulo provedor.
- Dependências proibidas:
  - acesso direto de módulo A a tabelas do módulo B.
  - import de classes de `infra` entre módulos.
  - regra de negócio fora de `domain`.
- Estratégia para baixo acoplamento:
  - ports e adapters por módulo.
  - DTOs de borda versionados.
  - ACL no parser para traduzir log bruto em eventos de domínio.
- Estratégia de eventos internos:
  - eventos de domínio internos quando houver processamento assíncrono.
  - exemplos: `MatchEnded`, `KillRegistered`, `ImportProcessed`.
  - chamada direta por interface quando consistência imediata for obrigatória.

### 4.2 Estrutura do repositório (proposta)
```text
src/
  main.ts
  app.module.ts
  shared/
    kernel/
    exceptions/
    contracts/
    observability/
  modules/
    identity-access/
      api/
      application/
      domain/
      infra/
    log-ingestion/
      api/
      application/
      domain/
      infra/
    matches/
      api/
      application/
      domain/
      infra/
    ranking/
      api/
      application/
      domain/
      infra/
    awards/
      api/
      application/
      domain/
      infra/
    teams/
      api/
      application/
      domain/
      infra/
    audit/
      api/
      application/
      domain/
      infra/
test/
  unit/
  integration/
  e2e/
docs/
  adr/
  runbooks/
  api/
```
- Padrão de nomes:
  - módulos em kebab case.
  - casos de uso com sufixo `UseCase`.
  - ports com prefixo `I`.
  - eventos com sufixo `Event`.

### 4.3 Contratos entre módulos
- Interfaces expostas por módulo:
  - `log-ingestion`: `ILogImportService`, `ILogParseService`.
  - `matches`: `IMatchCommandService`, `IMatchQueryService`.
  - `ranking`: `IRankingQueryService`.
  - `awards`: `IAwardEvaluator`.
  - `teams`: `ITeamRuleService`.
  - `audit`: `IAuditTrailService`.
- DTOs e validações:
  - `ImportLogRequestDto` com validação de tamanho, extensão e checksum.
  - `MatchRankingResponseDto` com `matchId`, `players[]`, `totals`.
  - `PlayerStatsResponseDto` com `frags`, `deaths`, `kdr`, `streakMax`.
- Política de acesso a dados:
  - somente repositório do próprio módulo acessa suas tabelas.
  - leitura cross módulo via serviço de consulta exposto.
  - proibido join direto em tabela de outro módulo fora do contrato.

### 4.4 Decisões técnicas (ADR)
- ADR-001: adoção de monólito modular em NestJS.
- ADR-002: PostgreSQL como banco principal.
- ADR-003: ORM escolhido entre Prisma e TypeORM. PENDENTE.
- ADR-004: estratégia de eventos internos e consistência.
- ADR-005: idempotência por hash de arquivo.
- ADR-006: autenticação e RBAC.
- ADR-007: observabilidade com OpenTelemetry.
- Modelo curto de ADR:
  - Título.
  - Contexto.
  - Decisão.
  - Consequências positivas.
  - Consequências negativas.
  - Alternativas descartadas.

## 5) Requisitos não funcionais corporativos (RNF)
- Performance:
  - SLO: processar arquivo de até 10 MB em até 30 s no p95.
  - SLO: consulta de ranking por partida em até 300 ms no p95.
  - Volume diário de ingestão: PENDENTE.
- Disponibilidade e resiliência:
  - alvo inicial: 99,5% mensal.
  - timeout e retry com backoff para falhas transitórias.
  - idempotência no import e reprocessamento.
- Segurança:
  - autenticação JWT corporativa.
  - RBAC por perfil.
  - segredos em cofre.
  - validação de input e proteção OWASP Top 10.
  - rate limit por IP e token.
  - trilha de auditoria para ações administrativas.
- Privacidade e LGPD:
  - minimização de dados.
  - retenção de log bruto: PENDENTE com DPO.
  - mascaramento em logs de observabilidade.
- Observabilidade:
  - logs estruturados JSON com `trace_id`, `module`, `use_case`, `match_id`.
  - métricas de latência, erro e throughput.
  - tracing interno.
  - alertas de erro alto, latência alta e falhas de import.
- Confiabilidade:
  - backup diário do PostgreSQL.
  - restore testado mensalmente.
  - rollback por versão de app e migração reversível.
- Custos e limites:
  - limite de tamanho por upload no MVP.
  - política de arquivamento para auditoria.
  - orçamento mensal alvo: PENDENTE.

## 6) Dados e modelagem
- Entidades principais:

| Entidade | Campos principais | Observações |
|---|---|---|
| imported_files | id, file_name, file_hash, size_bytes, status, processed_at | idempotência por `file_hash` único |
| matches | id, external_match_id, started_at, ended_at, status | `external_match_id` vindo do log |
| players | id, nickname, created_at | `nickname` único normalizado |
| match_players | id, match_id, player_id, frags, deaths, score | score pode divergir de frags com friendly fire |
| kill_events | id, match_id, timestamp, killer_player_id, victim_player_id, weapon, cause, is_world_kill, is_friendly_fire | killer nulo para WORLD |
| player_awards | id, match_id, player_id, award_type, awarded_at, metadata | awards por partida |
| teams | id, match_id, name | habilitado no v2 |
| team_players | id, team_id, player_id | composição de time |
| audit_logs | id, actor_id, action, entity, entity_id, before_json, after_json, created_at | governança e rastreabilidade |

- Migrações e seeds:
  - migrações versionadas por módulo.
  - seed de roles e permissões.
  - seed opcional com arquivo de exemplo em dev.
- Estratégia de auditoria:
  - campos de trilha: `created_at`, `updated_at`, `created_by`, `updated_by`.
  - log de ações administrativas e reprocessamento.
  - retenção da trilha: PENDENTE com compliance.

## 7) Integrações
- Integrações e responsabilidades:
  - PostgreSQL para persistência transacional.
  - Provedor de identidade corporativa para JWT e claims. PENDENTE.
  - Stack de observabilidade para logs, métricas e tracing.
  - Armazenamento de arquivos local em VM ou objeto externo. PENDENTE.
- Contratos com exemplos:
  - `POST /api/v1/logs/import` multipart com campo `file`.
  - Resposta:
```json
{
  "importId": "imp_123",
  "status": "processed",
  "matchesProcessed": 3,
  "errors": []
}
```
  - `GET /api/v1/matches/11348961/ranking`:
```json
{
  "matchId": "11348961",
  "players": [
    { "nickname": "Roman", "frags": 2, "deaths": 0, "score": 2, "position": 1 },
    { "nickname": "Marcus", "frags": 1, "deaths": 3, "score": 1, "position": 2 }
  ]
}
```
- Estratégia de falhas:
  - erro em linha de log: registrar linha e continuar conforme política.
  - inconsistência crítica da partida: marcar como inválida.
  - indisponibilidade de banco: retry com circuit breaker e falha controlada.

## 8) UX e fluxos
- Telas e endpoints principais:
  - upload de log.
  - listagem de partidas.
  - ranking da partida.
  - ranking global.
  - healthcheck em `/health`.
- Fluxos críticos:
  - Upload e processamento:
    - Admin envia arquivo.
    - Sistema valida extensão, tamanho e hash.
    - Sistema processa linhas e persiste dados.
    - Sistema recalcula ranking.
    - Sistema retorna status e resumo.
  - Consulta de ranking:
    - Usuário autenticado consulta partida.
    - Sistema valida RBAC.
    - Sistema retorna ranking ordenado.
- Estados de erro e mensagens:
  - `Arquivo inválido. Formato esperado .log ou .txt`.
  - `Partida inválida. Limite de 20 jogadores excedido`.
  - `Match não encontrada`.
  - `Permissão insuficiente para esta ação`.

## 9) Testes e qualidade
- Estratégia:
  - unit para regras de domínio.
  - integração para parser e persistência.
  - e2e para upload até consulta de ranking.
  - smoke para endpoints essenciais.
  - regressão com logs históricos.
- Cobertura mínima:
  - domínio: 90%.
  - aplicação: 85%.
  - API e infra: 75%.
- Critérios de aceite de QA:
  - RF Must aprovados.
  - sem bugs críticos abertos.
  - e2e verde em staging.
  - evidências de auditoria e observabilidade.

## 10) CI/CD e governança
- Pipeline obrigatório:
  - lint.
  - testes unit e integração.
  - build.
  - SAST e scan de dependências.
  - e2e em staging.
- Política de branches e PR:
  - `main` protegida.
  - PR com no mínimo 2 revisores.
  - merge bloqueado com checks obrigatórios.
  - commits atômicos e progressivos.
- Feature flags e release:
  - flags para awards avançados e times.
  - rollout gradual por ambiente.
- Definition of Done:
  - código revisado.
  - cobertura mínima atendida.
  - documentação atualizada.
  - ADR criada para decisão arquitetural.
  - observabilidade e segurança aplicadas.

## 11) Operação e suporte
- Ambientes:
  - dev com execução local e seed.
  - staging espelhado reduzido.
  - prod em VM com Docker Compose.
- Configuração:
  - variáveis de ambiente.
  - segredos fora do código.
- Runbook de incidentes:
  - identificar impacto.
  - classificar severidade.
  - acionar on-call.
  - mitigar e aplicar rollback se necessário.
  - postmortem em até 48 horas.
- Monitoramento e alertas:
  - alerta de erro 5xx.
  - alerta de latência alta.
  - alerta de falha de backup.
- Plano de comunicação:
  - canal único de incidentes.
  - atualizações por severidade.
  - comunicação para stakeholders em Sev1 e Sev2.

## 12) Riscos, dependências e plano de entrega
- Riscos e mitigação:
  - ambiguidade de regra de ranking.
  - mitigação: suíte de casos de exemplo aprovada por negócio.
  - crescimento de volume sem baseline.
  - mitigação: testes de carga progressivos e métricas de capacidade.
  - inconsistência de nomes de jogador.
  - mitigação: normalização e política de identidade.
- Dependências com dono e prazo:
  - compliance LGPD com DPO. Prazo: PENDENTE.
  - provedor de identidade com Segurança/Plataforma. Prazo: PENDENTE.
  - orçamento e sizing de VM com FinOps/SRE. Prazo: PENDENTE.
- Roadmap por marcos:
  - Semana 1: base modular, auth RBAC, ingestão básica.
  - Semana 2: ranking por partida, testes de domínio, documentação API.
  - Semana 3: ranking global, observabilidade e auditoria.
  - Semana 4: hardening de segurança, CI/CD completo, readiness de produção.
  - Pós-MVP: awards avançados e times.

## 13) Perguntas pendentes
- PENDENTE: Qual limite oficial de tamanho de arquivo no MVP e volume diário esperado.
- PENDENTE: Qual política de retenção para log bruto e trilha de auditoria.
- PENDENTE: Qual provedor de identidade corporativa será usado para JWT e RBAC.
- PENDENTE: Qual ORM oficial, Prisma ou TypeORM.
- PENDENTE: Partidas com inconsistência temporal devem ser rejeitadas ou processadas parcialmente.
- PENDENTE: Em empate no ranking, confirmar critério final de desempate.
- PENDENTE: Friendly Fire entra no v1 ou apenas no v2.
- PENDENTE: Haverá UI web no MVP ou somente API.
- PENDENTE: Exportação CSV entra no MVP ou no v1.
- PENDENTE: Qual fuso horário canônico para persistência e exibição.

## 14) Backlog inicial por milestones (marcável e priorizado)

Legenda:
- P0: crítico para MVP.
- P1: importante para robustez e v1.
- P2: evolução planejada para v2.

### M0 - Fundação do monólito modular
- [x] [P0] Implementar estrutura de módulos `identity-access`, `log-ingestion`, `matches`, `ranking`, `awards`, `teams`, `audit`.
- [x] [P0] Implementar camadas `api`, `application`, `domain`, `infra` em cada módulo.
- [x] [P0] Implementar contratos internos (`ILogImportService`, `IMatchQueryService`, `IRankingQueryService`).
- [x] [P0] Implementar bootstrap NestJS com injeção de dependências por interfaces.
- [x] [P0] Implementar configuração de ambiente (`dev/staging/prod`) com validação de variáveis.
- [x] [P0] Implementar conexão PostgreSQL com TypeORM.

### M1 - Core de ingestão e ranking por partida
- [x] [P0] Implementar `POST /api/v1/logs/import` com upload multipart e limite de 10 MB.
- [x] [P0] Implementar parser para múltiplas partidas no mesmo arquivo.
- [x] [P0] Implementar regra de kill normal com `frag +1` para killer e `death +1` para vítima.
- [x] [P0] Implementar regra de kill por `WORLD` sem frag para killer.
- [x] [P0] Implementar limite de 20 jogadores por partida com invalidação da partida.
- [x] [P0] Implementar rejeição de partida com inconsistência temporal.
- [x] [P0] Implementar cálculo e ordenação de ranking da partida: frags desc, deaths asc, nome asc.
- [x] [P0] Implementar `GET /api/v1/matches/:id/ranking`.
- [x] [P0] Implementar `GET /api/v1/matches` com paginação e filtro básico.

### M2 - Persistência, idempotência e segurança
- [x] [P0] Implementar entidades TypeORM: `imported_files`, `matches`, `players`, `match_players`, `kill_events`.
- [x] [P0] Implementar migrações iniciais com índices para consulta de ranking.
- [x] [P0] Implementar idempotência por hash único em `imported_files`.
- [ ] [P0] Implementar autenticação JWT local.
- [ ] [P0] Implementar RBAC para `Admin`, `Analista`, `Leitor`.
- [ ] [P0] Implementar guards por rota para enforcement de permissões.
- [ ] [P1] Implementar rate limit por IP/token nas rotas de upload e consulta.
- [ ] [P1] Implementar persistência de trilha de auditoria para ações administrativas.

### M3 - UX MVP, observabilidade e qualidade
- [ ] [P0] Implementar UI web MVP para upload de log.
- [ ] [P0] Implementar UI web MVP de listagem de partidas.
- [ ] [P0] Implementar UI web MVP de ranking por partida.
- [ ] [P0] Implementar `GET /health`.
- [ ] [P0] Implementar logs estruturados JSON com `trace_id`, `module`, `use_case`, `match_id`.
- [ ] [P1] Implementar métricas de latência, erro e throughput.
- [ ] [P0] Implementar testes unitários para regras de domínio (frags/deaths/ranking).
- [ ] [P0] Implementar testes de integração parser + TypeORM + PostgreSQL.
- [ ] [P0] Implementar teste e2e fluxo upload -> processamento -> ranking.

### M4 - Funcionalidades v1
- [ ] [P1] Implementar `GET /api/v1/rankings/global`.
- [ ] [P1] Implementar `GET /api/v1/players/:id/stats` com `kdr` e `streakMax`.
- [ ] [P1] Implementar cálculo de arma preferida do vencedor por partida.
- [ ] [P1] Implementar cálculo de maior streak sem morrer por jogador.
- [ ] [P1] Implementar award `UNTOUCHABLE_WINNER`.
- [ ] [P1] Implementar expurgo automático: log bruto 90 dias, auditoria 365 dias.

### M5 - Funcionalidades v2
- [ ] [P2] Implementar award de 5 kills em 1 minuto (janela deslizante de 60 segundos).
- [ ] [P2] Implementar módulo de times.
- [ ] [P2] Implementar regra de Friendly Fire com penalidade de score `-1`.
- [ ] [P2] Implementar endpoint de exportação CSV de ranking global.
