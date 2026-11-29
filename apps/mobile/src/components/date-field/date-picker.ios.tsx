import DateTimePicker from "@expo/ui/community/datetime-picker";
import { useState } from "react";
import { Pressable, StyleSheet } from "react-native";
import Button from "@/components/button";
import { Sheet } from "@/components/ui";
import { theme } from "@/config/theme";
import type { DatePickerProps } from "./date-picker";

/**
 * No iOS o picker é sempre embutido na tela: o estilo padrão mostra só um
 * campo compacto, que abre o calendário num segundo toque. Aqui o calendário
 * completo (`inline`) abre numa folha; o dia tocado só vale ao confirmar.
 */
export default function DatePicker({
  value,
  minimumDate,
  onChange,
  children,
  style,
  testID,
}: DatePickerProps) {
  // Dia marcado no calendário, ainda não confirmado (null = fechado)
  const [draft, setDraft] = useState<Date | null>(null);

  return (
    <>
      <Pressable
        testID={testID}
        onPress={() => setDraft(value ?? minimumDate)}
        accessibilityRole="button"
        style={style}
      >
        {children}
      </Pressable>
      <Sheet visible={draft !== null} onClose={() => setDraft(null)}>
        {draft && (
          <>
            <DateTimePicker
              value={draft}
              mode="date"
              display="inline"
              minimumDate={minimumDate}
              accentColor={theme.colors.primary}
              locale="pt_BR"
              // O app é sempre claro: no modo escuro do sistema o calendário
              // ficaria com texto branco sobre a folha clara
              themeVariant="light"
              onValueChange={(_event, date) => setDraft(date)}
            />
            <Button
              testID={testID ? `${testID}-confirm` : undefined}
              variant="primary"
              width="full"
              style={styles.confirm}
              onPress={() => {
                onChange(draft);
                setDraft(null);
              }}
            >
              Confirmar
            </Button>
          </>
        )}
      </Sheet>
    </>
  );
}

const styles = StyleSheet.create({
  confirm: {
    marginTop: 16,
  },
});
