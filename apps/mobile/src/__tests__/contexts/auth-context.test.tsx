import { act, renderHook, waitFor } from "@testing-library/react-native";
import { Image } from "expo-image";
import type { ReactNode } from "react";
import { SessionProvider, useSession } from "@/contexts/auth-context";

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

jest.mock("expo-image", () => ({
  Image: {
    clearMemoryCache: jest.fn(async () => true),
    clearDiskCache: jest.fn(async () => true),
  },
}));

const mockFetch = jest.fn();
global.fetch = mockFetch;

function makeResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: jest.fn().mockResolvedValue(body),
  } as unknown as Response;
}

function make204(): Response {
  return {
    ok: true,
    status: 204,
    json: jest.fn().mockRejectedValue(new Error("no body")),
  } as unknown as Response;
}

const fakeUser = {
  id: "u1",
  name: "Ana",
  username: "ana",
  email: "ana@test.com",
};

const fakeTokenResponse = {
  access_token: "acc-token",
  refresh_token: "ref-token",
  exp: 9999999999,
};

const fakeSignupResponse = {
  user: fakeUser,
  token: fakeTokenResponse,
};

function wrapper({ children }: { children: ReactNode }) {
  return <SessionProvider>{children}</SessionProvider>;
}

function getSecureStore() {
  return jest.requireMock("expo-secure-store");
}

beforeEach(() => {
  jest.clearAllMocks();
  // Por padrão: storage vazio (sem sessão persistida)
  getSecureStore().getItemAsync.mockResolvedValue(null);
});

describe("SessionProvider", () => {
  it("should end with user=null when there are no tokens in the storage", async () => {
    const { result } = await renderHook(() => useSession(), { wrapper });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.user).toBeNull();
    expect(result.current.session).toBeNull();
  });

  it("should restore session when there are valid tokens in the storage and getMe is successful", async () => {
    getSecureStore().getItemAsync.mockResolvedValue(
      JSON.stringify({
        accessToken: "acc-token",
        refreshToken: "ref-token",
        exp: 9999999999,
      }),
    );
    mockFetch.mockResolvedValueOnce(makeResponse(fakeUser));

    const { result } = await renderHook(() => useSession(), { wrapper });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.user).toEqual(fakeUser);
    expect(result.current.session).toMatchObject({
      accessToken: "acc-token",
      refreshToken: "ref-token",
    });
  });

  it("should attempt refresh when the access token is expired and the refresh is successful", async () => {
    getSecureStore().getItemAsync.mockResolvedValue(
      JSON.stringify({
        accessToken: "expired-acc",
        refreshToken: "valid-ref",
        exp: 1,
      }),
    );

    // 1ª chamada: getMe falha (access expirado)
    mockFetch.mockResolvedValueOnce(
      makeResponse({ detail: "Unauthorized" }, 401),
    );
    // 2ª chamada: refresh retorna novos tokens
    mockFetch.mockResolvedValueOnce(makeResponse(fakeTokenResponse));
    // 3ª chamada: getMe com novo access token
    mockFetch.mockResolvedValueOnce(makeResponse(fakeUser));

    const { result } = await renderHook(() => useSession(), { wrapper });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.user).toEqual(fakeUser);
    expect(result.current.session?.accessToken).toBe("acc-token");
  });

  it("should clear session when both access and refresh tokens are invalid", async () => {
    getSecureStore().getItemAsync.mockResolvedValue(
      JSON.stringify({
        accessToken: "bad-acc",
        refreshToken: "bad-ref",
        exp: 1,
      }),
    );

    mockFetch.mockResolvedValueOnce(
      makeResponse({ detail: "Unauthorized" }, 401),
    );
    mockFetch.mockResolvedValueOnce(
      makeResponse({ detail: "Unauthorized" }, 401),
    );

    const { result } = await renderHook(() => useSession(), { wrapper });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.user).toBeNull();
    expect(result.current.session).toBeNull();
    expect(getSecureStore().deleteItemAsync).toHaveBeenCalled();
    // Fotos de check-in não podem ficar para a próxima conta no celular
    expect(Image.clearMemoryCache).toHaveBeenCalled();
    expect(Image.clearDiskCache).toHaveBeenCalled();
  });

  it("should keep the stored tokens when the refresh is rate limited on startup", async () => {
    getSecureStore().getItemAsync.mockResolvedValue(
      JSON.stringify({
        accessToken: "expired-acc",
        refreshToken: "valid-ref",
        exp: 1,
      }),
    );

    mockFetch.mockResolvedValueOnce(
      makeResponse({ detail: "Unauthorized" }, 401),
    );
    mockFetch.mockResolvedValueOnce(
      makeResponse({ detail: "Muitas tentativas." }, 429),
    );

    const { result } = await renderHook(() => useSession(), { wrapper });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    // Sem sessão em memória (vai para o login), mas os tokens continuam
    // guardados para a próxima abertura.
    expect(result.current.user).toBeNull();
    expect(result.current.session).toBeNull();
    expect(getSecureStore().deleteItemAsync).not.toHaveBeenCalled();
  });

  it("should clear the session when the refresh works but getMe fails on startup", async () => {
    getSecureStore().getItemAsync.mockResolvedValue(
      JSON.stringify({
        accessToken: "expired-acc",
        refreshToken: "valid-ref",
        exp: 1,
      }),
    );

    mockFetch.mockResolvedValueOnce(
      makeResponse({ detail: "Unauthorized" }, 401),
    );
    mockFetch.mockResolvedValueOnce(makeResponse(fakeTokenResponse));
    mockFetch.mockResolvedValueOnce(makeResponse({ detail: "boom" }, 500));

    const { result } = await renderHook(() => useSession(), { wrapper });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.session).toBeNull();
    expect(getSecureStore().deleteItemAsync).toHaveBeenCalled();
  });
});

