import { fireEvent, render, waitFor } from "@testing-library/react-native";
import { DeleteAccountSheet } from "@/components/profile";
import { deleteAccount } from "@/services/account-api";
import { ApiError } from "@/services/api";

jest.mock("@/services/account-api", () => ({ deleteAccount: jest.fn() }));

const mockDeleteAccount = jest.mocked(deleteAccount);

beforeEach(() => {
  jest.clearAllMocks();
});

async function renderSheet() {
  const onDeleted = jest.fn();
  const onClose = jest.fn();
  const screen = await render(
    <DeleteAccountSheet visible onClose={onClose} onDeleted={onDeleted} />,
  );
  return { screen, onDeleted, onClose };
}

describe("DeleteAccountSheet", () => {
  it("warns that it cannot be undone and explains the groups rule", async () => {
    const { screen } = await renderSheet();

    expect(screen.getByText("Não dá para desfazer.")).toBeTruthy();
    expect(
      screen.getByText(/o integrante mais antigo passa a ser admin/),
    ).toBeTruthy();
  });

  it("asks for the password before calling the API", async () => {
    const { screen } = await renderSheet();

    await fireEvent.press(screen.getByTestId("form-submit"));

    expect(screen.getByText("Digite sua senha para confirmar.")).toBeTruthy();
    expect(mockDeleteAccount).not.toHaveBeenCalled();
  });

  it("sends the password as typed and reports the deletion", async () => {
    mockDeleteAccount.mockResolvedValue(undefined);
    const { screen, onDeleted } = await renderSheet();

    await fireEvent.changeText(
      screen.getByTestId("delete-account-password"),
      " senha ",
    );
    await fireEvent.press(screen.getByTestId("form-submit"));

    await waitFor(() => expect(onDeleted).toHaveBeenCalledTimes(1));
    expect(mockDeleteAccount).toHaveBeenCalledWith({
      current_password: " senha ",
    });
  });

  it("keeps the sheet open with the error on a wrong password", async () => {
    mockDeleteAccount.mockRejectedValue(
      new ApiError("Senha atual incorreta.", 400, {
        detail: "Senha atual incorreta.",
      }),
    );
    const { screen, onDeleted } = await renderSheet();

    await fireEvent.changeText(
      screen.getByTestId("delete-account-password"),
      "errada",
    );
    await fireEvent.press(screen.getByTestId("form-submit"));

    expect(await screen.findByText("Senha atual incorreta.")).toBeTruthy();
    expect(onDeleted).not.toHaveBeenCalled();
    expect(screen.getByTestId("form-submit")).toBeTruthy();
  });

  it("shows how long to wait after too many attempts", async () => {
    const detail = "Muitas tentativas. Tente novamente em 899 segundos.";
    mockDeleteAccount.mockRejectedValue(new ApiError(detail, 429, { detail }));
    const { screen } = await renderSheet();

    await fireEvent.changeText(
      screen.getByTestId("delete-account-password"),
      "senha",
    );
    await fireEvent.press(screen.getByTestId("form-submit"));

    expect(await screen.findByText(detail)).toBeTruthy();
    expect(screen.getByText("Não foi possível excluir.")).toBeTruthy();
  });

  it("starts with an empty password every time it opens", async () => {
    const onClose = jest.fn();
    const screen = await render(
      <DeleteAccountSheet visible onClose={onClose} onDeleted={jest.fn()} />,
    );
    await fireEvent.changeText(
      screen.getByTestId("delete-account-password"),
      "senha",
    );

    await screen.rerender(
      <DeleteAccountSheet
        visible={false}
        onClose={onClose}
        onDeleted={jest.fn()}
      />,
    );
    await screen.rerender(
      <DeleteAccountSheet visible onClose={onClose} onDeleted={jest.fn()} />,
    );

    expect(screen.getByTestId("delete-account-password").props.value).toBe("");
  });
});
