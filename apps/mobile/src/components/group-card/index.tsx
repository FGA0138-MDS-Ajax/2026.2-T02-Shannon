import { Lucide } from "@react-native-vector-icons/lucide";
import type { ComponentProps } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { groupRoleLabels, groupStatusLabels } from "@/config/group-labels";
import { theme } from "@/config/theme";
import type { GroupListItem } from "@/services/types/groups";

interface Tone {
  background: string;
  text: string;
  muted: string;
  chip: string;
}

const TONES: Tone[] = [
  {
    background: theme.colors.primary,
    text: theme.colors.surface,
    muted: "rgba(255, 255, 255, 0.82)",
    chip: "rgba(255, 255, 255, 0.22)",
  },
  {
    background: theme.colors.primarySoft,
    text: theme.colors.text,
    muted: theme.colors.textSecondary,
    chip: "rgba(255, 255, 255, 0.7)",
  },
  {
    background: theme.colors.hero,
    text: theme.colors.onHero,
    muted: theme.colors.onHeroMuted,
    chip: theme.colors.heroRaised,
  },
  {
    background: theme.colors.gray100,
    text: theme.colors.text,
    muted: theme.colors.textSecondary,
    chip: "rgba(255, 255, 255, 0.7)",
  },
  {
    background: theme.colors.warningSoft,
    text: theme.colors.text,
    muted: theme.colors.textSecondary,
    chip: "rgba(255, 255, 255, 0.7)",
  },
];

const ENDED_TONE: Tone = {
  background: theme.colors.gray200,
  text: theme.colors.textSecondary,
  muted: theme.colors.muted,
  chip: "rgba(255, 255, 255, 0.7)",
};

function toneFor(group: GroupListItem): Tone {
  if (group.status === "ended") return ENDED_TONE;
  let hash = 0;
  for (const char of group.id) hash = (hash * 31 + char.charCodeAt(0)) | 0;
  return TONES[Math.abs(hash) % TONES.length];
}

function membersLabel(count: number) {
  return `${count} ${count === 1 ? "integrante" : "integrantes"}`;
}

export interface GroupCardProps {
  group: GroupListItem;
  onPress?: () => void;
}

export default function GroupCard({ group, onPress }: GroupCardProps) {
  const tone = toneFor(group);

  return (
    <Pressable
      testID={`group-card-${group.id}`}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Grupo ${group.name}`}
      style={({ pressed }) => [
        styles.tile,
        { backgroundColor: tone.background },
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.top}>
        <View style={[styles.icon, { backgroundColor: tone.chip }]}>
          <Lucide name="users" size={20} color={tone.text} />
        </View>
        <View style={styles.badges}>
          <View style={[styles.badge, { backgroundColor: tone.chip }]}>
            <Text style={[styles.badgeText, { color: tone.text }]}>
              {groupStatusLabels[group.status]}
            </Text>
          </View>
          {group.my_role === "admin" && (
            <View style={[styles.badge, { backgroundColor: tone.chip }]}>
              <Text style={[styles.badgeText, { color: tone.text }]}>
                {groupRoleLabels.admin}
              </Text>
            </View>
          )}
        </View>
      </View>

      <View>
        <Text style={[styles.name, { color: tone.text }]} numberOfLines={2}>
          {group.name}
        </Text>
        <Text style={[styles.members, { color: tone.muted }]}>
          {membersLabel(group.members_count)}
        </Text>
      </View>
    </Pressable>
  );
}

export interface GroupActionTileProps {
  icon: ComponentProps<typeof Lucide>["name"];
  label: string;
  onPress: () => void;
  testID?: string;
}

export function GroupActionTile({
  icon,
  label,
  onPress,
  testID,
}: GroupActionTileProps) {
  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.tile,
        styles.actionTile,
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.actionIcon}>
        <Lucide name={icon} size={22} color={theme.colors.text} />
      </View>
      <Text style={styles.actionLabel}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: {
    aspectRatio: 1,
    borderRadius: theme.radius.xl,
    padding: 16,
    justifyContent: "space-between",
  },
  pressed: {
    opacity: 0.85,
  },
  top: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  badges: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "flex-end",
    gap: 6,
    flexShrink: 1,
  },
  icon: {
    width: 40,
    height: 40,
    borderRadius: theme.radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  badge: {
    borderRadius: theme.radius.pill,
    paddingVertical: 3,
    paddingHorizontal: 10,
  },
  badgeText: {
    fontFamily: theme.font.medium,
    fontSize: 12,
  },
  name: {
    fontFamily: theme.font.bold,
    fontSize: 19,
    lineHeight: 25,
    marginBottom: 4,
  },
  members: {
    fontFamily: theme.font.regular,
    fontSize: 13,
  },
  actionTile: {
    alignItems: "center",
    justifyContent: "center",
    gap: 14,
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: theme.colors.subtle,
  },
  actionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.colors.gray200,
  },
  actionLabel: {
    fontFamily: theme.font.semiBold,
    fontSize: 14,
    color: theme.colors.text,
    textAlign: "center",
    paddingHorizontal: 8,
  },
});
