# Estratégia e Roteiro de Testes de Software

Esta seção detalha a estratégia de verificação e validação do **HABBIT**, os ambientes de teste automatizado e o mapeamento entre os casos de teste planejados e as suítes efetivamente implementadas em `apps/api/tests/`, `apps/mobile/src/__tests__/` e `apps/mobile/e2e/`.

---

## 1. Estratégia e Níveis de Teste

A estratégia de testes automatizados do **HABBIT** estrutura-se em **quatro níveis complementares**:

```mermaid
flowchart TB
    L4["Nível 4: Testes de Sistema E2E (Playwright + Pytest e2e)
PWA real contra a API e PostgreSQL 17, sem mocks: hábitos, metas, check-ins, grupos, perfil e Home"]
    L3["Nível 3: Testes de Componentes e Telas Mobile (Jest + RNTL + Storybook)\nTelas, formulários, calendário, AuthContext, cliente HTTP com refresh e durações"]
    L2["Nível 2: Testes de Integração Back-end (Pytest + FastAPI TestClient + Testcontainers)\nRotas REST, autorização, transações PostgreSQL 17 real em contêiner e migrações Alembic"]
    L1["Nível 1: Testes Unitários Puros (Pytest / Jest)\nMotores matemáticos de streaks (day/week/month), estatísticas, calendário, bcrypt, JWT e validadores"]

    L4 --- L3 --- L2 --- L1
```

| Nível | Escopo Verificado | Ferramental Adotado |
| :--- | :--- | :--- |
| **1. Unitário** | Funções matemáticas e utilitárias isoladas de banco e rede: cálculo de progresso e streaks (`day`, `week`, `month`), taxas de cumprimento, séries e calendário mensal, hashing de senhas com `bcrypt`, emissão/decodificação de JWT, validadores Pydantic e formatação de durações ISO 8601. | **Pytest** (`apps/api/tests/goals/unit/`, `apps/api/tests/statistics/unit/`, `apps/api/tests/auth/`) e **Jest** (`apps/mobile/src/__tests__/utils/`) |
| **2. Integração** | Comunicação completa entre rotas FastAPI (`TestClient`), injeção de dependências (`SessionDep`, `get_current_user`), regras de negócio nos `services` e persistência real no **PostgreSQL 17** provisionado automaticamente em contêiner via **Testcontainers**, além da verificação de migrações **Alembic** (`test_migrations.py`). | **Pytest** + **FastAPI TestClient** + **Testcontainers (`postgres:17`)** |
| **3. Componente / Interface** | Renderização, estados visuais, interações de toque, armazenamento de tokens (`expo-secure-store` / `localStorage`), renovação compartilhada do token no cliente `fetch` e fluxos em etapas (como o check-in guiado por categorias) no React Native, além da documentação visual isolada no **Storybook**. | **Jest (`jest-expo`)** + **React Native Testing Library** + **Storybook React Native** |
| **4. Sistema (E2E)** | Fluxos completos pela interface da PWA (export web do Expo) conversando com a API real e um PostgreSQL 17, sem mocks: cada teste cria a própria conta e executa o fluxo como um usuário, em viewport de celular (`Pixel 7`, `pt-BR`, `America/Sao_Paulo`). Na API, fluxos de ponta a ponta encadeiam as rotas (marcador `e2e` do Pytest). | **Playwright (`@playwright/test`)** (`apps/mobile/e2e/`) e **Pytest** (`apps/api/tests/e2e/`) |

!!! note "Testes E2E (revisão v4.1)"
    Versões anteriores deste documento registravam que o projeto não adotaria testes E2E automatizados. Com a entrega oficial em **Expo Web (PWA)** (ADR-011), a equipe passou a usar o **Playwright** no navegador, o que evita a instabilidade (*flakiness*) de emuladores móveis que motivou a decisão original. O *workflow* `e2e.yaml` do GitHub Actions sobe a API e um PostgreSQL 17 e roda os testes a cada *push* ou *Pull Request* que altere `apps/mobile/` ou `apps/api/`.

    A homologação manual exploratória continua valendo para critérios de usabilidade, como o registro de check-in em até dois toques (`C3-RNF-04`).

