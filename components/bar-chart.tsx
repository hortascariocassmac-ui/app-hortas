import React from "react";
import { StyleSheet, View, Dimensions } from "react-native";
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

export function BarChart({ data, title, height = 200, showValues = true }: BarChartProps) {
  const colors = useColors();
  
  const maxValue = Math.max(...data.map(d => d.value), 1);
  const screenWidth = Dimensions.get("window").width;
  const chartWidth = screenWidth - Spacing.md * 4;
  const barWidth = Math.min((chartWidth / data.length) - 8, 40);

  const formatValue = (value: number): string => {
    if (value >= 1000000) {
      return `${(value / 1000000).toFixed(1)}M`;
    }
    if (value >= 1000) {
      return `${(value / 1000).toFixed(1)}K`;
    }
    return value.toFixed(0);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      {title && (
        <ThemedText style={[styles.title, { color: colors.foreground }]}>{title}</ThemedText>
      )}
      
      <View style={[styles.chartContainer, { height }]}>
        <View style={styles.barsContainer}>
          {data.map((item, index) => {
            const barHeight = (item.value / maxValue) * (height - 40);
            
            return (
              <View key={index} style={styles.barWrapper}>
                <View style={styles.barColumn}>
                  {showValues && item.value > 0 && (
                    <ThemedText style={[styles.valueLabel, { color: colors.muted }]}>
                      {formatValue(item.value)}
                    </ThemedText>
                  )}
                  <View
                    style={[
                      styles.bar,
                      {
                        height: Math.max(barHeight, 4),
                        width: barWidth,
                        backgroundColor: colors.tint,
                      },
                    ]}
                  />
                </View>
                <ThemedText style={[styles.label, { color: colors.muted }]}>
                  {item.label}
                </ThemedText>
              </View>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: Spacing.md,
  },
  chartContainer: {
    justifyContent: "flex-end",
  },
  barsContainer: {
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "flex-end",
    flex: 1,
    paddingBottom: 24,
  },
  barWrapper: {
    alignItems: "center",
  },
  barColumn: {
    alignItems: "center",
    justifyContent: "flex-end",
    flex: 1,
  },
  bar: {
    borderRadius: BorderRadius.sm,
    minHeight: 4,
  },
  valueLabel: {
    fontSize: 10,
    marginBottom: 4,
    fontWeight: "500",
  },
  label: {
    fontSize: 11,
    marginTop: 8,
    textAlign: "center",
  },
});
