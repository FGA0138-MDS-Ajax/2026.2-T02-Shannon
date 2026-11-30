# Visão de Uso e Visão de Organização Lógica

Esta seção apresenta o comportamento externo do sistema **HABBIT** sob a perspectiva dos atores (**Visão de Uso**) e a decomposição interna em subsistemas, pacotes e camadas (**Visão de Organização Lógica**), atualizada na **Versão 4.1**. A ordem das mensagens entre essas peças em tempo de execução está na [Visão de Processo](visao-processo.md).

---

## 1. Visão de Uso

### 1.1. Casos de Uso do Visitante e do Usuário Autenticado

O **Visitante** (ainda não autenticado) pode criar uma conta (*Register Account*), ação que já inclui a autenticação automática (*Login*), ou autenticar-se caso já possua conta. Uma vez autenticado, o **Usuário** pode encerrar sua sessão (*Logout*), gerenciar seus hábitos e metas (*Manage Habits*: criar, editar, definir meta diária/semanal/mensal, encerrar e excluir), visualizar hábitos com progresso (*View Habits*), registrar check-ins vinculados a múltiplos hábitos (*Check-In*), editar (*Edit Check-In*) e excluir (*Delete Check-In*) seus registros, anexar uma foto ao check-in do dia (*Attach Photo*), consultar estatísticas consolidadas (*View Habits Statistics*) e o calendário mensal (*View Check-Ins Calendar*), editar sua conta e trocar a senha (*Manage Account*) e criar grupos (*Create Group*).

!!! warning "Caso de uso replanejado"
    O caso de uso *Manage Notifications* (lembretes, `C6-RF-14`) aparece na Figura 02, mas foi **replanejado para depois da Sprint 6** e não está implementado.

![Figura 02 – Diagrama de casos de uso do visitante e do usuário](../assets/images/casos-de-uso-usuario.png)
*Figura 02 – Diagrama de casos de uso do visitante e do usuário. Fonte: elaborado pelos autores (2026).*

---

### 1.2. Casos de Uso dos Grupos Compartilhados

Nos grupos de hábito, atuam dois perfis cumulativos:

- **Membro do Grupo (*Group Member*, `role = 'member'`):** Registra check-ins nos hábitos compartilhados (*Check-In*), acompanha o feed do grupo, o progresso individual dos integrantes (`GRP-12`), as estatísticas coletivas e o ranking configurável (`check_ins` ou `goals`) e pode sair do grupo (*Leave Group*).
- **Administrador do Grupo (*Group Admin*, `role = 'admin'`):** Especialização do Membro que herda todas as suas permissões e acrescenta a edição de dados, término e critério do grupo (*Manage Group Details*), gestão de hábitos do grupo, compartilhamento/renovação do código de convite de 8 caracteres, adição de membros por *username* e remoção/promoção de participantes (*Manage Members*).

![Figura 03 – Diagrama de casos de uso do grupo](../assets/images/casos-de-uso-grupo.png)
*Figura 03 – Diagrama de casos de uso do grupo. Fonte: elaborado pelos autores (2026).*

---

### 1.3. Fluxo de Criação de Hábito e Definição de Meta

A criação de um hábito é uma operação transacional que cria simultaneamente a entidade `Habit` e sua respectiva meta `Goal` (`POST /habits`). Na **Versão 3.0**, o fluxo suporta três períodos de meta (`day`, `week` e `month`):

