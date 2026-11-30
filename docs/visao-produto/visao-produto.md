# 1. Visão Geral do Produto

Esta seção apresenta a fundamentação do problema investigado pela **Equipe Shannon**, o posicionamento estratégico do aplicativo **HABBIT**, seus objetivos de negócio e a *stack* tecnológica consolidada na **Versão 4.1**.

---

## 1.1. Problema

De acordo com dados recentes da **PNAD Contínua sobre Tecnologia da Informação e Comunicação** divulgados pelo **IBGE (2026)**, aproximadamente **89,8% da população brasileira com 10 anos ou mais possui telefone celular próprio**. Em meio ao ápice da expansão da internet e da digitalização global, profundas transformações emergem no tecido social e no comportamento individual.

Embora a hiperconectividade traga benefícios inegáveis — como a velocidade na disseminação de informações, a ampliação da comunicação e o intercâmbio cultural —, ela também desencadeou efeitos colaterais severos sobre a saúde comportamental e a disciplina pessoal: **o decaimento sistemático do cultivo de bons hábitos**.

Levantamentos do **Centro Regional de Estudos para o Desenvolvimento da Sociedade da Informação (CETIC.br, 2025)** evidenciam a hegemonia das redes sociais e plataformas de vídeos curtos (*Reels*, *Shorts*, *TikTok*) no consumo diário dos brasileiros. A exposição contínua a estímulos visuais rápidos estimula descargas recorrentes de **"dopamina barata"**, gerando dependência comportamental e perda de longas horas produtivas.

Convergem para esse cenário quatro vetores principais:

1. **Vício em Telas:** O consumo compulsivo de vídeos curtos e feeds infinitos gera picos de dopamina imediata, reduzindo a capacidade de concentração prolongada.
2. **Entretenimento Fácil:** A gratificação instantânea diminui o limiar de tolerância ao esforço, provocando aversão ao labor diário, ao estudo e às atividades que demandam maturação a médio e longo prazo.
3. **Conforto nas Atividades Diárias:** A comodidade de realizar compras, trabalho e lazer de forma integralmente remota fomenta o sedentarismo e reduz a disposição física e mental para rotinas desafiadoras.
4. **Enfraquecimento das Relações:** O isolamento do indivíduo enfraquece as redes presenciais de apoio mútuo, minimizando o suporte comunitário e o incentivo externo indispensáveis para sustentar novos hábitos.

```mermaid
flowchart LR
    subgraph Causas["Causas Raízes (4 Espinhas Principais)"]
        direction TB
        subgraph C1["1. Vício em Telas"]
            V1["Vídeos curtos (Reels/Shorts)"]
            V2["Picos de 'dopamina barata'"]
            V3["Dependência comportamental"]
        end
        subgraph C2["2. Entretenimento Fácil"]
            E1["Gratificação rápida e instantânea"]
            E2["Aversão ao esforço e disciplina"]
        end
        subgraph C3["3. Enfraquecimento das Relações"]
            R1["Isolamento do indivíduo"]
            R2["Minimização de suporte e incentivo"]
        end
        subgraph C4["4. Conforto nas Atividades Diárias"]
            A1["Realização de tarefas de forma remota"]
            A2["Sedentarismo e baixa disposição"]
        end
    end

    Efeito["PROBLEMA CENTRAL:\nDecaimento do cultivo\nde bons hábitos"]

    C1 --> Efeito
    C2 --> Efeito
    C3 --> Efeito
    C4 --> Efeito
```

![Figura 1 – Diagrama de Ishikawa](../assets/images/diagrama-ishikawa.png)
*Figura 1 – Diagrama de Ishikawa sintetizando as causas do decaimento do cultivo de bons hábitos. Fonte: elaborado pelos autores (2026).*

Como consequência indireta desses fatores, o indivíduo afetado sofre queda de autoestima, desânimo e perda de produtividade. Partindo dessa oportunidade, a equipe concebeu o **HABBIT**: um software móvel de controle e estímulo de hábitos que opera em harmonia com o cotidiano digital do usuário, convertendo o smartphone de vetor de distração em instrumento de constância, visualização de progresso e apoio coletivo.

