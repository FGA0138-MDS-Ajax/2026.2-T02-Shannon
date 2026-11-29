import { useCallback } from "react";
import useSWR from "swr";
import { getProfile, statisticsKeys } from "@/services/statistics-api";

/** Resumo da aba Usuário: sequências e total de check-ins. */
export function useProfile() {
  const { data, error, mutate } = useSWR(statisticsKeys.profile(), getProfile);

  // Estável entre renders, para o useRefreshOnFocus não recarregar em loop
  const refetch = useCallback(() => mutate(), [mutate]);

  let status: "loading" | "error" | "success" = "loading";
  // Com dado em cache, o erro de uma recarga não esconde os números
  if (data) status = "success";
  else if (error) status = "error";

  return { data, status, refetch };
}
