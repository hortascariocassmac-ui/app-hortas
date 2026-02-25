import { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { BarChart } from "@/components/bar-chart";
import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { Spacing, BorderRadius } from "@/constants/hortas-theme";
import { useColors } from "@/hooks/use-colors";
import { trpc } from "@/lib/trpc";

const AP_COLORS = ["#2E7D32", "#43A047", "#66BB6A", "#81C784", "#A5D6A7"];
const YEAR_COLORS = ["#1B5E20", "#2E7D32", "#43A047", "#66BB6A"];
const AVAILABLE_YEARS = [2023, 2024, 2025, 2026];

export default function CompareScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();

  const [selectedYear, setSelectedYear] = useState<number>(2026);
  const [viewMode, setViewMode] = useState<"anual" | "mensal" | "trimestral">("anual");
  const [tipoFiltro, setTipoFiltro] = useState<"Todas" | "Escolar" | "Comunit\u00e1ria">("Todas");

  const tipoParam = tipoFiltro === "Todas" ? undefined : tipoFiltro;

  const formatNumber = (num: number): string => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1).replace(".", ",")}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1).replace(".", ",")}K`;
    return num.toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  };

  // ── Queries ──────────────────────────────────────────────────────────────

  // Yearly comparison across all years (for the "Anual" tab)
  const { data: yearlyComparison, isLoading: yearlyLoading } =
    trpc.production.yearlyComparison.useQuery(
      tipoParam ? { tipo: tipoParam } : undefined,
      { enabled: viewMode === "anual" },
    );

  // AP breakdown for selected year (for the "Anual" tab detail)
  const { data: apData, isLoading: apLoading } =
    trpc.production.byAP.useQuery(
      { year: selectedYear, tipo: tipoParam },
      { enabled: viewMode === "anual" },
    );

  // Monthly data for selected year (for the "Mensal" tab)
  const { data: monthlyData, isLoading: monthlyLoading } =
    trpc.production.monthly.useQuery(
      { year: selectedYear, tipo: tipoParam },
      { enabled: viewMode === "mensal" },
    );

  // Quarterly data for selected year (for the "Trimestral" tab)
  const { data: quarterlyData, isLoading: quarterlyLoading } =
    trpc.production.quarterly.useQuery(
      { year: selectedYear, tipo: tipoParam },
      { enabled: viewMode === "trimestral" },
    );

  const isLoading =
    (viewMode === "anual" && (yearlyLoading || apLoading)) ||
    (viewMode === "mensal" && monthlyLoading) ||
    (viewMode === "trimestral" && quarterlyLoading);

  // ── Derived data ─────────────────────────────────────────────────────────

  // Chart data: one bar per year for the yearly comparison
  const yearlyChartData = AVAILABLE_YEARS.map((year) => {
    const found = yearlyComparison?.find((y) => y.year === year);
    return { label: String(year), value: found?.totalKg ?? 0 };
  });

  // Monthly chart data for selected year
  const monthlyChartData =
    monthlyData?.map((m) => ({
      label: m.month.substring(0, 3).toUpperCase(),
      value: m.totalKg,
    })) ?? [];

  const totalProduction = apData?.reduce((sum, ap) => sum + ap.totalKg, 0) ?? 0;
  const maxAPValue = apData ? Math.max(...apData.map((a) => a.totalKg), 1) : 1;

  // Best year
  const bestYear = yearlyComparison?.reduce(
    (best, cur) => (cur.totalKg > (best?.totalKg ?? 0) ? cur : best),
    yearlyComparison[0],
  );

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
            Análise de produção por período
          </ThemedText>
        </View>

        {/* View Mode Selector */}
        <View style={[styles.segmentedControl, { backgroundColor: colors.surface }]}>
          {(["anual", "mensal", "trimestral"] as const).map((mode) => (
            <Pressable
              key={mode}
              style={[
                styles.segmentButton,
                viewMode === mode && { backgroundColor: colors.tint },
              ]}
              onPress={() => setViewMode(mode)}
            >
              <ThemedText
                style={[
                  styles.segmentText,
                  { color: viewMode === mode ? "#FFF" : colors.foreground },
                ]}
              >
                {mode.charAt(0).toUpperCase() + mode.slice(1)}
              </ThemedText>
            </Pressable>
          ))}
        </View>

        {/* Tipo Filter Chips */}
        <View style={styles.tipoFilterRow}>
          {(["Todas", "Escolar", "Comunit\u00e1ria"] as const).map((tipo) => {
            const isActive = tipoFiltro === tipo;
            const chipColor =
              tipo === "Escolar" ? "#1565C0" : tipo === "Comunit\u00e1ria" ? colors.tint : colors.muted;
            return (
              <Pressable
                key={tipo}
                style={[
                  styles.tipoChip,
                  {
                    backgroundColor: isActive ? chipColor : colors.surface,
                    borderColor: isActive ? chipColor : colors.border,
                  },
                ]}
                onPress={() => setTipoFiltro(tipo)}
              >
                <ThemedText
                  style={[
                    styles.tipoChipText,
                    { color: isActive ? "#FFF" : colors.muted },
                  ]}
                >
                  {tipo}
                </ThemedText>
              </Pressable>
            );
          })}
        </View>

        {/* Year Selector — shown in Mensal and Trimestral modes */}
        {viewMode !== "anual" && (
          <View style={styles.yearSelector}>
            <ThemedText style={[styles.sectionLabel, { color: colors.muted }]}>Ano</ThemedText>
            <View style={styles.yearButtons}>
              {[2026, 2025, 2024, 2023].map((year) => (
                <Pressable
                  key={year}
                  style={[
                    styles.yearButton,
                    { borderColor: colors.border },
                    selectedYear === year && {
                      backgroundColor: colors.tint,
                      borderColor: colors.tint,
                    },
                  ]}
                  onPress={() => setSelectedYear(year)}
                >
                  <ThemedText
                    style={[
                      styles.yearButtonText,
                      { color: selectedYear === year ? "#FFF" : colors.foreground },
                    ]}
                  >
                    {year}
                  </ThemedText>
                </Pressable>
              ))}
            </View>
          </View>
        )}

        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.tint} />
            <ThemedText style={[styles.loadingText, { color: colors.muted }]}>
              Carregando dados...
            </ThemedText>
          </View>
        ) : viewMode === "anual" ? (
          /* ── ANUAL VIEW ─────────────────────────────────────────────── */
          <>
            {/* Summary cards row */}
            <View style={styles.summaryRow}>
              {yearlyComparison?.map((y, i) => (
                <View
                  key={y.year}
                  style={[
                    styles.yearSummaryCard,
                    {
                      backgroundColor: colors.surface,
                      borderColor:
                        y.year === bestYear?.year ? colors.tint : colors.border,
                      borderWidth: y.year === bestYear?.year ? 2 : 1,
                    },
                  ]}
                >
                  {y.year === bestYear?.year && (
                    <View style={[styles.bestBadge, { backgroundColor: colors.tint }]}>
                      <ThemedText style={styles.bestBadgeText}>Melhor</ThemedText>
                    </View>
                  )}
                  <View style={[styles.yearDot, { backgroundColor: YEAR_COLORS[i] }]} />
                  <ThemedText style={[styles.yearCardYear, { color: colors.muted }]}>
                    {y.year}
                  </ThemedText>
                  <ThemedText style={[styles.yearCardValue, { color: colors.foreground }]}>
                    {formatNumber(y.totalKg)}
                  </ThemedText>
                  <ThemedText style={[styles.yearCardUnit, { color: colors.muted }]}>kg</ThemedText>
                  <ThemedText style={[styles.yearCardHortas, { color: colors.muted }]}>
                    {y.totalHortas} hortas
                  </ThemedText>
                </View>
              ))}
            </View>

            {/* Bar chart: production per year */}
            <View style={[styles.chartCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <ThemedText style={[styles.chartTitle, { color: colors.foreground }]}>
                Produção Total por Ano (kg)
              </ThemedText>
              <ThemedText style={[styles.chartSubtitle, { color: colors.muted }]}>
                Comparativo 2023 – 2026
              </ThemedText>
              <BarChart data={yearlyChartData} height={200} showValues />
            </View>

            {/* AP breakdown for selected year */}
            <View style={styles.yearSelector}>
              <ThemedText style={[styles.sectionLabel, { color: colors.muted }]}>
                Detalhe por AP — selecione o ano
              </ThemedText>
              <View style={styles.yearButtons}>
                {[2026, 2025, 2024, 2023].map((year) => (
                  <Pressable
                    key={year}
                    style={[
                      styles.yearButton,
                      { borderColor: colors.border },
                      selectedYear === year && {
                        backgroundColor: colors.tint,
                        borderColor: colors.tint,
                      },
                    ]}
                    onPress={() => setSelectedYear(year)}
                  >
                    <ThemedText
                      style={[
                        styles.yearButtonText,
                        { color: selectedYear === year ? "#FFF" : colors.foreground },
                      ]}
                    >
                      {year}
                    </ThemedText>
                  </Pressable>
                ))}
              </View>
            </View>

            {/* Total card */}
            <View style={[styles.totalCard, { backgroundColor: colors.tint }]}>
              <ThemedText style={styles.totalLabel}>
                Produção Total {selectedYear}
              </ThemedText>
              <ThemedText style={styles.totalValue}>
                {formatNumber(totalProduction)} kg
              </ThemedText>
              <ThemedText style={styles.totalSubtext}>
                {(totalProduction / 1000).toFixed(2).replace(".", ",")} toneladas
              </ThemedText>
            </View>

            {/* AP horizontal bar chart */}
            <View
              style={[
                styles.chartCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <ThemedText style={[styles.chartTitle, { color: colors.foreground }]}>
                Produção por AP — {selectedYear}
              </ThemedText>
              <View style={styles.apBarChart}>
                {apData?.map((ap, index) => {
                  const percentage =
                    totalProduction > 0 ? (ap.totalKg / totalProduction) * 100 : 0;
                  const barWidth = (ap.totalKg / maxAPValue) * 100;
                  return (
                    <View key={ap.ap} style={styles.apBarRow}>
                      <View style={styles.apBarLabelContainer}>
                        <View
                          style={[styles.apColorDot, { backgroundColor: AP_COLORS[index] }]}
                        />
                        <ThemedText
                          style={[styles.apBarLabel, { color: colors.foreground }]}
                        >
                          AP {ap.ap}
                        </ThemedText>
                      </View>
                      <View
                        style={[styles.apBarTrack, { backgroundColor: colors.border }]}
                      >
                        <View
                          style={[
                            styles.apBarFill,
                            {
                              width: `${barWidth}%` as any,
                              backgroundColor: AP_COLORS[index],
                            },
                          ]}
                        />
                      </View>
                      <View style={styles.apBarValueContainer}>
                        <ThemedText
                          style={[styles.apBarValue, { color: colors.tint }]}
                        >
                          {formatNumber(ap.totalKg)}
                        </ThemedText>
                        <ThemedText
                          style={[styles.apBarPercent, { color: colors.muted }]}
                        >
                          {percentage.toFixed(1)}%
                        </ThemedText>
                      </View>
                    </View>
                  );
                })}
              </View>
            </View>

            {/* AP detail cards */}
            <ThemedText style={[styles.sectionTitle, { color: colors.foreground }]}>
              Detalhes por AP
            </ThemedText>
            {apData?.map((ap, index) => (
              <View
                key={ap.ap}
                style={[
                  styles.apDetailCard,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <View style={styles.apDetailHeader}>
                  <View style={styles.apDetailLeft}>
                    <View
                      style={[styles.apColorBadge, { backgroundColor: AP_COLORS[index] }]}
                    >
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
          </>
        ) : viewMode === "mensal" ? (
          /* ── MENSAL VIEW ────────────────────────────────────────────── */
          <>
            <View
              style={[
                styles.chartCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <ThemedText style={[styles.chartTitle, { color: colors.foreground }]}>
                Produção Mensal (kg)
              </ThemedText>
              <ThemedText style={[styles.chartSubtitle, { color: colors.muted }]}>
                Todos os meses de {selectedYear}
              </ThemedText>
              {monthlyChartData.length > 0 ? (
                <BarChart data={monthlyChartData} height={200} showValues />
              ) : (
                <View style={styles.noDataContainer}>
                  <ThemedText style={[styles.noDataText, { color: colors.muted }]}>
                    Dados não disponíveis para {selectedYear}
                  </ThemedText>
                </View>
              )}
            </View>

            {/* Monthly table */}
            <View
              style={[
                styles.chartCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <ThemedText style={[styles.chartTitle, { color: colors.foreground }]}>
                Tabela Mensal
              </ThemedText>
              {monthlyData?.map((m, i) => (
                <View
                  key={i}
                  style={[
                    styles.tableRow,
                    { borderBottomColor: colors.border },
                    i === new Date().getMonth() && {
                      backgroundColor: colors.tint + "12",
                    },
                  ]}
                >
                  <ThemedText style={[styles.tableMonth, { color: colors.foreground }]}>
                    {m.month}
                  </ThemedText>
                  <ThemedText
                    style={[
                      styles.tableValue,
                      {
                        color:
                          m.totalKg > 0 ? colors.tint : colors.muted,
                      },
                    ]}
                  >
                    {m.totalKg > 0 ? `${formatNumber(m.totalKg)} kg` : "—"}
                  </ThemedText>
                </View>
              ))}

              {/* Total row */}
              <View style={[styles.tableRow, styles.tableTotalRow]}>
                <ThemedText style={[styles.tableTotalLabel, { color: colors.foreground }]}>
                  Total {selectedYear}
                </ThemedText>
                <ThemedText style={[styles.tableTotalValue, { color: colors.tint }]}>
                  {formatNumber(
                    monthlyData?.reduce((s, m) => s + m.totalKg, 0) ?? 0,
                  )}{" "}
                  kg
                </ThemedText>
              </View>
            </View>
          </>
        ) : (
          /* ── TRIMESTRAL VIEW ────────────────────────────────────────── */
          <>
            {/* Quarterly bar chart */}
            <View
              style={[
                styles.chartCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <ThemedText style={[styles.chartTitle, { color: colors.foreground }]}>
                Produção Trimestral (kg)
              </ThemedText>
              <ThemedText style={[styles.chartSubtitle, { color: colors.muted }]}>
                {selectedYear}
              </ThemedText>
              {quarterlyData && quarterlyData.length > 0 ? (
                <BarChart
                  data={quarterlyData.map((q, i) => ({
                    label: `${i + 1}°T`,
                    value: q.totalKg,
                  }))}
                  height={180}
                  showValues
                />
              ) : (
                <View style={styles.noDataContainer}>
                  <ThemedText style={[styles.noDataText, { color: colors.muted }]}>
                    Dados não disponíveis para {selectedYear}
                  </ThemedText>
                </View>
              )}
            </View>

            {/* Quarter cards */}
            {quarterlyData?.map((quarter, index) => (
              <View
                key={index}
                style={[
                  styles.quarterCard,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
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
                        <View
                          style={[
                            styles.quarterAPDot,
                            { backgroundColor: AP_COLORS[apIndex] },
                          ]}
                        />
                        <ThemedText style={[styles.quarterAPName, { color: colors.muted }]}>
                          {apItem.apName}
                        </ThemedText>
                        <ThemedText
                          style={[styles.quarterAPValue, { color: colors.foreground }]}
                        >
                          {formatNumber(apItem.totalKg)} kg
                        </ThemedText>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            ))}
          </>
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

  segmentedControl: {
    flexDirection: "row",
    borderRadius: BorderRadius.md,
    padding: 4,
    marginBottom: Spacing.md,
  },
  segmentButton: {
    flex: 1,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.sm,
    alignItems: "center",
  },
  segmentText: { fontSize: 13, fontWeight: "600" },

  yearSelector: { marginBottom: Spacing.md },
  sectionLabel: {
    fontSize: 12,
    fontWeight: "500",
    marginBottom: Spacing.xs,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  yearButtons: { flexDirection: "row", gap: Spacing.xs, flexWrap: "wrap" },
  yearButton: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
  },
  yearButtonText: { fontSize: 14, fontWeight: "500" },

  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: Spacing.xl * 2,
    gap: Spacing.sm,
  },
  loadingText: { fontSize: 14 },

  // Summary cards row
  summaryRow: {
    flexDirection: "row",
    gap: Spacing.xs,
    marginBottom: Spacing.md,
    flexWrap: "wrap",
  },
  yearSummaryCard: {
    flex: 1,
    minWidth: 72,
    padding: Spacing.sm,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    alignItems: "center",
    position: "relative",
  },
  bestBadge: {
    position: "absolute",
    top: -8,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  bestBadgeText: { color: "#FFF", fontSize: 9, fontWeight: "700" },
  yearDot: { width: 10, height: 10, borderRadius: 5, marginBottom: 4, marginTop: 4 },
  yearCardYear: { fontSize: 12, fontWeight: "500" },
  yearCardValue: { fontSize: 18, fontWeight: "bold", lineHeight: 24 },
  yearCardUnit: { fontSize: 11 },
  yearCardHortas: { fontSize: 10, marginTop: 2 },

  chartCard: {
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    marginBottom: Spacing.lg,
  },
  chartTitle: { fontSize: 16, fontWeight: "600", marginBottom: 4 },
  chartSubtitle: { fontSize: 13, marginBottom: Spacing.md },

  noDataContainer: { height: 80, justifyContent: "center", alignItems: "center" },
  noDataText: { fontSize: 14 },

  // AP horizontal bars
  apBarChart: { gap: Spacing.md },
  apBarRow: { flexDirection: "row", alignItems: "center", gap: Spacing.sm },
  apBarLabelContainer: { flexDirection: "row", alignItems: "center", width: 60, gap: 6 },
  apColorDot: { width: 10, height: 10, borderRadius: 5 },
  apBarLabel: { fontSize: 13, fontWeight: "500" },
  apBarTrack: { flex: 1, height: 20, borderRadius: 10, overflow: "hidden" },
  apBarFill: { height: "100%", borderRadius: 10 },
  apBarValueContainer: { width: 80, alignItems: "flex-end" },
  apBarValue: { fontSize: 13, fontWeight: "600" },
  apBarPercent: { fontSize: 11 },

  totalCard: {
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    alignItems: "center",
    marginBottom: Spacing.lg,
  },
  totalLabel: { color: "#FFF", fontSize: 14, opacity: 0.85, marginBottom: 4 },
  totalValue: { color: "#FFF", fontSize: 36, fontWeight: "bold", lineHeight: 44 },
  totalSubtext: { color: "#FFF", fontSize: 14, opacity: 0.85, marginTop: 4 },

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

  // Monthly table
  tableRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    paddingHorizontal: 4,
  },
  tableMonth: { fontSize: 14 },
  tableValue: { fontSize: 14, fontWeight: "600" },
  tableTotalRow: { borderBottomWidth: 0, marginTop: 4 },
  tableTotalLabel: { fontSize: 15, fontWeight: "700" },
  tableTotalValue: { fontSize: 15, fontWeight: "700" },

  // Quarterly cards
  quarterCard: {
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    marginBottom: Spacing.sm,
  },
  quarterHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    marginBottom: Spacing.sm,
  },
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

  // Tipo filter chips
  tipoFilterRow: {
    flexDirection: "row",
    gap: Spacing.xs,
    marginBottom: Spacing.md,
  },
  tipoChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
  },
  tipoChipText: {
    fontSize: 13,
    fontWeight: "600",
  },
});
