import type { ReactNode } from "react";
import { ScrollView, StyleSheet } from "react-native";

export interface FormScrollProps {
  /** Campos e, por último, o botão de ação (rola junto, não fica preso embaixo) */
  children: ReactNode;
}

/**
 * Área rolável dos formulários. Cabendo na tela, o formulário fica no meio da
 * altura; maior que ela (ou com o teclado aberto), rola normalmente.
 */
export function FormScroll({ children }: FormScrollProps) {
  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      // Android: esmaece as bordas da rolagem e, ao focar um campo, rola até
      // ele com essa folga (sem ela a borda de baixo do campo ficava cortada)
      fadingEdgeLength={24}
    >
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    justifyContent: "center",
    paddingVertical: 16,
  },
});
