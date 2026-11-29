import {
  type BrowserContextOptions,
  test as base,
  expect,
  type Locator,
  type Page,
} from "@playwright/test";


export interface TestUser {
  name: string;
  username: string;
  email: string;
  password: string;
}

let counter = 0;

/** Dados de uma conta que ainda não existe. */
export function newUser(overrides: Partial<TestUser> = {}): TestUser {
  counter += 1;
  const suffix = `${Date.now().toString(36)}${process.pid.toString(36)}${counter}`;
  return {
    name: "Pessoa Teste",
    username: `e2e_${suffix}`.slice(0, 30),
    email: `e2e_${suffix}@exemplo.com`,
    password: "senha-forte-123",
    ...overrides,
  };
}

/**
 * O React Navigation mantém as telas anteriores da pilha montadas, só
 * escondidas. Por isso o mesmo texto pode existir várias vezes no DOM: aqui
 * ficam só os elementos visíveis, que são os da tela atual.
 */
export function visible(locator: Locator): Locator {
  return locator.filter({ visible: true });
}

/** Texto visível na tela atual (correspondência exata). */
export function text(page: Page | Locator, value: string | RegExp): Locator {
  return visible(page.getByText(value, { exact: typeof value === "string" }));
}

/** Elemento visível com o `testID` do React Native (vira `data-testid`). */
export function byTestId(page: Page | Locator, id: string | RegExp): Locator {
  return visible(page.getByTestId(id));
}

/** Hoje (AAAA-MM-DD) no fuso da API e do navegador dos testes. */
export function today(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
  }).format(new Date());
}


export type Tab = "Painel" | "Hábitos" | "Check-in" | "Grupos" | "Usuário";

/** Troca de aba pela barra inferior. */
export async function openTab(page: Page, tab: Tab): Promise<void> {
  await visible(page.getByRole("tab", { name: tab })).click();
}

/** Confirma um alerta da web (`<dialog>` do react-native-alert). */
export async function confirmDialog(page: Page, button: string): Promise<void> {
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: button, exact: true }).click();
  await expect(dialog).toHaveCount(0);
}


/** Cadastro pela tela inicial. Termina logado, no Painel. */
export async function signUpViaUi(page: Page, user: TestUser): Promise<void> {
  await page.goto("/");
  await text(page, "Criar uma conta").click();
  await visible(page.getByPlaceholder("Seu Nome")).fill(user.name);
  await visible(page.getByPlaceholder("ex: pedro_silva")).fill(user.username);
  await visible(page.getByPlaceholder("seu@email.com")).fill(user.email);
  await visible(page.getByPlaceholder("Mínimo de 8 caracteres")).fill(
    user.password,
  );
  await text(page, "Criar minha conta").click();
  await expect(byTestId(page, "statistics-panel")).toBeVisible();
}

/** Preenche o login e envia, sem conferir o resultado. */
export async function submitLogin(
  page: Page,
  login: string,
  password: string,
): Promise<void> {
  await page.goto("/");
  await text(page, "Já tenho uma conta").click();
  await visible(page.getByPlaceholder("Seu usuário ou e-mail")).fill(login);
  await visible(page.getByPlaceholder("Digite sua senha")).fill(password);
  await text(page, "Entrar").click();
}

/** Login pela tela inicial. Termina no Painel. */
export async function logInViaUi(page: Page, user: TestUser): Promise<void> {
  await submitLogin(page, user.username, user.password);
  await expect(byTestId(page, "statistics-panel")).toBeVisible();
}

/** Sai pela aba Usuário. Termina na tela inicial. */
export async function signOutViaUi(page: Page): Promise<void> {
  await openTab(page, "Usuário");
  await byTestId(page, "logout-button").click();
  await expect(page.getByRole("dialog")).toContainText("Sair da conta?");
  await confirmDialog(page, "Sair");
  await expect(text(page, "Criar uma conta")).toBeVisible();
}


export type GoalPeriod = "day" | "week" | "month";

