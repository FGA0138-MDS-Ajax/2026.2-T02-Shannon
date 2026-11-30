import { StyleSheet, Text, View } from "react-native";
import Button from "@/components/button";
import {
  type CheckInFieldErrors,
  CheckInFields,
  type CheckInFieldValues,
} from "@/components/forms/check-in-fields";
import { FormScroll } from "@/components/forms/form-scroll";
import { ErrorBanner } from "@/components/ui";
import { theme } from "@/config/theme";
import PhotoField, { type PhotoFieldProps } from "./photo-field";

export interface DetailsStepProps {
  values: CheckInFieldValues;
  errors: CheckInFieldErrors;
  formError: string | null;
  habitCount: number;
  submitting: boolean;
  onChange: (values: CheckInFieldValues) => void;
  onSubmit: () => void;
  photo: Omit<PhotoFieldProps, "disabled">;
}

// Etapa 3: título, descrição, duração e a foto opcional do check-in
export default function DetailsStep({
  values,
  errors,
  formError,
  habitCount,
  submitting,
  onChange,
  onSubmit,
  photo,
}: DetailsStepProps) {
  return (
    <FormScroll align="top">
      {formError && <ErrorBanner message={formError} />}
      <CheckInFields values={values} errors={errors} onChange={onChange} />
      <PhotoField {...photo} disabled={submitting} />

      <View style={styles.footer}>
        <Text style={styles.count}>
          {habitCount} {habitCount === 1 ? "hábito" : "hábitos"}
        </Text>
        <Button
          testID="submit-button"
          // Travado durante o envio para não criar check-in duplicado
          disabled={submitting || photo.preparing}
          onPress={onSubmit}
        >
          {submitting ? "Enviando..." : "Enviar"}
        </Button>
      </View>
    </FormScroll>
  );
}

const styles = StyleSheet.create({
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 16,
  },
  count: {
    fontFamily: theme.font.regular,
    fontSize: 14,
    color: theme.colors.muted,
  },
});