---

## 1.2. Declaração de Posição do Produto

O **HABBIT** é uma aplicação móvel de acompanhamento de hábitos e estímulo contínuo para que o usuário alcance seus objetivos. Com ela, o usuário:

- Cria hábitos categorizados e define **metas periódicas flexíveis** — **diárias** (cumprir todos os dias), **semanais** (cumprir de 1 a 7 dias na semana, escolhendo o dia de fechamento do ciclo) ou **mensais** (cumprir de 1 a 28 dias no mês);
- Registra cada execução por meio de **check-ins** ricos (com título, descrição, duração e foto opcionais), podendo vincular um único check-in a múltiplos hábitos relacionados;
- Acompanha sua regularidade por meio de **streaks por período** (*current streak* e *best streak*), **dias de constância** (*consistent days*) e **sequência geral de atividade** (*activity streak*);
- Visualiza sua trajetória em **painéis estatísticos, gráficos de séries temporais e calendário mensal**;
- Pratica hábitos em **grupos compartilhados** de forma gamificada e saudável, com **feed de check-ins** (incluindo fotos) e **ranking** por check-ins ou por metas cumpridas.

!!! note "Lembretes replanejados"
    Os **lembretes** (`C6-RF-14`, objetivo **OE-04**) continuam no escopo do produto, mas foram replanejados para depois da Sprint 6 e ainda não estão implementados na versão 4.1.

### Análise Competitiva e Diferenciação

Durante a etapa de elicitação e estudo de mercado, a equipe analisou três concorrentes diretos:

| Concorrente | Foco Principal | Limitações Identificadas | Diferencial do HABBIT |
| :--- | :--- | :--- | :--- |
| **Gymrats** | Treinos e academia | Restrito ao nicho fitness/exercícios físicos; pouco adaptável a estudos, leitura, sono ou finanças. | Catálogo abrangente de **16 categorias** (de musculação e corrida a leitura, estudos, finanças e mente), moldável a qualquer rotina. |
| **YPT (Yeolpumta)** | Cronômetro de estudos | Focado exclusivamente em contagem de tempo de estudo; carece de gestão ampla de hábitos cotidianos. | Combina check-ins rápidos por frequência com registro opcional de **duração ISO 8601**, sem se limitar a estudos. |
| **Habitica** | RPG gamificado | Interface densa e complexa (UX sobrecarregada por mecânicas de RPG) e ausência de estímulo simples por grupos de amigos com ranking direto. | Experiência limpa (check-in em até 2 toques), indicadores diretos de *streak* e grupos competitivos fáceis de gerenciar. |

### Público-Alvo e Dores Atendidas

O público-alvo principal do **HABBIT** é composto por **jovens adultos entre 18 e 30 anos**, estudantes universitários ou jovens trabalhadores que utilizam o smartphone ao longo de todo o dia e possuem familiaridade com aplicativos móveis e redes sociais.

O questionário aplicado pela equipe revelou três dores predominantes nesse perfil, todas diretamente endereçadas pelo produto:

1. **Falta de motivação para manter o ritmo** $\rightarrow$ Respondida pelos **streaks**, **alertas de hábitos em risco (`at_risk`)** e **ranking de grupos**;
2. **Falta de companhia na jornada** $\rightarrow$ Respondida pelos **grupos de hábito compartilhado**;
3. **Dificuldade em perceber o próprio progresso** $\rightarrow$ Respondida pelo **módulo de estatísticas, séries temporais e calendário mensal**.

### Quadro 1 — Síntese da Declaração de Posição do Produto

