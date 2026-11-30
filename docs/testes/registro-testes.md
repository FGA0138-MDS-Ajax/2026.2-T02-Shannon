# Registro de Evidencias dos Testes

Este arquivo registra as execucoes e a comprovacao dos testes do HABBIT. Nao substitui os
relatorios das ferramentas: ele organiza a evidencia por suite, data e resultado.

## Convencoes

- **Status PASSOU**: a suite ou o caso teve resultado positivo em execucao registrada ou em
  relatorio historico do projeto.
- **Status NAO EXECUTADO**: o ambiente atual nao possui os arquivos-fonte da suite ou nao foi
  possivel executar o runner.
- **Evidencia**: identificador do comando, log, PR, workflow ou arquivo de teste que comprova
  o resultado.

## Execucao verificavel nesta copia

Data da verificacao: **30/11/2026 (America/Sao_Paulo)**. As suites foram executadas
nos fontes da branch `main`, commit `ca40056004a264fb2c5c3903ccd60cce3d6556b1`.

| Suite | Comando | Resultado | Evidencia |
| :--- | :--- | :--- | :--- |
| Back-end Pytest | `cd apps/api && uv run pytest -q` | **PASSOU** — 829 passaram, 2 ignorados, 11 avisos; 291,20 s | Execucao local em `main` (`ca400560`); status de saida 0 |
| Mobile Jest / RNTL | `cd apps/mobile && npm test -- --runInBand` | **PASSOU** — 53 suites, 449 testes; 0 snapshots; 20,237 s | Execucao local em `main` (`ca400560`); status de saida 0 |
| Mobile E2E Playwright | `cd apps/mobile && npm run test:e2e -- --reporter=line` | **PASSOU** — 29 testes em 1,1 min | Execucao local em `main` (`ca400560`); status de saida 0; PostgreSQL 17 e Chromium instalados no ambiente |
| Documentacao MkDocs | `uv run --with mkdocs-material --with mkdocs-minify-plugin mkdocs build --strict --quiet` | **PASSOU** | Build estrito concluido em 30/11/2026 com status de saida 0; dependencias usadas temporariamente, sem alterar manifestos |

!!! note "Avisos dos runners"
    Pytest emitiu 11 avisos de deprecacao. Jest concluiu com sucesso, mas avisou que o
    processo demorou mais de um segundo para encerrar, possivelmente por operacoes
    assincronas abertas nos testes. Esses avisos nao alteraram o status de saida das suites.

### Tentativas iniciais e resolucao

| Comando / etapa | Resultado | Resolucao ou observacao |
| :--- | :--- | :--- |
| `cd apps/api && .venv/bin/python -m pytest --collect-only -q` | **NAO COLETOU** — exit code 5 | Executado antes da troca para `main`, na branch de documentacao onde os fontes de `apps/` nao estavam versionados. A suite completa foi depois executada em `main` |
| `cd apps/api && .venv/bin/python -m pip install -q -e .` | **FALHOU** — o ambiente nao tinha `pip` | Usado `uv sync --group dev`; em seguida Pytest passou |
| `cd apps/mobile && npm run test:e2e -- --reporter=line` (primeira tentativa) | **FALHOU** — PostgreSQL recusou conexao em `localhost:5432` | Iniciado PostgreSQL 17 com `docker compose up -d postgresql` |
| E2E apos iniciar PostgreSQL | **FALHOU** — 29 testes sem iniciar: Chromium ausente | Instalado o browser exigido com `cd apps/mobile && npx playwright install chromium`; a repeticao passou com 29/29 |
| `mkdocs build --strict --quiet` (primeira tentativa) | **NAO EXECUTADO** — executavel ausente | Repetido com `uv run --with mkdocs-material --with mkdocs-minify-plugin`; build estrito passou |

## Evidencias historicas consolidadas

### Back-end com Pytest

| Evidencia historica | Quantidade registrada | Resultado | Fonte |
| :--- | ---: | :---: | :--- |
| Sprint 1, autenticacao | 85 testes (posteriormente 104 em `auth/`) | **PASSOU** | [Sprint 1](../acompanhamento/sprints/sprint-01.md) |
| Sprint 3, metas e streaks | 111 funcoes | **PASSOU** | [Sprint 3](../acompanhamento/sprints/sprint-03.md) |
| Sprint 4, estatisticas e Alembic | 196 funcoes; 233 casos coletados | **PASSOU** | [Sprint 4](../acompanhamento/sprints/sprint-04.md) |
| Sprint 6 / entrega final | 665 funcoes | **PASSOU** | [Estrategia](estrategia-testes.md), [Visao geral das Sprints](../acompanhamento/index.md) |
| E2E da API | 7 funcoes | **PASSOU** | [Estrategia](estrategia-testes.md), [Sprint 6](../acompanhamento/sprints/sprint-06.md) |

### Front-end com Jest e React Native Testing Library

| Evidencia historica | Quantidade registrada | Resultado | Fonte |
| :--- | ---: | :---: | :--- |
| Sprint 2, autenticacao mobile | Suite inicial de 3 arquivos | **PASSOU** | [Sprint 2](../acompanhamento/sprints/sprint-02.md) |
| Sprint 5 | 152 casos em 25 arquivos | **PASSOU** | [Estrategia](estrategia-testes.md) |
| Sprint 6 / entrega final | 378 casos em 53 arquivos | **PASSOU** | [Estrategia](estrategia-testes.md), [Visao geral das Sprints](../acompanhamento/index.md) |

