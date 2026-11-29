import { Lucide } from "@react-native-vector-icons/lucide";
import {
  type ComponentProps,
  type ComponentRef,
  forwardRef,
  useState,
} from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  type TextInputProps,
  View,
} from "react-native";
import { theme } from "@/config/theme";

export interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
  /** Regra do campo, embaixo dele. Com erro, o erro aparece no lugar. */
  hint?: string;
  /** Ícone do Lucide antes do texto (ex.: "mail" no campo de e-mail) */
  icon?: ComponentProps<typeof Lucide>["name"];
}

const Input = forwardRef<ComponentRef<typeof TextInput>, InputProps>(
  (
    {
      label,
      error,
      hint,
      icon,
      secureTextEntry,
      multiline,
      style,
      onFocus,
      onBlur,
      ...props
    },
    ref,
  ) => {
    const [isPasswordVisible, setIsPasswordVisible] = useState(false);
    const [isFocused, setIsFocused] = useState(false);

    const isSecure = secureTextEntry && !isPasswordVisible;

    return (
      <View style={styles.container}>
        {label && <Text style={styles.label}>{label}</Text>}
        <View
          style={[
            styles.inputContainer,
            isFocused && styles.inputFocused,
            !!error && styles.inputError,
            props.editable === false && styles.inputDisabled,
          ]}
        >
          {icon && (
            <Lucide
              name={icon}
              size={18}
              // Acende junto com a borda quando o campo está em foco
              color={isFocused ? theme.colors.primary : theme.colors.subtle}
              style={[styles.icon, multiline && styles.iconMultiline]}
            />
          )}
          <TextInput
            ref={ref}
            placeholderTextColor={theme.colors.placeholder}
            multiline={multiline}
            style={[styles.input, multiline && styles.multiline, style]}
            secureTextEntry={isSecure}
            onFocus={(event) => {
              setIsFocused(true);
              onFocus?.(event);
            }}
            onBlur={(event) => {
              setIsFocused(false);
              onBlur?.(event);
            }}
            autoCapitalize="none"
            {...props}
          />
          {secureTextEntry && (
            <Pressable
              testID="password-visibility"
              onPress={() => setIsPasswordVisible((prev) => !prev)}
              style={styles.eyeButton}
              hitSlop={8}
              accessibilityRole="button"
              // Só ícone: o leitor de tela precisa do nome da ação
              accessibilityLabel={
                isPasswordVisible ? "Ocultar senha" : "Mostrar senha"
              }
            >
              <Lucide
                name={isPasswordVisible ? "eye-off" : "eye"}
                size={20}
                color={theme.colors.muted}
              />
            </Pressable>
          )}
        </View>
        {error && <Text style={styles.errorText}>{error}</Text>}
        {!error && hint && <Text style={styles.hintText}>{hint}</Text>}
      </View>
    );
  },
);

Input.displayName = "Input";

const styles = StyleSheet.create({
  container: {
    width: "100%",
    marginBottom: 16,
  },
  label: {
    fontFamily: theme.font.medium,
    fontSize: 14,
    color: theme.colors.label,
    marginBottom: 6,
  },
  inputContainer: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.inputBorder,
    borderRadius: 12,
    paddingHorizontal: 14,
  },
  inputFocused: {
    borderColor: theme.colors.primary,
  },
  inputError: {
    borderColor: theme.colors.dangerStrong,
  },
  // Travado enquanto o formulário salva
  inputDisabled: {
    backgroundColor: theme.colors.gray200,
  },
  input: {
    flex: 1,
    height: 48,
    fontFamily: theme.font.regular,
    fontSize: 15,
    color: theme.colors.text,
  },
  // Altura livre: com altura fixa a primeira linha ficava cortada
  multiline: {
    height: undefined,
    minHeight: 96,
    paddingTop: 12,
    paddingBottom: 12,
    textAlignVertical: "top",
  },
  icon: {
    marginRight: 10,
  },
  // No campo de várias linhas o ícone fica na altura da primeira linha
  iconMultiline: {
    alignSelf: "flex-start",
    marginTop: 14,
  },
  eyeButton: {
    paddingLeft: 8,
    paddingVertical: 4,
  },
  hintText: {
    fontFamily: theme.font.regular,
    fontSize: 11,
    lineHeight: 15,
    color: theme.colors.muted,
    marginTop: 4,
  },
  errorText: {
    fontFamily: theme.font.regular,
    fontSize: 12,
    color: theme.colors.dangerStrong,
    marginTop: 4,
  },
});

export default Input;