| Elemento | Descrição |
| :--- | :--- |
| **Para** | Jovens adultos entre 18 e 30 anos, estudantes ou trabalhadores que usam o celular ao longo de todo o dia e estão familiarizados com aplicativos e redes sociais. |
| **Necessidade** | Criar ou retomar hábitos e mantê-los ao longo do tempo, superando a falta de motivação, a falta de companhia e a dificuldade de perceber o próprio progresso. |
| **O (nome do produto)** | **HABBIT** é um aplicativo móvel de acompanhamento de hábitos. |
| **Que** | Permite registrar cada execução do hábito por check-in (vinculável a múltiplos hábitos), definir metas diárias, semanais ou mensais, manter a constância com streaks e alertas de risco, acompanhar a evolução em estatísticas e calendário mensal e se motivar em grupos com feed e ranking. |
| **Ao contrário** | Do *Gymrats* (restrito a academia), do *YPT* (focado apenas em estudo) e do *Habitica* (complexo e sem apoio direto de grupos com ranking). Sem um produto assim, o usuário depende de anotações soltas ou de aplicativos fragmentados e tende a abandonar o hábito. |
| **Nosso produto** | Reúne em um só lugar registro rápido, metas periódicas flexíveis, indicadores claros de constância, estatísticas visuais e prática em grupo com feed e ranking (com lembretes previstos para as próximas versões), sem se restringir a um nicho de hábito. |

---

## 1.3. Objetivos do Produto

O objetivo principal do **HABBIT** é **apoiar pessoas na criação, na manutenção e no acompanhamento de hábitos ao longo do tempo**, oferecendo meios práticos de registrar a execução, medir a regularidade e perceber a evolução de cada hábito.

Ele se desdobra em cinco objetivos específicos:

1. **OE-01 — Registro Ágil por Check-in:** Permitir o registro simples e rápido da execução de um ou mais hábitos por meio de check-ins (com título, descrição e duração opcional), base de todas as demais funcionalidades.
2. **OE-02 — Estímulo à Regularidade por Metas e Streaks:** Estimular a constância por meio do motor de metas (diária, semanal e mensal), calculando em tempo real a sequência atual (*current streak*), o recorde histórico (*best streak*), os dias de constância (*consistent days*) e o status do período (`completed`, `in_progress`, `at_risk`, `failed`, `ended`).
3. **OE-03 — Visibilidade da Evolução:** Tornar visível o progresso do usuário por meio de estatísticas consolidadas, séries temporais diárias, taxas de cumprimento e calendário mensal por hábito.
4. **OE-04 — Redução do Esquecimento:** Reduzir falhas por esquecimento através de lembretes e notificações enquanto a meta do período estiver pendente. *(Replanejado para depois da Sprint 6.)*
5. **OE-05 — Engajamento Social e Competitivo:** Promover apoio mútuo e motivação por meio de grupos com hábitos compartilhados, feed de check-ins com fotos e ranking de membros (por check-ins ou por metas cumpridas).

---

## 1.4. Tecnologias Utilizadas (Versão 4.1)

O Quadro 2 consolida o conjunto de tecnologias, frameworks e ferramentas efetivamente adotados no repositório (`apps/api` e `apps/mobile`).

### Quadro 2 — Stack Tecnológica, Métodos e Ferramentas

