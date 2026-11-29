import DateTimePicker from "@expo/ui/community/datetime-picker";
import { type ReactNode, useState } from "react";
import { Pressable, type StyleProp, type ViewStyle } from "react-native";
import { theme } from "@/config/theme";

export interface DatePickerProps {
  value: Date | null;
  minimumDate: Date;
  onChange: (date: Date) => void;
  /** Conteúdo do botão que abre o calendário. */
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/**
 * Botão que abre o calendário do sistema. Android: diálogo do Material.
 * iOS e web têm versões próprias (date-picker.ios.tsx, date-picker.web.tsx).
 */
export default function DatePicker({
  value,
  minimumDate,
  onChange,
  children,
  style,
  testID,
}: DatePickerProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <Pressable
        testID={testID}
        onPress={() => setIsOpen(true)}
        accessibilityRole="button"
        style={style}
      >
        {children}
      </Pressable>
      {isOpen && (
        <DateTimePicker
          value={value ?? minimumDate}
          mode="date"
          minimumDate={minimumDate}
          presentation="dialog"
          accentColor={theme.colors.primary}
          onValueChange={(_event, date) => {
            setIsOpen(false);
            onChange(date);
          }}
          onDismiss={() => setIsOpen(false)}
        />
      )}
    </>
  );
}
