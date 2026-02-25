import React from "react";
import { StyleSheet, View, Pressable } from "react-native";
import { ThemedText } from "./themed-text";
import { ThemedView } from "./themed-view";
import { IconSymbol } from "./ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { Spacing, BorderRadius } from "@/constants/hortas-theme";

interface MetricCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon?: "leaf.fill" | "chart.bar.fill" | "location.fill" | "trophy.fill" | "calendar" | "clock.fill";
  trend?: "up" | "down" | "neutral";
  trendValue?: string;
  onPress?: () => void;
}

export function MetricCard({
  title,
  value,
  subtitle,
  icon = "leaf.fill",
  trend,
  trendValue,
  onPress,
}: MetricCardProps) {
  const colors = useColors();

  const getTrendColor = () => {
    if (trend === "up") return colors.success;
    if (trend === "down") return colors.error;
    return colors.muted;
  };

  const getTrendIcon = () => {
    if (trend === "up") return "arrow.up";
    if (trend === "down") return "arrow.down";
    return null;
  };

  const content = (
    <ThemedView style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.header}>
        <View style={[styles.iconContainer, { backgroundColor: colors.tint + "20" }]}>
          <IconSymbol name={icon} size={24} color={colors.tint} />
        </View>
        {trend && trendValue && (
          <View style={[styles.trendBadge, { backgroundColor: getTrendColor() + "20" }]}>
            {getTrendIcon() && (
              <IconSymbol name={getTrendIcon()!} size={12} color={getTrendColor()} />
            )}
            <ThemedText style={[styles.trendText, { color: getTrendColor() }]}>
              {trendValue}
            </ThemedText>
          </View>
        )}
      </View>
      
      <ThemedText style={[styles.title, { color: colors.muted }]}>{title}</ThemedText>
      <ThemedText style={[styles.value, { color: colors.foreground }]}>{value}</ThemedText>
      
      {subtitle && (
        <ThemedText style={[styles.subtitle, { color: colors.muted }]}>
          {subtitle}
        </ThemedText>
      )}
    </ThemedView>
  );

  if (onPress) {
    return (
      <Pressable onPress={onPress} style={({ pressed }) => [pressed && styles.pressed]}>
        {content}
      </Pressable>
    );
  }

  return content;
}

const styles = StyleSheet.create({
  card: {
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.sm,
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.sm,
    justifyContent: "center",
    alignItems: "center",
  },
  trendBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.sm,
    gap: 4,
  },
  trendText: {
    fontSize: 12,
    fontWeight: "600",
  },
  title: {
    fontSize: 14,
    marginBottom: 4,
  },
  value: {
    fontSize: 28,
    fontWeight: "bold",
    lineHeight: 34,
  },
  subtitle: {
    fontSize: 12,
    marginTop: 4,
  },
  pressed: {
    opacity: 0.9,
    transform: [{ scale: 0.98 }],
  },
});
