import { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { BarChart } from "@/components/bar-chart";
import { MetricCard } from "@/components/metric-card";
import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { Spacing, BorderRadius } from "@/constants/hortas-theme";
import { useAccessCode } from "@/hooks/use-access-code";
import { useColors } from "@/hooks/use-colors";
import { trpc } from "@/lib/trpc";

type HortaType = "Escolar" | "Comunitária" | "Todas";

export default function HomeScreen() {
  const { isAuthenticated, loading: authLoading, login, error: authError } = useAccessCode();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);
  const [accessCode, setAccessCode] = useState("");
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [demoMode, setDemoMode] = useState(false);
  const [selectedYear, setSelectedYear] = useState(2026);
  const [selectedTipo, setSelectedTipo] = useState<HortaType>("Todas");

  const availableYears = [2026, 2025, 2024, 2023];
  const tipoOptions: HortaType[] = ["Todas", "Escolar", "Comunitária"];

  const handleLogin = async () => {
    if (!accessCode.trim()) return;
    setIsLoggingIn(true);
    await login(accessCode);
    setIsLoggingIn(false);
  };

  const showData = isAuthenticated || demoMode;
  const queryInput = { year: selectedYear, tipo: selectedTipo === "Todas" ? undefined : selectedTipo };

  const {
    data: annualData,
    isLoading: annualLoading,
    refetch: refetchAnnual,
  } = trpc.production.annual.useQuery(queryInput, {
    enabled: isAuthenticated && !demoMode,
  });

  const {
    data: monthlyData,
    isLoading: monthlyLoading,
    refetch: refetchMonthly,
  } = trpc.production.monthly.useQuery(queryInput, {
    enabled: isAuthenticated && !demoMode,
  });

  const {
    data: quarterlyData,
    isLoading: quarterlyLoading,
    refetch: refetchQuarterly,
  } = trpc.production.quarterly.useQuery(queryInput, {
    enabled: isAuthenticated && !demoMode,
  });

  const {
    data: demoAnnualData,
    isLoading: demoAnnualLoading,
    refetch: refetchDemoAnnual,
  } = trpc.demo.annual.useQuery(queryInput, {
    enabled: demoMode,
  });

  const {
    data: demoMonthlyData,
    isLoading: demoMonthlyLoading,
    refetch: refetchDemoMonthly,
  } = trpc.demo.monthly.useQuery(queryInput, {
    enabled: demoMode,
  });

  const {
    data: demoQuarterlyData,
    isLoading: demoQuarterlyLoading,
    refetch: refetchDemoQuarterly,
  } = trpc.demo.quarterly.useQuery(queryInput, {
    enabled: demoMode,
  });

  const activeAnnualData = demoMode ? demoAnnualData : annualData;
  const activeMonthlyData = demoMode ? demoMonthlyData : monthlyData;
  const activeQuarterlyData = demoMode ? demoQuarterlyData : quarterlyData;

  const onRefresh = async () => {
    setRefreshing(true);
    if (demoMode) {
      await Promise.all([refetchDemoAnnual(), refetchDemoMonthly(), refetchDemoQuarterly()]);
    } else {
      await Promise.all([refetchAnnual(), refetchMonthly(), refetchQuarterly()]);
    }
    setRefreshing(false);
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

  const getCurrentMonth = (): string => {
    const months = [
      "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
      "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
    ];
    return months[new Date().getMonth()];
  };

  const getGreeting = (): string => {
    const hour = new Date().getHours();
    if (hour < 12) return "Bom dia";
    if (hour < 18) return "Boa tarde";
    return "Boa noite";
  };

  const monthlyChartData = activeMonthlyData?.slice(0, 6).map((m) => ({
    label: m.month.substring(0, 3).toUpperCase(),
    value: m.totalKg,
  })) || [];

  const currentMonthIndex = new Date().getMonth();
  const currentMonthProduction = activeMonthlyData?.[currentMonthIndex]?.totalKg || 0;
  const currentQuarterIndex = Math.floor(currentMonthIndex / 3);
  const currentQuarterProduction = activeQuarterlyData?.[currentQuarterIndex]?.totalKg || 0;

  if (!authLoading && !isAuthenticated && !demoMode) {
    return (
      <ThemedView style={[styles.container, { paddingTop: insets.top }]}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.loginContainer}
        >
          <View style={[styles.logoContainer, { backgroundColor: colors.tint + "20" }]}>
            <IconSymbol name="leaf.fill" size={64} color={colors.tint} />
          </View>
          <ThemedText style={styles.appTitle}>Hortas Cariocas</ThemedText>
          <ThemedText style={[styles.appSubtitle, { color: colors.muted }]}>
            Dashboard de Produção
          </ThemedText>

          <View style={styles.inputContainer}>
            <TextInput
              style={[
                styles.codeInput,
                {
                  backgroundColor: colors.surface,
                  color: colors.foreground,
                  borderColor: authError ? colors.error : colors.border,
                }
              ]}
              placeholder="Digite o código de acesso"
              placeholderTextColor={colors.muted}
              value={accessCode}
              onChangeText={setAccessCode}
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              onSubmitEditing={handleLogin}
              returnKeyType="go"
            />
            {authError && (
              <ThemedText style={[styles.errorText, { color: colors.error }]}>
                {authError}
              </ThemedText>
            )}
          </View>

          <Pressable
            style={[
              styles.loginButton,
              { backgroundColor: colors.tint },
              !accessCode.trim() && styles.loginButtonDisabled
            ]}
            onPress={handleLogin}
            disabled={isLoggingIn || !accessCode.trim()}
          >
            {isLoggingIn ? (
              <ActivityIndicator color="#FFF" />
            ) : (
              <ThemedText style={styles.loginButtonText}>Entrar</ThemedText>
            )}
          </Pressable>

          <Pressable
            style={[styles.demoButton, { borderColor: colors.tint }]}
            onPress={() => setDemoMode(true)}
          >
            <ThemedText style={[styles.demoButtonText, { color: colors.tint }]}>
              Ver Demonstração
            </ThemedText>
          </Pressable>

          <ThemedText style={[styles.loginHint, { color: colors.muted }]}>
            Solicite o código de acesso ao administrador
          </ThemedText>
        </KeyboardAvoidingView>
      </ThemedView>
    );
  }

  const isLoading = demoMode
    ? (demoAnnualLoading || demoMonthlyLoading || demoQuarterlyLoading)
    : (annualLoading || monthlyLoading || quarterlyLoading);

  return (
    <ThemedView style={[styles.container, { paddingTop: insets.top }]}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.tint}
          />
        }
      >
        {demoMode && (
          <View style={[styles.demoBanner, { backgroundColor: colors.warning + "20" }]}>
            <IconSymbol name="info.circle.fill" size={16} color={colors.warning} />
            <ThemedText style={[styles.demoBannerText, { color: colors.warning }]}>
              Modo Demonstração
            </ThemedText>
            <Pressable onPress={() => setDemoMode(false)}>
              <ThemedText style={[styles.demoBannerLink, { color: colors.tint }]}>
                Fazer Login
              </ThemedText>
            </Pressable>
          </View>
        )}

        {/* Header */}
        <View style={styles.header}>
          <View>
            <ThemedText style={[styles.greeting, { color: colors.muted }]}>
              {getGreeting()}, {demoMode ? "Visitante" : "Usuário"}
            </ThemedText>
            <ThemedText style={styles.headerTitle}>Dashboard</ThemedText>
          </View>
          <View style={[styles.dateContainer, { backgroundColor: colors.tint + "15" }]}>
            <IconSymbol name="calendar" size={16} color={colors.tint} />
            <ThemedText style={[styles.dateText, { color: colors.tint }]}>
              {selectedYear}
            </ThemedText>
          </View>
        </View>

        {/* Filters */}
        <View style={styles.filtersContainer}>
          <View style={styles.filterSection}>
            <ThemedText style={[styles.filterLabel, { color: colors.muted }]}>Ano</ThemedText>
            <View style={styles.filterButtons}>
              {availableYears.map((year) => (
                <Pressable
                  key={year}
                  style={[
                    styles.filterButton,
                    {
                      backgroundColor: selectedYear === year ? colors.tint : colors.surface,
                      borderColor: selectedYear === year ? colors.tint : colors.border,
                    }
                  ]}
                  onPress={() => setSelectedYear(year)}
                >
                  <ThemedText
                    style={[
                      styles.filterButtonText,
                      { color: selectedYear === year ? "#FFF" : colors.foreground }
                    ]}
                  >
                    {year}
                  </ThemedText>
                </Pressable>
              ))}
            </View>
          </View>

          <View style={styles.filterSection}>
            <ThemedText style={[styles.filterLabel, { color: colors.muted }]}>Tipo</ThemedText>
            <View style={styles.filterButtons}>
              {tipoOptions.map((tipo) => (
                <Pressable
                  key={tipo}
                  style={[
                    styles.filterButton,
                    {
                      backgroundColor: selectedTipo === tipo ? colors.tint : colors.surface,
                      borderColor: selectedTipo === tipo ? colors.tint : colors.border,
                    }
                  ]}
                  onPress={() => setSelectedTipo(tipo)}
                >
                  <ThemedText
                    style={[
                      styles.filterButtonText,
                      { color: selectedTipo === tipo ? "#FFF" : colors.foreground }
                    ]}
                  >
                    {tipo}
                  </ThemedText>
                </Pressable>
              ))}
            </View>
          </View>
        </View>

        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.tint} />
            <ThemedText style={[styles.loadingText, { color: colors.muted }]}>
              Carregando dados...
            </ThemedText>
          </View>
        ) : (
          <>
            <View style={styles.metricsGrid}>
              <MetricCard
                title="Produção Anual"
                value={`${formatNumber(activeAnnualData?.totalKg || 0)} kg`}
                icon="chart.bar.fill"
                subtitle={`${activeAnnualData?.totalHortas || 0} hortas ativas`}
              />
              <MetricCard
                title={getCurrentMonth()}
                value={`${formatNumber(currentMonthProduction)} kg`}
                icon="calendar"
                subtitle="Produção do mês"
              />
            </View>

            <View style={styles.metricsGrid}>
              <MetricCard
                title={`${currentQuarterIndex + 1}º Trimestre`}
                value={`${formatNumber(currentQuarterProduction)} kg`}
                icon="clock.fill"
                subtitle="Produção trimestral"
              />
              <MetricCard
                title="Áreas (APs)"
                value="5"
                icon="location.fill"
                subtitle="Regiões monitoradas"
              />
            </View>

            {/* Monthly Chart */}
            <View style={[styles.chartContainer, { backgroundColor: colors.surface }]}>
              <ThemedText style={[styles.chartTitle, { color: colors.foreground }]}>
                Produção Mensal (kg)
              </ThemedText>
              <ThemedText style={[styles.chartSubtitle, { color: colors.muted }]}>
                Primeiros 6 meses de {selectedYear}
              </ThemedText>
              {monthlyChartData.length > 0 ? (
                <BarChart data={monthlyChartData} height={180} />
              ) : (
                <View style={styles.noDataContainer}>
                  <ThemedText style={[styles.noDataText, { color: colors.muted }]}>
                    Dados não disponíveis
                  </ThemedText>
                </View>
              )}
            </View>

            {/* Quarterly Summary */}
            <View style={[styles.summaryContainer, { backgroundColor: colors.surface }]}>
              <ThemedText style={[styles.summaryTitle, { color: colors.foreground }]}>
                Resumo Trimestral
              </ThemedText>
              {activeQuarterlyData?.map((quarter, index) => (
                <View
                  key={index}
                  style={[styles.summaryRow, { borderBottomColor: colors.border }]}
                >
                  <ThemedText style={[styles.summaryLabel, { color: colors.foreground }]}>
                    {quarter.quarter}
                  </ThemedText>
                  <ThemedText style={[styles.summaryValue, { color: colors.tint }]}>
                    {formatNumber(quarter.totalKg)} kg
                  </ThemedText>
                </View>
              ))}
            </View>
          </>
        )}
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: Spacing.md,
    paddingBottom: Spacing.xl * 2,
  },
  loginContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: Spacing.xl,
  },
  logoContainer: {
    width: 120,
    height: 120,
    borderRadius: 30,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: Spacing.lg,
  },
  appTitle: {
    fontSize: 28,
    fontWeight: "bold",
    marginBottom: Spacing.xs,
  },
  appSubtitle: {
    fontSize: 16,
    marginBottom: Spacing.xl,
  },
  inputContainer: {
    width: "100%",
    marginBottom: Spacing.md,
  },
  codeInput: {
    width: "100%",
    height: 50,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    paddingHorizontal: Spacing.md,
    fontSize: 16,
    textAlign: "center",
  },
  errorText: {
    fontSize: 14,
    marginTop: Spacing.xs,
    textAlign: "center",
  },
  loginButton: {
    width: "100%",
    height: 50,
    borderRadius: BorderRadius.md,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  loginButtonDisabled: {
    opacity: 0.5,
  },
  loginButtonText: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "600",
  },
  demoButton: {
    width: "100%",
    height: 50,
    borderRadius: BorderRadius.md,
    borderWidth: 2,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: Spacing.lg,
  },
  demoButtonText: {
    fontSize: 16,
    fontWeight: "600",
  },
  loginHint: {
    fontSize: 14,
    textAlign: "center",
  },
  demoBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    padding: Spacing.sm,
    borderRadius: BorderRadius.sm,
    marginBottom: Spacing.md,
    gap: Spacing.xs,
  },
  demoBannerText: {
    fontSize: 14,
    fontWeight: "500",
  },
  demoBannerLink: {
    fontSize: 14,
    fontWeight: "600",
    textDecorationLine: "underline",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: Spacing.lg,
  },
  greeting: {
    fontSize: 14,
    marginBottom: 2,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: "bold",
  },
  dateContainer: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.sm,
    gap: 4,
  },
  dateText: {
    fontSize: 14,
    fontWeight: "600",
  },
  filtersContainer: {
    marginBottom: Spacing.lg,
  },
  filterSection: {
    marginBottom: Spacing.sm,
  },
  filterLabel: {
    fontSize: 12,
    fontWeight: "500",
    marginBottom: Spacing.xs,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  filterButtons: {
    flexDirection: "row",
    gap: Spacing.xs,
  },
  filterButton: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
  },
  filterButtonText: {
    fontSize: 14,
    fontWeight: "500",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: Spacing.xl * 2,
  },
  loadingText: {
    marginTop: Spacing.md,
    fontSize: 16,
  },
  metricsGrid: {
    flexDirection: "row",
    gap: Spacing.md,
    marginBottom: Spacing.md,
  },
  chartContainer: {
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.md,
  },
  chartTitle: {
    fontSize: 18,
    fontWeight: "600",
    marginBottom: 4,
  },
  chartSubtitle: {
    fontSize: 14,
    marginBottom: Spacing.md,
  },
  noDataContainer: {
    height: 180,
    justifyContent: "center",
    alignItems: "center",
  },
  noDataText: {
    fontSize: 16,
  },
  summaryContainer: {
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
  },
  summaryTitle: {
    fontSize: 18,
    fontWeight: "600",
    marginBottom: Spacing.md,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: Spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  summaryLabel: {
    fontSize: 16,
  },
  summaryValue: {
    fontSize: 16,
    fontWeight: "600",
  },
});
