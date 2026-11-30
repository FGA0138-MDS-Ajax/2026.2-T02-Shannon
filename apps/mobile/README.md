# 📱 Habbit Mobile

Aplicativo móvel do ecossistema **Habbit**, um sistema de gestão de hábitos desenvolvido para auxiliar os usuários a manterem uma rotina saudável e produtiva. O app é construído com **React Native** e **Expo**, utilizando roteamento baseado em arquivos com **Expo Router**.

---

## 🛠️ Tecnologias e Ferramentas

- **Framework:** [React Native](https://reactnative.dev/) (0.86) & [Expo](https://expo.dev/) (SDK 57)
- **Linguagem:** [TypeScript](https://www.typescriptlang.org/)
- **UI & Navegação:** [Expo Router](https://docs.expo.dev/router/introduction/) (Typed Routes)
- **Componentes & Animações:** React Native Reanimated, Gesture Handler, Expo UI
- **Testes:** [Jest](https://jestjs.io/) (`jest-expo`) & [React Native Testing Library](https://callstack.github.io/react-native-testing-library/)
- **Gerenciador de Pacotes:** [pnpm](https://pnpm.io/) (versão 12.4.0)

---

## 📋 Pré-requisitos

Antes de iniciar, certifique-se de ter instalado em seu ambiente:

- **Node.js 22+**
- **pnpm** (versão recomendada: `12.4.0`)
- **Dispositivo móvel ou Emulador:**
  - **Dispositivo físico:** Aplicativo [Expo Go](https://expo.dev/go) instalado (disponível na Google Play Store e Apple App Store).
  - **Emulador/Simulador:** Android Studio configurado (Android) ou Xcode (macOS/iOS).

Para conferir todas as versões recomendadas do ecossistema, consulte o arquivo [REQUIREMENTS.md](../../REQUIREMENTS.md) na raiz do repositório.

---

## 📦 Instalação das Dependências

A partir do diretório raiz do monorepo ou dentro de `apps/mobile`:

```bash
# Na pasta apps/mobile:
pnpm install
```

---

## 🏃 Executando o Aplicativo

No diretório `apps/mobile`, utilize os comandos abaixo:

### Iniciar o Bundler (Metro)

```bash
pnpm start
```

> [!TIP]
> Antes de rodar, lembre se copiar o arquivo `.env.example` para `.env` e preencher as variáveis de ambiente necessárias (como `API_URL`).
> 

Após iniciar, escaneie o QR Code exibido no terminal utilizando o aplicativo **Expo Go** (no Android) ou a câmera padrão (no iOS).

### Iniciar em Plataformas Específicas

```bash
# Emulador / Dispositivo Android conectado
pnpm android

# Simulador iOS (somente macOS)
pnpm ios

# Navegador Web
pnpm web
```

---

## 🧪 Testes

A suíte de testes unitários e de integração de componentes utiliza o Jest e Playwright para testes end-to-end. Para executar os testes, utilize os comandos abaixo:

```bash
# Executa todos os testes
pnpm test

# Executa testes de sistema
pnpm test:e2e

# Executa testes em modo watch
pnpm test --watch
```

---

## 🧹 Qualidade de Código e Tipagem

Para validar conformidade de estilos e tipagem:

```bash
# Verificação de lint com regras do Expo
pnpm lint

# Verificação estática de tipos com TypeScript
npx tsc --noEmit
```

> [!TIP]
> A raiz do monorepo também disponibiliza verificações globais via [Biome](https://biomejs.dev/):
> ```bash
> # Na raiz do projeto:
> pnpm run check
> ```

---

## 🔒 Segurança na Web (CSP)

A versão web (PWA) é servida pela Vercel com uma **Content Security Policy** e outros cabeçalhos de segurança, configurados em [`vercel.json`](vercel.json) (entrada `"/(.*)"` de `headers`). A CSP limita de onde a página pode carregar scripts, imagens e para onde pode enviar dados. Assim, mesmo que um script malicioso seja injetado, ele não consegue rodar nem enviar o token de sessão para outro domínio.

Política atual:

```
default-src 'self';
script-src 'self' 'sha256-67fhrP0+BkBqmgGGXTtgiVO/9EQs3QruYNU/7fnRkI8=';
style-src 'self' 'unsafe-inline';
connect-src 'self' https://habbit-api.vercel.app blob: data:;
img-src 'self' data: blob: https://ccabc8a98e446a78808973dd5069f8a0.r2.cloudflarestorage.com;
font-src 'self' data:;
object-src 'none';
base-uri 'self';
form-action 'self';
frame-ancestors 'none'
```

Também são enviados `X-Content-Type-Options: nosniff` e `Referrer-Policy: strict-origin-when-cross-origin`.

> [!NOTE]
> Enquanto o cabeçalho for `Content-Security-Policy-Report-Only`, a política só **avisa** no console do navegador, sem bloquear nada. Depois de validada em produção, a chave passa a ser `Content-Security-Policy`, que bloqueia.

### Verificador de hash

O CI (`Mobile Tests`) gera o export web e roda [`scripts/check-csp.mjs`](scripts/check-csp.mjs), que confere se todo `<script>` inline das páginas tem o hash liberado na CSP. Para rodar localmente:

```bash
# Na pasta apps/mobile:
npx expo export -p web
node scripts/check-csp.mjs
```

---

## 📂 Estrutura de Diretórios

```
apps/mobile/
├── assets/             # Imagens, splash screen e ícones da aplicação
├── src/
│   ├── app/            # Rotas e telas da aplicação (Expo Router)
│   │   ├── _layout.tsx # Layout raiz e alternador de entrada (App)
│   │   ├── index.tsx   # Tela inicial da aplicação
│   └── __tests__/      # Testes automatizados com React Native Testing Library
├── app.json            # Configurações do app Expo (ícones, schemes, plugins)
├── metro.config.js     # Configuração do empacotador Metro
├── package.json        # Dependências e scripts do projeto mobile
└── tsconfig.json       # Configuração de TypeScript e path aliases (@/*)
```

---

## 💡 Dicas e Convenções

- **Adição de dependências:** Sempre dê preferência ao comando `pnpm expo install <pacote>` para garantir que a versão instalada seja compatível com a versão do Expo SDK em uso.
- **Estrutura de rotas:** Mantenha apenas arquivos de rotas/telas em `src/app/`. Componentes reutilizáveis, hooks e utilitários devem residir em pastas dedicadas fora da árvore de rotas.

