import { ApiError } from "@/services/api";
import {
  mapPasswordError,
  type PasswordValues,
  toPasswordChange,
  validatePassword,
} from "@/utils/password-form";

const valid: PasswordValues = {
  currentPassword: "senha-atual",
  newPassword: "NovoRitmo!2026",
  confirmation: "NovoRitmo!2026",
};

describe("validatePassword", () => {
  it("accepts a valid change", () => {
    expect(validatePassword(valid)).toEqual({});
  });

  it("requires the current password", () => {
    expect(validatePassword({ ...valid, currentPassword: "" })).toHaveProperty(
      "currentPassword",
    );
  });

  it("refuses a new password under 8 characters", () => {
    const errors = validatePassword({
      ...valid,
      newPassword: "curta",
      confirmation: "curta",
    });

    expect(errors.newPassword).toBe(
      "A nova senha deve ter no mínimo 8 caracteres.",
    );
  });

  it("counts the 72-byte limit in bytes, not letters", () => {
    // 40 letras, mas "ç" ocupa 2 bytes: 80 bytes passa do limite
    const long = "ç".repeat(40);

    expect(
      validatePassword({ ...valid, newPassword: long, confirmation: long })
        .newPassword,
    ).toBe("A nova senha está longa demais.");
  });

  it("refuses a new password equal to the current one", () => {
    const errors = validatePassword({
      currentPassword: "mesma-senha",
      newPassword: "mesma-senha",
      confirmation: "mesma-senha",
    });

    expect(errors.newPassword).toBe(
      "A nova senha deve ser diferente da atual.",
    );
  });

  it("refuses a confirmation that does not match", () => {
    expect(
      validatePassword({ ...valid, confirmation: "outra-senha" }).confirmation,
    ).toBe("As senhas não coincidem");
  });
});

describe("toPasswordChange", () => {
  it("keeps the passwords exactly as typed", () => {
    expect(
      toPasswordChange({
        currentPassword: " com espaço ",
        newPassword: "nova senha 1",
        confirmation: "nova senha 1",
      }),
    ).toEqual({
      current_password: " com espaço ",
      new_password: "nova senha 1",
      new_password_confirmation: "nova senha 1",
    });
  });
});

describe("mapPasswordError", () => {
  it("puts a wrong current password (400) on its field", () => {
    const error = new ApiError("Senha atual incorreta.", 400, {
      detail: "Senha atual incorreta.",
    });

    expect(mapPasswordError(error)).toEqual({
      fields: { currentPassword: "Senha atual incorreta." },
    });
  });

  it("puts the API's body-level 422 messages on the right field", () => {
    const error = new ApiError("x", 422, {
      detail: [
        {
          loc: ["body"],
          msg: "Value error, A confirmação não confere com a nova senha.",
        },
      ],
    });

    expect(mapPasswordError(error).fields).toEqual({
      confirmation: "A confirmação não confere com a nova senha.",
    });
  });

  it("uses the 422 loc for field errors", () => {
    const error = new ApiError("x", 422, {
      detail: [
        {
          loc: ["body", "new_password"],
          msg: "A senha deve ter no máximo 72 bytes.",
        },
      ],
    });

    expect(mapPasswordError(error).fields).toEqual({
      newPassword: "A senha deve ter no máximo 72 bytes.",
    });
  });

  it("sends rate limit to the form banner", () => {
    expect(
      mapPasswordError(new ApiError("x", 429, { detail: [] })).form,
    ).toMatch(/Muitas tentativas/);
  });
});
