import { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  Dimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path, G, Text as SvgText } from "react-native-svg";

import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { Spacing, BorderRadius, MapColors } from "@/constants/hortas-theme";
import { useAccessCode } from "@/hooks/use-access-code";
import { useColors } from "@/hooks/use-colors";
import { trpc } from "@/lib/trpc";

// Simplified SVG paths for Rio de Janeiro APs (approximate shapes)
const AP_PATHS = {
  "1": "M 150,120 L 170,100 L 190,105 L 200,120 L 195,140 L 175,150 L 155,145 Z",
  "2": "M 175,150 L 195,140 L 210,150 L 220,170 L 210,190 L 185,195 L 170,180 L 165,160 Z",
  "3": "M 100,80 L 150,60 L 180,70 L 170,100 L 150,120 L 120,130 L 90,120 L 85,95 Z",
  "4": "M 50,130 L 90,120 L 120,130 L 155,145 L 165,160 L 150,190 L 100,200 L 60,180 L 40,150 Z",
  "5": "M 40,150 L 60,180 L 100,200 L 150,190 L 140,220 L 100,240 L 50,230 L 30,200 L 25,170 Z",
};

const AP_CENTERS = {
  "1": { x: 175, y: 125 },
  "2": { x: 190, y: 170 },
  "3": { x: 130, y: 95 },
  "4": { x: 105, y: 160 },
  "5": { x: 85, y: 200 },
};