---

## 2. Mapeamento das Suítes de Teste no Repositório

### 2.1. Suítes Back-end (`apps/api/tests/`)

| Caminho do Arquivo de Teste | Domínio / Funcionalidade Coberta | Tipo |
| :--- | :--- | :---: |
| `tests/test_migrations.py` | Validação de `upgrade` e `downgrade` das migrações **Alembic** no PostgreSQL 17. | Integração |
| `tests/auth/test_security.py` | Hash e verificação de senhas com `bcrypt` e limite de 72 bytes (`C1-RNF-01`). | Unitário |
| `tests/auth/test_tokens.py` | Geração, expiração e validação de `access_token` e `refresh_token` (`PyJWT`). | Unitário |
| `tests/auth/test_schemas.py` | Normalização de e-mail/*username* e rejeição de caracteres nulos (`\x00`). | Unitário |
| `tests/auth/test_signup.py` | Cadastro de usuário (`POST /auth/signup`), duplicidade (`409`) e login imediato (`US-01`). | Integração |
| `tests/auth/test_login.py` | Login por *username* ou e-mail (`POST /auth/login`) e recusa de credenciais inválidas (`US-02`). | Integração |
| `tests/auth/test_refresh.py` | Rotação atômica de `current_jti` (`POST /auth/refresh`) e revogação por reuso (`US-02`). | Integração |
| `tests/auth/test_logout.py` | Encerramento idempotente de sessão (`POST /auth/logout`, `US-03`). | Integração |
| `tests/auth/test_session.py` | Consulta do usuário autenticado (`GET /auth/session/me`) e bloqueio sem JWT (`401`). | Integração |
| `tests/auth/test_repository.py` | Consultas de usuário por ID, *username* e e-mail. | Integração |
| `tests/auth/test_user_update_schema.py` | Schema `UserUpdate` (corpo do `PATCH /auth/session/me`), sem banco. | Unitário |
| `tests/auth/test_update_account_service.py`, `test_update_account_route.py` e `tests/session/test_account_update.py` | Edição da conta (nome, *username* e e-mail com senha atual) no serviço e na rota `PATCH /auth/session/me`. | Integração |
| `tests/session/test_password_change.py` | Troca de senha encerrando as outras sessões do usuário. | Integração |
| `tests/auth/test_delete_account.py` | Exclusão de conta (LGPD, `DELETE /auth/session/me`), aplicando a regra de saída em cada grupo. | Integração |
| `tests/habits/test_habits.py` | Criação, listagem, consulta por ID, edição (`PATCH`), encerramento (`finish`) e exclusão (`DELETE`) de hábitos (`US-04` a `US-07`, `US-35`). | Integração |
| `tests/habits/test_habit_update.py` | `PATCH /habits/{id}` no próprio hábito, em hábito de outra pessoa e com dados inválidos. | Integração |
| `tests/habits/test_habit_visibility.py` e `test_habit_visibility_unit.py` | Regras de visibilidade de hábitos (pública, privada e de grupo). | Integração / Unitário |
| `tests/habits/test_habit_list_with_groups.py` e `test_habits_openapi.py` | Lista pessoal com hábitos de grupo, rotas pessoais em hábito de grupo e descrição no Swagger (`GRP-10`). | Integração |
| `tests/goals/unit/test_streak.py` | Motor de períodos (`day`, `week`, `month`), `ProgressStatus`, `current_streak`, `best_streak` e `consistent_days` (`US-11`, `US-12`, `US-14`). | Unitário |
| `tests/goals/unit/test_streak_statistics.py` | Funções `completion_dates` e `period_results` para janelas estatísticas. | Unitário |
| `tests/goals/test_goal_create.py` | Criação de hábitos com metas diária, semanal e mensal e regras `ck_goals_period_rules` (`US-08`). | Integração |
| `tests/goals/test_goal_update.py` | Troca de meta (`PUT /goals/habits/{id}/goal`), idempotência e reinício de `starts_on` (`D-12`). | Integração |
| `tests/goals/test_goal_progress.py` | Consulta de acompanhamento (`GET /goals/habits/{id}/progress`, `US-15`). | Integração |
| `tests/goals/test_goal_list_and_check_in.py` | Retorno de `HabitWithProgress` em `GET /habits` e de `progress` em `POST /check-ins`. | Integração |
| `tests/goals/test_goal_list_group_habits.py` e `test_goal_progress_group_habits.py` | Progresso e listagem de metas em hábitos de grupo. | Integração |
| `tests/checkins/test_check_in_create.py` | Criação de check-in multi-hábito, duração ISO 8601, edição e exclusão (`US-09`, `US-10`, `US-34`, `US-36`). | Integração |
| `tests/checkins/test_check_in_options.py` | Rotas `GET /check-ins/categories` e `GET /check-ins/habit-options`. | Integração |
| `tests/checkins/test_check_in_list.py` | Listagem de check-ins agrupados por dias no fuso `America/Sao_Paulo` (`GET /check-ins`). | Integração |
| `tests/checkins/test_check_in_privacy.py` | Controle de visibilidade e recusa de acesso a hábitos/check-ins privados de terceiros (`C1-RNF-03`). | Integração |
| `tests/checkins/test_check_in_group_visibility.py` | Check-ins de hábito de grupo visíveis aos membros do grupo (`GRP-10`). | Integração |
| `tests/statistics/unit/test_calculations.py` | Cálculos de `UserStatistics` (`calendar` vs. `rolling`), `activity_streak`, `at_risk`, séries e calendário mensal (`US-13`, `US-16`, `US-17`). | Unitário |
| `tests/statistics/test_statistics_*.py` e `test_habit_statistics.py` | Integração das 3 rotas de estatísticas, número fixo de queries SQL, calendário, streaks, isolamento de hábitos de grupo e resumo do perfil (`test_profile.py`) (10 arquivos). | Integração |
| `tests/group/unit/test_*.py` | Regras puras de grupos: estado (`active`/`ended`), sucessão de admin, convite, cursor opaco de feed, ranking (`check_ins`/`goals`), data de referência e stats (8 arquivos). | Unitário |
| `tests/group/test_*.py` | Integração completa de grupos: CRUD, membros, convites, hábitos de grupo, feed, ranking, `GRP-12`, concorrência (`SELECT ... FOR UPDATE`), número de queries e adaptação de rotas existentes (19 arquivos). | Integração |
| `tests/storage/unit/test_storage.py` | `FakeStorage` e `S3Storage` (Cloudflare R2), sem Docker e sem rede (`FOTO-2`). | Unitário |
| `tests/photos/unit/test_*.py` | Processamento da imagem com Pillow, serviço de fotos, regra de visibilidade e busca de arquivos órfãos (4 arquivos). | Unitário |
| `tests/photos/test_*.py` | Rotas `PUT`/`DELETE /check-ins/{id}/photo`, foto nas respostas e no feed, consultas do repositório, número de queries, fluxo completo da foto e limpeza de órfãos (6 arquivos). | Integração |
| `tests/unit/test_rate_limit.py` e `tests/rate_limit/test_rate_limit_*.py` | *Rate limit* por rota e por conta no login, com `429` e `Retry-After`, em memória e com Redis real em contêiner (`SEC-2a`, ADR-013). | Unitário / Integração |
| `tests/unit/test_deploy_config.py` | Configuração de implantação: origens de CORS e URL direta do banco para migrações. | Unitário |

*(Total no Back-end em 30/11/2026 (v4.1): **665 funções de teste** em **88 arquivos**, sem contar os 3 arquivos E2E da seção 2.3. Na Sprint 5 eram 452 funções em 64 arquivos.)*

---

### 2.2. Suítes Front-end (`apps/mobile/src/__tests__/`)

| Caminho do Arquivo de Teste | Domínio / Funcionalidade Coberta | Tipo |
| :--- | :--- | :---: |
| `src/__tests__/contexts/auth-context.test.tsx` | Ciclo de vida de autenticação, hidratação de sessão, login, signup e logout no `AuthContext`. | Componente / Contexto |
| `src/__tests__/services/api.test.ts` | Cliente HTTP com `fetch`, injeção de `Bearer token` e renovação única compartilhada (`refreshPromise`) em caso de `HTTP 401`. | Integração de Serviço |
| `src/__tests__/services/token-storage.test.ts` | Persistência e limpeza segura de tokens (`expo-secure-store` e web). | Unitário |
| `src/__tests__/services/habits-check-ins-api.test.ts` e `statistics-api.test.ts` | Chamadas aos serviços de hábitos, metas, check-ins e estatísticas. | Unitário / Serviço |
| `src/__tests__/services/api-errors.test.ts` | Extração e formatação amigável de mensagens de erro da API. | Unitário |
| `src/__tests__/services/account-api.test.ts` | Edição da conta, troca de senha e exclusão de conta, com tratamento de `400` e `409`. | Unitário / Serviço |
| `src/__tests__/services/groups-api.test.ts` e `check-in-keys.test.ts` | Normalização do código de convite, chaves SWR de grupos e revalidação das telas afetadas por um check-in. | Unitário / Serviço |
| `src/__tests__/services/check-in-photo-api.test.ts` | Envio da foto do check-in por `FormData` (arquivo do Expo no celular, `Blob` na web) e erro `413`. | Unitário / Serviço |
| `src/__tests__/utils/duration.test.ts`, `check-in-progress.test.ts` e `habit-history.test.ts` | Formatação de durações ISO 8601, resumo pós-check-in e montagem de histórico por hábito. | Unitário |
| `src/__tests__/utils/date.test.ts`, `check-in-title.test.ts` e `check-in-photo.test.ts` | Datas relativas e navegação por mês, numeração automática do título do check-in e escolha da foto (câmera, galeria ou navegador). | Unitário |
| `src/__tests__/utils/group-feed.test.ts`, `group-period.test.ts` e `group-ranking.test.ts` | Montagem do feed, do progresso dos membros no período e do pódio do ranking do grupo. | Unitário |
| `src/__tests__/utils/account-form.test.ts`, `password-form.test.ts` e `delete-account-form.test.ts` | Validação e montagem dos formulários de conta, troca de senha e exclusão de conta. | Unitário |
| `src/__tests__/config/goal-labels.test.ts` e `page-titles.test.ts` | Descrição textual das metas e títulos das páginas na web. | Unitário |
| `src/__tests__/hooks/useUserStatistics.test.tsx` | Hook SWR de estatísticas do usuário na Home. | Hook |
| `src/__tests__/app/check-in.test.tsx` e `create-check-in.test.tsx` | Fluxo completo de check-in em etapas (seleção de categoria, seleção de hábitos, formulário e envio). | Componente / Fluxo |
| `src/__tests__/app/habit-*.test.tsx` e `habits-list.test.tsx` | Telas de criação, detalhe, edição de meta e listagem de hábitos com progresso (`US-04`–`US-08`, `US-15`). | Componente / Tela |
| `src/__tests__/app/user.test.tsx` | Tela de perfil do usuário com SWR, exibição de dados e logout (`US-27`). | Componente / Tela |
| `src/__tests__/app/groups.test.tsx` | Lista de grupos ativos e encerrados, estado vazio e navegação para o grupo. | Componente / Tela |
| `src/__tests__/app/check-in-detail.test.tsx` e `app.test.tsx` | Foto no detalhe do check-in e renderização da tela inicial. | Componente / Tela |
| `src/__tests__/components/calendar.test.tsx`, `goal-progress.test.tsx`, `habit-card.test.tsx`, `statistics-panel.test.tsx`, `statistics.test.tsx`, `button.test.tsx` | Componentes visuais de calendário, progresso de meta, cartões de hábito e painel estatístico da Home. | Componente |
| `src/__tests__/components/habit-calendar-section.test.tsx`, `habit-stats-section.test.tsx` e `quick-check-in.test.tsx` | Calendário e estatísticas do detalhe do hábito (janelas de 7, 30 e 90 dias) e check-in rápido. | Componente |
| `src/__tests__/components/check-in-photo.test.tsx` e `check-in-thumbnails.test.tsx` | Foto e miniaturas do check-in nas listas e no feed do grupo, com renovação de URL expirada. | Componente |
| `src/__tests__/components/group-highlights.test.tsx`, `ranking-podium.test.tsx` e `members-circle-geometry.test.ts` | Destaques do grupo, pódio do ranking com empates e geometria do círculo de membros. | Componente / Unitário |
| `src/__tests__/components/edit-account-sheet.test.tsx`, `change-password-sheet.test.tsx` e `delete-account-sheet.test.tsx` | Modais de edição da conta, troca de senha e exclusão de conta. | Componente |
| `src/__tests__/components/ui-hero.test.tsx` | Layout com cabeçalho escuro (`HeroLayout`, `HeroTopBar`) das telas redesenhadas. | Componente |

*(Total no Front-end em 30/11/2026 (v4.1): **378 casos de teste** (`it`/`test`, contando cada `it.each` uma vez) em **53 arquivos**. Na Sprint 5 eram 152 casos em 25 arquivos.)*

---

### 2.3. Suítes E2E

| Caminho do Arquivo de Teste | Domínio / Funcionalidade Coberta | Tipo |
| :--- | :--- | :---: |
| `apps/mobile/e2e/habits.spec.ts` e `goals.spec.ts` | Criação de hábitos com metas diária e semanal, validação de campos obrigatórios, progresso das metas com check-ins e troca de meta com reinício da sequência. | Sistema (E2E) |
| `apps/mobile/e2e/check-ins.spec.ts` | Check-in completo pela aba Check-in, check-in em hábitos de categorias diferentes, validações e check-in rápido pelo painel. | Sistema (E2E) |
| `apps/mobile/e2e/dashboard.spec.ts` | Painel da Home: conta nova, progresso do dia, gráfico, anéis da semana e filtros de período. | Sistema (E2E) |
| `apps/mobile/e2e/groups.spec.ts` | Criação de grupo, entrada por código de convite, gestão de integrantes pelo admin, check-in refletido no progresso e no ranking e saída do grupo. | Sistema (E2E) |
| `apps/mobile/e2e/profile.spec.ts` | Aba Usuário: dados e resumo de progresso, edição de nome, *username* e e-mail, troca de senha e logout. | Sistema (E2E) |
| `apps/api/tests/e2e/test_fluxo_principal.py` e `test_fluxo_grupo.py` | Fluxo principal (cadastro, hábito, check-in e envio de foto) e fluxo de dois usuários competindo no mesmo grupo, encadeando as rotas da API. | Sistema (E2E) |
| `apps/api/tests/e2e/test_fluxo_seguranca.py` | Fluxos de segurança: o que a API não pode deixar passar entre contas diferentes. | Sistema (E2E) |

*(Total E2E em 30/11/2026: **28 testes Playwright** em 6 arquivos e **7 funções de teste** da API em 3 arquivos.)*

---

## 3. Roteiro de Casos de Teste Consolidado (Quadro 20)

| ID Teste | Nome do Teste | Objetivo | Nível / Tipo | Resultado Esperado (Critério de Aceite) | Status |
| :---: | :--- | :--- | :---: | :--- | :---: |
| **CT-01** | Validação de cadastro duplicado (`US-01`) | Impedir e-mails ou *usernames* já existentes na base. | Integração / Funcional | Retornar `HTTP 409 Conflict` com mensagem explicativa em português. | **Passou** (`test_signup.py`) |
| **CT-02** | Rotação de *Refresh Token* e detecção de reuso (`US-02`) | Garantir que o reuso de um *refresh token* já rotacionado revogue a sessão. | Integração / Segurança | Primeiro `/auth/refresh` retorna `200` com novo par; reuso do token anterior retorna `401` e invalida a sessão em `auth_sessions`. | **Passou** (`test_refresh.py`) |
| **CT-03** | Múltiplos check-ins no mesmo dia (`US-09`, `D-02`) | Garantir que vários check-ins no mesmo dia sejam gravados no histórico, mas contem `1` dia cumprido no período da meta. | Unitário & Integração | Primeiro check-in do dia incrementa `done`; segundo check-in do mesmo dia é salvo no histórico com seu timestamp, mantendo `done` e `current_streak` consistentes. | **Passou** (`test_streak.py`, `test_goal_list_and_check_in.py`) |
| **CT-04** | Cálculo de quebra e manutenção do Streak (`US-11`, `US-14`) | Verificar que período aberto incompleto não zera a sequência anterior, mas período fechado sem atingir `target_count` zera o `current_streak` preservando `best_streak`. | Unitário / Funcional | `current_streak` reflete exatamente os períodos consecutivos cumpridos e `best_streak` preserva o recorde histórico. | **Passou** (`test_streak.py`) |
| **CT-05** | Isolamento e privacidade de hábitos e check-ins (`C1-RNF-03`) | Impedir visualização de hábitos privados de terceiros e bloquear edição/exclusão por não-autor. | Integração / Segurança | Retornar `HTTP 404` para recursos privados de outro usuário e `HTTP 403` para tentativa de mutação em hábito público alheio. | **Passou** (`test_habits.py`, `test_check_in_privacy.py`) |
| **CT-06** | Calendário mensal e estatísticas (`US-16`, `US-17`) | Verificar a classificação de cada dia do mês (`completed`, `partial`, `none`, `outside`) e o cálculo da série temporal nos modos `calendar` e `rolling`. | Unitário / Funcional | Estados do calendário e taxas de cumprimento (`CompletionRate`) calculados sem distorção por períodos abertos. | **Passou** (`test_calculations.py`, `test_statistics_calendar.py`, `calendar.test.tsx`) |
| **CT-07** | Fluxo de check-in em etapas no Mobile (`US-09`, `C3-RNF-04`) | Validar seleção de categorias, paginação de hábitos ("ver mais") e submissão do check-in no React Native. | Componente / Funcional | Categorias e hábitos são listados, selecionados e enviados via `POST /check-ins` com feedback visual. | **Passou** (`check-in.test.tsx`) |
| **CT-08** | Permissões, concorrência e sucessão em grupos (`US-18`–`US-24`) | Bloquear ações administrativas por membro comum (`403`), ocultar grupo para não membros (`404`) e serializar saídas/vagas concorrentes (`SELECT ... FOR UPDATE`). | Integração / Segurança | Retornar `HTTP 403` para membro sem `role = 'admin'`, `HTTP 404` para não membro, e preservar invariantes sob concorrência. | **Passou** (`test_groups_members.py`, `test_groups_concurrency.py`) |
| **CT-09** | Fluxo inicial de ponta a ponta (`US-01`, `US-04`, `US-09`) | Verificar cadastro, criação de hábito com meta e primeiro check-in retornando progresso atualizado. | Homologação Manual / Aceitação | Usuário conclui o fluxo e visualiza `done = 1`, `status = completed` (para meta diária) e `current_streak = 1`. | **Passou** |
| **CT-10** | Usabilidade do check-in em até dois toques (`C3-RNF-04`) | Verificar o requisito não funcional de agilidade no registro de check-in. | Homologação Manual / Usabilidade | Acesso direto ao fluxo de check-in a partir da navegação principal com retorno imediato do progresso na mesma requisição. | **Passou** |
