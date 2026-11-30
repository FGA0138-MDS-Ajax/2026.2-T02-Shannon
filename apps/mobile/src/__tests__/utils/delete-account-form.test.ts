import { ApiError } from "@/services/api";
import { mapDeleteAccountError } from "@/utils/delete-account-form";

describe("mapDeleteAccountError", () => {
  it("puts a wrong password on the password field", () => {
    const error = new ApiError("Senha atual incorreta.", 400, {
      detail: "Senha atual incorreta.",
    });

    expect(mapDeleteAccountError(error)).toEqual({
      password: "Senha atual incorreta.",
    });
  });

  it("puts a 422 about the password on the field", () => {
    const error = new ApiError("Erro", 422, {
      detail: [
        {
          loc: ["body", "current_password"],
          msg: "String should have at least 1 character",
        },
      ],
    });

    expect(mapDeleteAccountError(error)).toEqual({
      password: "String should have at least 1 character",
    });
  });

  it("shows a 422 without a field on the form", () => {
    const error = new ApiError("Erro", 422, {
      detail: [{ loc: ["body"], msg: "Field required" }],
    });

    expect(mapDeleteAccountError(error).form).toBeDefined();
    expect(mapDeleteAccountError(error).password).toBeUndefined();
  });

  it("shows the wait time from a 429 on the form", () => {
    const detail = "Muitas tentativas. Tente novamente em 899 segundos.";
    const error = new ApiError(detail, 429, { detail });

    expect(mapDeleteAccountError(error)).toEqual({ form: detail });
  });

  it("explains a network failure", () => {
    expect(mapDeleteAccountError(new TypeError("Network")).form).toBe(
      "Não foi possível conectar ao servidor. Verifique sua internet.",
    );
  });
});
