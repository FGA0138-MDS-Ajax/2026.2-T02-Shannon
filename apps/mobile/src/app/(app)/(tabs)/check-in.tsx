import { Lucide } from "@react-native-vector-icons/lucide";
import { router } from "expo-router";
import { useMemo, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import useSWR from "swr";
import Button from "@/components/button";
import Calendar from "@/components/calendar";
import CheckInItem from "@/components/check-in-item";
import {
  ErrorBanner,
  FloatingAction,
  HeroLayout,
  Loading,
  SectionHeader,
} from "@/components/ui";
import { theme } from "@/config/theme";
import { usePullToRefresh } from "@/hooks/usePullToRefresh";
import { useRefreshOnFocus } from "@/hooks/useRefreshOnFocus";
import { getErrorMessage } from "@/services/api-errors";
import { checkInKeys, listUserCheckIns } from "@/services/check-ins-api";
import type { CheckIn, CheckInsPage } from "@/services/types/habits";
import {
  formatDate,
  parseApiDate,
  startOfToday,
  toApiDate,
} from "@/utils/date";

// Os 100 check-ins mais recentes marcam os dias no calendário. A API pagina
// por quantidade, não por mês: meses antigos com mais registros ficam vazios.
const LIST_PARAMS = { page: 1, page_size: 100 };

// Espaço para o último check-in não ficar atrás do botão flutuante
const FLOATING_SPACE = 100;

/** Junta as páginas `[{ "2026-11-25": [...] }]` num mapa data → check-ins. */
function groupByDate(page?: CheckInsPage): Record<string, CheckIn[]> {
  return Object.assign({}, ...(page?.items ?? []));
}

export default function CheckInScreen() {
  const todayStr = useMemo(() => toApiDate(startOfToday()), []);
  const [selectedDate, setSelectedDate] = useState(todayStr);

  const {
    data,
    error,
    isLoading,
    mutate: refreshCheckIns,
  } = useSWR<CheckInsPage>(checkInKeys.list(LIST_PARAMS), () =>
    listUserCheckIns(LIST_PARAMS),
  );

  useRefreshOnFocus(refreshCheckIns);
  const pull = usePullToRefresh(() => refreshCheckIns());

  const checkInsByDate = useMemo(() => groupByDate(data), [data]);
  const selectedCheckIns = checkInsByDate[selectedDate] ?? [];
  const formattedDate = formatDate(parseApiDate(selectedDate));
  const dateLabel =
    selectedDate === todayStr ? `hoje, ${formattedDate}` : formattedDate;

  const renderList = () => {
    if (isLoading && !data) return <Loading />;

    // Aviso curto, sem card: o dia vazio não precisa ocupar meia tela
    if (selectedCheckIns.length === 0) {
      return (
        <View testID="empty-check-ins" style={styles.empty}>
          <Lucide name="calendar" size={20} color={theme.colors.subtle} />
          <View style={styles.emptyTexts}>
            <Text style={styles.emptyTitle}>Nenhum check-in neste dia</Text>
            <Text style={styles.emptyMessage}>
              Toque no botão abaixo para registrar seu check-in e manter seus
              hábitos em dia!
            </Text>
          </View>
        </View>
      );
    }

    return (
      <View style={styles.list} testID="selected-day-check-ins">
        {selectedCheckIns.map((checkIn) => (
          <CheckInItem
            key={checkIn.id}
            checkIn={checkIn}
            onPress={() => router.push(`/check-ins/${checkIn.id}`)}
            onPhotoExpired={() => refreshCheckIns()}
          />
        ))}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <HeroLayout
        testID="check-in-screen"
        hero={
          // O calendário fica no escuro, como a semana no cabeçalho da Home
          <View style={styles.hero}>
            <Text style={styles.title} accessibilityRole="header">
              Meus check-ins
            </Text>
            <View style={styles.calendar}>
              <Calendar
                variant="hero"
                checkInDates={Object.keys(checkInsByDate)}
                selectedDate={selectedDate}
                onSelectDate={setSelectedDate}
              />
            </View>
          </View>
        }
        bottomSpace={FLOATING_SPACE}
        refreshing={pull.refreshing}
        onRefresh={pull.onRefresh}
      >
        {error && (
          <ErrorBanner
            message={getErrorMessage(error)}
            onRetry={() => refreshCheckIns()}
          />
        )}

        <SectionHeader
          title={`Check-ins de ${dateLabel}`}
          count={
            selectedCheckIns.length > 0 ? selectedCheckIns.length : undefined
          }
        />
        {renderList()}
      </HeroLayout>

      <FloatingAction>
        <Button
          testID="new-check-in-button"
          width="full"
          onPress={() => router.push("/check-ins/create")}
        >
          Check-in
        </Button>
      </FloatingAction>
    </View>
  );
}

const styles = StyleSheet.create({
  // Mesmo fundo do cabeçalho, para não piscar ao trocar de aba
  container: {
    flex: 1,
    backgroundColor: theme.colors.hero,
  },
  // Mesmas margens do cabeçalho da Home
  hero: {
    paddingHorizontal: theme.spacing.screen,
    paddingTop: 20,
    paddingBottom: 28,
  },
  title: {
    fontFamily: theme.font.bold,
    fontSize: 30,
    color: theme.colors.onHero,
  },
  // Em telas largas o calendário não estica: os dias ficariam enormes
  calendar: {
    marginTop: 20,
    width: "100%",
    maxWidth: theme.layout.form,
    alignSelf: "center",
  },
  list: {
    gap: 12,
  },
  empty: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    paddingVertical: 4,
  },
  emptyTexts: {
    flex: 1,
    gap: 4,
  },
  emptyTitle: {
    fontFamily: theme.font.semiBold,
    fontSize: 15,
    color: theme.colors.text,
  },
  emptyMessage: {
    fontFamily: theme.font.regular,
    fontSize: 13,
    lineHeight: 19,
    color: theme.colors.muted,
  },
});
