import { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { Spacing, BorderRadius } from "@/constants/hortas-theme";
import { useColors } from "@/hooks/use-colors";
import { trpc } from "@/lib/trpc";

const AP_COLORS = [
  "#2E7D32",
  "#43A047",
  "#66BB6A",
  "#81C784",
  "#A5D6A7",
];

export default function CompareScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();

  const [selectedYear, setSelectedYear] = useState<number>(2025);
  const [viewMode, setViewMode] = useState<"annual" | "quarterly">("annual");

  const availableYears = [2026, 2025, 2024, 2023];

  const { data: apData, isLoading: apLoading } = trpc.demo.byAP.useQuery({ year: selectedYear });
  const { data: quarterlyData, isLoading: quarterlyLoading } = trpc.demo.quarterly.useQuery({ year: selectedYear });

  const isLoading = apLoading || quarterlyLoading;

  const formatNumber = (num: number): string => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1).replace(".", ",")}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1).replace(".", ",")}K`;
    return num.toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  };

  const totalProduction = apData?.reduce((sum, ap) => sum + ap.totalKg, 0) || 0;
  const maxAPValue = apData ? Math.max(...apData.map(a => a.totalKg), 1) : 1;

  return (
    <ThemedView style={[styles.container, { paddingTop: insets.top }]}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <ThemedText style={styles.headerTitle}>Comparativo</ThemedText>
          <ThemedText style={[styles.headerSubtitle, { color: colors.muted }]}>
            Produção anual por AP
          </ThemedText>
        </View>

        {/* Year Selector */}
        <View style={styles.yearSelector}>
          <ThemedText style={[styles.sectionLabel, { color: colors.muted }]}>Ano</ThemedText>
          <View style={styles.yearButtons}>
            {availableYears.map((year) => (
              <Pressable
                key={year}
                style={[
                  styles.yearButton,
                  { borderColor: colors.border },
                  selectedYear === year && { backgroundColor: colors.tint, borderColor: colors.tint },
                ]}
                onPress={() => setSelectedYear(year)}
              >
                <ThemedText style={[styles.yearButtonText, { color: selectedYear === year ? "#FFF" : colors.foreground }]}>
                  {year}
                </ThemedText>
              </Pressable>
            ))}
          </View>
        </View>

        {/* View Mode Selector */}
        <View style={[styles.segmentedControl, { backgroundColor: colors.surface }]}>
          <Pressable
            style={[styles.segmentButton, viewMode === "annual" && { backgroundColor: colors.tint }]}
            onPress={() => setViewMode("annual")}
          >
            <ThemedText style={[styles.segmentText, { color: viewMode === "annual" ? "#FFF" : colors.foreground }]}>
              Anual
            </ThemedText>
          </Pressable>
          <Pressable
            style={[styles.segmentButton, viewMode === "quarterly" && { backgroundColor: colors.tint }]}
            onPress={() => setViewMode("quarterly")}
          >
            <ThemedText style={[styles.segmentText, { color: viewMode === "quarterly" ? "#FFF" : colors.foreground }]}>
              Trimestral
            </ThemedText>
          </Pressable>
        </View>

        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.tint} />
          </View>
        ) : viewMode === "annual" ? (
          <>
            {/* Total Card */}
            <View style={[styles.totalCard, { backgroundColor: colors.tint }]}>
              <ThemedText style={styles.totalLabel}>Produção Total {selectedYear}</ThemedText>
              <ThemedText style={styles.totalValue}>{formatNumber(totalProduction)} kg</ThemedText>
              <ThemedText style={styles.totalSubtext}>
                {(totalProduction / 1000).toFixed(2).replace(".", ",")} toneladas
              </ThemedText>
            </View>

            {/* AP Comparison Chart */}
            <View style={[styles.chartCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <ThemedText style={[styles.chartTitle, { color: colors.foreground }]}>Produção por AP</ThemedText>

              <View style={styles.barChart}>
                {apData?.map((ap, index) => {
                  const percentage = totalProduction > 0 ? (ap.totalKg / totalProduction) * 100 : 0;
                  const barWidth = (ap.totalKg / maxAPValue) * 100;

                  return (
                    <View key={ap.ap} style={styles.barRow}>
                      <View style={styles.barLabelContainer}>
                        <View style={[styles.apColorDot, { backgroundColor: AP_COLORS[index] }]} />
                        <ThemedText style={[styles.barLabel, { color: colors.foreground }]}>AP {ap.ap}</ThemedText>
                      </View>

                      <View style={[styles.barContainer, { backgroundColor: colors.border }]}>
                        <View style={[styles.bar, { width: `${barWidth}%` as any, backgroundColor: AP_COLORS[index] }]} />
                      </View>

                      <View style={styles.barValueContainer}>
                        <ThemedText style={[styles.barValue, { color: colors.tint }]}>
                          {formatNumber(ap.totalKg)}
                        </ThemedText>
                        <ThemedText style={[styles.barPercent, { color: colors.muted }]}>
                          {percentage.toFixed(1)}%
                        </ThemedText>
                      </View>
                    </View>
                  );
                })}
              </View>
            </View>

            {/* AP Details */}
            <View style={styles.apDetails}>
              <ThemedText style={[styles.sectionTitle, { color: colors.foreground }]}>Detalhes por AP</ThemedText>

              {apData?.map((ap, index) => (
                <View
                  key={ap.ap}
                  style={[styles.apDetailCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
                >
                  <View style={styles.apDetailHeader}>
                    <View style={styles.apDetailLeft}>
                      <View style={[styles.apColorBadge, { backgroundColor: AP_COLORS[index] }]}>
                        <ThemedText style={styles.apColorBadgeText}>AP {ap.ap}</ThemedText>
                      </View>
                      <ThemedText style={[styles.apDetailName, { color: colors.muted }]}>
                        {ap.apName}
                      </ThemedText>
                    </View>
                    <ThemedText style={[styles.apDetailValue, { color: colors.tint }]}>
                      {formatNumber(ap.totalKg)} kg
                    </ThemedText>
                  </View>

                  <View style={styles.apDetailStats}>
                    <View style={styles.apDetailStat}>
                      <IconSymbol name="leaf.fill" size={16} color={colors.tint} />
                      <ThemedText style={[styles.apDetailStatText, { color: colors.muted }]}>
                        {ap.hortas.length} hortas
                      </ThemedText>
                    </View>
                    <View style={styles.apDetailStat}>
                      <IconSymbol name="chart.line.uptrend.xyaxis" size={16} color={colors.tint} />
                      <ThemedText style={[styles.apDetailStatText, { color: colors.muted }]}>
                        Média: {formatNumber(ap.totalKg / Math.max(ap.hortas.length, 1))} kg/horta
                      </ThemedText>
                    </View>
                  </View>
                </View>
              ))}
            </View>
          </>
        ) : (
          /* Quarterly View */
          <View style={styles.quarterlyContainer}>
            <ThemedText style={[styles.sectionTitle, { color: colors.foreground }]}>
              Produção Trimestral {selectedYear}
            </ThemedText>

            {quarterlyData?.map((quarter, index) => (
              <View
                key={index}
                style={[styles.quarterCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
              >
                <View style={styles.quarterHeader}>
                  <View style={[styles.quarterBadge, { backgroundColor: colors.tint }]}>
                    <ThemedText style={styles.quarterBadgeText}>{index + 1}°</ThemedText>
                  </View>
                  <View style={styles.quarterInfo}>
                    <ThemedText style={[styles.quarterTitle, { color: colors.foreground }]}>
                      {quarter.quarter}
                    </ThemedText>
                    <ThemedText style={[styles.quarterValue, { color: colors.tint }]}>
                      {formatNumber(quarter.totalKg)} kg
                    </ThemedText>
                  </View>
                </View>

                {quarter.byAP && (
                  <View style={styles.quarterByAP}>
                    {quarter.byAP.map((apItem: any, apIndex: number) => (
                      <View key={apItem.ap} style={styles.quarterAPRow}>
                        <View style={[styles.quarterAPDot, { backgroundColor: AP_COLORS[apIndex] }]} />
                        <ThemedText style={[styles.quarterAPName, { color: colors.muted }]}>
                          {apItem.apName}
                        </ThemedText>
                        <ThemedText style={[styles.quarterAPValue, { color: colors.foreground }]}>
                          {formatNumber(apItem.totalKg)} kg
                        </ThemedText>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollView: { flex: 1 },
  scrollContent: { padding: Spacing.md, paddingBottom: Spacing.xl * 2 },
  header: { marginBottom: Spacing.lg },
  headerTitle: { fontSize: 28, fontWeight: "bold" },
  headerSubtitle: { fontSize: 14, marginTop: 4 },
  yearSelector: { marginBottom: Spacing.md },
  sectionLabel: { fontSize: 12, fontWeight: "500", marginBottom: Spacing.xs, textTransform: "uppercase" },
  yearButtons: { flexDirection: "row", gap: Spacing.xs },
  yearButton: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
  },
  yearButtonText: { fontSize: 14, fontWeight: "500" },
  segmentedControl: {
    flexDirection: "row",
    borderRadius: BorderRadius.md,
    padding: 4,
    marginBottom: Spacing.lg,
  },
  segmentButton: {
    flex: 1,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.sm,
    alignItems: "center",
  },
  segmentText: { fontSize: 14, fontWeight: "600" },
  loadingContainer: { flex: 1, justifyContent: "center", alignItems: "center", paddingVertical: Spacing.xl * 2 },
  centerContent: { flex: 1, justifyContent: "center", alignItems: "center", gap: Spacing.md },
  emptyText: { fontSize: 16, textAlign: "center" },
  totalCard: {
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    alignItems: "center",
    marginBottom: Spacing.lg,
  },
  totalLabel: { color: "#FFF", fontSize: 14, opacity: 0.85, marginBottom: 4 },
  totalValue: { color: "#FFF", fontSize: 36, fontWeight: "bold", lineHeight: 44 },
  totalSubtext: { color: "#FFF", fontSize: 14, opacity: 0.85, marginTop: 4 },
  chartCard: {
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    marginBottom: Spacing.lg,
  },
  chartTitle: { fontSize: 18, fontWeight: "600", marginBottom: Spacing.md },
  barChart: { gap: Spacing.md },
  barRow: { flexDirection: "row", alignItems: "center", gap: Spacing.sm },
  barLabelContainer: { flexDirection: "row", alignItems: "center", width: 60, gap: 6 },
  apColorDot: { width: 10, height: 10, borderRadius: 5 },
  barLabel: { fontSize: 13, fontWeight: "500" },
  barContainer: { flex: 1, height: 20, borderRadius: 10, overflow: "hidden" },
  bar: { height: "100%", borderRadius: 10 },
  barValueContainer: { width: 80, alignItems: "flex-end" },
  barValue: { fontSize: 13, fontWeight: "600" },
  barPercent: { fontSize: 11 },
  apDetails: { marginBottom: Spacing.lg },
  sectionTitle: { fontSize: 18, fontWeight: "600", marginBottom: Spacing.md },
  apDetailCard: {
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    marginBottom: Spacing.sm,
  },
  apDetailHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.sm,
  },
  apDetailLeft: { flexDirection: "row", alignItems: "center", gap: Spacing.sm },
  apColorBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: BorderRadius.sm,
  },
  apColorBadgeText: { color: "#FFF", fontSize: 12, fontWeight: "bold" },
  apDetailName: { fontSize: 14 },
  apDetailValue: { fontSize: 16, fontWeight: "bold" },
  apDetailStats: { flexDirection: "row", gap: Spacing.lg },
  apDetailStat: { flexDirection: "row", alignItems: "center", gap: 6 },
  apDetailStatText: { fontSize: 13 },
  quarterlyContainer: {},
  quarterCard: {
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    marginBottom: Spacing.sm,
  },
  quarterHeader: { flexDirection: "row", alignItems: "center", gap: Spacing.md, marginBottom: Spacing.sm },
  quarterBadge: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.sm,
    justifyContent: "center",
    alignItems: "center",
  },
  quarterBadgeText: { color: "#FFF", fontSize: 16, fontWeight: "bold" },
  quarterInfo: { flex: 1 },
  quarterTitle: { fontSize: 16, fontWeight: "600" },
  quarterValue: { fontSize: 18, fontWeight: "bold" },
  quarterByAP: { gap: 6 },
  quarterAPRow: { flexDirection: "row", alignItems: "center", gap: Spacing.sm },
  quarterAPDot: { width: 8, height: 8, borderRadius: 4 },
  quarterAPName: { flex: 1, fontSize: 13 },
  quarterAPValue: { fontSize: 13, fontWeight: "500" },
});