### Sistema com Playwright

| Evidencia historica | Quantidade registrada | Resultado | Fonte |
| :--- | ---: | :---: | :--- |
| PWA real contra API e PostgreSQL 17 | 28 testes em 6 arquivos | **PASSOU** | [Estrategia](estrategia-testes.md), [Sprint 6](../acompanhamento/sprints/sprint-06.md) |

## Casos de aceite consolidados

| ID | Caso | Resultado historico | Evidencia da suite |
| :---: | :--- | :---: | :--- |
| CT-01 | Cadastro duplicado: rejeitar e-mail ou username existente com `409` | **PASSOU** | `tests/auth/test_signup.py` |
| CT-02 | Rotacao de refresh token e detecao de reuso | **PASSOU** | `tests/auth/test_refresh.py` |
| CT-03 | Multiplos check-ins no mesmo dia sem inflar streak ou progresso | **PASSOU** | `test_streak.py`, `test_goal_list_and_check_in.py` |
| CT-04 | Quebra e manutencao de streak em periodos fechados e abertos | **PASSOU** | `test_streak.py` |
| CT-05 | Isolamento de habitos e check-ins privados | **PASSOU** | `test_habits.py`, `test_check_in_privacy.py` |
| CT-06 | Calendario mensal e estatisticas em modos calendar e rolling | **PASSOU** | `test_calculations.py`, `test_statistics_calendar.py`, `calendar.test.tsx` |
| CT-07 | Fluxo de check-in em etapas no Mobile | **PASSOU** | `check-in.test.tsx` |
| CT-08 | Permissoes, concorrencia e sucessao em grupos | **PASSOU** | `test_groups_members.py`, `test_groups_concurrency.py` |
| CT-09 | Fluxo completo de cadastro, habito, meta e check-in | **PASSOU** | Homologacao manual registrada |
| CT-10 | Check-in em ate dois toques | **PASSOU** | Homologacao manual registrada |

Os casos completos e os criterios de aceite estao registrados em
[Estrategia e Roteiro de Testes](estrategia-testes.md).

## Suites por dominio

### API

| Dominio | Arquivos historicos | Resultado |
| :--- | :--- | :---: |
| Autenticacao, sessao e conta | `tests/auth/*`, `tests/session/*` | **PASSOU** |
| Habitos e visibilidade | `tests/habits/*` | **PASSOU** |
| Metas e streaks | `tests/goals/*` | **PASSOU** |
| Check-ins | `tests/checkins/*` | **PASSOU** |
| Estatisticas | `tests/statistics/*` | **PASSOU** |
| Grupos | `tests/group/*` | **PASSOU** |
| Fotos e armazenamento | `tests/photos/*`, `tests/storage/*` | **PASSOU** |
| Rate limit e configuracao | `tests/rate_limit/*`, `tests/unit/test_rate_limit.py`, `tests/unit/test_deploy_config.py` | **PASSOU** |
| Migracoes | `tests/test_migrations.py` | **PASSOU** |
| E2E da API | `tests/e2e/*` | **PASSOU** |

### Mobile

| Dominio | Arquivos historicos | Resultado |
| :--- | :--- | :---: |
| Contexto de autenticacao e cliente API | `auth-context.test.tsx`, `api.test.ts`, `token-storage.test.ts` | **PASSOU** |
| Habitos, metas e check-ins | `habit-*.test.tsx`, `check-in.test.tsx`, `create-check-in.test.tsx` | **PASSOU** |
| Estatisticas e calendario | `useUserStatistics.test.tsx`, `calendar.test.tsx`, `statistics*.test.tsx` | **PASSOU** |
| Perfil e conta | `user.test.tsx`, `edit-account-sheet.test.tsx`, `change-password-sheet.test.tsx`, `delete-account-sheet.test.tsx` | **PASSOU** |
| Grupos | `groups.test.tsx`, `group-*.test.ts`, `ranking-podium.test.tsx` | **PASSOU** |
| Fotos | `check-in-photo.test.tsx`, `check-in-thumbnails.test.tsx`, `check-in-photo-api.test.ts` | **PASSOU** |
| E2E Playwright | `e2e/habits.spec.ts`, `goals.spec.ts`, `check-ins.spec.ts`, `dashboard.spec.ts`, `groups.spec.ts`, `profile.spec.ts` | **PASSOU** |

## Como atualizar este registro

Cada nova execucao deve incluir:

1. Data e ambiente.
2. Comando completo usado.
3. Quantidade de testes coletados e executados.
4. Quantidade de sucessos, falhas, erros e testes pulados.
5. Saida resumida da ferramenta ou caminho do log anexado.
6. Status da verificacao no arquivo de origem ou em relatorio vinculavel.

Exemplo de registro recomendado:

```text
Data: DD/MM/AAAA HH:MM (fuso)
Ambiente: local / CI / staging
Comando: pytest -q
Coletados: N
Resultado: N passaram, 0 falharam
Evidencia: .github workflow <ID>, PR #NN ou logs/
```
