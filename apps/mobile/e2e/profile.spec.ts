import {
  byTestId,
  createHabitViaUi,
  expect,
  logInViaUi,
  openTab,
  quickCheckInViaUi,
  signOutViaUi,
  submitLogin,
  test,
  text,
} from "./support/fixtures";

test.describe("Perfil", () => {
  test("mostra os dados da conta e o resumo de progresso", async ({
    user,
    loggedPage: page,
  }) => {
    await openTab(page, "Usuário");
    const hero = byTestId(page, "profile-hero");
    await expect(hero).toContainText(user.name);
    await expect(hero).toContainText(`@${user.username}`);
    await expect(hero).toContainText(user.email);
    await expect(byTestId(page, "profile-check-ins-total")).toContainText("0");
    await expect(text(page, "Todo começo conta.")).toBeVisible();

    const habit = await createHabitViaUi(page, {
      name: "Caminhar",
      category: "cardio",
    });
    await quickCheckInViaUi(page, habit.name);
    await openTab(page, "Usuário");

    await expect(byTestId(page, "profile-check-ins-total")).toContainText("1");
    await expect(byTestId(page, "profile-current-streak")).toContainText("1");
    await expect(byTestId(page, "profile-best-streak")).toContainText("1");
    await expect(text(page, "Continue no seu ritmo.")).toBeVisible();
  });

  test("edita o nome da conta", async ({ loggedPage: page }) => {
    await openTab(page, "Usuário");
    await byTestId(page, "edit-account-button").click();

    const sheet = byTestId(page, "edit-account-sheet");
    await expect(byTestId(sheet, "form-submit")).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    await byTestId(sheet, "account-name").fill("Maria Clara");
    await byTestId(sheet, "form-submit").click();

    await expect(byTestId(page, "profile-notice")).toContainText("Conta atualizada");
    await expect(byTestId(page, "profile-hero")).toContainText("Maria Clara");

    await openTab(page, "Painel");
    await expect(byTestId(page, "home-hero")).toContainText("Olá, Maria!");
  });

  test("troca o username com confirmação e entra com o novo", async ({
    user,
    loggedPage: page,
  }) => {
    const newUsername = `${user.username.slice(0, 25)}_novo`;

    await openTab(page, "Usuário");
    await byTestId(page, "edit-account-button").click();
    const sheet = byTestId(page, "edit-account-sheet");
    await byTestId(sheet, "account-username").fill(newUsername);
    await byTestId(sheet, "form-submit").click();

    await expect(byTestId(sheet, "confirm-username")).toContainText(
      `@${user.username} → @${newUsername}`,
    );
    await byTestId(sheet, "form-submit").click();
    await expect(byTestId(page, "profile-hero")).toContainText(`@${newUsername}`);

    await signOutViaUi(page);
    await logInViaUi(page, { ...user, username: newUsername });
  });

  test("não aceita username já usado por outra pessoa", async ({
    loggedPage: page,
    newUserPage,
  }) => {
    const { user: other } = await newUserPage();

    await openTab(page, "Usuário");
    await byTestId(page, "edit-account-button").click();
    const sheet = byTestId(page, "edit-account-sheet");
    await byTestId(sheet, "account-username").fill(other.username);
    await byTestId(sheet, "form-submit").click();
    await byTestId(sheet, "form-submit").click();

    await expect(text(sheet, "Username já cadastrado.")).toBeVisible();
  });

  test("trocar o e-mail exige a senha atual", async ({
    user,
    loggedPage: page,
  }) => {
    const newEmail = `novo_${user.email}`;

    await openTab(page, "Usuário");
    await byTestId(page, "edit-account-button").click();
    const sheet = byTestId(page, "edit-account-sheet");
    await byTestId(sheet, "account-email").fill(newEmail);

    await byTestId(sheet, "form-submit").click();
    await expect(
      text(sheet, "Informe a senha atual para alterar o e-mail."),
    ).toBeVisible();

    await byTestId(sheet, "account-current-password").fill("senha-errada");
    await byTestId(sheet, "form-submit").click();
    await expect(text(sheet, "Senha atual incorreta.")).toBeVisible();

    await byTestId(sheet, "account-current-password").fill(user.password);
    await byTestId(sheet, "form-submit").click();
    await expect(byTestId(page, "profile-hero")).toContainText(newEmail);
  });

  test("valida a troca de senha antes de enviar", async ({
    user,
    loggedPage: page,
  }) => {
    await openTab(page, "Usuário");
    await byTestId(page, "change-password-button").click();
    const sheet = byTestId(page, "change-password-sheet");

    await byTestId(sheet, "form-submit").click();
    await expect(text(sheet, "Digite sua senha atual.")).toBeVisible();
    await expect(
      text(sheet, "A nova senha deve ter no mínimo 8 caracteres."),
    ).toBeVisible();

    await byTestId(sheet, "password-current").fill(user.password);
    await byTestId(sheet, "password-new").fill(user.password);
    await byTestId(sheet, "password-confirmation").fill("outra-coisa-123");
    await byTestId(sheet, "form-submit").click();
    await expect(
      text(sheet, "A nova senha deve ser diferente da atual."),
    ).toBeVisible();
    await expect(text(sheet, "As senhas não coincidem")).toBeVisible();

    await byTestId(sheet, "password-current").fill("senha-errada");
    await byTestId(sheet, "password-new").fill("nova-senha-456");
    await byTestId(sheet, "password-confirmation").fill("nova-senha-456");
    await byTestId(sheet, "form-submit").click();
    await expect(text(sheet, "Senha atual incorreta.")).toBeVisible();

    await byTestId(sheet, "form-cancel").click();
    await expect(sheet).toHaveCount(0);
  });

  test("troca a senha: a antiga para de funcionar e a nova entra", async ({
    user,
    loggedPage: page,
  }) => {
    const newPassword = "nova-senha-456";

    await openTab(page, "Usuário");
    await byTestId(page, "change-password-button").click();
    const sheet = byTestId(page, "change-password-sheet");
    await expect(sheet).toContainText("Seus outros aparelhos vão sair da conta.");
    await byTestId(sheet, "password-current").fill(user.password);
    await byTestId(sheet, "password-new").fill(newPassword);
    await byTestId(sheet, "password-confirmation").fill(newPassword);
    await byTestId(sheet, "form-submit").click();

    await expect(byTestId(page, "profile-notice")).toContainText("Senha atualizada");

    await signOutViaUi(page);
    await submitLogin(page, user.username, user.password);
    await expect(text(page, "Usuário ou senha inválidos.")).toBeVisible();

    await logInViaUi(page, { ...user, password: newPassword });
  });

  test("sai da conta e volta para a tela inicial", async ({
    loggedPage: page,
  }) => {
    await signOutViaUi(page);
    await page.reload();
    await expect(text(page, "Criar uma conta")).toBeVisible();
  });
});
