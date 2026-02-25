import { useLocalSearchParams, useRouter } from "expo-router";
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
import { useAccessCode } from "@/hooks/use-access-code";
import { useColors } from "@/hooks/use-colors";
import { trpc } from "@/lib/trpc";

const MONTH_NAMES = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
];

export default function HortaDetailsScreen() {
  const { nome } = useLocalSearchParams<{ nome: string }>();
  const router = useRouter();
  const { isAuthenticated } = useAccessCode();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [selectedYear, setSelectedYear] = useState(2026);

  const availableYears = [2026, 2025, 2024, 2023];

  const { data: horta, isLoading } = trpc.production.hortaDetails.useQuery(
    { nome: decodeURIComponent(nome || ""), year: selectedYear },
    { enabled: isAuthenticated && !!nome }
  );

  const { data: demoHorta, isLoading: demoLoading } = trpc.demo.hortaDetails.useQuery(
    { nome: decodeURIComponent(nome || ""), year: selectedYear },
    { enabled: !isAuthenticated && !!nome }
  );

  const activeHorta = isAuthenticated ? horta : demoHorta;
  const activeLoading = isAuthenticated ? isLoading : demoLoading;

  const formatNumber = (num: number): string => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1).replace(".", ",")}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1).replace(".", ",")}K`;
    return num.toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  };

  const monthlyChartData = activeHorta?.monthlyProduction?.slice(0, 6).map((value, index) => ({
    label: MONTH_NAMES[index].substring(0, 3).toUpperCase(),
    value: value,
  })) || [];

  const monthlyValues = activeHorta?.monthlyProduction || [];
  const nonZeroMonths = monthlyValues.filter(v => v > 0);
  const avgMonthly = nonZeroMonths.length > 0
    ? nonZeroMonths.reduce((sum, v) => sum + v, 0) / nonZeroMonths.length
    : 0;

  const maxValue = Math.max(...(monthlyValues.length > 0 ? monthlyValues : [0]));
  const bestMonthIndex = monthlyValues.indexOf(maxValue);
  const bestMonth = bestMonthIndex >= 0 ? MONTH_NAMES[bestMonthIndex] : "-";

  return (
    <ThemedView style={[styles.container, { paddingTop: insets.top }]}>
      {/* Back Button */}
      <View style={styles.navBar}>
        <Pressable
          style={[styles.backButton, { backgroundColor: colors.surface }]}
          onPress={() => router.back()}
        >
          <IconSymbol name="chevron.left" size={20} color={colors.tint} />
          <ThemedText style={[styles.backText, { color: colors.tint }]}>Voltar</ThemedText>
        </Pressable>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Year Selector */}
        <View style={styles.yearSelector}>
          {availableYears.map((year) => (
            <Pressable
              key={year}
              style={[
                styles.yearButton,
                {
                  backgroundColor: selectedYear === year ? colors.tint : colors.surface,
                  borderColor: selectedYear === year ? colors.tint : colors.border,
                }
              ]}
              onPress={() => setSelectedYear(year)}
            >
              <ThemedText style={[styles.yearButtonText, { color: selectedYear === year ? "#FFF" : colors.foreground }]}>
                {year}
              </ThemedText>
            </Pressable>
          ))}
        </View>

        {activeLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.tint} />
            <ThemedText style={[styles.loadingText, { color: colors.muted }]}>
              Carregando dados...
            </ThemedText>
          </View>
        ) : !activeHorta ? (
          <View style={styles.emptyContainer}>
            <IconSymbol name="leaf.fill" size={48} color={colors.muted} />
            <ThemedText style={[styles.emptyText, { color: colors.muted }]}>
              Dados não encontrados para esta horta
            </ThemedText>
          </View>
        ) : (
          <>
            {/* Header */}
            <View style={styles.header}>
              <View style={[styles.iconContainer, { backgroundColor: colors.tint + "20" }]}>
                <IconSymbol name="leaf.fill" size={32} color={colors.tint} />
              </View>
              <ThemedText style={[styles.hortaName, { color: colors.foreground }]}>
                {activeHorta.nome}
              </ThemedText>
              <View style={styles.badges}>
                {activeHorta.ap && (
                  <View style={[styles.badge, { backgroundColor: colors.tint + "20" }]}>
                    <ThemedText style={[styles.badgeText, { color: colors.tint }]}>
                      AP {activeHorta.ap}
                    </ThemedText>
                  </View>
                )}
                {activeHorta.tipo && (
                  <View style={[styles.badge, {
                    backgroundColor: activeHorta.tipo === "Escolar" ? "#4A90D920" : colors.success + "20"
                  }]}>
                    <ThemedText style={[styles.badgeText, {
                      color: activeHorta.tipo === "Escolar" ? "#4A90D9" : colors.success
                    }]}>
                      {activeHorta.tipo}
                    </ThemedText>
                  </View>
                )}
              </View>
            </View>

            {/* Main Stats */}
            <View style={styles.statsGrid}>
              <View style={[styles.statCard, { backgroundColor: colors.tint }]}>
                <ThemedText style={styles.statCardLabel}>Produção Total</ThemedText>
                <ThemedText style={styles.statCardValue}>
                  {formatNumber(activeHorta.producaoKg)} kg
                </ThemedText>
              </View>
              <View style={[styles.statCard, { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1 }]}>
                <ThemedText style={[styles.statCardLabel, { color: colors.muted }]}>Média Mensal</ThemedText>
                <ThemedText style={[styles.statCardValue, { color: colors.tint }]}>
                  {formatNumber(avgMonthly)} kg
                </ThemedText>
              </View>
            </View>

            <View style={styles.statsGrid}>
              <View style={[styles.statCard, { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1 }]}>
                <ThemedText style={[styles.statCardLabel, { color: colors.muted }]}>Melhor Mês</ThemedText>
                <ThemedText style={[styles.statCardValue, { color: colors.foreground }]}>
                  {bestMonth}
                </ThemedText>
                <ThemedText style={[styles.statCardSub, { color: colors.tint }]}>
                  {formatNumber(maxValue)} kg
                </ThemedText>
              </View>
              {activeHorta.numMutirantes != null && (
                <View style={[styles.statCard, { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1 }]}>
                  <ThemedText style={[styles.statCardLabel, { color: colors.muted }]}>Multirantes</ThemedText>
                  <ThemedText style={[styles.statCardValue, { color: colors.foreground }]}>
                    {activeHorta.numMutirantes}
                  </ThemedText>
                  <ThemedText style={[styles.statCardSub, { color: colors.muted }]}>
                    pessoas
                  </ThemedText>
                </View>
              )}
            </View>

            {/* Monthly Chart */}
            {monthlyChartData.length > 0 && (
              <View style={[styles.chartContainer, { backgroundColor: colors.surface }]}>
                <ThemedText style={[styles.chartTitle, { color: colors.foreground }]}>
                  Produção Mensal (kg)
                </ThemedText>
                <ThemedText style={[styles.chartSubtitle, { color: colors.muted }]}>
                  Primeiros 6 meses de {selectedYear}
                </ThemedText>
                <BarChart data={monthlyChartData} height={180} />
              </View>
            )}

            {/* Monthly Details */}
            {monthlyValues.length > 0 && (
              <View style={[styles.monthlyContainer, { backgroundColor: colors.surface }]}>
                <ThemedText style={[styles.sectionTitle, { color: colors.foreground }]}>
                  Detalhes Mensais
                </ThemedText>
                {monthlyValues.map((value, index) => (
                  <View
                    key={index}
                    style={[
                      styles.monthRow,
                      { borderBottomColor: colors.border },
                      index === bestMonthIndex && { backgroundColor: colors.tint + "10" }
                    ]}
                  >
                    <ThemedText style={[styles.monthName, { color: colors.foreground }]}>
                      {MONTH_NAMES[index]}
                    </ThemedText>
                    <View style={styles.monthBarContainer}>
                      <View
                        style={[
                          styles.monthBar,
                          {
                            width: `${maxValue > 0 ? (value / maxValue) * 100 : 0}%` as any,
                            backgroundColor: index === bestMonthIndex ? colors.tint : colors.tint + "60",
                          }
                        ]}
                      />
                    </View>
                    <ThemedText style={[styles.monthValue, { color: value > 0 ? colors.tint : colors.muted }]}>
                      {value > 0 ? `${formatNumber(value)} kg` : "-"}
                    </ThemedText>
                  </View>
                ))}
              </View>
            )}

            {/* Info Card: Código, Data Abertura, Endereço, Bairro, Percapta */}
            {(activeHorta.codigo || activeHorta.dataAbertura || activeHorta.endereco || activeHorta.bairro || activeHorta.producaoPercapta) && (
              <View style={[styles.infoCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                {activeHorta.codigo && (
                  <View style={[styles.infoRow, { marginBottom: Spacing.sm }]}>
                    <IconSymbol name="number" size={18} color={colors.tint} />
                    <ThemedText style={[styles.infoLabel, { color: colors.muted }]}>Código:</ThemedText>
                    <ThemedText style={[styles.infoText, { color: colors.foreground }]}>{activeHorta.codigo}</ThemedText>
                  </View>
                )}
                {activeHorta.dataAbertura && (
                  <View style={[styles.infoRow, { marginBottom: Spacing.sm }]}>
                    <IconSymbol name="calendar" size={18} color={colors.tint} />
                    <ThemedText style={[styles.infoLabel, { color: colors.muted }]}>Abertura:</ThemedText>
                    <ThemedText style={[styles.infoText, { color: colors.foreground }]}>{activeHorta.dataAbertura}</ThemedText>
                  </View>
                )}
                {activeHorta.endereco && (
                  <View style={[styles.infoRow, { marginBottom: Spacing.sm }]}>
                    <IconSymbol name="location.fill" size={18} color={colors.tint} />
                    <ThemedText style={[styles.infoLabel, { color: colors.muted }]}>Endereço:</ThemedText>
                    <ThemedText style={[styles.infoText, { color: colors.foreground }]}>{activeHorta.endereco}</ThemedText>
                  </View>
                )}
                {activeHorta.bairro && (
                  <View style={[styles.infoRow, { marginBottom: Spacing.sm }]}>
                    <IconSymbol name="map.fill" size={18} color={colors.tint} />
                    <ThemedText style={[styles.infoLabel, { color: colors.muted }]}>Bairro:</ThemedText>
                    <ThemedText style={[styles.infoText, { color: colors.foreground }]}>{activeHorta.bairro}</ThemedText>
                  </View>
                )}
                {activeHorta.producaoPercapta != null && activeHorta.producaoPercapta > 0 && (
                  <View style={[styles.infoRow]}>
                    <IconSymbol name="person.fill" size={18} color={colors.tint} />
                    <ThemedText style={[styles.infoLabel, { color: colors.muted }]}>Percapta:</ThemedText>
                    <ThemedText style={[styles.infoText, { color: colors.foreground }]}>{activeHorta.producaoPercapta.toFixed(2).replace(".", ",")} kg/pessoa</ThemedText>
                  </View>
                )}
              </View>
            )}
          </>
        )}
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  navBar: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  backButton: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
    gap: 4,
  },
  backText: { fontSize: 16, fontWeight: "500" },
  scrollView: { flex: 1 },
  scrollContent: { padding: Spacing.md, paddingBottom: Spacing.xl * 2 },
  yearSelector: { flexDirection: "row", gap: Spacing.xs, marginBottom: Spacing.lg },
  yearButton: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
  },
  yearButtonText: { fontSize: 14, fontWeight: "500" },
  loadingContainer: { flex: 1, justifyContent: "center", alignItems: "center", paddingVertical: Spacing.xl * 2 },
  loadingText: { marginTop: Spacing.md, fontSize: 16 },
  emptyContainer: { flex: 1, justifyContent: "center", alignItems: "center", gap: Spacing.md, paddingVertical: Spacing.xl * 2 },
  emptyText: { fontSize: 16, textAlign: "center" },
  header: { alignItems: "center", marginBottom: Spacing.lg },
  iconContainer: {
    width: 72,
    height: 72,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  hortaName: { fontSize: 22, fontWeight: "bold", textAlign: "center", marginBottom: Spacing.sm },
  badges: { flexDirection: "row", gap: Spacing.xs },
  badge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: BorderRadius.full,
  },
  badgeText: { fontSize: 13, fontWeight: "600" },
  statsGrid: { flexDirection: "row", gap: Spacing.md, marginBottom: Spacing.md },
  statCard: {
    flex: 1,
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 80,
  },
  statCardLabel: { fontSize: 12, color: "rgba(255,255,255,0.8)", marginBottom: 4 },
  statCardValue: { fontSize: 22, fontWeight: "bold", color: "#FFF", textAlign: "center" },
  statCardSub: { fontSize: 12, marginTop: 2 },
  chartContainer: {
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.md,
  },
  chartTitle: { fontSize: 18, fontWeight: "600", marginBottom: 4 },
  chartSubtitle: { fontSize: 14, marginBottom: Spacing.md },
  monthlyContainer: {
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.md,
  },
  sectionTitle: { fontSize: 18, fontWeight: "600", marginBottom: Spacing.md },
  monthRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: Spacing.sm,
    borderRadius: 6,
    paddingHorizontal: 4,
  },
  monthName: { width: 80, fontSize: 13 },
  monthBarContainer: {
    flex: 1,
    height: 8,
    backgroundColor: "#E0E0E0",
    borderRadius: 4,
    overflow: "hidden",
  },
  monthBar: { height: "100%", borderRadius: 4 },
  monthValue: { width: 70, fontSize: 13, textAlign: "right", fontWeight: "500" },
  infoCard: {
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    marginBottom: Spacing.md,
  },
  infoRow: { flexDirection: "row", alignItems: "center", gap: Spacing.sm },
  infoLabel: { fontSize: 13, fontWeight: "600", width: 72 },
  infoText: { flex: 1, fontSize: 14, lineHeight: 20 },
});
