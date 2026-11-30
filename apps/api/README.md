# 🚀 Habbit API

Backend do ecossistema **Habbit**, um sistema de gestão de hábitos projetado para auxiliar os usuários a manterem uma rotina saudável e produtiva. A API é desenvolvida com **FastAPI** em **Python 3.13**, utilizando **SQLModel** para mapeamento objeto-relacional e **PostgreSQL** como banco de dados relacional.

---

## 🛠️ Tecnologias e Ferramentas

- **Linguagem:** [Python 3.13](https://www.python.org/)
- **Gerenciador de Pacotes e Ambientes:** [uv](https://docs.astral.sh/uv/) (>= 0.7)
- **Framework Web:** [FastAPI](https://fastapi.tiangolo.com/) (>= 0.141)
- **ORM / Modelagem de Dados:** [SQLModel](https://sqlmodel.tiangolo.com/) & [SQLAlchemy](https://www.sqlalchemy.org/)
- **Banco de Dados:** [PostgreSQL 17](https://www.postgresql.org/) com driver [psycopg 3](https://www.psycopg.org/)
- **Validação e Configurações:** [Pydantic Settings](https://docs.pydantic.dev/latest/concepts/pydantic_settings/)
- **Linter & Formatter:** [Ruff](https://docs.astral.sh/ruff/)
- **Testes:** [pytest](https://docs.pytest.org/) e [Testcontainers](https://testcontainers-python.readthedocs.io/)
- **Containerização:** [Docker](https://www.docker.com/) & [Docker Compose](https://docs.docker.com/compose/)

---

## 📋 Pré-requisitos

Antes de iniciar, certifique-se de ter instalado em seu ambiente:

- **Python 3.13+**
- **uv** (versão recomendada: `>= 0.7`) — [Guia de Instalação](https://docs.astral.sh/uv/getting-started/installation/)
- **Docker** e **Docker Compose** (necessários para o banco de dados e testes de integração com Testcontainers)

Para mais detalhes de versões compatíveis, consulte o arquivo [REQUIREMENTS.md](../../REQUIREMENTS.md) na raiz do repositório.

---

## ⚙️ Configuração do Ambiente

1. Acesse o diretório da API:
   ```bash
   cd apps/api
   ```

2. Crie o arquivo `.env` a partir do template `.env.example`:
   ```bash
   cp .env.example .env
   ```

3. Ajuste as variáveis de ambiente no arquivo `.env` conforme necessário:
   ```env
   DATABASE_URL="postgres://habbit:habbit@localhost:5432/habbit"
   ```

---

## 🖼️ Armazenamento de fotos

O armazenamento de fotos utiliza o **Cloudflare R2** (API compatível com S3) em produção/homologação e um backend em memória para desenvolvimento local e testes automatizados.

### Variáveis de ambiente

| Variável                   | Descrição                                                                                       |
| -------------------------- | ----------------------------------------------------------------------------------------------- |
| `STORAGE_BACKEND`          | Backend de armazenamento: `memory` (padrão local) ou `r2` (Cloudflare R2).                      |
| `R2_ENDPOINT_URL`          | Endpoint S3 da conta Cloudflare R2 (`https://<ACCOUNT_ID>.r2.cloudflarestorage.com`).           |
| `R2_ACCESS_KEY_ID`         | Access Key ID do token de API do R2 (obrigatório quando `STORAGE_BACKEND=r2`).                  |
| `R2_SECRET_ACCESS_KEY`     | Secret Access Key do token de API do R2 (obrigatório quando `STORAGE_BACKEND=r2`).              |
| `R2_BUCKET_NAME`           | Nome do bucket (ex.: `habbit-photos-dev` em desenvolvimento, `habbit-photos-prod` em produção). |
| `PHOTO_URL_EXPIRE_MINUTES` | Tempo de validade (em minutos) das URLs pré-assinadas de leitura (padrão: `30`).                |

### Uso local sem credenciais (`STORAGE_BACKEND=memory`)

Para rodar a API localmente sem configurar o Cloudflare R2, mantenha `STORAGE_BACKEND=memory` no seu `.env` (valor padrão). Nesse modo, as fotos ficam armazenadas apenas em memória e são descartadas ao reiniciar o servidor.

> ⚠️ **Segurança:** Segredos como `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` e o arquivo `.env` **nunca** devem ser commitados no Git.

### Teste de fumaça do R2

Para validar credenciais, envio, URL pré-assinada, expiração e bloqueio de acesso público no bucket `dev`:

```bash
uv run python scripts/storage_smoke.py
```

### Varredor de fotos órfãs

A rotina `app.photos.sweep` **não é agendada automaticamente** nesta entrega (execução manual). Ela encontra e remove objetos sob `check-ins/` no bucket que não possuem mais registro em `check_in_photos` e têm mais de 24 horas (margem de segurança para não apagar envios em andamento):

> 🚨 **CUIDADO CRÍTICO:** **Nunca** rode o varredor apontando para o bucket de produção (`habbit-photos-prod`) com outro banco conectado (por exemplo, o banco local): todas as fotos válidas de produção seriam tratadas como órfãs e apagadas. Sempre rode primeiro com `--dry-run`.

```bash
# Apenas lista e conta os órfãos sem apagar nada
uv run python -m app.photos.sweep --dry-run

# Remove efetivamente os órfãos encontrados
uv run python -m app.photos.sweep
```

---

## ☁️ Produção (Vercel + Neon)

Em produção, a API roda na **Vercel (Hobby)** na região `gru1` (São Paulo, configurada em `apps/api/vercel.json`) conectada ao **PostgreSQL 17 no Neon** (`aws-sa-east-1`, São Paulo) e ao **Cloudflare R2** (`habbit-photos-prod`).

### Variáveis de ambiente adicionais de produção

Além das variáveis de autenticação e do R2 (ver `.env.example`), produção utiliza:

| Variável              | Descrição                                                                                                                                                                                                                            |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `DATABASE_URL`        | URL do Neon **com `-pooler`** e `sslmode=require`, usada pela API em execução (com `pool_pre_ping=True` para reconexão após suspensão do Neon).                                                                                      |
| `DIRECT_DATABASE_URL` | URL direta do Neon (**sem `-pooler`**, com `sslmode=require`), usada pelo Alembic nas migrações em produção. Localmente é opcional (fallback para `DATABASE_URL`).                                                                   |
| `CORS_ORIGINS`        | **Obrigatória em produção.** Origens permitidas no CORS separadas por vírgula, sem barra no final (ex.: endereço da PWA na Vercel). Vazia ou `*` em produção impede a API de iniciar; localmente e em preview, vazio mantém `["*"]`. |
| `JWT_SECRET_KEY`      | Segredo de assinatura dos JWT, com **no mínimo 32 caracteres** (gere com `python -c "import secrets; print(secrets.token_urlsafe(48))"`).                                                                                            |
| `ENABLE_DOCS`         | Opcional. Com `true`, reabre `/docs`, `/redoc` e `/openapi.json` em produção (ex.: apresentações). Mantenha desligada no uso normal.                                                                                                 |
| `VERCEL_ENV`          | Definida pela própria Vercel (`production`, `preview`...). **Não cadastre manualmente.** Com `production`, a API exige `CORS_ORIGINS` e fecha a documentação.                                                                        |

> Em produção a API **recusa iniciar** se `CORS_ORIGINS` estiver vazia ou for `*`, ou se `JWT_SECRET_KEY` tiver menos de 32 caracteres. Se a API não subir após um deploy, confira essas variáveis no escopo **Production** do projeto na Vercel.

### Fluxo de migrações em produção

- O `pyproject.toml` define `[tool.vercel.scripts] build = "python scripts/vercel_build.py"`.
- O script `scripts/vercel_build.py` executa `alembic upgrade head` **somente quando `VERCEL_ENV=production`**, exigindo `DIRECT_DATABASE_URL`.
- Se a migração falhar, o build é interrompido sem publicar a nova versão.
- Migrações já aplicadas no banco **não são desfeitas** ao fazer rollback de código na Vercel.
- A publicação é disparada manualmente via [`scripts/deploy.sh`](../../scripts/deploy.sh) (sem conectar o repositório Git na Vercel).

---

## 🚦 Rate limit

As rotas sensíveis respondem **429** com `{"detail": "Muitas tentativas. Tente novamente em N segundos."}` e o cabeçalho `Retry-After` quando um cliente passa do limite (`app/rate_limit.py`, biblioteca [slowapi](https://slowapi.readthedocs.io/)).

| Rota                                                         | Conta por       | Variável                   | Padrão               |
| ------------------------------------------------------------ | --------------- | -------------------------- | -------------------- |
| `POST /auth/login` (só senha errada conta; login certo zera) | conta (`login`) | `RATE_LIMIT_LOGIN_ACCOUNT` | `5/minute;20/hour`   |
| `POST /auth/login`                                           | IP              | `RATE_LIMIT_LOGIN_IP`      | `60/minute;600/hour` |
| `POST /auth/signup`                                          | IP              | `RATE_LIMIT_SIGNUP`        | `30/minute;200/hour` |
| `POST /auth/refresh`                                         | IP              | `RATE_LIMIT_REFRESH`       | `120/minute`         |
| `PUT /auth/session/me/password`                              | usuário         | `RATE_LIMIT_PASSWORD`      | `5/15minutes`        |
| `DELETE /auth/session/me` (excluir conta)                    | usuário         | `RATE_LIMIT_PASSWORD`      | `5/15minutes`        |
| `PUT /check-ins/{id}/photo`                                  | usuário         | `RATE_LIMIT_PHOTO`         | `10/minute`          |
| `POST /groups/join` e `GET /groups/invite/{code}`            | usuário         | `RATE_LIMIT_GROUP_INVITE`  | `10/minute`          |

- **IP**: primeiro valor do `X-Forwarded-For`, que a Vercel sobrescreve (o cliente não consegue falsificar). Vários aparelhos na mesma rede (Wi-Fi da faculdade, 4G) dividem o mesmo IP, por isso esses limites são folgados e a proteção forte do login é **por conta**.
- **Usuário**: o `sub` do access token (com assinatura conferida), então pessoas na mesma rede não se bloqueiam.
- **Contador** (`RATE_LIMIT_STORAGE_URI`): `memory://` localmente e na CI. Em produção use o Redis do Upstash (`rediss://...`, issue SEC-2b); com `memory://` cada instância da Vercel conta separado e a API registra um aviso no log. Se o Redis cair, a API continua respondendo e passa a contar na memória.
- **Ajustes**: mude a variável do limite e faça um novo deploy. `RATE_LIMIT_ENABLED=false` desliga tudo (só em emergência; lembre de religar). Um limite em formato inválido impede a API de iniciar.
- **Testes**: a suíte roda com o limite desligado (fixture `disable_rate_limit`); os testes de rate limit usam a fixture `rate_limit`. `tests/rate_limit/test_rate_limit_redis.py` sobe um Redis descartável (Docker).

---

## 📦 Instalação das Dependências

Utilize o `uv` para criar o ambiente virtual e sincronizar todas as dependências do projeto:

```bash
# Sincroniza dependências de produção e desenvolvimento
uv sync
```

---

## 🗄️ Banco de Dados e Migrações

Você pode subir uma instância do PostgreSQL localmente utilizando o Docker Compose configurado na raiz do projeto:

```bash
# Na raiz do repositório:
docker compose up -d postgresql
```

### ⚡ Procedimento de Execução das Migrações

Com o banco de dados ativo, aplique as migrações para criar as tabelas ou atualizar o esquema para a versão mais recente:

```bash
# Dentro do diretório apps/api:
uv run alembic upgrade head
```

> ⚠️ **Importante:** Sempre execute `uv run alembic upgrade head` antes de iniciar a API pela primeira vez ou após atualizar sua branch (`git pull`) com alterações da equipe.

---

### 🧭 Guia de Desenvolvimento de Migrações (Alembic)

As alterações no esquema do banco de dados são gerenciadas através de migrações versionadas com o **Alembic**.

Dentro do diretório `apps/api`:

#### 1. Comandos do dia a dia
- **Aplicar todas as migrações pendentes:**
  ```bash
  uv run alembic upgrade head
  ```
- **Criar uma nova migração (após alterar modelos em `app/*/models.py`):**
  ```bash
  uv run alembic revision --autogenerate -m "descricao_da_mudanca"
  ```
  > ⚠️ **Sempre revise o arquivo gerado em `migrations/versions/` antes de commitar!** O autogenerate serve de rascunho, mas requer validação manual.
- **Voltar (desfazer) a última migração aplicada:**
  ```bash
  uv run alembic downgrade -1
  ```
- **Conferir se o banco local bate com os modelos do código:**
  ```bash
  uv run alembic check
  ```

#### 2. O que o `autogenerate` NÃO detecta automaticamente
- **Renomear colunas ou tabelas:** O Alembic interpreta renomeações como "remover coluna antiga e criar coluna nova", o que causa **perda de dados**. Em caso de renomeação, ajuste manualmente para `op.alter_column(..., new_column_name=...)`.
- **Alterações em restrições `CHECK`:** Modificações em cláusulas `CheckConstraint` existentes não são comparadas automaticamente.
- **Novos valores em ENUM nativo do PostgreSQL:** Adicionar valores a um tipo `ENUM` existente exige instruções manuais (`ALTER TYPE ... ADD VALUE`).

#### 3. Resolvendo "Multiple Heads" (conflito de migrações concorrentes)
Se duas branches criarem migrações simultaneamente, o Alembic acusará múltiplas pontas (*multiple heads*). Para resolver:
- **Opção 1:** Rodar o merge de heads gerando uma revisão de mesclagem:
  ```bash
  uv run alembic merge heads -m "merge branch heads"
  ```
- **Opção 2:** Fazer `git rebase` com a branch principal, excluir o arquivo da sua migração e gerá-lo novamente com o banco atualizado.

#### 4. Guia de Transição do Banco Local (Pós-Merge da Issue #83)
Após o merge desta funcionalidade, todo o time deve alinhar o banco local com o Alembic:

- **Opção A (Recomendada - Reset limpo):**
  ```bash
  # Na raiz do repositório:
  docker compose down -v
  docker compose up -d postgresql

  # Em apps/api:
  uv run alembic upgrade head
  ```
- **Opção B (Manter os dados locais existentes):**
  Se você já possui dados de teste no seu banco e quer mantê-los:
  ```bash
  # Em apps/api:
  # 1. Marca o banco no baseline inicial (f6976b737c1c):
  uv run alembic stamp f6976b737c1c

  # 2. Aplica as migrações mais recentes (ex: statistics_is_public):
  uv run alembic upgrade head

  # 3. Confere a consistência:
  uv run alembic check
  ```

---

## 🏃 Executando a API

### Modo Desenvolvimento (Hot Reload)

Com o banco de dados ativo, as migrações aplicadas (`uv run alembic upgrade head`) e o ambiente sincronizado, execute o servidor de desenvolvimento:

```bash
uv run fastapi dev app/main.py
```

> [!TIP]
> Antes de rodar, lembre se copiar o arquivo `.env.example` para `.env` e preencher as variáveis de ambiente necessárias
> 

A API estará acessível em: [http://localhost:8000](http://localhost:8000)

### Modo Produção

```bash
uv run fastapi run app/main.py --host 0.0.0.0 --port 8000
```

### Executando com Docker

Você também pode construir e executar toda a stack (PostgreSQL + API) usando Docker Compose na raiz do monorepo:

```bash
docker compose up --build
```

---

## 📖 Documentação Interativa

O FastAPI gera automaticamente documentações interativas da API:

- **Swagger UI:** [http://localhost:8000/docs](http://localhost:8000/docs)
- **ReDoc:** [http://localhost:8000/redoc](http://localhost:8000/redoc)
- **Healthcheck:** `GET http://localhost:8000/` (retorna `"OK"`)

> Em **produção** (`VERCEL_ENV=production`), `/docs`, `/redoc` e `/openapi.json` ficam desligados e respondem 404. Para reabri-los temporariamente (ex.: apresentações), cadastre `ENABLE_DOCS=true` na Vercel e faça um novo deploy; remova a variável depois.

---

## 🧪 Testes

A suíte de testes utiliza **pytest** em conjunto com **testcontainers**, inicializando um contêiner descartável do PostgreSQL para testes de integração reais:

> [!NOTE]
> Certifique-se de que o serviço do Docker esteja em execução na máquina para que o Testcontainers consiga provisionar o banco de teste.

Execute os testes com:

```bash
uv run pytest                  # tudo
uv run pytest -m "not e2e"     # só a suíte rápida (unitários e integração)
uv run pytest -m e2e           # só os fluxos de ponta a ponta
```

### Testes de ponta a ponta (E2E)

Os fluxos em [`tests/e2e/`](tests/e2e) fazem o que uma pessoa faria no app, em sequência, usando só dados devolvidos pela própria API (o token vem do cadastro, os ids vêm das respostas). Não há factory nem acesso ao banco. Cada função de teste é um fluxo: cadastro até foto, grupo com dois usuários, isolamento entre usuários, matriz de 401 e ciclo de sessão. No CI eles rodam num job próprio (`E2E tests`), em paralelo com o resto.

### Smoke test contra um deploy

Os mesmos fluxos rodam contra uma API já publicada quando `E2E_BASE_URL` está definida. Nesse modo não sobe container nem toca em banco local: tudo vai pela rede (HTTPS, borda da Vercel, variáveis reais, Neon, R2 e CORS). Cada fluxo cria usuários novos com nome único (`ana_<id>`, `bia_<id>`); a API não tem rota para apagar conta, então esses usuários ficam no banco do ambiente testado. Ao receber `429` com `Retry-After`, o cliente espera e tenta de novo uma vez.

```bash
E2E_BASE_URL=https://<url-da-api> uv run pytest -m e2e
```

No GitHub, o mesmo teste está em **Actions → API Smoke → Run workflow**, informando a URL. Ele não usa secrets, só a URL pública.

> [!IMPORTANT]
> **Não promova um deploy para o oficial sem o smoke verde.** Rode o workflow contra o deploy de teste antes de cada promoção. Se falhar, o log mostra o passo e o corpo da resposta; as causas típicas são variável de ambiente faltando, migration não aplicada, CORS ou R2 mal configurados.

---

## 🧹 Qualidade de Código (Lint & Format)

O projeto utiliza **Ruff** para linting e formatação rápida de código Python:

```bash
# Verificar problemas de lint
uv run ruff check .

# Corrigir problemas automaticamente
uv run ruff check --fix .

# Verificar formatação
uv run ruff format --check .

# Formatar arquivos
uv run ruff format .
```

---

## 📂 Estrutura de Diretórios

```
apps/api/
├── app/
│   ├── auth/           # Módulo de autenticação (rotas, schemas, serviços)
│   ├── group/          # Módulo de grupos de hábitos
│   ├── goals/          # Metas dos hábitos (modelo, schemas, mensagens; ver README do módulo)
│   ├── habit/          # Módulo principal de hábitos
│   ├── config.py       # Configurações da aplicação (Pydantic Settings)
│   ├── database.py     # Engine de conexão e dependências de sessão do banco
│   └── main.py         # Ponto de entrada da aplicação FastAPI
├── tests/
│   ├── conftest.py     # Fixtures de sessão e Testcontainers para PostgreSQL
│   ├── e2e/            # Fluxos de ponta a ponta (CI e smoke contra um deploy)
│   └── support/        # Utilitários de teste e conexão
├── .env.example        # Exemplo de variáveis de ambiente
├── Dockerfile          # Imagem Docker multi-stage otimizada com uv
├── pyproject.toml      # Configuração do projeto e dependências (uv/pip)
└── uv.lock             # Lockfile de dependências determinísticas
```
