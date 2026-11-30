import {
  byTestId,
  expect,
  newUser,
  openTab,
  signUpViaUi,
  test,
  text,
} from "./support/fixtures";


test.describe("Criação de hábitos", () => {
  test("pessoa recém-cadastrada cria um hábito com meta diária", async ({
    page,
  }) => {
    await signUpViaUi(page, newUser());

    await openTab(page, "Hábitos");
    await expect(
      text(page, "Você ainda não tem hábitos ativos. Crie o primeiro!"),
    ).toBeVisible();

    await text(page, "Novo hábito").click();
    await expect(text(page, "Novo hábito")).toBeVisible();

    await byTestId(page, "habit-name-input").fill("Correr 5 km");
    await byTestId(page, "category-corrida").click();
    await byTestId(page, "goal-period-day").click();
    await expect(text(page, "1 vez por dia.")).toBeVisible();
    await byTestId(page, "habit-description-input").fill(
      "Volta no parque antes do trabalho",
    );
    await text(page, "Criar hábito").click();

    const card = byTestId(page, "habit-card").filter({ hasText: "Correr 5 km" });
    await expect(card).toBeVisible();
    await expect(card).toContainText("Corrida · Privado");
    await expect(card).toContainText("0 de 1 hoje");
    await expect(card).toContainText("Todo dia");

    await card.click();
    await expect(text(page, "Correr 5 km")).toBeVisible();
    await expect(text(page, "Ativo")).toBeVisible();
    await expect(text(page, "Volta no parque antes do trabalho")).toBeVisible();
    const goal = byTestId(page, "goal-progress");
    await expect(goal).toContainText("Todo dia");
    await expect(goal).toContainText("0 de 1");
  });

  test("cria um hábito público com meta semanal personalizada", async ({
    loggedPage: page,
  }) => {
    await openTab(page, "Hábitos");
    await text(page, "Novo hábito").click();

    await byTestId(page, "habit-name-input").fill("Ler 30 páginas");
    await byTestId(page, "category-leitura").click();

    await byTestId(page, "goal-period-week").click();
    await expect(byTestId(page, "goal-count")).toHaveText("3");
    await byTestId(page, "goal-count-increase").click();
    await expect(byTestId(page, "goal-count")).toHaveText("4");
    await byTestId(page, "goal-weekday-5").click();

    await byTestId(page, "habit-public-switch").click();
    await expect(text(page, "Outras pessoas podem ver este hábito.")).toBeVisible();

    await text(page, "Criar hábito").click();

    const card = byTestId(page, "habit-card").filter({
      hasText: "Ler 30 páginas",
    });
    await expect(card).toContainText("Leitura · Público");
    await expect(card).toContainText("0 de 4 nesta semana");
    await expect(card).toContainText("4x por semana, fecha na sexta");
  });

  test("não cria hábito com campos obrigatórios vazios", async ({
    loggedPage: page,
  }) => {
    await openTab(page, "Hábitos");
    await text(page, "Novo hábito").click();

    await text(page, "Criar hábito").click();

    await expect(text(page, "Informe o nome do hábito.")).toBeVisible();
    await expect(text(page, "Escolha uma categoria.")).toBeVisible();
    await expect(text(page, "Escolha o tipo da meta.")).toBeVisible();

    await text(page, "Cancelar").click();
    await expect(
      text(page, "Você ainda não tem hábitos ativos. Crie o primeiro!"),
    ).toBeVisible();
  });
});
