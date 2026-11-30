import {
  byTestId,
  checkInViaUi,
  createHabitViaUi,
  expect,
  openTab,
  quickCheckInViaUi,
  test,
  text,
  today,
} from "./support/fixtures";

// As situações ("Falta 1", "Não pode faltar nenhum dia"...) dependem do dia da
// semana/mês em metas semanais e mensais. Por isso as asserções de situação
// usam a meta diária, que se comporta igual em qualquer dia.

test.describe("Acompanhamento das metas", () => {
  test("meta diária passa de pendente a cumprida com o check-in", async ({
    loggedPage: page,
  }) => {
    const habit = await createHabitViaUi(page, {
      name: "Beber 2L de água",
      category: "alimentacao",
    });

    await byTestId(page, "habit-card").filter({ hasText: habit.name }).click();
    const goal = byTestId(page, "goal-progress");
    await expect(goal).toContainText("Todo dia");
    await expect(goal).toContainText("Hoje");
    await expect(goal).toContainText("0 de 1");
    await expect(byTestId(page, "goal-progress-status")).toHaveText(
      "Não pode faltar nenhum dia",
    );
    await expect(goal).toContainText("Sequência: 0 dias");
    await byTestId(page, "back-button").click();

    await quickCheckInViaUi(page, habit.name);
    await expect(byTestId(page, `habit-done-${habit.id}`)).toBeVisible();
    await expect(text(page, "1/1 hoje")).toBeVisible();

    await openTab(page, "Hábitos");
    const card = byTestId(page, "habit-card").filter({ hasText: habit.name });
    await expect(card).toContainText("1 de 1 hoje");
    await card.click();
    await expect(goal).toContainText("1 de 1");
    await expect(byTestId(page, "goal-progress-status")).toHaveText(
      "Meta do período cumprida",
    );
    await expect(goal).toContainText("Sequência: 1 dia");
    await expect(goal).toContainText("Recorde: 1 dia");
    await expect(byTestId(page, `calendar-${today()}-completed`)).toBeVisible();
  });

  test("meta semanal conta os check-ins do período atual", async ({
    loggedPage: page,
  }) => {
    const habit = await createHabitViaUi(page, {
      name: "Pedalar",
      category: "ciclismo",
      goal: "week",
    });

    const card = byTestId(page, "habit-card").filter({ hasText: habit.name });
    await expect(card).toContainText("0 de 3 nesta semana");
    await expect(card).toContainText("3x por semana, fecha no domingo");

    await checkInViaUi(page, {
      title: "Pedal até o trabalho",
      category: "ciclismo",
      habits: [habit.name],
    });

    await openTab(page, "Hábitos");
    await expect(card).toContainText("1 de 3 nesta semana");
    await card.click();
    const goal = byTestId(page, "goal-progress");
    await expect(goal).toContainText(/Semana de \d{2}\/\d{2} a \d{2}\/\d{2}/);
    await expect(goal).toContainText("1 de 3");
  });

  test("trocar a meta pede confirmação e reinicia a sequência", async ({
    loggedPage: page,
  }) => {
    const habit = await createHabitViaUi(page, {
      name: "Escrever no diário",
      category: "mente",
    });
    await quickCheckInViaUi(page, habit.name);

    await openTab(page, "Hábitos");
    await byTestId(page, "habit-card").filter({ hasText: habit.name }).click();
    const goal = byTestId(page, "goal-progress");
    await expect(goal).toContainText("Sequência: 1 dia");

    await text(page, "Editar").click();
    await text(page, "Editar meta").click();
    await expect(
      text(page, "Trocar a meta reinicia o streak e o recorde deste hábito."),
    ).toBeVisible();

    await byTestId(page, "goal-period-month").click();
    await expect(byTestId(page, "goal-count")).toHaveText("15");
    for (let i = 0; i < 5; i++) {
      await byTestId(page, "goal-count-decrease").click();
    }
    await expect(byTestId(page, "goal-count")).toHaveText("10");
    await text(page, "Salvar").click();

    const dialog = page.getByRole("dialog");
    await expect(dialog).toContainText("Trocar a meta");
    await dialog.getByRole("button", { name: "Trocar" }).click();

    await expect(text(page, "Editar meta")).toBeVisible();
    await text(page, "Cancelar").click();
    await expect(goal).toContainText("10x por mês");
    await expect(goal).toContainText(/Mês de \d{2}\/\d{2} a \d{2}\/\d{2}/);
    await expect(goal).toContainText("Recorde: 0 meses");
  });

  test("painel acompanha as metas do dia conforme os check-ins", async ({
    loggedPage: page,
  }) => {
    const read = await createHabitViaUi(page, {
      name: "Ler",
      category: "leitura",
    });
    const study = await createHabitViaUi(page, {
      name: "Estudar inglês",
      category: "estudos",
    });

    await quickCheckInViaUi(page, read.name);
    await expect(text(page, "1/2 hoje")).toBeVisible();
    await expect(byTestId(page, `habit-done-${read.id}`)).toBeVisible();
    await expect(byTestId(page, `habit-progress-${study.id}`)).toContainText(
      "0 de 1 hoje",
    );
    await expect(byTestId(page, "summary-check-ins")).toContainText("1");

    await quickCheckInViaUi(page, study.name);
    await expect(text(page, "2/2 hoje")).toBeVisible();
    await expect(byTestId(page, "summary-check-ins")).toContainText("2");
  });
});