```mermaid
flowchart TD
    Start(["Início: Criar Hábito"])
    Dados["Informar dados do hábito:\n• Nome* (obrigatório, máx. 100 chars)\n• Categoria* (obrigatória, 1 das 16 categorias)\n• Descrição (opcional, máx. 500 chars)\n• Visibilidade (is_public, padrão false)\n• Data alvo de término (target_end_date >= hoje)"]
    SelGoal["Selecionar Período da Meta (GoalPeriod)*"]
    DecGoal{"Qual período\nde meta?"}

    DayGoal["Meta Diária (period = 'day')\n• target_count = 1 (automático)\n• period_end_weekday = null"]
    WeekGoal["Meta Semanal (period = 'week')\n• target_count: 1 a 7 dias/semana*\n• period_end_weekday: 1 (Seg) a 7 (Dom)*"]
    MonthGoal["Meta Mensal (period = 'month')\n• target_count: 1 a 28 dias/mês*\n• period_end_weekday = null"]

    Persist["Persistir Habit + Goal (starts_on = hoje)\nem transação única no PostgreSQL"]
    EndNode(["Hábito Ativo Criado (HTTP 201)"])

    Start --> Dados --> SelGoal --> DecGoal
    DecGoal -->|"Diária"| DayGoal --> Persist
    DecGoal -->|"Semanal"| WeekGoal --> Persist
    DecGoal -->|"Mensal"| MonthGoal --> Persist
    Persist --> EndNode
```

![Figura 04 – Diagrama de atividades da criação de hábito](../assets/images/diagrama-atividades-habito.png)
*Figura 04 – Diagrama de atividades original da criação de hábito (v2.0, mantido como registro histórico; o diagrama acima reflete o fluxo atual). Fonte: elaborado pelos autores (2026).*

---

## 2. Visão de Organização Lógica

O sistema **HABBIT** está organizado logicamente em três subsistemas principais — **`MobileClient` (Front-end)**, **`WebServer` (Back-end)** e **`Database` (Persistência)** — com fluxo de dependência estritamente unidirecional de fora para dentro. Dois serviços externos complementam o `WebServer`: o **Cloudflare R2** (fotos) e o **Upstash Redis** (contadores de *rate limit*).

```mermaid
flowchart LR
    subgraph MobileClient["Subsistema 1: MobileClient (apps/mobile)"]
        direction TB
        AppRoutes["app/ (Expo Router)\n• welcome, (auth): login, signup\n• (app)/(tabs): index, habits,\n  check-in, groups, user\n• (app): habits/*, check-ins/*, groups/*"]
        Comp["components/\n• ui/ (design system)\n• forms/, groups/, statistics/\n• habit-card, check-in-flow, check-in-photo …"]
        HooksCtx["hooks/ & contexts/ & config/ & utils/\n• AuthContext, useSession, useProfile\n• useCheckInFlow, useGroupFeed\n• SWRConfig (swr.tsx), theme.ts"]
        Services["services/ (Service Integration)\n• api.ts (fetch + refresh compartilhado)\n• habits-, goals-, check-ins-, groups-,\n  statistics-, account-api.ts\n• token-storage.ts / .web.ts"]

        AppRoutes --> Comp
        AppRoutes --> HooksCtx
        Comp --> HooksCtx
        HooksCtx --> Services
    end

    subgraph WebServer["Subsistema 2: WebServer (apps/api — Vercel Serverless gru1)"]
        direction TB
        Edge["Vercel Edge Proxy\n(HTTPS / TLS • Sem NGINX)"]
        RL["app/rate_limit.py\n(slowapi)"]
        AuthM["app/auth/ & app/auth/session/\n(Auth, Session & Account)"]
        HabitM["app/habits/\n(Habit Module)"]
        GoalM["app/goals/\n(Goal & Streak Module)"]
        CheckInM["app/checkins/\n(Check-In Module)"]
        PhotoM["app/photos/ & app/storage/\n(Photos & Storage)"]
        StatM["app/statistics/\n(Statistics & Calendar Module)"]
        GroupM["app/group/\n(Group Module)"]

        Edge --> RL
        RL --> AuthM
        RL --> PhotoM
        RL --> GroupM
        Edge --> HabitM
        Edge --> GoalM
        Edge --> CheckInM
        Edge --> StatM
    end

    subgraph Database["Subsistema 3: Database (Neon)"]
        PG[("PostgreSQL 17\n+ Alembic Migrations")]
    end

    R2[("Cloudflare R2")]
    Redis[("Upstash Redis")]

    Services -->|"HTTPS (REST JSON)"| Edge
    AuthM -->|"TLS (SQLModel / psycopg3)"| PG
    HabitM -->|"TLS"| PG
    GoalM -->|"TLS"| PG
    CheckInM -->|"TLS"| PG
    PhotoM -->|"TLS"| PG
    PhotoM -->|"S3 API (boto3)"| R2
    StatM -->|"TLS"| PG
    GroupM -->|"TLS"| PG
    RL -->|"rediss://"| Redis
```

