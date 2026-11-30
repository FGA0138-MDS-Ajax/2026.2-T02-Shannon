import type { ReactNode } from "react";
import { ScrollView, StyleSheet } from "react-native";

export interface FormScrollProps {
  /** Campos e, por último, o botão de ação (rola junto, não fica preso embaixo) */
  children: ReactNode;
  /**
   * `top` começa os campos logo abaixo do cabeçalho (ex.: passo do fluxo de
   * check-in, em que os passos anteriores também começam no alto).
   */
  align?: "center" | "top";
}

/**
 * Área rolável dos formulários. Cabendo na tela, o formulário fica no meio da
 * altura; maior que ela (ou com o teclado aberto), rola normalmente.
 */
export function FormScroll({ children, align = "center" }: FormScrollProps) {
  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={[styles.content, align === "top" && styles.top]}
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
  top: {
    justifyContent: "flex-start",
  },
});
