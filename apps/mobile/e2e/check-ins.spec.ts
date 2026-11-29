import {
  byTestId,
  checkHabit,
  createHabitViaUi,
  expect,
  openTab,
  test,
  text,
} from "./support/fixtures";

test.describe("Registro de check-ins", () => {
  test("registra um check-in completo pela aba Check-in", async ({
    loggedPage: page,
  }) => {
    const habit = await createHabitViaUi(page, {
      name: "Musculação",
      category: "musculacao",
      });

    await openTab(page, "Check-in");
    await expect(byTestId(page, "empty-check-ins")).toBeVisible();
    await byTestId(page, "new-check-in-button").click();

    await expect(text(page, "Escolha uma categoria")).toBeVisible();
    await byTestId(page, "category-musculacao").click();

    await checkHabit(page, habit.id);
    await expect(text(page, "1/20 selecionados")).toBeVisible();
    await byTestId(page, "continue-button").click();

    await byTestId(page, "check-in-title-input").fill("Treino de pernas");
    await byTestId(page, "check-in-description-input").fill("Agachamento e leg press");
    await byTestId(page, "check-in-duration-input").fill("50");
    await expect(text(page, "1 hábito")).toBeVisible();
    await byTestId(page, "submit-button").click();

    await expect(text(page, "Check-in salvo! Seu progresso:")).toBeVisible();
    const progress = byTestId(page, `progress-${habit.id}`);
    await expect(progress).toContainText("1 de 1 hoje");
    await expect(progress).toContainText("Meta do período cumprida");
    await expect(progress).toContainText("Sequência: 1 dia");

    await byTestId(page, "view-check-in-button").click();
    await expect(page).toHaveURL(/\/check-ins\/[0-9a-f-]+$/);
    await expect(text(page, "Treino de pernas")).toBeVisible();
    await expect(text(page, "Agachamento e leg press")).toBeVisible();

    await byTestId(page, "back-button").click();
    const list = byTestId(page, "selected-day-check-ins");
    await expect(list).toContainText("Treino de pernas");
  });

  test("um check-in conta para hábitos de categorias diferentes", async ({
    loggedPage: page,
  }) => {
    const run = await createHabitViaUi(page, {
      name: "Correr",
      category: "corrida",
      });
    const stretch = await createHabitViaUi(page, {
      name: "Alongar",
      category: "cardio",
      });

    await openTab(page, "Check-in");
    await byTestId(page, "new-check-in-button").click();
    await byTestId(page, "category-corrida").click();

    await checkHabit(page, run.id);

    await byTestId(page, "see-more-button").click();
    const stretchOption = byTestId(page, `habit-${stretch.id}`);
    await expect(stretchOption).toContainText("Cardio");
    await checkHabit(page, stretch.id);
    await expect(text(page, "2/20 selecionados")).toBeVisible();

    await byTestId(page, "continue-button").click();
    await byTestId(page, "check-in-title-input").fill("Corrida com alongamento");
    await expect(text(page, "2 hábitos")).toBeVisible();
    await byTestId(page, "submit-button").click();

    await expect(byTestId(page, `progress-${run.id}`)).toContainText("1 de 1 hoje");
    await expect(byTestId(page, `progress-${stretch.id}`)).toContainText(
      "1 de 1 hoje",
    );
  });

  test("não envia check-in sem título nem com duração inválida", async ({
    loggedPage: page,
  }) => {
    const habit = await createHabitViaUi(page, {
      name: "Estudar",
      category: "estudos",
      });

    await openTab(page, "Check-in");
    await byTestId(page, "new-check-in-button").click();
    await byTestId(page, "category-estudos").click();
    await checkHabit(page, habit.id);
    await byTestId(page, "continue-button").click();

    await byTestId(page, "check-in-duration-input").fill("abc");
    await byTestId(page, "submit-button").click();
    await expect(text(page, "Informe o título do check-in.")).toBeVisible();
    await expect(text(page, "Use apenas números inteiros.")).toBeVisible();

    await text(page, "Cancelar").click();
    await expect(byTestId(page, "empty-check-ins")).toBeVisible();
  });

  test("check-in rápido pelo painel marca o hábito como feito hoje", async ({
    loggedPage: page,
  }) => {
    const habit = await createHabitViaUi(page, {
      name: "Meditar",
      category: "mente",
      });

    await openTab(page, "Painel");
    const item = byTestId(page, `habit-progress-${habit.id}`);
    await expect(item).toContainText("0 de 1 hoje");
    await item.getByLabel("Fazer check-in em Meditar").click();

    const sheet = byTestId(page, "quick-check-in");
    await expect(sheet).toBeVisible();
    await expect(byTestId(page, "quick-check-in-title")).not.toHaveValue("");
    await byTestId(page, "quick-check-in-confirm").click();

    await expect(byTestId(page, `habit-done-${habit.id}`)).toBeVisible();
    await expect(item).toContainText("1 de 1 hoje");
  });
});
