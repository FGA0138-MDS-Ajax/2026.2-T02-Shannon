import { fireEvent, render, waitFor } from "@testing-library/react-native";
import { EditAccountSheet } from "@/components/profile";
import { useSession } from "@/hooks/useSession";
import { updateAccount } from "@/services/account-api";
import { ApiError } from "@/services/api";

jest.mock("@/hooks/useSession", () => ({ useSession: jest.fn() }));
jest.mock("@/services/account-api", () => ({ updateAccount: jest.fn() }));

const mockUseSession = useSession as jest.MockedFunction<typeof useSession>;
const mockUpdateAccount = updateAccount as jest.MockedFunction<
  typeof updateAccount
>;
const mockUpdateUser = jest.fn();

const user = {
  id: "u1",
  name: "Breno Silva",
  username: "breno.silva",
  email: "breno@email.com",
};

beforeEach(() => {
  jest.clearAllMocks();
  mockUseSession.mockReturnValue({
    updateUser: mockUpdateUser,
  } as unknown as ReturnType<typeof useSession>);
});

async function renderSheet() {
  const onSaved = jest.fn();
  const onClose = jest.fn();
  const screen = await render(
    <EditAccountSheet
      visible
      user={user}
      onClose={onClose}
      onSaved={onSaved}
    />,
  );
  return { screen, onSaved, onClose };
}

describe("EditAccountSheet", () => {
  it("starts with the current data and saving disabled", async () => {
    const { screen } = await renderSheet();

    expect(screen.getByDisplayValue("Breno Silva")).toBeTruthy();
    expect(screen.getByDisplayValue("breno.silva")).toBeTruthy();
    expect(screen.getByDisplayValue("breno@email.com")).toBeTruthy();
    expect(screen.queryByTestId("account-current-password")).toBeNull();

    await fireEvent.press(screen.getByTestId("form-submit"));
    expect(mockUpdateAccount).not.toHaveBeenCalled();
  });

  it("saves only the name and updates the session", async () => {
    const updated = { ...user, name: "Breno S." };
    mockUpdateAccount.mockResolvedValue(updated);
    const { screen, onSaved } = await renderSheet();

    await fireEvent.changeText(screen.getByTestId("account-name"), "Breno S.");
    await fireEvent.press(screen.getByTestId("form-submit"));

    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect(mockUpdateAccount).toHaveBeenCalledWith({ name: "Breno S." });
    expect(mockUpdateUser).toHaveBeenCalledWith(updated);
  });

  it("asks for the current password when the e-mail changes", async () => {
    const { screen } = await renderSheet();

    await fireEvent.changeText(
      screen.getByTestId("account-email"),
      "novo@email.com",
    );
    expect(screen.getByTestId("account-current-password")).toBeTruthy();

    await fireEvent.press(screen.getByTestId("form-submit"));

    expect(
      screen.getByText("Informe a senha atual para alterar o e-mail."),
    ).toBeTruthy();
    expect(mockUpdateAccount).not.toHaveBeenCalled();
  });

  it("confirms a new username before saving", async () => {
    mockUpdateAccount.mockResolvedValue({ ...user, username: "breno.mov" });
    const { screen, onSaved } = await renderSheet();

    await fireEvent.changeText(
      screen.getByTestId("account-username"),
      "Breno.Mov",
    );
    await fireEvent.press(screen.getByTestId("form-submit"));

    expect(screen.getByText("Mudar seu username?")).toBeTruthy();
    expect(screen.getByText("@breno.silva → @breno.mov")).toBeTruthy();
    expect(mockUpdateAccount).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByText("Continuar"));

    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect(mockUpdateAccount).toHaveBeenCalledWith({ username: "breno.mov" });
  });

  it("goes back to the form from the username confirmation", async () => {
    const { screen } = await renderSheet();

    await fireEvent.changeText(
      screen.getByTestId("account-username"),
      "breno.mov",
    );
    await fireEvent.press(screen.getByTestId("form-submit"));
    await fireEvent.press(screen.getByText("Voltar para edição"));

    expect(screen.getByDisplayValue("breno.mov")).toBeTruthy();
    expect(mockUpdateAccount).not.toHaveBeenCalled();
  });

  it("shows a taken username on the username field", async () => {
    mockUpdateAccount.mockRejectedValue(
      new ApiError("Username já cadastrado.", 409, {
        detail: "Username já cadastrado.",
      }),
    );
    const { screen, onSaved } = await renderSheet();

    await fireEvent.changeText(screen.getByTestId("account-username"), "caio");
    await fireEvent.press(screen.getByTestId("form-submit"));
    await fireEvent.press(screen.getByText("Continuar"));

    expect(await screen.findByText("Username já cadastrado.")).toBeTruthy();
    // Voltou para o formulário, com o valor digitado
    expect(screen.getByDisplayValue("caio")).toBeTruthy();
    expect(onSaved).not.toHaveBeenCalled();
  });

  it("shows a wrong current password on its field", async () => {
    mockUpdateAccount.mockRejectedValue(
      new ApiError("Senha atual incorreta.", 400, {
        detail: "Senha atual incorreta.",
      }),
    );
    const { screen } = await renderSheet();

    await fireEvent.changeText(
      screen.getByTestId("account-email"),
      "novo@email.com",
    );
    await fireEvent.changeText(
      screen.getByTestId("account-current-password"),
      "errada123",
    );
    await fireEvent.press(screen.getByTestId("form-submit"));

    expect(await screen.findByText("Senha atual incorreta.")).toBeTruthy();
    expect(mockUpdateUser).not.toHaveBeenCalled();
  });

  it("shows a network error in the banner", async () => {
    mockUpdateAccount.mockRejectedValue(
      new TypeError("Network request failed"),
    );
    const { screen } = await renderSheet();

    await fireEvent.changeText(screen.getByTestId("account-name"), "Breno S.");
    await fireEvent.press(screen.getByTestId("form-submit"));

    expect(await screen.findByText("Não foi possível salvar.")).toBeTruthy();
  });

  it("closes on cancel", async () => {
    const { screen, onClose } = await renderSheet();

    await fireEvent.press(screen.getByTestId("form-cancel"));

    expect(onClose).toHaveBeenCalled();
  });
});

describe("password field", () => {
  it("shows and hides the password with the eye button", async () => {
    const { screen } = await renderSheet();
    await fireEvent.changeText(
      screen.getByTestId("account-email"),
      "novo@email.com",
    );
    const field = screen.getByTestId("account-current-password");

    expect(field.props.secureTextEntry).toBe(true);
    await fireEvent.press(screen.getByLabelText("Mostrar senha"));
    expect(field.props.secureTextEntry).toBe(false);
    expect(screen.getByLabelText("Ocultar senha")).toBeTruthy();
  });
});