export interface HabitInput {
  name: string;
  /** Valor da API, ex.: `"corrida"` (vira o testID `category-corrida`) */
  category: string;
  goal?: GoalPeriod;
  description?: string;
  isPublic?: boolean;
}

export interface CreatedHabit {
  id: string;
  name: string;
}

async function fillHabitForm(page: Page, habit: HabitInput): Promise<void> {
  await byTestId(page, "habit-name-input").fill(habit.name);
  await byTestId(page, `category-${habit.category}`).click();
  await byTestId(page, `goal-period-${habit.goal ?? "day"}`).click();
  if (habit.description) {
    await byTestId(page, "habit-description-input").fill(habit.description);
  }
  if (habit.isPublic) await byTestId(page, "habit-public-switch").click();
}

/**
 * Cria um hábito pessoal pela aba Hábitos (metas semanal e mensal ficam com o
 * padrão do seletor: 3x na semana fechando no domingo, 15x no mês). Abre o
 * detalhe só para ler o id na URL e volta. Termina na lista de hábitos.
 */
export async function createHabitViaUi(
  page: Page,
  habit: HabitInput,
): Promise<CreatedHabit> {
  await openTab(page, "Hábitos");
  await text(page, "Novo hábito").click();
  await fillHabitForm(page, habit);
  await text(page, "Criar hábito").click();

  await byTestId(page, "habit-card").filter({ hasText: habit.name }).click();
  await expect(page).toHaveURL(/\/habits\/[0-9a-f-]+$/);
  const id = page.url().split("/").pop() as string;
  await byTestId(page, "back-button").click();
  await expect(text(page, "Meus hábitos")).toBeVisible();
  return { id, name: habit.name };
}


/**
 * Marca um hábito na etapa 2 do check-in. A API pode já ter sugerido o hábito
 * (vem marcado): nesse caso um clique o desmarcaria.
 */
export async function checkHabit(page: Page, option: Locator | string) {
  const row =
    typeof option === "string" ? byTestId(page, `habit-${option}`) : option;
  await expect(row).toBeVisible();
  if ((await row.getAttribute("aria-checked")) !== "true") await row.click();
  await expect(row).toHaveAttribute("aria-checked", "true");
}

/** Opção da etapa 2 do check-in pelo nome do hábito. */
export function habitOption(page: Page, name: string): Locator {
  return visible(page.getByRole("checkbox")).filter({ hasText: name });
}

export interface CheckInInput {
  title: string;
  /** Categoria aberta na etapa 1 */
  category: string;
  /** Hábitos a marcar (pelo nome). Os de outra categoria vêm pelo "Ver mais". */
  habits: string[];
  description?: string;
  duration?: number;
}

/**
 * Check-in pelo fluxo completo da aba Check-in. Termina na aba Check-in,
 * depois de fechar o resumo do progresso.
 */
export async function checkInViaUi(
  page: Page,
  checkIn: CheckInInput,
): Promise<void> {
  await openTab(page, "Check-in");
  await byTestId(page, "new-check-in-button").click();
  await byTestId(page, `category-${checkIn.category}`).click();

  for (const name of checkIn.habits) {
    const option = habitOption(page, name);
    while (
      (await option.count()) === 0 &&
      (await byTestId(page, "see-more-button").count()) > 0
    ) {
      await byTestId(page, "see-more-button").click();
      await expect(text(page, "Carregando...")).toHaveCount(0);
    }
    await checkHabit(page, option);
  }
  await byTestId(page, "continue-button").click();

  await byTestId(page, "check-in-title-input").fill(checkIn.title);
  if (checkIn.description) {
    await byTestId(page, "check-in-description-input").fill(
      checkIn.description,
    );
  }
  if (checkIn.duration) {
    await byTestId(page, "check-in-duration-input").fill(
      String(checkIn.duration),
    );
  }
  await byTestId(page, "submit-button").click();
  await expect(text(page, "Check-in salvo! Seu progresso:")).toBeVisible();
  await text(page, "Fechar").click();
  await expect(text(page, "Meus check-ins")).toBeVisible();
}

