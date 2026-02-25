import React from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { ThemedText } from "./themed-text";
import { useColors } from "@/hooks/use-colors";
import { BorderRadius, Spacing } from "@/constants/hortas-theme";

interface BarChartData {
  label: string;
  value: number;
}

interface BarChartProps {
  data: BarChartData[];
  title?: string;
  height?: number;
  showValues?: boolean;
}

const BAR_WIDTH = 32;
const BAR_GAP = 12;

export function BarChart({ data, title, height = 200, showValues = true }: BarChartProps) {
  const colors = useColors();

  const maxValue = Math.max(...data.map((d) => d.value), 1);
  const chartAreaHeight = height - 40; // reserve space for labels

  const formatValue = (value: number): string => {
    if (value >= 1000000) return `${(value / 1000000).toFixed(1)}M`;
    if (value >= 1000) return `${(value / 1000).toFixed(1)}K`;
    return value.toFixed(0);
  };

  // Highlight the current month (0-indexed)
  const currentMonthIndex = new Date().getMonth();

  return (
    <View>
      {title && (
        <ThemedText style={[styles.title, { color: colors.foreground }]}>{title}</ThemedText>
      )}

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={[styles.scrollContent, { height: height + 8 }]}
      >
        {data.map((item, index) => {
          const barHeight = Math.max((item.value / maxValue) * chartAreaHeight, item.value > 0 ? 4 : 2);
          const isCurrentMonth = index === currentMonthIndex;
          const barColor = isCurrentMonth ? colors.tint : colors.tint + "99";

          return (
            <View key={index} style={[styles.barWrapper, { width: BAR_WIDTH + BAR_GAP }]}>
              {/* Value label */}
              <View style={[styles.valueArea, { height: chartAreaHeight }]}>
                {showValues && item.value > 0 && (
                  <ThemedText
                    style={[
                      styles.valueLabel,
                      { color: isCurrentMonth ? colors.tint : colors.muted },
                    ]}
                  >
                    {formatValue(item.value)}
                  </ThemedText>
                )}
                {/* Bar */}
                <View
                  style={[
                    styles.bar,
                    {
                      height: barHeight,
                      width: BAR_WIDTH,
                      backgroundColor: barColor,
                      borderRadius: BorderRadius.sm,
                    },
                  ]}
                />
              </View>

              {/* Month label */}
              <ThemedText
                style={[
                  styles.label,
                  {
                    color: isCurrentMonth ? colors.tint : colors.muted,
                    fontWeight: isCurrentMonth ? "700" : "400",
                  },
                ]}
              >
                {item.label}
              </ThemedText>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  title: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: Spacing.md,
  },
  scrollContent: {
    flexDirection: "row",
    alignItems: "flex-end",
    paddingHorizontal: Spacing.xs,
  },
  barWrapper: {
    alignItems: "center",
  },
  valueArea: {
    justifyContent: "flex-end",
    alignItems: "center",
    gap: 4,
  },
  bar: {
    minHeight: 2,
  },
  valueLabel: {
    fontSize: 9,
    fontWeight: "500",
    textAlign: "center",
  },
  label: {
    fontSize: 10,
    marginTop: 6,
    textAlign: "center",
  },
});
