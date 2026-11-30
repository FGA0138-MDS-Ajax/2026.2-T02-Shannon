import {
  changePassword,
  deleteAccount,
  updateAccount,
} from "@/services/account-api";
import { API_URL, ApiError, setAuthHandlers } from "@/services/api";
import { getTokens, saveTokens } from "@/services/token-storage";

// Storage de mentira, mas que guarda de verdade: dá para conferir os tokens
// que ficaram salvos depois da troca de senha.
jest.mock("expo-secure-store", () => {
  const store: Record<string, string> = {};
  return {
    getItemAsync: jest.fn(async (key: string) => store[key] ?? null),
    setItemAsync: jest.fn(async (key: string, value: string) => {
      store[key] = value;
    }),
    deleteItemAsync: jest.fn(async (key: string) => {
      delete store[key];
    }),
  };
});

const mockFetch = jest.fn();
global.fetch = mockFetch;

function makeResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: jest.fn().mockResolvedValue(body),
  } as unknown as Response;
}

function lastCall(): { url: string; method: string; body: unknown } {
  const [url, init] = mockFetch.mock.calls[mockFetch.mock.calls.length - 1];
  return {
    url: url.replace(API_URL, ""),
    method: init.method,
    body: JSON.parse(init.body),
  };
}

const handlers = { onTokensRefreshed: jest.fn(), onAuthFailure: jest.fn() };

const user = {
  id: "u1",
  name: "Maria S.",
  username: "maria",
  email: "maria@exemplo.com",
};

const passwordBody = {
  current_password: "senha-atual",
  new_password: "senha-nova-123",
  new_password_confirmation: "senha-nova-123",
};

beforeEach(async () => {
  jest.clearAllMocks();
  setAuthHandlers(handlers);
  await saveTokens({
    accessToken: "old-access",
    refreshToken: "old-refresh",
    exp: 1,
  });
});

afterEach(() => setAuthHandlers(null));

describe("updateAccount", () => {
  it("sends only the given fields and returns the updated user", async () => {
    mockFetch.mockResolvedValue(makeResponse(user));

    const result = await updateAccount({ name: "Maria S." });

    expect(lastCall()).toEqual({
      url: "/auth/session/me",
      method: "PATCH",
      body: { name: "Maria S." },
    });
    expect(result).toEqual(user);
  });

  it("keeps the session on a wrong current password (400)", async () => {
    mockFetch.mockResolvedValue(
      makeResponse({ detail: "Senha atual incorreta." }, 400),
    );

    await expect(
      updateAccount({ email: "novo@exemplo.com", current_password: "errada" }),
    ).rejects.toMatchObject({ status: 400, message: "Senha atual incorreta." });

    // 400 não é 401: nada de refresh, nada de logout
    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(handlers.onAuthFailure).not.toHaveBeenCalled();
    expect(await getTokens()).toMatchObject({ refreshToken: "old-refresh" });
  });

  it("surfaces a taken username as a 409 ApiError", async () => {
    mockFetch.mockResolvedValue(
      makeResponse({ detail: "Username já cadastrado." }, 409),
    );

    const error = await updateAccount({ username: "caio" }).catch((e) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(409);
  });
});

describe("changePassword", () => {
  it("replaces both stored tokens and tells the session", async () => {
    mockFetch.mockResolvedValue(
      makeResponse({
        access_token: "new-access",
        refresh_token: "new-refresh",
        exp: 99,
      }),
    );

    await changePassword(passwordBody);

    expect(lastCall()).toEqual({
      url: "/auth/session/me/password",
      method: "PUT",
      body: passwordBody,
    });
    const stored = {
      accessToken: "new-access",
      refreshToken: "new-refresh",
      exp: 99,
    };
    expect(await getTokens()).toEqual(stored);
    expect(handlers.onTokensRefreshed).toHaveBeenCalledWith(stored);
  });

  it("keeps the old tokens and the session on a wrong current password", async () => {
    mockFetch.mockResolvedValue(
      makeResponse({ detail: "Senha atual incorreta." }, 400),
    );

    await expect(changePassword(passwordBody)).rejects.toMatchObject({
      status: 400,
    });

    expect(await getTokens()).toMatchObject({ refreshToken: "old-refresh" });
    expect(handlers.onTokensRefreshed).not.toHaveBeenCalled();
    expect(handlers.onAuthFailure).not.toHaveBeenCalled();
  });
});

describe("deleteAccount", () => {
  it("sends the password exactly as typed, spaces included", async () => {
    mockFetch.mockResolvedValue(makeResponse(null, 204));

    await expect(
      deleteAccount({ current_password: " senha atual " }),
    ).resolves.toBeUndefined();

    expect(lastCall()).toEqual({
      url: "/auth/session/me",
      method: "DELETE",
      body: { current_password: " senha atual " },
    });
  });

  it("keeps the session on a wrong password (400)", async () => {
    mockFetch.mockResolvedValue(
      makeResponse({ detail: "Senha atual incorreta." }, 400),
    );

    await expect(
      deleteAccount({ current_password: "errada" }),
    ).rejects.toMatchObject({ status: 400, message: "Senha atual incorreta." });

    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(handlers.onAuthFailure).not.toHaveBeenCalled();
    expect(await getTokens()).toMatchObject({ refreshToken: "old-refresh" });
  });

  it("surfaces too many attempts as a 429 ApiError", async () => {
    mockFetch.mockResolvedValue(
      makeResponse(
        { detail: "Muitas tentativas. Tente novamente em 899 segundos." },
        429,
      ),
    );

    const error = await deleteAccount({ current_password: "x" }).catch(
      (e) => e,
    );

    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(429);
  });
});
