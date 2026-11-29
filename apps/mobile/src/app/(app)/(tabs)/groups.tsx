import { router } from "expo-router";
import { useState } from "react";
import { FlatList, RefreshControl, StyleSheet, View } from "react-native";
import useSWR from "swr";
import GroupCard, { GroupActionTile } from "@/components/group-card";
import {
  type ChipOption,
  EmptyState,
  ErrorBanner,
  FilterChips,
  Loading,
  Screen,
  ScreenHeader,
} from "@/components/ui";
import { theme } from "@/config/theme";
import { useRefreshOnFocus } from "@/hooks/useRefreshOnFocus";
import { request } from "@/services/api";
import { getErrorMessage } from "@/services/api-errors";
import { groupKeys } from "@/services/groups-api";
import type { GroupListItem, GroupStatus } from "@/services/types/groups";

const filters: ChipOption<GroupStatus>[] = [
  { value: "active", label: "Ativos" },
  { value: "ended", label: "Encerrados" },
];

// Os blocos de criar e entrar fazem parte da grade, depois dos grupos
type GridItem =
  | { kind: "group"; group: GroupListItem }
  | { kind: "create" }
  | { kind: "join" };

const GAP = 12;

export default function GroupsScreen() {
  const [filter, setFilter] = useState<GroupStatus>("active");
  const {
    data: groups,
    error,
    isLoading,
    isValidating,
    mutate: refreshGroups,
  } = useSWR<GroupListItem[]>(groupKeys.list, request);

  useRefreshOnFocus(refreshGroups);

  // A API devolve todos de uma vez: o filtro é só local
  const visible = groups?.filter((group) => group.status === filter) ?? [];
  const items: GridItem[] = [
    ...visible.map((group) => ({ kind: "group" as const, group })),
    // Criar e entrar só fazem sentido entre os ativos
    ...(filter === "active"
      ? [{ kind: "create" as const }, { kind: "join" as const }]
      : []),
  ];

  const renderItem = (item: GridItem) => {
    switch (item.kind) {
      case "group":
        return (
          <GroupCard
            group={item.group}
            onPress={() => router.push(`/groups/${item.group.id}`)}
          />
        );
      case "create":
        return (
          <GroupActionTile
            testID="create-group-button"
            icon="plus"
            label="Criar grupo"
            onPress={() => router.push("/groups/create")}
          />
        );
      case "join":
        return (
          <GroupActionTile
            testID="join-group-button"
            icon="hash"
            label="Entrar com código"
            onPress={() => router.push("/groups/join")}
          />
        );
    }
  };

  const renderContent = () => {
    if (isLoading && !groups) return <Loading testID="groups-loading" fill />;

    if (error && !groups) {
      return (
        <ErrorBanner
          message={getErrorMessage(error)}
          onRetry={() => refreshGroups()}
        />
      );
    }

    return (
      <FlatList
        data={items}
        numColumns={2}
        keyExtractor={(item) =>
          item.kind === "group" ? item.group.id : item.kind
        }
        renderItem={({ item }) => (
          <View style={styles.cell}>{renderItem(item)}</View>
        )}
        style={styles.grid}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          visible.length === 0 ? (
            filter === "active" ? (
              <EmptyState
                testID="groups-empty"
                icon="users"
                title="Nenhum grupo ativo"
                message="Crie um grupo ou entre com o código de convite de um amigo para acompanhar hábitos juntos."
              />
            ) : (
              <EmptyState
                testID="groups-empty"
                icon="archive"
                title="Nenhum grupo encerrado"
              />
            )
          ) : undefined
        }
        refreshControl={
          <RefreshControl
            refreshing={isValidating && !isLoading}
            onRefresh={() => {
              refreshGroups();
            }}
            colors={[theme.colors.primary]}
            tintColor={theme.colors.primary}
          />
        }
      />
    );
  };

  return (
    <Screen>
      <ScreenHeader
        title="Grupos"
        subtitle="Constância é melhor com companhia."
      />

      <View style={styles.filters}>
        <FilterChips options={filters} value={filter} onChange={setFilter} />
      </View>

      <View style={styles.content}>{renderContent()}</View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  filters: {
    marginBottom: 16,
  },
  content: {
    flex: 1,
  },
  // Cada célula tem meia folga de cada lado; a grade compensa nas bordas
  grid: {
    marginHorizontal: -GAP / 2,
  },
  list: {
    paddingBottom: 24,
  },
  cell: {
    width: "50%",
    padding: GAP / 2,
  },
});