describe("SessionProvider — signIn", () => {
  it("should sign in with success and update user and session, persisting tokens", async () => {
    mockFetch
      .mockResolvedValueOnce(makeResponse(fakeTokenResponse))
      .mockResolvedValueOnce(makeResponse(fakeUser));

    const { result } = await renderHook(() => useSession(), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    await act(async () => {
      await result.current.signIn({ login: "ana", password: "senha123" });
    });

    expect(result.current.user).toEqual(fakeUser);
    expect(result.current.session?.accessToken).toBe("acc-token");
    expect(getSecureStore().setItemAsync).toHaveBeenCalled();
  });

  it("should fail to sign in with invalid credentials and not change the state", async () => {
    mockFetch.mockResolvedValueOnce(
      makeResponse({ detail: "Credenciais inválidas." }, 401),
    );

    const { result } = await renderHook(() => useSession(), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    await expect(
      act(async () => {
        await result.current.signIn({ login: "errado", password: "errado" });
      }),
    ).rejects.toMatchObject({ status: 401 });

    expect(result.current.user).toBeNull();
    expect(result.current.session).toBeNull();
  });
});

describe("SessionProvider — signUp", () => {
  it("should sign up with success and persist tokens and populate user", async () => {
    mockFetch.mockResolvedValueOnce(makeResponse(fakeSignupResponse, 201));

    const { result } = await renderHook(() => useSession(), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    await act(async () => {
      await result.current.signUp({
        name: "Ana",
        username: "ana",
        email: "ana@test.com",
        password: "senha123",
      });
    });

    expect(result.current.user).toEqual(fakeUser);
    expect(result.current.session?.accessToken).toBe("acc-token");
    expect(getSecureStore().setItemAsync).toHaveBeenCalled();
  });

  it("should fail to sign up with duplicate data and not change the state", async () => {
    mockFetch.mockResolvedValueOnce(
      makeResponse({ detail: "Username já está em uso." }, 409),
    );

    const { result } = await renderHook(() => useSession(), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    await expect(
      act(async () => {
        await result.current.signUp({
          name: "Ana",
          username: "ana",
          email: "ana@test.com",
          password: "senha123",
        });
      }),
    ).rejects.toMatchObject({ status: 409 });

    expect(result.current.user).toBeNull();
    expect(result.current.session).toBeNull();
  });
});

describe("SessionProvider — signOut", () => {
  it("should sign out with an active session, calling /auth/logout and clearing the state and storage", async () => {
    mockFetch
      .mockResolvedValueOnce(makeResponse(fakeTokenResponse)) // login
      .mockResolvedValueOnce(makeResponse(fakeUser)) // getMe
      .mockResolvedValueOnce(make204()); // logout

    const { result } = await renderHook(() => useSession(), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    await act(async () => {
      await result.current.signIn({ login: "ana", password: "senha123" });
    });
    expect(result.current.user).toEqual(fakeUser);

    await act(async () => {
      await result.current.signOut();
    });

    expect(result.current.user).toBeNull();
    expect(result.current.session).toBeNull();

    const logoutCall = mockFetch.mock.calls[2] as [string, RequestInit];
    expect(logoutCall[0]).toContain("/auth/logout");
    expect(JSON.parse(logoutCall[1].body as string)).toEqual({
      refresh_token: "ref-token",
    });
    expect(getSecureStore().deleteItemAsync).toHaveBeenCalled();
  });

  it("should ignore network errors during signOut and still clear the local session", async () => {
    mockFetch
      .mockResolvedValueOnce(makeResponse(fakeTokenResponse))
      .mockResolvedValueOnce(makeResponse(fakeUser))
      .mockRejectedValueOnce(new Error("Network error"));

    const { result } = await renderHook(() => useSession(), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    await act(async () => {
      await result.current.signIn({ login: "ana", password: "senha123" });
    });

    // Não deve lançar erro mesmo com falha de rede
    await act(async () => {
      await result.current.signOut();
    });

    expect(result.current.user).toBeNull();
    expect(result.current.session).toBeNull();
  });
});

describe("SessionProvider — refreshSession", () => {
  it("should refresh the session with a valid token", async () => {
    const newTokenResponse = {
      access_token: "new-acc",
      refresh_token: "new-ref",
      exp: 9999999999,
    };
    const updatedUser = { ...fakeUser, name: "Ana Atualizada" };

    mockFetch
      .mockResolvedValueOnce(makeResponse(fakeTokenResponse)) // signIn login
      .mockResolvedValueOnce(makeResponse(fakeUser)) // signIn getMe
      .mockResolvedValueOnce(makeResponse(newTokenResponse)) // refresh
      .mockResolvedValueOnce(makeResponse(updatedUser)); // getMe após refresh

    const { result } = await renderHook(() => useSession(), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    await act(async () => {
      await result.current.signIn({ login: "ana", password: "senha123" });
    });

    await act(async () => {
      await result.current.refreshSession();
    });

    expect(result.current.session?.accessToken).toBe("new-acc");
    expect(result.current.user).toEqual(updatedUser);
  });

  it("U-12: refreshSession sem token não realiza nenhuma chamada de rede", async () => {
    const { result } = await renderHook(() => useSession(), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    const callsBefore = mockFetch.mock.calls.length;

    await act(async () => {
      await result.current.refreshSession();
    });

    expect(mockFetch.mock.calls.length).toBe(callsBefore);
  });

  it("should keep the session when refreshSession is rate limited", async () => {
    mockFetch
      .mockResolvedValueOnce(makeResponse(fakeTokenResponse)) // signIn login
      .mockResolvedValueOnce(makeResponse(fakeUser)) // signIn getMe
      .mockResolvedValueOnce(
        makeResponse({ detail: "Muitas tentativas." }, 429),
      ); // refresh

    const { result } = await renderHook(() => useSession(), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    await act(async () => {
      await result.current.signIn({ login: "ana", password: "senha123" });
    });
    getSecureStore().deleteItemAsync.mockClear();

    await act(async () => {
      await result.current.refreshSession();
    });

    expect(result.current.session?.accessToken).toBe("acc-token");
    expect(result.current.user).toEqual(fakeUser);
    expect(getSecureStore().deleteItemAsync).not.toHaveBeenCalled();
  });
});
