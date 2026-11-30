import { router } from "expo-router";
import { useState } from "react";
import AuthLayout from "@/components/auth-layout";
import Input from "@/components/input";
import { useSession } from "@/hooks/useSession";
import { getFormErrors } from "@/services/api-errors";

export default function SignupScreen() {
  const { signUp } = useSession();
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const clearFieldError = (field: string) => {
    setFieldErrors((prev) => {
      if (!(field in prev)) return prev;
      const { [field]: _, ...rest } = prev;
      return rest;
    });
  };

  const handleSubmit = async () => {
    setErrorMessage(null);
    setFieldErrors({});

    const trimmedName = name.trim();
    const trimmedUsername = username.trim().toLowerCase();
    const trimmedEmail = email.trim().toLowerCase();

    try {
      setSubmitting(true);
      await signUp({
        name: trimmedName,
        username: trimmedUsername,
        email: trimmedEmail,
        password,
      });
      router.replace("/(app)/(tabs)");
    } catch (err: unknown) {
      const { fieldErrors: nextFieldErrors, formError } = getFormErrors(err);
      setFieldErrors(nextFieldErrors);
      setErrorMessage(formError);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Criar conta"
      subtitle="Comece sua jornada para construir hábitos melhores."
      error={errorMessage}
      submitLabel="Criar minha conta"
      submittingLabel="Cadastrando..."
      submitting={submitting}
      onSubmit={handleSubmit}
      footer={{
        text: "Já tem uma conta?",
        linkLabel: "Entrar",
        onPress: () => router.replace("/(auth)/login"),
      }}
    >
      <Input
        label="Nome completo"
        icon="user"
        placeholder="Seu Nome"
        value={name}
        onChangeText={(value) => {
          setName(value);
          clearFieldError("name");
        }}
        error={fieldErrors.name}
        autoCapitalize="words"
        returnKeyType="next"
      />

      <Input
        label="Nome de usuário"
        icon="at-sign"
        placeholder="ex: pedro_silva"
        value={username}
        onChangeText={(value) => {
          setUsername(value);
          clearFieldError("username");
        }}
        error={fieldErrors.username}
        autoCapitalize="none"
        returnKeyType="next"
      />

      <Input
        label="E-mail"
        icon="mail"
        placeholder="seu@email.com"
        value={email}
        onChangeText={(value) => {
          setEmail(value);
          clearFieldError("email");
        }}
        error={fieldErrors.email}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        returnKeyType="next"
      />

      <Input
        label="Senha"
        icon="lock"
        placeholder="Mínimo de 8 caracteres"
        value={password}
        onChangeText={(value) => {
          setPassword(value);
          clearFieldError("password");
        }}
        error={fieldErrors.password}
        secureTextEntry
        autoComplete="new-password"
        returnKeyType="done"
        onSubmitEditing={handleSubmit}
      />
    </AuthLayout>
  );
}