/** Check-in rápido pelo "+" do hábito no Painel. Termina no Painel. */
export async function quickCheckInViaUi(
  page: Page,
  habitName: string,
): Promise<void> {
  await openTab(page, "Painel");
  await visible(page.getByLabel(`Fazer check-in em ${habitName}`)).click();
  await byTestId(page, "quick-check-in-confirm").click();
  await expect(byTestId(page, "quick-check-in")).toHaveCount(0);
}


export interface GroupInput {
  name: string;
  description?: string;
  criterion?: "check_ins" | "goals";
}

export interface CreatedGroup {
  name: string;
  inviteCode: string;
}

/** Abre um grupo pela aba Grupos. Termina na Visão geral do grupo. */
export async function openGroup(page: Page, name: string): Promise<void> {
  await openTab(page, "Grupos");
  await visible(page.getByRole("button", { name: `Grupo ${name}` })).click();
  await expect(byTestId(page, "group-tab-overview")).toBeVisible();
}

/**
 * Cria um grupo pela aba Grupos e lê o código de convite na aba Sobre.
 * Termina na lista de grupos.
 */
export async function createGroupViaUi(
  page: Page,
  group: GroupInput,
): Promise<CreatedGroup> {
  await openTab(page, "Grupos");
  await byTestId(page, "create-group-button").click();
  await byTestId(page, "group-name-input").fill(group.name);
  if (group.description) {
    await byTestId(page, "group-description-input").fill(group.description);
  }
  await byTestId(page, `criterion-${group.criterion ?? "check_ins"}`).click();
  await byTestId(page, "group-submit-button").click();

  await byTestId(page, "group-tab-about").click();
  const inviteCode = (await byTestId(page, "invite-code").innerText()).trim();
  await byTestId(page, "back-button").click();
  return { name: group.name, inviteCode };
}

/** Entra num grupo pelo código de convite. Termina na lista de grupos. */
export async function joinGroupViaUi(page: Page, code: string): Promise<void> {
  await openTab(page, "Grupos");
  await byTestId(page, "join-group-button").click();
  await byTestId(page, "invite-code-input").fill(code);
  await byTestId(page, "preview-button").click();
  await byTestId(page, "join-button").click();
  await expect(byTestId(page, "group-tab-overview")).toBeVisible();
  await byTestId(page, "back-button").click();
}

/**
 * Cria um hábito do grupo (só admin), pela aba Hábitos do grupo.
 * Termina na aba Hábitos do grupo.
 */
export async function createGroupHabitViaUi(
  page: Page,
  groupName: string,
  habit: HabitInput,
): Promise<void> {
  await openGroup(page, groupName);
  await byTestId(page, "group-tab-habits").click();
  await byTestId(page, "create-group-habit-button").click();
  await fillHabitForm(page, habit);
  await text(page, "Criar hábito").click();
  await expect(visible(page.getByLabel(`Hábito ${habit.name}`))).toBeVisible();
}


type Fixtures = {
  /** Dados da conta usada por `loggedPage`. */
  user: TestUser;
  /** Página com `user` recém-cadastrado pelo app, no Painel. */
  loggedPage: Page;
  /**
   * Outra pessoa, num navegador isolado: cadastra uma conta nova pelo app e
   * devolve a página (no Painel) e os dados da conta.
   */
  newUserPage: (
    overrides?: Partial<TestUser>,
  ) => Promise<{ page: Page; user: TestUser }>;
};

export const test = base.extend<Fixtures>({
  user: async ({}, use) => {
    await use(newUser());
  },
  loggedPage: async ({ page, user }, use) => {
    await signUpViaUi(page, user);
    await use(page);
  },
  newUserPage: async ({ browser }, use, testInfo) => {
    const contexts: Awaited<ReturnType<typeof browser.newContext>>[] = [];
    await use(async (overrides) => {
      const context = await browser.newContext(
        testInfo.project.use as BrowserContextOptions,
      );
      contexts.push(context);
      const page = await context.newPage();
      const user = newUser(overrides);
      await signUpViaUi(page, user);
      return { page, user };
    });
    await Promise.all(contexts.map((context) => context.close()));
  },
});

export { expect };
