# Sprint 6 — Fotos no Check-in (Cloudflare R2), Perfil e Entrega *(Em Andamento)*

## 1. Identificação

| Informação | Descrição |
| :--- | :--- |
| **Período** | `18/11/2026` – em andamento (snapshot em `29/11/2026`) |
| **Objetivo** | Consolidar fotos nos check-ins com Cloudflare R2 (`US-28`, `US-29`), edição de perfil e senha (`US-26`, `US-27`), resumo do perfil (`US-27`), testes de grupos e estatísticas, segurança da API e implantação em produção. |
| **Situação da Sprint** | Em andamento 🔄 |
| **Entregas já consolidadas** | Backend de fotos e perfil, front-end de fotos e perfil, testes E2E da API, testes mobile de grupos, perfil e estatísticas, hardening da configuração e implantação PWA/API. |
| **Pendências visíveis** | PR de testes dos fluxos de grupos ainda aberto; novas tarefas de segurança, redesign de telas e smoke test contra deploy continuam acompanhadas. |

---

## 2. Entregas realizadas

### 2.1 Back-end — Fotos e Perfil

- Configuração do Cloudflare R2 com armazenamento compatível com S3 e camada abstrata de armazenamento.
- Processamento seguro de imagens com versões cheia e miniatura.
- Modelo, migração e consultas de fotos de check-in.
- Envio, substituição e remoção das fotos do check-in de hoje.
- Inclusão de fotos nas respostas de check-in, histórico de hábito e contexto de grupos.
- Limpeza de objetos ao excluir dados e varredor para detectar objetos órfãos.
- Limite de 4 MB para fotos enviado pelo backend.
- Edição de conta por `PATCH /session/me`.
- Troca de senha por `PUT /session/me/password`.
- Resumo consolidado do perfil por `GET /user/profile`.
- Testes de integração e segurança do backend sobre fotos, perfil e consultas.

### 2.2 Front-end — Fotos, Perfil e Estatísticas

- Tela e fluxo de fotos dos check-ins.
- Tela de perfil e edição da conta.
- Troca de senha no app.
- Correção do loop ao sair da conta.
- Estatísticas e gráfico do detalhe do hábito.
- Calendário mensal do detalhe do hábito.
- Suporte ao date picker na versão web.
- Estilos das páginas de boas-vindas e autenticação.
- Correção do date picker para web e compatibilidade dos componentes com o PWA.
- Correção do status de progresso de hábitos ativos em grupos.

### 2.3 Grupos e Qualidade