| Categoria | Tecnologia / Ferramenta | Aplicação no Repositório |
| :--- | :--- | :--- |
| **Linguagem (Back-end)** | **Python 3.13+** | Desenvolvimento da API e motores de cálculo de streaks, estatísticas e grupos (`apps/api`). |
| **Framework (Back-end)** | **FastAPI (`>=0.141.1`)** | Exposição da API RESTful, injeção de dependências (`SessionDep`, `get_current_user`) e documentação OpenAPI automática. |
| **ORM, Validação e Migrações** | **SQLModel (`>=0.0.48`)**, **Pydantic v2**, **psycopg 3** e **Alembic (`>=1.20.1`)** | Mapeamento objeto-relacional sobre SQLAlchemy, validação estrita de contratos de entrada/saída e versionamento de schema do banco (`apps/api/migrations/`). |
| **Segurança e Autenticação** | **bcrypt (`>=5.0.0`)** e **PyJWT (`>=2.15.1`)** | Hash seguro de senhas com salt (limite de 72 bytes) e emissão/validação de *access tokens* e *refresh tokens* com controle de sessão em banco. |
| **Armazenamento de Mídia (Sprint 6)** | **Cloudflare R2** + **`boto3` (`>=1.36`)** e **Pillow (`>=13.0.0`)** | Armazenamento de fotos de check-in e de perfil em *object storage* S3-compatível com URLs assinadas e interface `Storage` testável (`FakeStorage` / `S3Storage`); validação e reprocessamento das imagens com Pillow antes do envio. |
| **Rate Limit (Sprint 6)** | **slowapi (`>=0.1.10`)** + **Redis (`>=8.2.0`)** | Limite de requisições nas rotas sensíveis (login, cadastro, upload), com contadores compartilhados no Upstash Redis entre as instâncias *serverless* e *fallback* em memória (ADR-013). |
| **Gerenciador de Pacotes (Back-end)** | **uv** | Resolução determinística de dependências Python e execução isolada da suíte de testes e linter. |
| **Banco de Dados** | **PostgreSQL 17** | Persistência relacional ACID de usuários, sessões, hábitos, metas, check-ins, grupos e metadados de fotos. |
| **Front-end Mobile & Web (PWA)** | **React Native (`0.88.1`)**, **React (`19.3`)**, **Expo (`~58.0`)** e **TypeScript (`~6.0`)** | Base de código única multiplataforma para Android, iOS e **Web PWA (entrega oficial publicada na Vercel)** (`apps/mobile`). |
| **Roteamento (Front-end)** | **Expo Router (`~58.0.30`)** | Roteamento baseado em arquivos (*file-based routing*) separando rotas públicas `(auth)` e rotas autenticadas `(app)`. |
| **Comunicação e Cache (Front-end)** | **`fetch` nativo** e **SWR (`^2.5.1`)** | Cliente HTTP próprio com renovação automática do JWT por promessa compartilhada (`refreshPromise`) e envio de `FormData` para fotos; *hooks* reativos de busca, cache e revalidação de dados (ADR-006). |
| **Armazenamento Seguro (Front-end)** | **Expo Secure Store** / **localStorage** | Persistência segura do par de tokens no dispositivo móvel e *fallback* transparente no navegador web. |
| **Estilização e UI (Front-end)** | **StyleSheet Nativo**, **Sistema de Tema (`theme.ts`)**, **`@expo/ui`**, **`react-native-svg`** e **Lucide Icons** | Estilização padronizada com tokens de cores, tipografia (*Libre Baskerville* e *System*), gráficos estatísticos em SVG e componentes reutilizáveis. |
| **Lint e Formatação** | **Ruff (`>=0.12.4`)**, **Biome (`2.5`)** e **ESLint (`eslint-config-expo`)** | Garantia automatizada da PEP 8 no Python, formatação e lint do TypeScript/React Native no monorepo (Biome) e regras específicas do Expo (`expo lint`). |
| **Testes Automatizados** | **Pytest (`>=9.1.1`)** + **Testcontainers (`>=4.15.0`)** (Back-end); **Jest (`jest-expo`)** + **React Native Testing Library** + **Storybook (`^10.6`)** e **Playwright (`^1.65`)** (Front-end) | Testes unitários, testes de integração e fluxos de ponta a ponta da API com PostgreSQL 17 real em contêiner, testes de componentes/fluxos de tela, catálogo visual isolado e testes E2E da PWA no navegador. |
| **Infraestrutura e CI/CD** | **Vercel (Hobby)**, **Neon (Free)**, **Cloudflare R2**, **Upstash Redis**, **Docker Compose (local)**, **GitHub Actions** e **MkDocs Material** | Hospedagem *serverless* da API (`gru1`) e da PWA, banco PostgreSQL 17 (`aws-sa-east-1`), *object storage* de fotos, contadores de *rate limit*, publicação manual via `scripts/deploy.sh`, CI em todo *push* e *Pull Request* (lint, testes da API, testes do mobile e E2E), *smoke test* manual da API publicada e deploy da documentação no GitHub Pages (`docs`). |
| **Metodologia** | **Scrum** combinado com **Extreme Programming (XP)** | Sprints semanais, priorização MoSCoW, TDD, *Pair Programming*, refatoração contínua e revisão obrigatória por *Pull Request*. |
