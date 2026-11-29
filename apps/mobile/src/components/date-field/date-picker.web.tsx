import { StyleSheet, View } from "react-native";
import { parseApiDate, toApiDate } from "@/utils/date";
import type { DatePickerProps } from "./date-picker";

/**
 * Na web o `DateTimePicker` não existe: um `<input type="date">` transparente
 * fica por cima do botão. No celular o toque cai direto nele e o navegador
 * abre o próprio calendário; no desktop o clique chama `showPicker()`, que
 * precisa rodar dentro do gesto do usuário (por isso não pode ser num efeito).
 */
export default function DatePicker({
  value,
  minimumDate,
  onChange,
  children,
  style,
  testID,
}: DatePickerProps) {
  return (
    <View style={[style, styles.anchor]}>
      {children}
      <input
        data-testid={testID}
        type="date"
        value={value ? toApiDate(value) : ""}
        min={toApiDate(minimumDate)}
        onClick={(event) => {
          try {
            event.currentTarget.showPicker();
          } catch {
            // Sem `showPicker`: o navegador abre o calendário sozinho no toque
          }
        }}
        onChange={(event) => {
          // Vazio quando o usuário limpa o campo; "Remover" cuida disso
          if (event.target.value) onChange(parseApiDate(event.target.value));
        }}
        style={inputStyle}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  anchor: {
    position: "relative",
  },
});

// Cobre o botão inteiro, invisível, para receber o toque
const inputStyle = {
  position: "absolute",
  inset: 0,
  width: "100%",
  height: "100%",
  margin: 0,
  padding: 0,
  border: 0,
  opacity: 0,
  cursor: "pointer",
  // Sem `appearance: none` o Safari do iOS ignora a altura do input
  appearance: "none",
  WebkitAppearance: "none",
} as const;
