import { useState } from "react";
import { useRouter } from "expo-router";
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

type ViewMode = "ap" | "horta" | "percapta";
type PeriodFilter = "year" | "quarter" | "month";

export default function RankingsScreen() {
  const router = useRouter();
  const colors = useColors();
  const insets = useSafeAreaInsets();

  const [viewMode, setViewMode] = useState<ViewMode>("ap");
  const [periodFilter, setPeriodFilter] = useState<PeriodFilter>("year");
  const [selectedYear, setSelectedYear] = useState(2026);

  const availableYears = [2026, 2025, 2024, 2023];

  const { data: apData, isLoading: apLoading } = trpc.demo.byAP.useQuery({ year: selectedYear });
  const { data: topHortas, isLoading: hortasLoading } = trpc.demo.topHortas.useQuery({
    limit: 20,
    year: selectedYear,
  });

  const { data: percaptaData, isLoading: percaptaLoading } = trpc.demo.rankingByPercapta.useQuery({
    limit: 20,
    year: selectedYear,
  });

  const isLoading = apLoading || hortasLoading || percaptaLoading;
  const maxPercaptaValue = percaptaData ? Math.max(...percaptaData.map(h => h.producaoPercapta ?? 0), 1) : 1;

  const formatNumber = (num: number): string => {
    if (num >= 1000000) {
      return `${(num / 1000000).toFixed(1).replace(".", ",")}M`;
    }
    if (num >= 1000) {
      return `${(num / 1000).toFixed(1).replace(".", ",")}K`;
    }
    return num.toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  };

  const getMedalColor = (index: number): string | null => {
    if (index === 0) return "#FFD700";
    if (index === 1) return "#C0C0C0";
    if (index === 2) return "#CD7F32";
    return null;
  };

  const navigateToHortaDetails = (nome: string) => {
    router.push(`/horta/${encodeURIComponent(nome)}` as any);
  };

  const maxAPValue = apData ? Math.max(...apData.map(a => a.totalKg), 1) : 1;
  const maxHortaValue = topHortas ? Math.max(...topHortas.map(h => h.producaoKg), 1) : 1;

  return (
    <ThemedView style={[styles.container, { paddingTop: insets.top }]}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <ThemedText style={styles.headerTitle}>Rankings</ThemedText>
          <ThemedText style={[styles.headerSubtitle, { color: colors.muted }]}>
            Classificação de produção
          </ThemedText>
        </View>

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

        {/* View Mode Selector */}
        <View style={[styles.segmentedControl, { backgroundColor: colors.surface }]}>
          <Pressable
            style={[
              styles.segmentButton,
              viewMode === "ap" && { backgroundColor: colors.tint },
            ]}
            onPress={() => setViewMode("ap")}
          >
            <ThemedText style={[styles.segmentText, { color: viewMode === "ap" ? "#FFF" : colors.foreground }]}>
              Por AP
            </ThemedText>
          </Pressable>
          <Pressable
            style={[
              styles.segmentButton,
              viewMode === "horta" && { backgroundColor: colors.tint },
            ]}
            onPress={() => setViewMode("horta")}
          >
            <ThemedText style={[styles.segmentText, { color: viewMode === "horta" ? "#FFF" : colors.foreground }]}>
              Por Horta
            </ThemedText>
          </Pressable>
          <Pressable
            style={[
              styles.segmentButton,
              viewMode === "percapta" && { backgroundColor: colors.tint },
            ]}
            onPress={() => setViewMode("percapta")}
          >
            <ThemedText style={[styles.segmentText, { color: viewMode === "percapta" ? "#FFF" : colors.foreground }]}>
              Percapta
            </ThemedText>
          </Pressable>
        </View>

        {/* Period Filter */}
        <View style={styles.filterContainer}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.filterChips}>
              {[
                { key: "year", label: "Anual" },
                { key: "quarter", label: "Trimestre" },
                { key: "month", label: "Mensal" },
              ].map((filter) => (
                <Pressable
                  key={filter.key}
                  style={[
                    styles.filterChip,
                    { borderColor: colors.border },
                    periodFilter === filter.key && {
                      backgroundColor: colors.tint + "15",
                      borderColor: colors.tint,
                    },
                  ]}
                  onPress={() => setPeriodFilter(filter.key as PeriodFilter)}
                >
                  <ThemedText
                    style={[
                      styles.filterChipText,
                      { color: periodFilter === filter.key ? colors.tint : colors.muted },
                    ]}
                  >
                    {filter.label}
                  </ThemedText>
                </Pressable>
              ))}
            </View>
          </ScrollView>
        </View>

        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.tint} />
          </View>
        ) : (
          <View style={styles.rankingList}>
            {viewMode === "ap" ? (
              apData?.map((ap, index) => {
                const medalColor = getMedalColor(index);
                const progressWidth = (ap.totalKg / maxAPValue) * 100;

                return (
                  <View
                    key={ap.ap}
                    style={[styles.rankingItem, { backgroundColor: colors.surface, borderColor: colors.border }]}
                  >
                    <View style={styles.rankingLeft}>
                      {medalColor ? (
                        <View style={[styles.medalContainer, { backgroundColor: medalColor }]}>
                          <IconSymbol name="trophy.fill" size={16} color="#FFF" />
                        </View>
                      ) : (
                        <View style={[styles.rankNumber, { backgroundColor: colors.border }]}>
                          <ThemedText style={[styles.rankNumberText, { color: colors.muted }]}>
                            {index + 1}
                          </ThemedText>
                        </View>
                      )}
                    </View>

                    <View style={styles.rankingContent}>
                      <View style={styles.rankingHeader}>
                        <ThemedText style={[styles.rankingName, { color: colors.foreground }]}>{ap.apName}</ThemedText>
                        <ThemedText style={[styles.rankingValue, { color: colors.tint }]}>
                          {formatNumber(ap.totalKg)} kg
                        </ThemedText>
                      </View>

                      <View style={[styles.progressBarContainer, { backgroundColor: colors.border }]}>
                        <View
                          style={[
                            styles.progressBar,
                            {
                              width: `${progressWidth}%` as any,
                              backgroundColor: medalColor || colors.tint,
                            },
                          ]}
                        />
                      </View>

                      <ThemedText style={[styles.rankingSubtext, { color: colors.muted }]}>
                        {ap.hortas.length} hortas
                      </ThemedText>
                    </View>
                  </View>
                );
              })
            ) : viewMode === "percapta" ? (
              percaptaData && percaptaData.length > 0 ? (
                percaptaData.map((horta, index) => {
                  const medalColor = getMedalColor(index);
                  const progressWidth = ((horta.producaoPercapta ?? 0) / maxPercaptaValue) * 100;
                  return (
                    <Pressable
                      key={`${horta.nome}-pc-${index}`}
                      style={[styles.rankingItem, { backgroundColor: colors.surface, borderColor: colors.border }]}
                      onPress={() => navigateToHortaDetails(horta.nome)}
                    >
                      <View style={styles.rankingLeft}>
                        {medalColor ? (
                          <View style={[styles.medalContainer, { backgroundColor: medalColor }]}>
                            <IconSymbol name="trophy.fill" size={16} color="#FFF" />
                          </View>
                        ) : (
                          <View style={[styles.rankNumber, { backgroundColor: colors.border }]}>
                            <ThemedText style={[styles.rankNumberText, { color: colors.muted }]}>{index + 1}</ThemedText>
                          </View>
                        )}
                      </View>
                      <View style={styles.rankingContent}>
                        <View style={styles.rankingHeader}>
                          <ThemedText style={[styles.rankingName, { color: colors.foreground }]} numberOfLines={1}>{horta.nome}</ThemedText>
                          <ThemedText style={[styles.rankingValue, { color: colors.tint }]}>
                            {(horta.producaoPercapta ?? 0).toFixed(2).replace(".", ",")} kg/p
                          </ThemedText>
                        </View>
                        <View style={[styles.progressBarContainer, { backgroundColor: colors.border }]}>
                          <View style={[styles.progressBar, { width: `${progressWidth}%` as any, backgroundColor: medalColor || colors.tint }]} />
                        </View>
                        <View style={styles.hortaMeta}>
                          <ThemedText style={[styles.rankingSubtext, { color: colors.muted }]}>AP {horta.ap}</ThemedText>
                          {horta.numMutirantes != null && (
                            <ThemedText style={[styles.rankingSubtext, { color: colors.muted }]}>{horta.numMutirantes} multirantes</ThemedText>
                          )}
                          <IconSymbol name="chevron.right" size={14} color={colors.muted} />
                        </View>
                      </View>
                    </Pressable>
                  );
                })
              ) : (
                <View style={styles.centerContent}>
                  <ThemedText style={[styles.emptyText, { color: colors.muted }]}>
                    Dados de percapta não disponíveis para {selectedYear}
                  </ThemedText>
                </View>
              )
            ) : (
              topHortas?.map((horta, index) => {
                const medalColor = getMedalColor(index);
                const progressWidth = (horta.producaoKg / maxHortaValue) * 100;

                return (
                  <Pressable
                    key={`${horta.nome}-${index}`}
                    style={[styles.rankingItem, { backgroundColor: colors.surface, borderColor: colors.border }]}
                    onPress={() => navigateToHortaDetails(horta.nome)}
                  >
                    <View style={styles.rankingLeft}>
                      {medalColor ? (
                        <View style={[styles.medalContainer, { backgroundColor: medalColor }]}>
                          <IconSymbol name="trophy.fill" size={16} color="#FFF" />
                        </View>
                      ) : (
                        <View style={[styles.rankNumber, { backgroundColor: colors.border }]}>
                          <ThemedText style={[styles.rankNumberText, { color: colors.muted }]}>
                            {index + 1}
                          </ThemedText>
                        </View>
                      )}
                    </View>

                    <View style={styles.rankingContent}>
                      <View style={styles.rankingHeader}>
                        <ThemedText style={[styles.rankingName, { color: colors.foreground }]} numberOfLines={1}>
                          {horta.nome}
                        </ThemedText>
                        <ThemedText style={[styles.rankingValue, { color: colors.tint }]}>
                          {formatNumber(horta.producaoKg)} kg
                        </ThemedText>
                      </View>

                      <View style={[styles.progressBarContainer, { backgroundColor: colors.border }]}>
                        <View
                          style={[
                            styles.progressBar,
                            {
                              width: `${progressWidth}%` as any,
                              backgroundColor: medalColor || colors.tint,
                            },
                          ]}
                        />
                      </View>

                      <View style={styles.hortaMeta}>
                        <ThemedText style={[styles.rankingSubtext, { color: colors.muted }]}>
                          AP {horta.ap}
                        </ThemedText>
                        {horta.tipo && (
                          <View style={[
                            styles.typeBadge,
                            { backgroundColor: horta.tipo === "Escolar" ? "#4A90D920" : colors.tint + "20" }
                          ]}>
                            <ThemedText style={[
                              styles.typeBadgeText,
                              { color: horta.tipo === "Escolar" ? "#4A90D9" : colors.tint }
                            ]}>
                              {horta.tipo}
                            </ThemedText>
                          </View>
                        )}
                        <IconSymbol name="chevron.right" size={14} color={colors.muted} />
                      </View>
                    </View>
                  </Pressable>
                );
              })
            )}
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
  yearSelector: {
    flexDirection: "row",
    gap: Spacing.xs,
    marginBottom: Spacing.md,
  },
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
    marginBottom: Spacing.md,
  },
  segmentButton: {
    flex: 1,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.sm,
    alignItems: "center",
  },
  segmentText: { fontSize: 14, fontWeight: "600" },
  filterContainer: { marginBottom: Spacing.md },
  filterChips: { flexDirection: "row", gap: Spacing.xs },
  filterChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
  },
  filterChipText: { fontSize: 14 },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: Spacing.xl * 2,
  },
  centerContent: { flex: 1, justifyContent: "center", alignItems: "center", gap: Spacing.md },
  emptyText: { fontSize: 16, textAlign: "center" },
  rankingList: { gap: Spacing.sm },
  rankingItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    gap: Spacing.md,
  },
  rankingLeft: { alignItems: "center" },
  medalContainer: {
    width: 36,
    height: 36,
    borderRadius: BorderRadius.sm,
    justifyContent: "center",
    alignItems: "center",
  },
  rankNumber: {
    width: 36,
    height: 36,
    borderRadius: BorderRadius.sm,
    justifyContent: "center",
    alignItems: "center",
  },
  rankNumberText: { fontSize: 14, fontWeight: "bold" },
  rankingContent: { flex: 1 },
  rankingHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  rankingName: { flex: 1, fontSize: 15, fontWeight: "600", marginRight: Spacing.sm },
  rankingValue: { fontSize: 15, fontWeight: "bold" },
  progressBarContainer: {
    height: 6,
    borderRadius: 3,
    overflow: "hidden",
    marginBottom: 6,
  },
  progressBar: { height: "100%", borderRadius: 3 },
  rankingSubtext: { fontSize: 12 },
  hortaMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
  },
  typeBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  typeBadgeText: { fontSize: 11, fontWeight: "500" },
});
