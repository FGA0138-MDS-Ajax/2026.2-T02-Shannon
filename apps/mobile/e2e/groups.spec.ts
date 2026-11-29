import {
  byTestId,
  checkInViaUi,
  confirmDialog,
  createGroupHabitViaUi,
  createGroupViaUi,
  expect,
  joinGroupViaUi,
  openGroup,
  openTab,
  test,
  text,
  visible,
} from "./support/fixtures";

test.describe("Grupos", () => {
  test("cria um grupo e vê o código de convite", async ({
    loggedPage: page,
  }) => {
    await openTab(page, "Grupos");
    await expect(byTestId(page, "groups-empty")).toBeVisible();

    await byTestId(page, "create-group-button").click();
    await byTestId(page, "group-name-input").fill("Corrida matinal");
    await byTestId(page, "group-description-input").fill("5 km antes das 7h");
    await byTestId(page, "criterion-goals").click();
    await byTestId(page, "group-submit-button").click();

    await expect(page).toHaveURL(/\/groups\/[0-9a-f-]+$/);
    await expect(byTestId(page, "edit-group-button")).toBeVisible();

    await byTestId(page, "group-tab-about").click();
    await expect(byTestId(page, "group-about")).toContainText(
      "5 km antes das 7h",
    );
    await expect(byTestId(page, "invite-code")).toHaveText(
      /^[A-Z0-9]{4}-[A-Z0-9]{4}$/,
    );
    await expect(text(page, "Você")).toBeVisible();

    await byTestId(page, "back-button").click();
    const card = visible(
      page.getByRole("button", { name: "Grupo Corrida matinal" }),
    );
    await expect(card).toContainText("1 integrante");
    await expect(card).toContainText("Admin");
  });

  test("não cria grupo sem nome", async ({ loggedPage: page }) => {
    await openTab(page, "Grupos");
    await byTestId(page, "create-group-button").click();
    await byTestId(page, "group-submit-button").click();
    await expect(text(page, "Informe o nome do grupo.")).toBeVisible();
  });

  test("entra num grupo pelo código de convite", async ({
    loggedPage: page,
    newUserPage,
  }) => {
    const { page: adminPage, user: admin } = await newUserPage();
    const group = await createGroupViaUi(adminPage, {
      name: "Leitores de domingo",
    });

    await openTab(page, "Grupos");
    await byTestId(page, "join-group-button").click();

    await byTestId(page, "invite-code-input").fill("ZZZZ-ZZZZ");
    await byTestId(page, "preview-button").click();
    await expect(byTestId(page, "join-error")).toBeVisible();

    await byTestId(page, "invite-code-input").fill(group.inviteCode);
    await byTestId(page, "preview-button").click();
    const preview = byTestId(page, "group-preview");
    await expect(preview).toContainText("Leitores de domingo");
    await expect(preview).toContainText(/1\/\d+ integrantes/);

    await byTestId(page, "join-button").click();
    await byTestId(page, "group-tab-about").click();
    await expect(byTestId(page, `member-${admin.username}`)).toContainText(
      "Admin",
    );
    await expect(byTestId(page, "invite-card")).toHaveCount(0);

    await openGroup(adminPage, group.name);
    await byTestId(adminPage, "group-tab-about").click();
    await expect(byTestId(adminPage, /^member-/)).toHaveCount(2);
  });

  test("admin adiciona, promove e remove um integrante", async ({
    loggedPage: page,
    newUserPage,
  }) => {
    const { user: friend } = await newUserPage();
    const group = await createGroupViaUi(page, { name: "Turma do pedal" });

    await openGroup(page, group.name);
    await byTestId(page, "group-tab-about").click();

    await byTestId(page, "add-member-input").fill(friend.username);
    await byTestId(page, "add-member-button").click();
    const member = byTestId(page, `member-${friend.username}`);
    await expect(member).toContainText("Integrante");

    await member.click();
    await confirmDialog(page, "Promover a admin");
    await expect(member).toContainText("Admin");

    await member.click();
    await confirmDialog(page, "Remover do grupo");
    await expect(member).toHaveCount(0);
  });

  test("check-in de um integrante aparece no progresso e no ranking do grupo", async ({
    loggedPage: page,
    newUserPage,
  }) => {
    const group = await createGroupViaUi(page, {
      name: "Hidratação",
      criterion: "check_ins",
    });
    const { page: memberPage, user: member } = await newUserPage();
    await joinGroupViaUi(memberPage, group.inviteCode);

    await createGroupHabitViaUi(page, group.name, {
      name: "Beber água",
      category: "alimentacao",
    });
    const habitRow = visible(page.getByLabel("Hábito Beber água"));
    await expect(habitRow).toContainText("Todo dia");
    await expect(habitRow).toContainText(
      "0 de 2 integrantes cumpriram a meta",
    );

    await checkInViaUi(memberPage, {
      title: "Garrafa cheia",
      category: "alimentacao",
      habits: ["Beber água"],
    });

    await byTestId(page, "back-button").click();
    await openGroup(page, group.name);
    await byTestId(page, "group-tab-habits").click();
    await expect(byTestId(page, "group-together")).toContainText("1 de 2");
    await expect(habitRow).toContainText("1 de 2 integrantes cumpriu a meta");

    await byTestId(page, "group-tab-ranking").click();
    await expect(
      visible(page.getByLabel(`1º, ${member.username}`)),
    ).toBeVisible();
    await expect(byTestId(page, "stat-check-ins-7-days")).toContainText("1");
  });

  test("integrante sai do grupo", async ({
    loggedPage: page,
    newUserPage,
  }) => {
    const { page: adminPage } = await newUserPage();
    const group = await createGroupViaUi(adminPage, { name: "Yoga" });
    await joinGroupViaUi(page, group.inviteCode);

    await openGroup(page, group.name);
    await byTestId(page, "group-tab-about").click();
    await byTestId(page, "leave-group-button").click();
    await expect(page.getByRole("dialog")).toContainText(
      "Você deixa de ver os hábitos e o feed deste grupo.",
    );
    await confirmDialog(page, "Sair");

    await expect(byTestId(page, "groups-empty")).toBeVisible();
  });
});