![Figura 05 – Diagrama de Pacotes do Sistema](../assets/images/diagrama-pacotes.png)
*Figura 05 – Diagrama de pacotes original do sistema (v2.0, mantido como registro histórico; o diagrama acima reflete a v4.1). Fonte: elaborado pelos autores (2026).*

---

### 2.1. Subsistema `MobileClient` (`apps/mobile/src/`)

Responsável pela interface gráfica, navegação, cache reativo e comunicação segura com a API:

- **`app/` (*UI & Telas via Expo Router*):** Organiza as telas por grupos de rotas:
  - `welcome.tsx`, `(auth)/login.tsx` e `(auth)/signup.tsx`: Boas-vindas e fluxos públicos de entrada e cadastro;
  - `(app)/(tabs)/`: As cinco abas da barra inferior — **Home** (`index.tsx`, painel do dia), **Hábitos** (`habits.tsx`), **Check-in** (`check-in.tsx`, fluxo guiado por categoria e histórico), **Grupos** (`groups.tsx`) e **Usuário** (`user.tsx`, perfil, estatísticas e conta);
  - `(app)/habits/`: Criação (`create.tsx`), detalhe (`[id]/index.tsx`), edição (`[id]/edit.tsx`) e troca de meta (`[id]/goal.tsx`) de hábitos;
  - `(app)/check-ins/`: Criação (`create.tsx`), detalhe e edição (`[id]/…`) de check-ins, incluindo a foto;
  - `(app)/groups/`: Criação (`create.tsx`), entrada por código (`join.tsx`), tela do grupo com feed, ranking e membros (`[id]/index.tsx`), edição (`[id]/edit.tsx`) e hábitos do grupo (`[id]/habits/…`);
  - `+html.tsx`: Documento HTML da PWA (manifesto, ícones e meta tags Apple).
- **`components/` (*Visual Components*):** Componentes visuais testados com Jest e documentados no Storybook. A pasta `ui/` reúne o **design system** base (`screen`, `card`, `section`, `sheet`, `badge`, `avatar`, `progress-bar`, `segmented-tabs`, `stat-tile`, `query-state` …); `forms/` reúne os formulários de hábito, meta, check-in e grupo; `groups/` reúne feed, ranking, pódio, membros e convite; e as demais pastas são componentes de domínio (`habit-card`, `habit-detail`, `check-in-flow`, `check-in-photo`, `goal-picker`, `goal-progress`, `statistics`, `calendar`, `profile` …).
- **`hooks/`:** Lógica de tela reutilizável, separada da apresentação: sessão e perfil (`useSession`, `useProfile`), fluxo e foto do check-in (`useCheckInFlow`, `useCheckInPhoto`), grupos (`useGroupFeed`, `useGroupRanking`, `useGroupPeriod`), estatísticas (`useUserStatistics`) e atualização de dados (`useRefreshOnFocus`, `usePullToRefresh`).
- **`contexts/` e `config/`:** Sessão global (`AuthContext`), configuração global do **SWR** (`swr.tsx`), tokens de design (`theme.ts`) e catálogos de rótulos (`habit-categories.ts`, `goal-labels.ts`, `group-labels.ts`, `page-titles.ts`).
- **`utils/`:** Funções puras sem React (datas no fuso de São Paulo, duração ISO 8601, títulos de check-in, preparo da foto, cálculos de feed, ranking e período de grupo), testadas isoladamente.
- **`services/` (*Service Integration*):** Camada única de rede sobre o **`fetch` nativo** (`api.ts`), que injeta o `Bearer access_token` e, em caso de `HTTP 401`, faz todas as requisições aguardarem **uma única renovação** do *refresh token* (ADR-006). Os arquivos `*-api.ts` expõem as chamadas e as chaves de cache do SWR de cada domínio, e `types/` guarda os contratos TypeScript da API.

