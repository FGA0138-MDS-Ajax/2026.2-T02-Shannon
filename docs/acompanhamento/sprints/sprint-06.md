# Sprint 6 — Fotos no Check-in (Cloudflare R2), Perfil, Grupos Mobile, Segurança, E2E e Entrega Final

## 1. Identificação

| Informação | Descrição |
| :--- | :--- |
| **Período** | `18/11/2026` – `30/11/2026` *(encerramento consolidado do projeto)* |
| **Objetivo** | Concluir fotos nos check-ins com Cloudflare R2 (`US-28`, `US-29`), edição de perfil, troca de senha e exclusão de conta LGPD (`US-26`, `US-27`), telas de grupos e estatísticas de hábito no aplicativo, hardening de segurança, testes E2E/sistema e publicação em produção (Vercel + Neon + R2). |
| **Situação da Sprint** | Concluída ✅ *(Release final integrado à `main` em [PR #262](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/262))* |
| **Escopo Replanejado** | **Lembretes (`US-25`)** mantidos fora do escopo do semestre após o acionamento do Gatilho 1 na virada da Sprint 5, priorizando a entrega completa de produção, segurança e qualidade. |
| **Itens Residuais Pós-Entrega** | [Issue #225](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/issues/225) (`[SEC-4]` baixa gravidade), revisão final do [PR #227](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/227) e refatoração estrutural residual de `app/group/` (`DT-04`). |

---

## 2. Entregas Realizadas

### 2.1. Back-end — Fotos (R2), Perfil e Exclusão de Conta (`FOTO-1`–`7`, `PERF-1`–`3`, `QA-1`)

- **Armazenamento e processamento de imagens (`#149`–`#155`):** bucket **Cloudflare R2** via API S3 (`boto3`), abstração `Storage` (`FakeStorage` / `S3Storage`), processamento seguro com **Pillow** (versão cheia + miniatura, limite de `4 MB`), modelo `CheckInPhoto` + migração Alembic, endpoints `PUT`/`DELETE /check-ins/{id}/photo`, inclusão das fotos nas respostas de check-in/histórico/feed e limpeza de objetos órfãos.
- **Perfil, senha e conta (`#156`–`#158`, [PR #191](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/191)):** `PATCH /auth/session/me`, `PUT /auth/session/me/password` (encerrando outras sessões) e `GET /user/profile`.
- **Exclusão de conta LGPD ([PR #254](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/254)):** `DELETE /auth/session/me` aplicando a regra de saída/sucessão em cada grupo antes da remoção.
- **Correção de bug da Sprint 5 (`L1`):** [PR #245](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/245) corrigiu o status de progresso em hábitos ativos de grupo que vinha incorretamente como `"ended"`.
- **Qualidade de Back-end (`#159` / [PR #185](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/185)):** testes de integração, segurança das fotos, limite fixo de queries e guia de passagem para o Front-end.

### 2.2. Front-end — Pendências da Home, Grupos, Fotos, Perfil e Estatísticas

- **Quitação das pendências da Sprint 5:** histórico de 28 dias e check-in rápido nos cards da Home (`#141`) e suíte de testes de estatísticas na Home (`#134` — quitação de `DT-05`).
- **Grupos Mobile (`#174`–`#182`, [PR #190](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/190), [PR #197](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/197)):** camada de dados, criação/entrada por código, abas de sobre/membros/hábitos, feed com roda de participantes, pódio de ranking e hábitos de grupo integrados à Home e ao check-in.
- **Fotos e Perfil (`#210`–`#212`, [PR #219](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/219), [PR #244](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/244), [PR #259](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/259)):** envio/visualização de fotos nos check-ins (com correção para web/Expo Go em [PR #258](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/258)), edição de conta, troca de senha e exclusão de conta (`#257`).
- **Estatísticas e Calendário do Hábito (`#235`–`#237`, [PR #238](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/238), [PR #239](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/239)):** números, gráfico de barras e calendário mensal no detalhe do hábito.
- **Polimento visual e correções Web/PWA:** redesenho das telas de hábitos (`#252` / [PR #260](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/260)), estilos de boas-vindas/autenticação ([PR #249](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/249)), correção de loop no logout ([PR #243](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/243)) e suporte ao `date picker` na web ([PR #247](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/247)).

### 2.3. Qualidade, E2E e Testes de Sistema

- **Testes automatizados Mobile:** perfil e fotos ([PR #246](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/246) / `#212`), estatísticas do hábito ([PR #248](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/248) / `#237`) e cobertura ampla de grupos preparada no [PR #227](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/227) (em revisão final; `#182` encerrada).
- **Testes E2E da API (`#229`–`#231`, [PR #232](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/232), [PR #233](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/233), [PR #242](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/242)):** fluxos principais, grupos, segurança (IDOR, matriz `401`, ciclo de sessão), job dedicado no CI e smoke test contra o deploy.
- **Testes de Sistema Mobile + API ([PR #253](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/253)):** suíte **Playwright** executando a PWA real contra a API e PostgreSQL 17 (6 arquivos em `apps/mobile/e2e/`).

### 2.4. Segurança e Implantação em Produção (`DEPLOY-1`–`6`, `SEC-1`–`3`)

- **Produção (`#199`–`#204`, [PR #205](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/205)–[PR #209](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/209), [PR #251](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/251), [PR #262](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/262)):** API FastAPI e PWA Expo Web publicados na **Vercel**, banco **PostgreSQL 17** no **Neon**, armazenamento no **Cloudflare R2**, script `scripts/deploy.sh` e correções de rewrites dinâmicos da PWA ([PR #220](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/220), [PR #250](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/250)).
- **Segurança (`#221`–`#224`):** hardening de CORS, `/docs` e `JWT_SECRET_KEY` ([PR #228](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/228)), *rate limit* com contador compartilhado em Redis ([PR #241](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/241)) e CSP/cabeçalhos de segurança no PWA ([PR #255](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/255)).

---

## 3. Quadro Consolidado de Entregas da Sprint 6

| Frente | Entrega (Issues Atômicas) | Situação | Evidência Principal |
| :--- | :--- | :---: | :--- |
| **Back-end** | Fotos em Cloudflare R2 (`#149`–`#155` — `FOTO-1` a `FOTO-7`) | Concluída ✅ | [PR #164](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/164), [PR #166](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/166), [PR #191](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/191) |
| **Back-end** | Perfil, troca de senha, QA e exclusão LGPD (`#156`–`#159`) | Concluída ✅ | [PR #185](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/185), [PR #191](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/191), [PR #254](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/254) |
| **Front-end** | Pendências S5 da Home (`#134`, `#141` — sem dupla contagem em M1) | Concluída ✅ | Fechadas em `24/11` (quita `DT-05`) |
| **Front-end** | Grupos Mobile (`#174`–`#182`) | Concluída ✅ | [PR #190](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/190), [PR #197](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/197) *(PR `#227` em revisão final)* |
| **Front-end** | Fotos e Perfil Mobile + Testes (`#210`–`#212`) | Concluída ✅ | [PR #219](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/219), [PR #244](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/244), [PR #246](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/246) |
| **Front-end** | Estatísticas e Calendário do Hábito + Testes (`#235`–`#237`) | Concluída ✅ | [PR #238](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/238), [PR #239](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/239), [PR #248](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/248) |
| **Front-end** | Redesign de hábitos e exclusão de conta (`#252`, `#257`) | Concluída ✅ | [PR #259](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/259), [PR #260](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/260) |
| **Implantação** | Produção Vercel + Neon + R2 + `scripts/deploy.sh` (`#199`–`#204`) | Concluída ✅ | [PR #205](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/205)–[PR #209](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/209), [PR #251](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/251), [PR #262](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/262) |
| **Segurança** | Hardening API, Rate Limit Redis e CSP PWA (`#221`–`#224`) | Concluída ✅ | [PR #228](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/228), [PR #241](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/241), [PR #255](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/255) |
| **Segurança** | Correções de baixa gravidade (`#225` — `SEC-4`) | Residual ⚠️ | Única issue aberta ao encerramento do projeto |
| **QA / E2E** | E2E API + CI + Smoke Test (`#229`–`#231`) e E2E Playwright | Concluída ✅ | [PR #242](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/242), [PR #253](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/253) |

---

## 4. Decisões Técnicas Consolidadas

| Decisão | Justificativa |
| :--- | :--- |
| **Cloudflare R2 via API S3 + abstração `Storage`** (ADR-009) | Permite trocar `S3Storage` por `FakeStorage` nos testes sem dependência de rede e elimina custos de saída (*egress*). |
| **Imagem cheia + miniatura com limite de `4 MB`** | Reduz consumo de banda no feed e histórico preservando qualidade de visualização e protegendo o armazenamento. |
| **Entrega oficial em Expo Web (PWA) na Vercel** (ADR-011) | Viabiliza acesso multiplataforma imediato sem lojas de aplicativos e habilita testes E2E estáveis via **Playwright**. |
| **Neon PostgreSQL 17 + deploy via `scripts/deploy.sh`** (ADR-010, ADR-012) | Mantém segredos fora do GitHub e garante execução controlada de migrações Alembic junto à publicação. |
| **Rate limit com Redis compartilhado + CSP no PWA** | Impede contadores divergentes em ambiente *serverless* e fortalece a superfície web em produção. |
| **Exclusão de conta LGPD respeitando sucessão de grupos** | Garante integridade referencial e continuidade dos grupos compartilhados quando um administrador encerra a conta. |

---

## 5. Apuração das Métricas GQM (Sprint 6 — Fechada)

| Métrica | Meta | Resultado na Sprint 6 | Classificação | Evidência / Base de Cálculo |
| :--- | :---: | :---: | :---: | :--- |
| **M1 — Taxa de Conclusão (TCS)** | $\ge 90\%$ | **97,6%** (`41/42`) | **Atendido ✅** | `41` de `42` sub-issues atômicas da S6 concluídas (`25` BE/Infra/QA + `17` FE/QA, excluindo épicos `#165`, `#198`, `#234` e bug `#256`; única aberta: `#225`). Além disso, quitou `#134` e `#141` da S5. |
| **M2 — Taxa de Reprovação (TRT)** | $\le 20\%$ | **14,6%** (`6/41`) | **Atendido ✅** | `6` ocorrências corretivas auditadas em PRs/QA/deploy: reversão `PR #172`/`#173`, build Vercel (`#213`/`#215`/`#217`), 404 PWA (`#220`/`#250`), loop logout (`#243`), `date picker` web (`#247`) e fotos web (`#256`/`#258`). |
| **M3 — Débito Técnico (DTA)** | $\le 1$ | **1 item** (`DT-04` residual) | **Atendido ✅** | `DT-05` (`#134`) **quitado** em `24/11`; bug `L1` de `DT-04` **corrigido** em [PR #245](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/245). Resta apenas a refatoração estrutural dos arquivos híbridos de `app/group/` (`DT-04`). |

---

## 6. Itens Residuais Pós-Entrega (Transparência)

- **[Issue #225](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/issues/225) (`[SEC-4]`):** melhorias de segurança de baixa gravidade mantidas no backlog pós-release (única issue aberta no repositório).
- **[PR #227](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/227):** suíte adicional de testes mobile de grupos aguardando revisão/merge final (a funcionalidade e os fluxos E2E de grupo já estão validados em `main`).
- **`DT-04` (residual):** separação estrita dos arquivos híbridos de `apps/api/app/group/` em `service.py`/`router.py` (sem impacto funcional, com 100% da suíte de grupos verde).
