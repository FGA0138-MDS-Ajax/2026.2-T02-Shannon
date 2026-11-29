import { fireEvent, render, waitFor } from "@testing-library/react-native";
import { ChangePasswordSheet } from "@/components/profile";
import { changePassword } from "@/services/account-api";
import { ApiError } from "@/services/api";

jest.mock("@/services/account-api", () => ({ changePassword: jest.fn() }));

const mockChangePassword = changePassword as jest.MockedFunction<
  typeof changePassword
>;

beforeEach(() => {
  jest.clearAllMocks();
});

async function renderSheet() {
  const onSaved = jest.fn();
  const onClose = jest.fn();
  const screen = await render(
    <ChangePasswordSheet visible onClose={onClose} onSaved={onSaved} />,
  );
  return { screen, onSaved, onClose };
}

async function fillForm(
  screen: Awaited<ReturnType<typeof renderSheet>>["screen"],
  confirmation = "NovoRitmo!2026",
) {
  await fireEvent.changeText(
    screen.getByTestId("password-current"),
    "senha-atual",
  );
  await fireEvent.changeText(
    screen.getByTestId("password-new"),
    "NovoRitmo!2026",
  );
  await fireEvent.changeText(
    screen.getByTestId("password-confirmation"),
    confirmation,
  );
}

describe("ChangePasswordSheet", () => {
  it("warns that the other devices will be signed out", async () => {
    const { screen } = await renderSheet();

    expect(
      screen.getByText("Seus outros aparelhos vão sair da conta."),
    ).toBeTruthy();
  });

  it("sends the three fields and reports success", async () => {
    mockChangePassword.mockResolvedValue(undefined);
    const { screen, onSaved } = await renderSheet();

    await fillForm(screen);
    await fireEvent.press(screen.getByTestId("form-submit"));

    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect(mockChangePassword).toHaveBeenCalledWith({
      current_password: "senha-atual",
      new_password: "NovoRitmo!2026",
      new_password_confirmation: "NovoRitmo!2026",
    });
  });

  it("checks the confirmation before calling the API", async () => {
    const { screen } = await renderSheet();

    await fillForm(screen, "OutraSenha!2026");
    await fireEvent.press(screen.getByTestId("form-submit"));

    expect(screen.getByText("As senhas não coincidem")).toBeTruthy();
    expect(mockChangePassword).not.toHaveBeenCalled();
  });

  it("shows a wrong current password on its field and stays open", async () => {
    mockChangePassword.mockRejectedValue(
      new ApiError("Senha atual incorreta.", 400, {
        detail: "Senha atual incorreta.",
      }),
    );
    const { screen, onSaved, onClose } = await renderSheet();

    await fillForm(screen);
    await fireEvent.press(screen.getByTestId("form-submit"));

    expect(await screen.findByText("Senha atual incorreta.")).toBeTruthy();
    expect(onSaved).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("shows a network error in the banner", async () => {
    mockChangePassword.mockRejectedValue(
      new TypeError("Network request failed"),
    );
    const { screen } = await renderSheet();

    await fillForm(screen);
    await fireEvent.press(screen.getByTestId("form-submit"));

    expect(await screen.findByText("Não foi possível salvar.")).toBeTruthy();
  });

  it("closes on cancel", async () => {
    const { screen, onClose } = await renderSheet();

    await fireEvent.press(screen.getByTestId("form-cancel"));

    expect(onClose).toHaveBeenCalled();
  });
});
