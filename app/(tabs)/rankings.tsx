import { useState, useMemo } from "react";
import { useRouter } from "expo-router";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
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
  const [searchQuery, setSearchQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [tipoFilter, setTipoFilter] = useState<"Todas" | "Escolar" | "Comunit\u00e1ria">("Todas");

  const availableYears = [2026, 2025, 2024, 2023];

  const tipoParam = tipoFilter === "Todas" ? undefined : tipoFilter;

  const { data: apData, isLoading: apLoading } = trpc.demo.byAP.useQuery({ year: selectedYear });
  const { data: topHortas, isLoading: hortasLoading } = trpc.demo.topHortas.useQuery({
    limit: 100,
    year: selectedYear,
    tipo: tipoParam,
  });
  const { data: percaptaData, isLoading: percaptaLoading } = trpc.demo.rankingByPercapta.useQuery({
    limit: 100,
    year: selectedYear,
    tipo: tipoParam,
  });

  const isLoading = apLoading || hortasLoading || percaptaLoading;

  // Normalize search query for accent-insensitive matching
  const normalizeText = (text: string) =>
    text
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");

  const normalizedQuery = normalizeText(searchQuery.trim());

  // Filtered AP data: match AP name or "AP X" (AP view shows all types, no tipo filter)
  const filteredApData = useMemo(() => {
    if (!apData) return [];
    if (!normalizedQuery) return apData;
    return apData.filter((ap) => {
      const apLabel = normalizeText(ap.apName);
      const apCode = normalizeText(`AP ${ap.ap}`);
      return apLabel.includes(normalizedQuery) || apCode.includes(normalizedQuery);
    });
  }, [apData, normalizedQuery]);

  // Filtered hortas: match name, bairro or AP
  const filteredHortas = useMemo(() => {
    if (!topHortas) return [];
    if (!normalizedQuery) return topHortas;
    return topHortas.filter((h) => {
      const nome = normalizeText(h.nome);
      const bairro = normalizeText(h.bairro ?? "");
      const ap = normalizeText(`AP ${h.ap}`);
      return nome.includes(normalizedQuery) || bairro.includes(normalizedQuery) || ap.includes(normalizedQuery);
    });
  }, [topHortas, normalizedQuery]);

  // Filtered percapta: match name, bairro or AP
  const filteredPercapta = useMemo(() => {
    if (!percaptaData) return [];
    if (!normalizedQuery) return percaptaData;
    return percaptaData.filter((h) => {
      const nome = normalizeText(h.nome);
      const bairro = normalizeText(h.bairro ?? "");
      const ap = normalizeText(`AP ${h.ap}`);
      return nome.includes(normalizedQuery) || bairro.includes(normalizedQuery) || ap.includes(normalizedQuery);
    });
  }, [percaptaData, normalizedQuery]);

  const formatNumber = (num: number): string => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1).replace(".", ",")}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1).replace(".", ",")}K`;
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

  const maxAPValue = filteredApData.length > 0 ? Math.max(...filteredApData.map(a => a.totalKg), 1) : 1;
  const maxHortaValue = filteredHortas.length > 0 ? Math.max(...filteredHortas.map(h => h.producaoKg), 1) : 1;
  const maxPercaptaValue = filteredPercapta.length > 0 ? Math.max(...filteredPercapta.map(h => h.producaoPercapta ?? 0), 1) : 1;

  // Count of results for current view
  const resultCount = viewMode === "ap"
    ? filteredApData.length
    : viewMode === "horta"
    ? filteredHortas.length
    : filteredPercapta.length;

  return (
    <ThemedView style={[styles.container, { paddingTop: insets.top }]}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Header */}
        <View style={styles.header}>
          <ThemedText style={styles.headerTitle}>Rankings</ThemedText>
          <ThemedText style={[styles.headerSubtitle, { color: colors.muted }]}>
            Classificação de produção
          </ThemedText>
        </View>

        {/* Search Bar */}
        <View style={[
          styles.searchContainer,
          {
            backgroundColor: colors.surface,
            borderColor: searchFocused ? colors.tint : colors.border,
          }
        ]}>
          <IconSymbol name="magnifyingglass" size={18} color={searchFocused ? colors.tint : colors.muted} />
          <TextInput
            style={[styles.searchInput, { color: colors.foreground }]}
            placeholder="Buscar por nome, bairro ou AP..."
            placeholderTextColor={colors.muted}
            value={searchQuery}
            onChangeText={setSearchQuery}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setSearchFocused(false)}
            returnKeyType="search"
            clearButtonMode="while-editing"
            autoCorrect={false}
            autoCapitalize="none"
          />
          {searchQuery.length > 0 && (
            <Pressable
              style={styles.clearButton}
              onPress={() => setSearchQuery("")}
            >
              <IconSymbol name="xmark.circle.fill" size={18} color={colors.muted} />
            </Pressable>
          )}
        </View>

        {/* Search result count / active filters summary */}
        {(searchQuery.length > 0 || tipoFilter !== "Todas") && (
          <View style={styles.resultCountRow}>
            <ThemedText style={[styles.resultCountText, { color: colors.muted }]}>
              {resultCount === 0
                ? "Nenhum resultado"
                : `${resultCount} resultado${resultCount !== 1 ? "s" : ""}`}
            </ThemedText>
            {searchQuery.length > 0 && (
              <ThemedText style={[styles.resultCountText, { color: colors.tint }]}>
                {" "}para "{searchQuery}"
              </ThemedText>
            )}
            {tipoFilter !== "Todas" && (
              <ThemedText style={[styles.resultCountText, { color: tipoFilter === "Escolar" ? "#4A90D9" : colors.tint }]}>
                {searchQuery.length > 0 ? " ·" : ""} {tipoFilter}
              </ThemedText>
            )}
          </View>
        )}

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
            style={[styles.segmentButton, viewMode === "ap" && { backgroundColor: colors.tint }]}
            onPress={() => setViewMode("ap")}
          >
            <ThemedText style={[styles.segmentText, { color: viewMode === "ap" ? "#FFF" : colors.foreground }]}>
              Por AP
            </ThemedText>
          </Pressable>
          <Pressable
            style={[styles.segmentButton, viewMode === "horta" && { backgroundColor: colors.tint }]}
            onPress={() => setViewMode("horta")}
          >
            <ThemedText style={[styles.segmentText, { color: viewMode === "horta" ? "#FFF" : colors.foreground }]}>
              Por Horta
            </ThemedText>
          </Pressable>
          <Pressable
            style={[styles.segmentButton, viewMode === "percapta" && { backgroundColor: colors.tint }]}
            onPress={() => setViewMode("percapta")}
          >
            <ThemedText style={[styles.segmentText, { color: viewMode === "percapta" ? "#FFF" : colors.foreground }]}>
              Percapta
            </ThemedText>
          </Pressable>
        </View>

        {/* Tipo Filter (Escolar / Comunitária / Todas) — only for Horta and Percapta views */}
        {viewMode !== "ap" && (
          <View style={styles.tipoFilterRow}>
            {(["Todas", "Escolar", "Comunit\u00e1ria"] as const).map((tipo) => {
              const isActive = tipoFilter === tipo;
              const badgeColor =
                tipo === "Escolar" ? "#4A90D9" :
                tipo === "Comunit\u00e1ria" ? colors.tint :
                colors.muted;
              return (
                <Pressable
                  key={tipo}
                  style={[
                    styles.tipoBadge,
                    {
                      backgroundColor: isActive ? badgeColor : colors.surface,
                      borderColor: isActive ? badgeColor : colors.border,
                    },
                  ]}
                  onPress={() => setTipoFilter(tipo)}
                >
                  <ThemedText style={[styles.tipoBadgeText, { color: isActive ? "#FFF" : colors.muted }]}>
                    {tipo}
                  </ThemedText>
                </Pressable>
              );
            })}
          </View>
        )}

        {/* Period Filter (only for AP and Horta views) */}
        {viewMode !== "percapta" && (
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
        )}

        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.tint} />
          </View>
        ) : (
          <View style={styles.rankingList}>
            {/* ── Por AP ── */}
            {viewMode === "ap" ? (
              filteredApData.length > 0 ? (
                filteredApData.map((ap, index) => {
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
                          <View style={[styles.progressBar, { width: `${progressWidth}%` as any, backgroundColor: medalColor || colors.tint }]} />
                        </View>
                        <ThemedText style={[styles.rankingSubtext, { color: colors.muted }]}>
                          {ap.hortas.length} hortas
                        </ThemedText>
                      </View>
                    </View>
                  );
                })
              ) : (
                <View style={styles.emptyState}>
                  <IconSymbol name="magnifyingglass" size={40} color={colors.muted} />
                  <ThemedText style={[styles.emptyTitle, { color: colors.foreground }]}>Sem resultados</ThemedText>
                  <ThemedText style={[styles.emptyText, { color: colors.muted }]}>
                    Nenhuma AP encontrada para "{searchQuery}"
                  </ThemedText>
                </View>
              )

            /* ── Percapta ── */
            ) : viewMode === "percapta" ? (
              filteredPercapta.length > 0 ? (
                filteredPercapta.map((horta, index) => {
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
                          {horta.bairro ? (
                            <ThemedText style={[styles.rankingSubtext, { color: colors.muted }]}>· {horta.bairro}</ThemedText>
                          ) : null}
                          {horta.numMutirantes != null && (
                            <ThemedText style={[styles.rankingSubtext, { color: colors.muted }]}>· {horta.numMutirantes} mult.</ThemedText>
                          )}
                          <IconSymbol name="chevron.right" size={14} color={colors.muted} />
                        </View>
                      </View>
                    </Pressable>
                  );
                })
              ) : (
                <View style={styles.emptyState}>
                  <IconSymbol name="magnifyingglass" size={40} color={colors.muted} />
                  <ThemedText style={[styles.emptyTitle, { color: colors.foreground }]}>Sem resultados</ThemedText>
                  <ThemedText style={[styles.emptyText, { color: colors.muted }]}>
                    {searchQuery
                      ? `Nenhuma horta encontrada para "${searchQuery}"`
                      : `Dados de percapta não disponíveis para ${selectedYear}`}
                  </ThemedText>
                </View>
              )

            /* ── Por Horta ── */
            ) : (
              filteredHortas.length > 0 ? (
                filteredHortas.map((horta, index) => {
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
                          <View style={[styles.progressBar, { width: `${progressWidth}%` as any, backgroundColor: medalColor || colors.tint }]} />
                        </View>
                        <View style={styles.hortaMeta}>
                          <ThemedText style={[styles.rankingSubtext, { color: colors.muted }]}>
                            AP {horta.ap}
                          </ThemedText>
                          {horta.bairro ? (
                            <ThemedText style={[styles.rankingSubtext, { color: colors.muted }]}>· {horta.bairro}</ThemedText>
                          ) : null}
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
              ) : (
                <View style={styles.emptyState}>
                  <IconSymbol name="magnifyingglass" size={40} color={colors.muted} />
                  <ThemedText style={[styles.emptyTitle, { color: colors.foreground }]}>Sem resultados</ThemedText>
                  <ThemedText style={[styles.emptyText, { color: colors.muted }]}>
                    Nenhuma horta encontrada para "{searchQuery}"
                  </ThemedText>
                </View>
              )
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
  header: { marginBottom: Spacing.md },
  headerTitle: { fontSize: 28, fontWeight: "bold" },
  headerSubtitle: { fontSize: 14, marginTop: 4 },

  // Search
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: BorderRadius.md,
    borderWidth: 1.5,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    gap: Spacing.sm,
    marginBottom: Spacing.xs,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    lineHeight: 20,
    paddingVertical: 0,
  },
  clearButton: { padding: 2 },
  resultCountRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginBottom: Spacing.md,
    paddingHorizontal: 2,
  },
  resultCountText: { fontSize: 13 },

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
  segmentText: { fontSize: 13, fontWeight: "600" },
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
    flexWrap: "wrap",
  },
  typeBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  typeBadgeText: { fontSize: 11, fontWeight: "500" },
  // Tipo filter
  tipoFilterRow: {
    flexDirection: "row",
    gap: Spacing.xs,
    marginBottom: Spacing.md,
  },
  tipoBadge: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
    borderWidth: 1.5,
  },
  tipoBadgeText: { fontSize: 13, fontWeight: "600" },

  // Empty state
  emptyState: {
    alignItems: "center",
    paddingVertical: Spacing.xl * 2,
    gap: Spacing.sm,
  },
  emptyTitle: { fontSize: 17, fontWeight: "600" },
  emptyText: { fontSize: 14, textAlign: "center", paddingHorizontal: Spacing.lg },
});
