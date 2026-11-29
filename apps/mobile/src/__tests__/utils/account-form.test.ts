import { ApiError } from "@/services/api";
import {
  type AccountValues,
  accountValuesFrom,
  buildUserUpdate,
  hasAccountChanges,
  mapAccountError,
  validateAccount,
} from "@/utils/account-form";

const user = {
  id: "u1",
  name: "Breno Silva",
  username: "breno.silva",
  email: "breno@email.com",
};

function valuesWith(changes: Partial<AccountValues>): AccountValues {
  return { ...accountValuesFrom(user), ...changes };
}

describe("buildUserUpdate", () => {
  it("sends only the changed field", () => {
    expect(buildUserUpdate(user, valuesWith({ name: "Breno S." }))).toEqual({
      name: "Breno S.",
    });
  });

  it("normalizes like the API before comparing", () => {
    // Só espaços e maiúsculas: para a API é o mesmo valor, então nada muda
    const values = valuesWith({
      name: "  Breno Silva ",
      username: " Breno.Silva ",
      email: "BRENO@email.com ",
    });

    expect(buildUserUpdate(user, values)).toEqual({});
    expect(hasAccountChanges(user, values)).toBe(false);
  });

  it("sends the current password together with a new e-mail", () => {
    const values = valuesWith({
      email: "novo@email.com",
      currentPassword: " senha com espaço ",
    });

    expect(buildUserUpdate(user, values)).toEqual({
      email: "novo@email.com",
      // A senha vai como foi digitada: espaço faz parte dela
      current_password: " senha com espaço ",
    });
  });

  it("never sends null", () => {
    const update = buildUserUpdate(user, valuesWith({ username: "breno.mov" }));

    expect(Object.values(update)).not.toContain(null);
    expect(update).toEqual({ username: "breno.mov" });
  });
});

describe("validateAccount", () => {
  it("accepts the current data", () => {
    expect(validateAccount(user, accountValuesFrom(user))).toEqual({});
  });

  it.each([
    ["empty name", { name: "   " }, "name"],
    ["name over 100", { name: "a".repeat(101) }, "name"],
    ["short username", { username: "ab" }, "username"],
    ["long username", { username: "a".repeat(31) }, "username"],
    ["username with a space", { username: "breno silva" }, "username"],
    ["username with a dash", { username: "breno-silva" }, "username"],
    ["invalid e-mail", { email: "breno@" }, "email"],
  ])("refuses %s", (_, changes, field) => {
    expect(validateAccount(user, valuesWith(changes))).toHaveProperty(field);
  });

  it("asks for the current password when the e-mail changes", () => {
    const errors = validateAccount(
      user,
      valuesWith({ email: "novo@email.com" }),
    );

    expect(errors.currentPassword).toBe(
      "Informe a senha atual para alterar o e-mail.",
    );
  });
});

describe("mapAccountError", () => {
  it("puts a wrong current password (400) on the password field", () => {
    const error = new ApiError("Senha atual incorreta.", 400, {
      detail: "Senha atual incorreta.",
    });

    expect(mapAccountError(error)).toEqual({
      fields: { currentPassword: "Senha atual incorreta." },
    });
  });

  it.each([
    ["Username já cadastrado.", "username"],
    ["E-mail já cadastrado.", "email"],
  ])("puts the 409 %s on its field", (detail, field) => {
    const error = new ApiError(detail, 409, { detail });

    expect(mapAccountError(error).fields).toEqual({ [field]: detail });
  });

  it("uses the 422 loc and drops the Pydantic prefix", () => {
    const error = new ApiError("x", 422, {
      detail: [
        { loc: ["body", "username"], msg: "String should match pattern" },
        { loc: ["body"], msg: "Value error, Informe ao menos um campo." },
      ],
    });

    expect(mapAccountError(error)).toEqual({
      fields: { username: "String should match pattern" },
      form: "Informe ao menos um campo.",
    });
  });

  it("sends network and rate-limit errors to the form banner", () => {
    expect(mapAccountError(new TypeError("Network request failed"))).toEqual({
      fields: {},
      form: "Não foi possível conectar ao servidor. Verifique sua internet.",
    });
    expect(
      mapAccountError(new ApiError("x", 429, { detail: [] })).form,
    ).toMatch(/Muitas tentativas/);
  });
});
