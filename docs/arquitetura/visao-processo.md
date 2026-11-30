# Visão de Processo (Comportamento em Tempo de Execução)

Esta seção completa o modelo **4+1** da arquitetura do **HABBIT**. As demais visões mostram *quais peças existem* (lógica), *onde elas rodam* (implantação) e *como o código se organiza* (desenvolvimento). A **Visão de Processo** mostra *como essas peças conversam ao longo do tempo*: a ordem das mensagens, o que acontece quando duas requisições disputam o mesmo recurso e como cada falha é tratada.

Foram escolhidos os três fluxos mais sensíveis do sistema, cada um ligado a um ADR:

| Fluxo | Problema de concorrência ou consistência que resolve | ADR |
| :--- | :--- | :---: |
| Renovação de sessão (*refresh token*) | Várias requisições recebem `401` ao mesmo tempo e não podem queimar o *refresh token* umas das outras. | [ADR-002](adrs.md#adr-002-sessoes-hibridas-jwt-com-rotacao-atomica-de-refresh-token-em-banco), [ADR-006](adrs.md#adr-006-stack-mobile-com-expo-router-fila-de-refresh-e-cache-reativo-swr) |
| Check-in com foto | Banco (Neon) e bucket (R2) não compartilham transação; nenhum dos dois pode apontar para algo que não existe. | [ADR-009](adrs.md#adr-009-armazenamento-de-fotos-de-check-in-em-object-storage-s3-compativel-cloudflare-r2) |
| Feed do grupo | Novos check-ins chegam no topo enquanto o usuário rola para baixo. | [ADR-008](adrs.md#adr-008-feed-de-grupo-com-paginacao-por-cursor-opaco-sem-websocket) |

---

## 1. Renovação Transparente de Sessão

### 1.1. Contexto

O `access_token` tem vida curta. Quando ele expira, a primeira requisição recebe `HTTP 401`. O back-end **rotaciona** o *refresh token* a cada uso (ADR-002): o `jti` antigo deixa de valer, e quem o reapresentar é tratado como ladrão de sessão, o que derruba a sessão inteira.

Isso cria uma armadilha no cliente: se a tela inicial dispara três requisições ao mesmo tempo e as três recebem `401`, três *refreshes* com o mesmo token derrubariam o usuário. A solução fica em `apps/mobile/src/services/api.ts`: uma única promessa compartilhada (`refreshPromise`) que todas as requisições aguardam.

### 1.2. Diagrama de Sequência

```mermaid
sequenceDiagram
    autonumber
    participant T as Tela (SWR)
    participant R as request() — api.ts
    participant S as token-storage<br/>(SecureStore / localStorage)
    participant API as API FastAPI
    participant DB as Neon (auth_sessions)

    par Requisição A
        T->>R: GET /habits
    and Requisição B
        T->>R: GET /user/statistics
    end
    R->>S: getTokens()
    R->>API: 2 requisições com Bearer access_token (expirado)
    API-->>R: 401 Unauthorized (A e B)

    Note over R: A cria refreshPromise.<br/>B encontra a promessa já criada e só aguarda.
    R->>S: getTokens()
    alt Token salvo ≠ token que falhou
        Note over R: Outro refresh já terminou:<br/>reaproveita os tokens novos, sem chamar a API
    else Token salvo = token que falhou
        R->>API: POST /auth/refresh {refresh_token} (sem Bearer)
        API->>DB: UPDATE auth_sessions SET current_jti = novo<br/>WHERE id = sid AND current_jti = jti apresentado<br/>RETURNING user_id
        alt 1 linha atualizada (jti era o atual)
            DB-->>API: user_id
            API-->>R: 200 {access_token, refresh_token, exp}
            R->>S: saveTokens()
            R->>T: onTokensRefreshed() atualiza o SessionProvider
        else 0 linhas (jti antigo = reuso)
            API->>DB: DELETE FROM auth_sessions WHERE id = sid
            API-->>R: 401 (sessão revogada)
            R->>S: clearTokens()
            R->>T: onAuthFailure() volta para o login
        end
    end
    Note over R: refreshPromise = null (finally)
    R->>API: Repete A e B com o novo Bearer
    API-->>T: 200 OK
```

*Figura 08 – Sequência de renovação de sessão com promessa compartilhada no cliente e rotação atômica de JTI no servidor. Fonte: elaborado pelos autores (2026).*

### 1.3. Pontos de Atenção

- **Atomicidade no servidor:** a troca do `jti` é **um único `UPDATE` condicional** (`rotate_session` em `app/auth/session/repository.py`). Não existe a janela "ler, comparar e gravar" em que dois *refreshes* simultâneos passariam juntos: o banco garante que só um deles atualiza a linha.
- **Falha de rede ≠ sessão encerrada:** se o `POST /auth/refresh` falhar sem resposta do servidor, o erro sobe e os tokens continuam salvos. Só uma recusa do servidor apaga a sessão local.
- **`429 Too Many Requests` não desloga:** o *rate limit* (ADR-013) barra o pedido antes de o token ser verificado, então o token continua válido. O cliente mostra "Muitas tentativas" e mantém a sessão.
- **Rotas públicas não renovam:** `signup`, `login`, `refresh` e `logout` usam `auth: false`. Um login com senha errada também responde `401` e não deve disparar *refresh*.
- **Troca de senha reaproveita o mesmo caminho:** `PUT /auth/session/me/password` devolve um par de tokens novo, salvo pela mesma função `replaceTokens()`.

---

## 2. Check-in com Foto

### 2.1. Contexto

O check-in é criado em **duas requisições** separadas: primeiro o registro (`POST /check-ins`, JSON) e depois, se houver foto, o envio da imagem (`PUT /check-ins/{id}/photo`, `multipart/form-data`). Separar os passos mantém o check-in rápido e permite trocar ou remover a foto depois, desde que seja **no mesmo dia** (fuso `America/Sao_Paulo`).

O desafio está no envio da foto: o **PostgreSQL** e o **Cloudflare R2** são sistemas diferentes e não compartilham transação. A ordem das operações em `app/photos/service.py` foi pensada para que, em qualquer falha, **o banco nunca aponte para um objeto que não existe**. No pior caso sobra um objeto órfão no bucket, recolhido pela rotina manual `app.photos.sweep`.

### 2.2. Diagrama de Sequência

```mermaid
sequenceDiagram
    autonumber
    participant App as useCheckInFlow (mobile)
    participant API as API FastAPI
    participant P as process_photo (Pillow)
    participant R2 as Cloudflare R2
    participant DB as Neon

    App->>API: POST /check-ins {habit_ids, title, ...}
    API->>DB: INSERT check_ins + check_in_habits (commit)
    API-->>App: 201 {id, progress[]}
    Note over App: Atualiza o cache do SWR (Home)<br/>antes de enviar a foto

    App->>API: PUT /check-ins/{id}/photo (multipart, ≤ 4 MB)
    Note over API: Rate limit por usuário (10/min)<br/>e Content-Length > 4 MB → 413
    API->>DB: Check-in existe, é do usuário e foi feito hoje?
    alt Não
        API-->>App: 404 / 403 / 409
    end
    API->>P: Valida JPEG/PNG e gera cheia (1280 px) + miniatura (320 px)
    P-->>API: bytes JPEG (ou 400 / 415)

    API->>R2: save(chave-full) e save(chave-thumb) (chaves com uuid4 novo)
    alt Falha no R2
        API->>R2: apaga o que subiu
        API-->>App: 503 Service Unavailable
    end

    API->>DB: SELECT ... FOR UPDATE no check-in
    Note over API,DB: A trava serializa dois envios simultâneos
    API->>DB: Lê as chaves antigas e faz UPSERT check_in_photos com as novas
    API->>DB: COMMIT
    alt Commit falha
        API->>R2: apaga os objetos novos
        API-->>App: 500
    end

    API->>R2: apaga os objetos ANTIGOS (falha aqui só gera log e órfão)
    API->>R2: generate_presigned_url(full) e (thumb)
    API-->>App: 200 {thumbnail_url, url} (URLs temporárias)
```

*Figura 09 – Sequência de criação de check-in com foto, coordenando Neon e Cloudflare R2 sem transação distribuída. Fonte: elaborado pelos autores (2026).*

### 2.3. Pontos de Atenção

- **Ordem "sobe → grava → apaga o antigo":** os objetos novos só são referenciados no banco depois de existirem no R2, e os antigos só são apagados depois do `COMMIT`. Qualquer falha intermediária deixa, no máximo, um objeto sem referência, nunca uma referência sem objeto.
- **Processamento fora da trava:** a validação e o redimensionamento com Pillow (a parte mais lenta) acontecem **antes** do `FOR UPDATE`, para que a linha do check-in fique travada pelo menor tempo possível. A rota roda o serviço em *thread pool* (`run_in_threadpool`) para não bloquear o *event loop*.
- **Chaves imutáveis:** cada envio gera um `uuid4` novo nas chaves (`check-ins/{id}/{uuid}-full.jpg`). Por isso uma substituição nunca sobrescreve o objeto que outra pessoa pode estar vendo pela URL assinada antiga.
- **Exclusão invertida:** no `DELETE /check-ins/{id}/photo` (idempotente, `204`), primeiro se faz o `COMMIT` da remoção no banco e só depois se apagam os objetos do bucket, pelo mesmo motivo.
- **Bucket privado:** o app nunca recebe as credenciais do R2, apenas URLs assinadas com prazo de validade. Em desenvolvimento e nos testes, `STORAGE_BACKEND=memory` troca o `S3Storage` por um armazenamento em memória com a mesma interface `Storage`.

---

## 3. Feed do Grupo com Cursor

### 3.1. Contexto

O feed lista os check-ins dos integrantes, do mais novo para o mais antigo. Com paginação por `OFFSET`, um check-in novo no topo empurraria todos os itens uma posição para baixo, e a página seguinte repetiria um item. O feed usa um **cursor opaco**: a codificação em Base64 do par estável `(created_at, id)` do último item recebido (`app/group/feed.py`).

### 3.2. Diagrama de Sequência

```mermaid
sequenceDiagram
    autonumber
    participant U as Usuário
    participant H as useGroupFeed<br/>(useSWRInfinite)
    participant API as API FastAPI
    participant DB as Neon

    U->>H: Abre a aba do grupo
    H->>API: GET /groups/{id}/check-ins?limit=20
    API->>DB: ORDER BY created_at DESC, id DESC LIMIT 21
    Note over API: Busca 1 a mais para saber se has_more
    API-->>H: {items[20], has_more: true, next_cursor: "c20"}

    U->>H: Rola até o fim (loadMore)
    H->>API: GET ...?limit=20&before=c20
    API->>DB: WHERE (created_at, id) < (t20, id20)
    API-->>H: {items[20], has_more, next_cursor: "c40"}

    Note over U,H: Outro integrante faz um check-in (novo item no topo)

    alt Tela volta ao foco (useRefreshOnFocus) ou puxar para atualizar
        H->>API: Revalida as páginas carregadas (revalidateFirstPage)
        API-->>H: A página 1 já inclui o check-in novo
        Note over H: As páginas seguintes continuam ancoradas no cursor,<br/>sem itens duplicados nem pulados
    end
```

*Figura 10 – Sequência de paginação do feed do grupo com cursor opaco e revalidação por foco. Fonte: elaborado pelos autores (2026).*

### 3.3. Pontos de Atenção

- **Desempate pelo `id`:** dois check-ins podem ter o mesmo `created_at`. Comparar a tupla `(created_at, id)` garante uma ordem total, e nenhum item é pulado na fronteira entre páginas.
- **Atualização sem *polling* contínuo:** o app atualiza o feed quando a tela **volta ao foco** (`useRefreshOnFocus`), quando o app **sai do segundo plano** (`initFocus` em `src/config/swr.tsx`) e no gesto de **puxar para atualizar**. Não há *timer* periódico nem WebSocket.
- **Parâmetro `after` disponível, mas ainda não usado:** a API aceita `after=<cursor do item mais novo>` para buscar só as novidades (mutuamente exclusivo com `before`). Hoje o app prefere revalidar a primeira página; o `after` fica pronto para um futuro *polling* leve.