---

### 2.2. Subsistema `WebServer` (`apps/api/app/`)

Concentra todas as regras de negócio, segurança, cálculos algorítmicos e persistência:

- **`app/auth/` (`AuthModule`):** Cadastro de contas, hash de senhas com `bcrypt`, emissão de tokens JWT (`PyJWT`), controle de sessões ativas em `auth_sessions`, rotação atômica de JTI com detecção de reuso e dependência `get_current_user`.
- **`app/auth/session/` (`SessionModule`):** Conta do usuário autenticado: consulta do perfil (`GET /auth/session/me`), edição de nome, *username* e e-mail (`PATCH /auth/session/me`) e troca de senha (`PUT /auth/session/me/password`), que encerra todas as sessões da conta e abre uma nova para o aparelho atual, num único commit.
- **`app/rate_limit.py` (*Rate Limit*):** Limites por rota com `slowapi` e limite por conta no login, com contadores no Redis (ADR-013).
- **`app/habits/` (`HabitModule`):** Criação, listagem (integrada ao progresso da meta), consulta com controle de visibilidade (`is_public`), edição parcial (`PATCH`), encerramento (`finish`) e exclusão definitiva (`DELETE`) de hábitos.
- **`app/goals/` (`GoalModule`):** Gestão da meta associada ao hábito (`PUT /goals/habits/{id}/goal`), validação de períodos (`day`, `week`, `month`) e execução do motor de progresso e streaks (`streak.py`).
- **`app/checkins/` (`CheckInModule`):** Registro transacional de check-ins vinculados a múltiplos hábitos (`1..20`), listagem de categorias elegíveis e opções paginadas de hábitos, histórico agrupado por dias no fuso de São Paulo, edição e exclusão.
- **`app/photos/` e `app/storage/` (`PhotoModule`):** Envio, substituição e remoção da foto do check-in do dia (`PUT` e `DELETE /check-ins/{id}/photo`), processamento da imagem com Pillow (cheia e miniatura), URLs assinadas, regras de visibilidade e a rotina manual de limpeza de órfãos (`sweep.py`). O `app/storage/` isola o *object storage* atrás da interface `Storage`, com `S3Storage` (R2) e `FakeStorage` (memória) (ADR-009).
- **`app/statistics/` (`StatisticsModule`):** Consolidação analítica do desempenho do usuário (`GET /user/statistics` nos modos `calendar` e `rolling`, com janela de 1 a 365 dias) e geração do calendário mensal por hábito (`GET /user/statistics/habits/{id}/calendar`).
- **`app/group/` (`GroupModule`):** Grupos de hábitos compartilhados: dados e término do grupo, membros e papéis, convite por código, hábitos do grupo, feed paginado por cursor, ranking e estatísticas coletivas.
- **Arquivos transversais:** `config.py` (variáveis de ambiente validadas com Pydantic Settings), `database.py` (engine e sessão), `validators.py` (validadores de texto compartilhados) e `main.py` (aplicação FastAPI, CORS e registro dos *routers*).

---

### 2.3. Subsistema `Database` (PostgreSQL 17 + Alembic)

Garante a integridade relacional e transacional (ACID) de todas as entidades por meio de chaves estrangeiras com políticas explícitas de `ON DELETE CASCADE`, índices de busca e restrições `CHECK` no próprio SGBD (`ck_habits_status_finished_at` e `ck_goals_period_rules`).
