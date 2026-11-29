import {
  byTestId,
  createHabitViaUi,
  expect,
  newUser,
  openTab,
  quickCheckInViaUi,
  signUpViaUi,
  test,
  text,
  today,
} from "./support/fixtures";

test.describe("Painel", () => {
  test("conta nova vê o convite para começar e a semana vazia", async ({
    page,
  }) => {
    await signUpViaUi(page, newUser({ name: "Joana Prado" }));

    await expect(byTestId(page, "home-hero")).toContainText("Olá, Joana!");
    await expect(
      byTestId(page, "week-card").getByTestId(/^day-ring-/),
    ).toHaveCount(7);
    await expect(byTestId(page, "statistics-empty")).toContainText(
      "Tudo pronto para começar",
    );
  });

  test("mostra o progresso do dia, o gráfico e os anéis da semana", async ({
    loggedPage: page,
  }) => {
    await createHabitViaUi(page, { name: "Correr", category: "corrida" });
    await createHabitViaUi(page, { name: "Ler", category: "leitura" });
    await quickCheckInViaUi(page, "Correr");

    await expect(text(page, "1/2 hoje")).toBeVisible();
    const chart = byTestId(page, "checkins-chart");
    await expect(chart).toContainText("2 hábitos ativos");
    await expect(chart).toContainText("1 hábito concluído hoje");
    await expect(byTestId(page, `checkins-bar-${today()}`)).toHaveAttribute(
      "aria-label",
      /: 1 check-in$/,
    );
    await expect(byTestId(page, `history-${today()}-checked`)).toHaveCount(1);

    const day = Number(today().slice(8));
    await expect(byTestId(page, `day-ring-${day}`)).toHaveAttribute(
      "aria-label",
      `${day}, 1 de 2 hábitos`,
    );

    await quickCheckInViaUi(page, "Ler");
    await expect(text(page, "2/2 hoje")).toBeVisible();
    await expect(byTestId(page, `day-ring-${day}-complete`)).toBeVisible();
  });

  test("filtros mudam o período das estatísticas", async ({
    loggedPage: page,
  }) => {
    await createHabitViaUi(page, { name: "Meditar", category: "mente" });
    await quickCheckInViaUi(page, "Meditar");

    const checkIns = byTestId(page, "summary-check-ins");
    const goals = byTestId(page, "summary-goals");
    const chart = byTestId(page, "checkins-chart");
    await expect(checkIns).toContainText("Check-ins no mês");
    await expect(goals).toContainText("Metas em 30 dias");
    await expect(chart).toContainText("30 dias");

    await byTestId(page, "statistics-mode-rolling").click();
    await expect(checkIns).toContainText("Check-ins em 30 dias");
    await expect(checkIns).toContainText("1 em 7 dias");

    await byTestId(page, "statistics-days-7").click();
    await expect(goals).toContainText("Metas em 7 dias");
    await expect(chart).toContainText("7 dias");

    const daysInput = byTestId(page, "statistics-days-input");
    await daysInput.fill("400");
    await expect(text(page, "Escolha entre 1 e 365 dias.")).toBeVisible();
    await daysInput.fill("90");
    await daysInput.blur();
    await expect(goals).toContainText("Metas em 90 dias");
  });

  test('"Ver todos" leva para a lista de hábitos', async ({
    loggedPage: page,
  }) => {
    await createHabitViaUi(page, { name: "Alongar", category: "cardio" });
    await openTab(page, "Painel");

    await text(page, "Ver todos").click();
    await expect(text(page, "Meus hábitos")).toBeVisible();
    await expect(
      byTestId(page, "habit-card").filter({ hasText: "Alongar" }),
    ).toBeVisible();
  });
});
