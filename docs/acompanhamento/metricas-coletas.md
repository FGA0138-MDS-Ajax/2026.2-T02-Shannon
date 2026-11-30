# Acompanhamento de Métricas (GQM) — Coletas e Evidências

Esta página consolida as **medições reais** do programa **GQM (*Goal-Question-Metric*)** definido em [Seção 4 — Métricas e Medições (GQM)](../visao-produto/metricas-gqm.md), cobrindo **todas as 6 sprints concluídas do projeto** (`07/10/2026` a `30/11/2026`, até o release final [PR #262](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/262) na `main`), com rastreabilidade direta para Issues, Pull Requests, commits e relatórios de QA do repositório.

---

## 1. Critérios Auditáveis de Coleta

Para garantir consistência e transparência sem introduzir sobrecarga operacional na equipe, todas as medições são extraídas diretamente de artefatos públicos do repositório (`Issues`, `Pull Requests`, `GitHub Actions`, histórico Git e documentos de fechamento de sprint):

| Métrica | Meta | Regra Objetiva de Apuração | Fonte Auditável |
| :--- | :---: | :--- | :--- |
| **M1 — Taxa de Conclusão da Sprint (TCS)** | $\ge 90\%$ | Contabiliza apenas as **sub-issues atômicas de entrega** planejadas para a sprint (excluindo épicos/guarda-chuva como `#1`, `#2`, `#20`, `#47`, `#48`, `#78`, `#79`, `#128`, `#165`, `#198` e `#234`, e issues de bug de regressão como `#256`, para evitar dupla contagem). Um item conta como *Done* quando sua implementação foi concluída e integrada no ciclo da sprint (incluindo `#133`, entregue no [PR #142](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/142)). Pendências herdadas de sprint anterior (`#134` e `#141`, quitadas na S6) não são contadas novamente no denominador da sprint seguinte. | Issues e PRs no GitHub (`FGA0138-MDS-Ajax/2026.2-T02-Shannon`) |
| **M2 — Taxa de Reprovação nos Testes (TRT)** | $\le 20\%$ | Percentual das entregas testadas na sprint que apresentaram falha em testes/CI, revisão corretiva, reversão de PR ou defeito registrado na verificação de QA/deploy antes da liberação final. Correções de defeitos já contabilizados em sprint anterior (como `L1` no [PR #245](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/245)) não são contadas duas vezes. | PRs/commits corretivos (`fix`/`revert`), runs do GitHub Actions e relatórios de QA das sprints |
| **M3 — Débito Técnico em Aberto (DTA)** | $\le 1\text{ item}$ | Contagem absoluta de itens estruturais de débito técnico em aberto ao encerramento da sprint: **(a)** soluções provisórias ou atalhos arquiteturais que exigem refatoração; e **(b)** suítes de testes automatizados pendentes. | Relatórios de fechamento de sprint, catálogo de limites conhecidos e issues abertas |

---

## 2. Histórico Consolidado de Coletas (Sprints 1 a 6)

| Sprint | Período | Planejadas (BE + FE) | Concluídas (Done) | M1 — TCS ($\ge 90\%$) | M2 — TRT ($\le 20\%$) | M3 — DTA ($\le 1$) | Classificação |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **[Sprint 1](sprints/sprint-01.md)** | `07/10` – `18/10` | `8` (8 BE) | `8` | **100,0%** | **12,5%** (1/8) | **1** (`DT-01`) | Atendido ✅ |
| **[Sprint 2](sprints/sprint-02.md)** | `19/10` – `24/10` | `13` (8 BE + 5 FE) | `13` | **100,0%** | **15,4%** (2/13) | **2** (`DT-01`, `DT-02`) | Atenção ⚠️ |
| **[Sprint 3](sprints/sprint-03.md)** | `25/10` – `01/11` | `14` (8 BE + 6 FE) | `14` | **100,0%** | **14,3%** (2/14) | **1** (`DT-01`) | Atendido ✅ |
| **[Sprint 4](sprints/sprint-04.md)** | `02/11` – `10/11` | `16` (9 BE + 7 FE) | `15` | **93,8%** | **13,3%** (2/15) | **1** (`DT-03`) | Atendido ✅ |
| **[Sprint 5](sprints/sprint-05.md)** | `10/11` – `17/11` | `16` (12 BE + 4 FE) | `14` | **87,5%** | **14,3%** (2/14) | **2** (`DT-04`, `DT-05`) | Atenção ⚠️ |
| **[Sprint 6](sprints/sprint-06.md)** | `18/11` – `30/11` | `42` (25 BE/Infra + 17 FE) | `41` | **97,6%** | **14,6%** (6/41) | **1** (`DT-04` residual) | Atendido ✅ |
| **Acumulado Final (S1–S6)** | `07/10` – `30/11` | **`109` issues** | **`105` no ciclo** *(108 no total)* | **96,3%** | **14,3%** (15/105) | **1 residual** | **Objetivo Atendido ✅** |

*(Nota de auditoria: considerando a quitação das pendências `#98`, `#134` e `#141` nas sprints subsequentes, `108` das `109` sub-issues atômicas do projeto foram concluídas até o release final de `30/11/2026`, restando apenas a [Issue #225](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/issues/225) `[SEC-4]` aberta no repositório.)*

### Evolução Gráfica de M1 (TCS) e M2 (TRT)

```mermaid
xychart-beta
    title "Evolução de M1 (Conclusão %) e M2 (Reprovação %) — Sprints 1 a 6"
    x-axis ["Sprint 1", "Sprint 2", "Sprint 3", "Sprint 4", "Sprint 5", "Sprint 6"]
    y-axis "Percentual (%)" 0 --> 105
    bar [100.0, 100.0, 100.0, 93.8, 87.5, 97.6]
    line [12.5, 15.4, 14.3, 13.3, 14.3, 14.6]
```

*(Barras: **M1 — Taxa de Conclusão da Sprint**, meta $\ge 90\%$. Linha: **M2 — Taxa de Reprovação nos Testes**, meta $\le 20\%$.)*

---

## 3. Rastreamento de Evidências por Métrica

### 3.1. Evidências de M2 (Reprovações em Testes / Revisão / Deploy)

| Sprint | Ocorrência Registrada | Evidência no Repositório | Resolução |
| :---: | :--- | :--- | :--- |
| **S1** | Modularização do gerenciamento de sessões e ajuste de variáveis de ambiente no CI | [PR #23](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/23), commit `6df547c` | Corrigido e integrado à `developer` |
| **S2** | Bug de ordem do validador `NoNul` + `StringConstraints` aceitando strings só de espaços | [PR #43](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/43), commit `493638f` | Corrigido antes do merge da S2 |
| **S2** | Divergência na rota `/auth/session/me` na integração do aplicativo mobile | [PR #63](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/63) | Corrigido e validado em `developer` |
| **S3** | Ajustes no formato do campo `progress` no `POST /check-ins`, testes e lint Ruff (`GOAL-7`/`GOAL-8`) | Commits `9d86d6a`, `9291c50`, `0beb543` | Corrigido antes do merge [PR #77](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/77) |
| **S3** | Limpeza de estado do formulário de criação de hábito ao sair da tela mobile | Commit `2338f19` | Corrigido na integração mobile |
| **S4** | Validação de anos limite (`0000-01`/`9999-12`) no calendário mensal (`STAT-7`) | Commit `6fb6054` | Corrigido antes do merge [PR #114](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/114) |
| **S4** | Limpeza de estado de erro de *retry* na tela de detalhe do hábito mobile | Commit `4ce8782` ([PR #129](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/129)) | Corrigido na suíte de testes de metas |
| **S5** | Bug `L1` (`GRP-10`): `progress.status` de hábito de grupo sai `"ended"` em `GET /habits` e `GET /goals/.../progress` | Documentado na bateria de QA `GRP-11` (`01-contexto-logica-e-fluxo-AGENTE.md`, `[S13]`) | Corrigido na S6 via [PR #245](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/245) |
| **S5** | Bug `L2` (`GRP-5`): `code` não-string (`12345678` ou `null`) retorna HTTP `500` em `POST /groups/join` | Documentado na bateria de QA `GRP-11` (`01-contexto-logica-e-fluxo-AGENTE.md`, `[S13]`) | Alocado em `DT-04` |
| **S6** | Reversão de PR de testes (`QA-1`) mergeado acidentalmente na branch `main` em vez da feature branch | [PR #172](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/172) e revert [PR #173](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/173) | Reaplicado corretamente em [PR #185](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/185) |
| **S6** | Falhas de build da PWA e API na Vercel (`installCommand`, `pnpm@12.4.0` e `allowBuilds`) | [PR #213](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/213), [PR #215](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/215), [PR #217](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/217) | Corrigido e publicado na `main` ([PR #214](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/214)–[PR #218](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/218)) |
| **S6** | Erro `404` nas rotas dinâmicas da PWA na Vercel em recarregamentos diretos (`F5`) | [PR #220](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/220) e [PR #250](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/250) | Corrigido e validado em produção ([PR #251](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/251)) |
| **S6** | Loop de redirecionamento ao sair da conta no aplicativo mobile | [PR #243](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/243) | Corrigido e integrado à `developer` |
| **S6** | Incompatibilidade do componente `date picker` na versão Web (PWA) | [PR #247](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/247) | Corrigido para compatibilidade PWA |
| **S6** | Falha no envio/exibição de fotos do check-in na Web e erro no Expo Go | [Issue #256](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/issues/256), [PR #258](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/258) | Corrigido antes do release final ([PR #262](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/262)) |

### 3.2. Ciclo de Vida dos Débitos Técnicos (`M3 — DTA`)

| ID | Descrição do Débito Técnico | Categoria | Abertura | Quitação | Situação Atual |
| :---: | :--- | :---: | :---: | :---: | :---: |
| **DT-01** | Ausência de migrações versionadas de banco de dados (criação provisória via `create_all` no `lifespan`, exigindo `DROP TABLE` manual em mudanças de schema). | Solução provisória | **Sprint 1** | **Sprint 4** ([PR #104](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/104) — Alembic + `test_migrations.py`) | Quitado ✅ |
| **DT-02** | Cobertura reduzida de testes automatizados para casos de borda de hábitos e check-ins (apenas 10 testes na S2, com validações manuais). | Testes pendentes | **Sprint 2** | **Sprint 3** ([PR #76](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/76) — expansão das suítes de integração) | Quitado ✅ |
| **DT-03** | Suíte automatizada de testes de metas e streaks no Front-end pendente ([Issue #98](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/issues/98)). | Testes pendentes | **Sprint 4** | **Sprint 5** ([PR #129](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/129)) | Quitado ✅ |
| **DT-05** | Testes automatizados do painel de estatísticas na Home mobile ([Issue #134](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/issues/134)). | Testes pendentes | **Sprint 5** | **Sprint 6** (`24/11/2026`, issue `#134` fechada) | Quitado ✅ |
| **DT-04** | Refatoração estrutural dos arquivos híbridos de `app/group/` (`groups.py`, `members.py`, `habits.py`, etc. para separação estrita `service.py`/`router.py`) + correção dos bugs `L1` e `L2` da S5. | Refatoração / Correção | **Sprint 5** | **Parcial na Sprint 6** (`L1` corrigido em [PR #245](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/245); refatoração estrutural permanece residual) | Residual ⚠️ |

*(Nota de encerramento: além de `DT-04` residual — `1` item, dentro da meta $\text{DTA} \le 1$ — permanecem registrados como itens pós-entrega a [Issue #225](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/issues/225) de segurança de baixa gravidade e a revisão final do [PR #227](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/227) de testes complementares de grupos.)*

---

## 4. Análise Crítica e Tomada de Decisão (Interpretação *Bottom-Up*)

1. **Recuperação da Previsibilidade após Replanejamento (`M1` acumulado em `96,3%`):**
   Nas Sprints 1 a 4, `M1` manteve-se entre `93,8%` e `100%`. Na **Sprint 5**, o pico de complexidade do módulo de grupos levou `M1` a `87,5%`, acionando formalmente o **Gatilho 1** de [Critérios de Replanejamento](../visao-produto/cronograma-riscos.md#33-criterios-de-replanejamento). A resposta da equipe — adiar **Lembretes (`US-25`)** e concentrar a Sprint 6 em Fotos, Perfil, Grupos Mobile, Segurança, E2E e Produção — elevou `M1` novamente para **97,6%** (`41/42`), fechando o semestre com **96,3%** de cumprimento dentro do ciclo.
2. **Qualidade Consistente em Todas as 6 Sprints (`M2` sempre $\le 20\%$):**
   Em todas as seis iterações, a Taxa de Reprovação manteve-se entre **12,5%** e **15,4%** (média final de **14,3%**). Mesmo na Sprint 6 — que concentrou a transição para produção (Vercel, Neon, R2) e a validação cross-platform em PWA — o índice fechou em **14,6%**, sustentado pela expansão das suítes para **665 funções de teste + 7 E2E na API** e **378 casos Jest/RNTL + 28 E2E Playwright no Mobile**.
3. **Disciplina de Quitação de Débitos Técnicos (`M3` encerrado em `1` item):**
   Dos **5 débitos técnicos** abertos ao longo do projeto (`DT-01` a `DT-05`), **4 foram integralmente quitados** (`DT-01` na S4, `DT-02` na S3, `DT-03` na S5 e `DT-05` na S6) e o único remanescente (`DT-04`) teve seu defeito funcional principal (`L1`) corrigido em [PR #245](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/245), mantendo apenas a refatoração interna de organização de módulos em `app/group/`.
4. **Veredito Final do Programa GQM:**
   No encerramento do projeto (`30/11/2026`), o **Objetivo de Medição foi integralmente atendido**, com as três métricas dentro das metas estabelecidas na Sprint 6 (`M1 = 97,6% ≥ 90%`, `M2 = 14,6% ≤ 20%`, `M3 = 1 ≤ 1`) e no acumulado geral do semestre (`M1 = 96,3%`, `M2 = 14,3%`, `M3 = 1`).
