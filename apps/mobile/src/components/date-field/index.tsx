import { Pressable, StyleSheet, Text, View } from "react-native";
import { theme } from "@/config/theme";
import { formatDate, startOfToday } from "@/utils/date";
import DatePicker from "./date-picker";

export interface DateFieldProps {
  label: string;
  value: Date | null;
  onChange: (date: Date | null) => void;
  minimumDate?: Date;
  placeholder?: string;
  error?: string;
  testID?: string;
}

export default function DateField({
  label,
  value,
  onChange,
  minimumDate,
  placeholder = "Escolher data",
  error,
  testID,
}: DateFieldProps) {
  const minimum = minimumDate ?? startOfToday();

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.row}>
        <DatePicker
          testID={testID}
          value={value}
          minimumDate={minimum}
          onChange={onChange}
          style={[styles.button, !!error && styles.buttonError]}
        >
          <Text style={[styles.buttonText, !value && styles.placeholder]}>
            {value ? formatDate(value) : placeholder}
          </Text>
        </DatePicker>
        {value && (
          <Pressable onPress={() => onChange(null)} hitSlop={8}>
            <Text style={styles.remove}>Remover</Text>
          </Pressable>
        )}
      </View>
      {error && <Text style={styles.error}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  label: {
    fontFamily: theme.font.medium,
    fontSize: 14,
    color: theme.colors.label,
    marginBottom: 6,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  button: {
    flex: 1,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.inputBorder,
    borderRadius: theme.radius.md,
    paddingVertical: 12,
    // Mesmo recuo do texto dos Inputs (padding da caixa + o do TextInput)
    paddingHorizontal: 18,
  },
  buttonError: {
    borderColor: theme.colors.dangerStrong,
  },
  buttonText: {
    fontFamily: theme.font.regular,
    fontSize: 15,
    color: theme.colors.text,
  },
  placeholder: {
    color: theme.colors.placeholder,
  },
  remove: {
    fontFamily: theme.font.medium,
    fontSize: 14,
    color: theme.colors.primaryDark,
  },
  error: {
    fontFamily: theme.font.regular,
    fontSize: 12,
    color: theme.colors.dangerStrong,
    marginTop: 4,
  },
});