- Fluxos de criação, entrada, gestão, hábitos, feed e ranking de grupos implementados no mobile.
- Testes automatizados de perfil e fotos concluídos em [PR #246](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/246).
- Testes de estatísticas de hábitos concluídos em [PR #248](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/248).
- Cobertura ampla dos fluxos de grupos preparada em [PR #227](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/227), ainda em revisão.
- Testes E2E da API publicados em [PR #242](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/242), com fluxos principais, grupos e segurança.
- Foram adicionados 29 testes de sistema cobrindo mobile e API em [PR #253](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/253).

### 2.4 Segurança, CI e Implantação

- Configuração da API endurecida em produção: JWT, CORS e documentação desabilitada por padrão.
- Rate limit implementado nas rotas sensíveis.
- Redis compartilhado preparado para o ambiente de produção.
- Publicação da API e do PWA configurada para Vercel, Neon e Cloudflare R2.
- Script manual de implantação consolidado em `scripts/deploy.sh`.
- Arquitetura e implantação atualizadas na documentação.
- Rewrites dinâmicos do PWA corrigidos para evitar `404` em atualizações diretas e acesso por F5.
- Release `developer → main` consolidado em [PR #251](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/251).

---

## 3. Situação das entregas da Sprint

| Frente | Entrega | Situação | Evidência principal |
| :--- | :--- | :--- | :--- |
| Back-end | Configuração e smoke test do R2 | Concluída | Issues e PRs `FOTO-1` a `FOTO-7` |
| Back-end | Fotos do check-in | Concluída | PRs #167, #168, #169 e #191 |
| Back-end | Perfil e conta | Concluída | PRs #170, #171 e #191 |
| Front-end | Fotos dos check-ins | Concluída | PR #219 |
| Front-end | Perfil e conta | Concluída | PR #244 |
| Front-end | Estatísticas e calendário do hábito | Concluída | PRs #238 e #239 |
| QA | Testes de perfil e fotos | Concluída | Issue #212; PR #246 |
| QA | Testes de estatísticas do hábito | Concluída | Issue #237; PR #248 |
| QA | Testes E2E da API | Concluída na implementação atual | Issues #229 e #230; PRs #242 e #233 |
| QA | Testes mobile de grupos | Em revisão | PR #227 |
| Segurança | Hardening da configuração | Concluído | PR #228 |
| Segurança | Rate limit na API | Concluído | PR #241 |
| Implantação | API, PWA, Neon e R2 | Concluída | PRs #205 a #251 |
| CI/CD | Smoke test contra deploy | Pendente de validação final | Issue #231 |

---

## 4. Principais entregas recentes

- [PR #253](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/253): adicionou 29 testes de sistema cobrindo mobile e API.
- [PR #251](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/251): publicou correções do PWA, melhorias do app e segurança da API.
- [PR #250](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/250): corrigiu `404` nas rotas dinâmicas do PWA na Vercel.
- [PR #248](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/248): completou os testes de estatísticas do hábito.
- [PR #246](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/246): completou os testes de perfil e fotos.
- [PR #245](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/245): corrigiu o status do progresso em hábitos ativos de grupos.
- [PR #244](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/244): implementou perfil e conta no mobile.
- [PR #242](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/242): consolidou testes E2E da API, CI próprio e smoke test.
- [PR #239](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/239): implementou calendário do hábito.
- [PR #238](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/238): implementou números e gráfico do hábito.
- [PR #227](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/227): cobre os fluxos de grupos no mobile; permanece aberto para revisão/finalização.

---

## 5. Decisões técnicas consolidadas

| Decisão | Justificativa |
| :--- | :--- |
| Cloudflare R2 via API S3 + abstração `Storage` | Permite troca entre armazenamento real e falso em testes e reduz custos de transferência. |
| Geração de imagem completa e miniatura | Melhora o consumo de dados no feed e no histórico sem alterar o arquivo original. |
| Limite de 4 MB para fotos | Protege armazenamento, processamento e largura de banda. |
| PWA Expo Web como entrega oficial | Permite publicar o aplicativo web responsivo na Vercel sem NGINX. |
| Neon PostgreSQL como banco de produção | Disponibiliza persistência gerenciada na região configurada pela equipe. |
| Publicação manual por CLI/script | Mantém variáveis sensíveis fora do GitHub e permite executar migrações e deploy de forma controlada. |
| Rate limit com Redis compartilhado | Evita contadores locais divergentes em ambiente serverless. |
| Sprint 6 continua em andamento | Restam revisões, validações de produção e tarefas abertas de segurança e design. |

---

## 6. Pendências e pontos de acompanhamento

- [PR #227](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/pull/227) precisa ser revisado e incorporado à `developer`.
- Smoke test automatizado ainda precisa ser executado regularmente contra o ambiente publicado.
- [Issue #231](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/issues/231) ainda acompanha o smoke test e os cenários E2E de grupo.
- [Issue #223](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/issues/223) acompanha o Redis compartilhado em produção.
- [Issue #224](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/issues/224) acompanha CSP e cabeçalhos no PWA.
- [Issue #225](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/issues/225) acompanha correções de segurança de baixa gravidade.
- [Issue #252](https://github.com/FGA0138-MDS-Ajax/2026.2-T02-Shannon/issues/252) acompanha o redesenho das páginas de hábitos.
- Validar em produção o fechamento de versão, rotas dinâmicas, fotos, perfil, grupos e testes E2E.

---

## 7. Métricas GQM — Atualização parcial

| Métrica | Meta | Status Atual |
| :--- | :---: | :--- |
| **M1 — Taxa de Conclusão (TCS)** | $\ge 90\%$ | Fotos, perfil, grupos, estatísticas, segurança e implantação possuem entregas concluídas; a Sprint permanece em andamento por pendências de revisão e produção. |
| **M2 — Taxa de Reprovação (TRT)** | $\le 20\%$ | Em consolidação ao fim da Sprint. A suíte mobile atualizada e os testes E2E da API devem compor a amostra final. |
| **M3 — Débito Técnico (DTA)** | $\le 1$ | Em acompanhamento. Permanecem pendências de rede, smoke test, segurança adicional e revisão de testes. |
