import { fireEvent, render, waitFor } from "@testing-library/react-native";
import { Alert, type AlertButton } from "react-native";
import UserScreen from "@/app/(app)/(tabs)/user";
import { useProfile } from "@/hooks/useProfile";
import { useSession } from "@/hooks/useSession";
import { deleteAccount } from "@/services/account-api";
import type { UserProfile } from "@/services/types/statistics";

jest.mock("expo-router", () => ({
  useFocusEffect: jest.fn(),
  router: { push: jest.fn(), back: jest.fn() },
}));

jest.mock("@/hooks/useSession", () => ({
  useSession: jest.fn(),
}));

jest.mock("@/hooks/useProfile", () => ({
  useProfile: jest.fn(),
}));

jest.mock("@/services/account-api", () => ({
  ...jest.requireActual("@/services/account-api"),
  deleteAccount: jest.fn(),
}));

const mockDeleteAccount = jest.mocked(deleteAccount);
const mockUseSession = useSession as jest.MockedFunction<typeof useSession>;
const mockUseProfile = useProfile as jest.MockedFunction<typeof useProfile>;

const mockSignOut = jest.fn();
const mockRefetch = jest.fn();

const user = {
  id: "usr-123",
  name: "João Silva",
  email: "joao@example.com",
  username: "joaosilva",
};

const profile: UserProfile = {
  id: "usr-123",
  name: "João Silva",
  username: "joaosilva",
  activity_streak: { current: 12, best: 21 },
  check_ins_total: 148,
};

function mockSession(currentUser: typeof user | null = user) {
  mockUseSession.mockReturnValue({
    user: currentUser,
    session: currentUser
      ? { accessToken: "token", refreshToken: "refresh", exp: 1 }
      : null,
    isLoading: !currentUser,
    signIn: jest.fn(),
    signUp: jest.fn(),
    signOut: mockSignOut,
    refreshSession: jest.fn(),
    updateUser: jest.fn(),
  });
}

function mockProfile(
  status: "loading" | "error" | "success",
  data?: UserProfile,
) {
  mockUseProfile.mockReturnValue({
    data,
    status,
    refetch: mockRefetch,
  } as unknown as ReturnType<typeof useProfile>);
}

beforeEach(() => {
  jest.clearAllMocks();
  mockSession();
});

describe("UserScreen", () => {
  it("shows the user from the session in the header", async () => {
    mockProfile("loading");

    const screen = await render(<UserScreen />);

    expect(screen.getByText("Usuário")).toBeTruthy();
    expect(screen.getByText("João Silva")).toBeTruthy();
    expect(screen.getByText("@joaosilva")).toBeTruthy();
    expect(screen.getByText("joao@example.com")).toBeTruthy();
  });

  it("shows the streaks and the check-in total", async () => {
    mockProfile("success", profile);

    const screen = await render(<UserScreen />);

    expect(screen.getByText("12")).toBeTruthy();
    expect(screen.getByText("21")).toBeTruthy();
    expect(screen.getByText("148")).toBeTruthy();
    expect(screen.getByText("Continue no seu ritmo.")).toBeTruthy();
  });

  it("shows zeros as a fresh start for a new account, not as an error", async () => {
    mockProfile("success", {
      ...profile,
      activity_streak: { current: 0, best: 0 },
      check_ins_total: 0,
    });

    const screen = await render(<UserScreen />);

    expect(screen.getAllByText("0")).toHaveLength(3);
    expect(screen.getByText("Todo começo conta.")).toBeTruthy();
    expect(screen.queryByTestId("profile-summary-error")).toBeNull();
  });

  it("shows the loading state while the summary arrives", async () => {
    mockProfile("loading");

    const screen = await render(<UserScreen />);

    expect(screen.getByText("Preparando seu resumo...")).toBeTruthy();
    expect(screen.getByText("Seu ritmo está chegando.")).toBeTruthy();
  });

  it("shows the error and retries", async () => {
    mockProfile("error");

    const screen = await render(<UserScreen />);

    expect(
      screen.getByText("Não foi possível carregar seu resumo."),
    ).toBeTruthy();
    await fireEvent.press(screen.getByText("Tentar novamente"));
    expect(mockRefetch).toHaveBeenCalledTimes(1);
  });

  it("keeps the account actions in every state", async () => {
    mockProfile("error");

    const screen = await render(<UserScreen />);

    expect(screen.getByText("Editar conta")).toBeTruthy();
    expect(screen.getByText("Trocar senha")).toBeTruthy();
    expect(screen.getByText("Sair")).toBeTruthy();
  });

  it("opens the edit account sheet", async () => {
    mockProfile("success", profile);

    const screen = await render(<UserScreen />);
    await fireEvent.press(screen.getByTestId("edit-account-button"));

    expect(screen.getByText("Seus dados, do seu jeito.")).toBeTruthy();
    expect(screen.getByDisplayValue("joao@example.com")).toBeTruthy();
  });

  it("opens the change password sheet", async () => {
    mockProfile("success", profile);

    const screen = await render(<UserScreen />);
    await fireEvent.press(screen.getByTestId("change-password-button"));

    expect(
      screen.getByText("Uma nova senha para cuidar da sua conta."),
    ).toBeTruthy();
  });

  it("asks before signing out and signs out on confirm", async () => {
    mockProfile("success", profile);
    mockSignOut.mockResolvedValueOnce(undefined);
    const alertSpy = jest
      .spyOn(Alert, "alert")
      .mockImplementation((_title, _message, buttons) => {
        (buttons as AlertButton[] | undefined)
          ?.find((button) => button.text === "Sair")
          ?.onPress?.();
      });

    const screen = await render(<UserScreen />);
    await fireEvent.press(screen.getByTestId("logout-button"));

    expect(alertSpy).toHaveBeenCalledWith(
      "Sair da conta?",
      expect.any(String),
      expect.any(Array),
    );
    await waitFor(() => {
      expect(mockSignOut).toHaveBeenCalledTimes(1);
    });
  });

  it("does not sign out when the confirmation is cancelled", async () => {
    mockProfile("success", profile);
    jest.spyOn(Alert, "alert").mockImplementation(() => {});

    const screen = await render(<UserScreen />);
    await fireEvent.press(screen.getByTestId("logout-button"));

    expect(mockSignOut).not.toHaveBeenCalled();
  });

  it("signs out right after the account is deleted", async () => {
    mockProfile("success", profile);
    mockDeleteAccount.mockResolvedValueOnce(undefined);

    const screen = await render(<UserScreen />);
    await fireEvent.press(screen.getByTestId("delete-account-button"));
    await fireEvent.changeText(
      screen.getByTestId("delete-account-password"),
      "senha",
    );
    await fireEvent.press(screen.getByTestId("form-submit"));

    await waitFor(() => {
      expect(mockSignOut).toHaveBeenCalledTimes(1);
    });
  });

  it("shows only a loading indicator while there is no user", async () => {
    mockSession(null);
    mockProfile("loading");

    const screen = await render(<UserScreen />);

    expect(screen.getByTestId("user-loading")).toBeTruthy();
    expect(screen.queryByText("Usuário")).toBeNull();
    expect(screen.queryByText("Sair")).toBeNull();
  });
});