export default function MapScreen() {
  const { isAuthenticated, loading: authLoading } = useAccessCode();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [selectedAP, setSelectedAP] = useState<string | null>(null);

  const { data: apData, isLoading } = trpc.demo.byAP.useQuery({ year: 2025 });

  const screenWidth = Dimensions.get("window").width;
  const mapWidth = screenWidth - Spacing.md * 2;
  const mapHeight = mapWidth * 0.8;

  const getAPColor = (apNum: string): string => {
    if (!apData) return MapColors.low;
    const ap = apData.find(a => a.ap === apNum);
    if (!ap) return MapColors.low;
    const maxProduction = Math.max(...apData.map(a => a.totalKg), 1);
    const ratio = ap.totalKg / maxProduction;
    if (ratio > 0.75) return MapColors.veryHigh;
    if (ratio > 0.5) return MapColors.high;
    if (ratio > 0.25) return MapColors.medium;
    return MapColors.low;
  };

  const formatNumber = (num: number): string => {
    if (num >= 1000000) {
      return `${(num / 1000000).toFixed(1).replace(".", ",")}M`;
    }
    if (num >= 1000) {
      return `${(num / 1000).toFixed(1).replace(".", ",")}K`;
    }
    return num.toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  };

  const selectedAPData = selectedAP ? apData?.find(a => a.ap === selectedAP) : null;

  return (
    <ThemedView style={[styles.container, { paddingTop: insets.top }]}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <ThemedText style={styles.headerTitle}>Mapa das APs</ThemedText>
          <ThemedText style={[styles.headerSubtitle, { color: colors.muted }]}>
            Produção por Área de Planejamento
          </ThemedText>
        </View>

        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.tint} />
          </View>
        ) : (
          <>
            {/* Map */}
            <View style={[styles.mapContainer, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Svg width={mapWidth} height={mapHeight} viewBox="0 0 250 280">
                <G>
                  {Object.entries(AP_PATHS).map(([apNum, path]) => (
                    <G key={apNum}>
                      <Path
                        d={path}
                        fill={selectedAP === apNum ? MapColors.selected : getAPColor(apNum)}
                        stroke={colors.background}
                        strokeWidth={2}
                        onPress={() => setSelectedAP(selectedAP === apNum ? null : apNum)}
                      />
                      <SvgText
                        x={AP_CENTERS[apNum as keyof typeof AP_CENTERS].x}
                        y={AP_CENTERS[apNum as keyof typeof AP_CENTERS].y}
                        fill={selectedAP === apNum ? "#000" : "#FFF"}
                        fontSize={14}
                        fontWeight="bold"
                        textAnchor="middle"
                        alignmentBaseline="middle"
                      >
                        AP{apNum}
                      </SvgText>
                    </G>
                  ))}
                </G>
              </Svg>

              <View style={styles.mapTitle}>
                <ThemedText style={[styles.mapTitleText, { color: colors.muted }]}>
                  Rio de Janeiro
                </ThemedText>
              </View>
            </View>

            {/* Legend */}
            <View style={[styles.legend, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <ThemedText style={[styles.legendTitle, { color: colors.foreground }]}>Legenda</ThemedText>
              <View style={styles.legendItems}>
                {[
                  { color: MapColors.veryHigh, label: "Alta" },
                  { color: MapColors.high, label: "Média-Alta" },
                  { color: MapColors.medium, label: "Média" },
                  { color: MapColors.low, label: "Baixa" },
                ].map((item) => (
                  <View key={item.label} style={styles.legendItem}>
                    <View style={[styles.legendColor, { backgroundColor: item.color }]} />
                    <ThemedText style={[styles.legendText, { color: colors.muted }]}>{item.label}</ThemedText>
                  </View>
                ))}
              </View>
            </View>

            {/* Selected AP Details */}
            {selectedAPData && (
              <View style={[styles.apDetails, { backgroundColor: colors.surface, borderColor: colors.tint }]}>
                <View style={styles.apDetailsHeader}>
                  <View>
                    <ThemedText style={[styles.apDetailsTitle, { color: colors.foreground }]}>
                      {selectedAPData.apName}
                    </ThemedText>
                    <ThemedText style={[styles.apDetailsSubtitle, { color: colors.muted }]}>
                      {selectedAPData.hortas.length} hortas cadastradas
                    </ThemedText>
                  </View>
                  <Pressable onPress={() => setSelectedAP(null)}>
                    <IconSymbol name="xmark" size={24} color={colors.muted} />
                  </Pressable>
                </View>

                <View style={styles.apDetailsStats}>
                  <View style={styles.apDetailsStat}>
                    <ThemedText style={[styles.apStatsLabel, { color: colors.muted }]}>
                      Produção Total
                    </ThemedText>
                    <ThemedText style={[styles.apStatsValue, { color: colors.tint }]}>
                      {formatNumber(selectedAPData.totalKg)} kg
                    </ThemedText>
                  </View>
                </View>

                <View style={styles.topHortas}>
                  <ThemedText style={[styles.topHortasTitle, { color: colors.foreground }]}>
                    Top Hortas
                  </ThemedText>
                  {selectedAPData.hortas.slice(0, 3).map((horta, index) => (
                    <View key={index} style={[styles.hortaItem, { borderBottomColor: colors.border }]}>
                      <View style={[styles.hortaRank, { backgroundColor: colors.tint + "20" }]}>
                        <ThemedText style={[styles.hortaRankText, { color: colors.tint }]}>
                          {index + 1}
                        </ThemedText>
                      </View>
                      <ThemedText style={[styles.hortaName, { color: colors.foreground }]} numberOfLines={1}>
                        {horta.nome}
                      </ThemedText>
                      <ThemedText style={[styles.hortaValue, { color: colors.muted }]}>
                        {formatNumber(horta.producaoKg)} kg
                      </ThemedText>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {/* AP List */}
            <View style={styles.apList}>
              <ThemedText style={[styles.sectionTitle, { color: colors.foreground }]}>Todas as APs</ThemedText>
              {apData?.map((ap, index) => (
                <Pressable
                  key={ap.ap}
                  style={[
                    styles.apListItem,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                    selectedAP === ap.ap && { borderColor: colors.tint, borderWidth: 2 },
                  ]}
                  onPress={() => setSelectedAP(selectedAP === ap.ap ? null : ap.ap)}
                >
                  <View style={[styles.apListRank, { backgroundColor: getAPColor(ap.ap) }]}>
                    <ThemedText style={styles.apListRankText}>#{index + 1}</ThemedText>
                  </View>
                  <View style={styles.apListInfo}>
                    <ThemedText style={[styles.apListName, { color: colors.foreground }]}>{ap.apName}</ThemedText>
                    <ThemedText style={[styles.apListHortas, { color: colors.muted }]}>
                      {ap.hortas.length} hortas
                    </ThemedText>
                  </View>
                  <ThemedText style={[styles.apListValue, { color: colors.tint }]}>
                    {formatNumber(ap.totalKg)} kg
                  </ThemedText>
                </Pressable>
              ))}
            </View>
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
  loadingContainer: { flex: 1, justifyContent: "center", alignItems: "center", paddingVertical: Spacing.xl * 2 },
  centerContent: { flex: 1, justifyContent: "center", alignItems: "center", gap: Spacing.md },
  emptyText: { fontSize: 16, textAlign: "center" },
  mapContainer: {
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    overflow: "hidden",
    marginBottom: Spacing.md,
    alignItems: "center",
  },
  mapTitle: { padding: Spacing.sm },
  mapTitleText: { fontSize: 12, textAlign: "center" },
  legend: {
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    marginBottom: Spacing.md,
  },
  legendTitle: { fontSize: 16, fontWeight: "600", marginBottom: Spacing.sm },
  legendItems: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.sm },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  legendColor: { width: 16, height: 16, borderRadius: 4 },
  legendText: { fontSize: 12 },
  apDetails: {
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    borderWidth: 2,
    marginBottom: Spacing.md,
  },
  apDetailsHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: Spacing.md,
  },
  apDetailsTitle: { fontSize: 18, fontWeight: "bold" },
  apDetailsSubtitle: { fontSize: 14, marginTop: 2 },
  apDetailsStats: { marginBottom: Spacing.md },
  apDetailsStat: {},
  apStatsLabel: { fontSize: 12 },
  apStatsValue: { fontSize: 24, fontWeight: "bold" },
  topHortas: {},
  topHortasTitle: { fontSize: 16, fontWeight: "600", marginBottom: Spacing.sm },
  hortaItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: Spacing.sm,
  },
  hortaRank: {
    width: 28,
    height: 28,
    borderRadius: BorderRadius.sm,
    justifyContent: "center",
    alignItems: "center",
  },
  hortaRankText: { fontSize: 12, fontWeight: "bold" },
  hortaName: { flex: 1, fontSize: 14 },
  hortaValue: { fontSize: 14 },
  apList: { marginTop: Spacing.sm },
  sectionTitle: { fontSize: 18, fontWeight: "600", marginBottom: Spacing.md },
  apListItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    marginBottom: Spacing.sm,
    gap: Spacing.sm,
  },
  apListRank: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.sm,
    justifyContent: "center",
    alignItems: "center",
  },
  apListRankText: { color: "#FFF", fontSize: 12, fontWeight: "bold" },
  apListInfo: { flex: 1 },
  apListName: { fontSize: 15, fontWeight: "600" },
  apListHortas: { fontSize: 12, marginTop: 2 },
  apListValue: { fontSize: 16, fontWeight: "bold" },
});
