import { useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  TextInput,
  KeyboardAvoidingView,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { Spacing, BorderRadius } from "@/constants/hortas-theme";
import { useAccessCode } from "@/hooks/use-access-code";
import { useColors } from "@/hooks/use-colors";
import { trpc } from "@/lib/trpc";

export default function ProfileScreen() {
  const { isAuthenticated, loading: authLoading, login, logout, error: authError } = useAccessCode();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [accessCode, setAccessCode] = useState("");
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const { data: apData } = trpc.demo.byAP.useQuery({ year: 2025 });

  const handleLogin = async () => {
    if (!accessCode.trim()) return;
    setIsLoggingIn(true);
    await login(accessCode);
    setIsLoggingIn(false);
  };

  const handleLogout = async () => {
    Alert.alert(
      "Sair",
      "Deseja realmente sair?",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Sair",
          style: "destructive",
          onPress: async () => {
            setIsLoggingOut(true);
            await logout();
            setIsLoggingOut(false);
          },
        },
      ]
    );
  };

  if (authLoading) {
    return (
      <ThemedView style={[styles.container, { paddingTop: insets.top }]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.tint} />
        </View>
      </ThemedView>
    );
  }

  if (!isAuthenticated) {
    return (
      <ThemedView style={[styles.container, { paddingTop: insets.top }]}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.loginContainer}
        >
          <View style={[styles.iconContainer, { backgroundColor: colors.tint + "20" }]}>
            <IconSymbol name="person.fill" size={48} color={colors.tint} />
          </View>
          <ThemedText style={[styles.loginTitle, { color: colors.foreground }]}>Acesso Restrito</ThemedText>
          <ThemedText style={[styles.loginSubtitle, { color: colors.muted }]}>
            Digite o código de acesso para entrar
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
              placeholder="Código de acesso"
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
        </KeyboardAvoidingView>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={[styles.container, { paddingTop: insets.top }]}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <ThemedText style={styles.headerTitle}>Perfil</ThemedText>
        </View>

        {/* User Info */}
        <View style={[styles.userCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={[styles.avatarContainer, { backgroundColor: colors.tint + "20" }]}>
            <IconSymbol name="person.fill" size={32} color={colors.tint} />
          </View>
          <View style={styles.userInfo}>
            <ThemedText style={[styles.userName, { color: colors.foreground }]}>Usuário Autorizado</ThemedText>
            <ThemedText style={[styles.userRole, { color: colors.muted }]}>
              Acesso via código
            </ThemedText>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: colors.success + "20" }]}>
            <View style={[styles.statusDot, { backgroundColor: colors.success }]} />
            <ThemedText style={[styles.statusText, { color: colors.success }]}>Ativo</ThemedText>
          </View>
        </View>

        {/* Stats */}
        {apData && (
          <View style={styles.statsRow}>
            <View style={[styles.statCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <ThemedText style={[styles.statValue, { color: colors.tint }]}>
                {apData.reduce((sum, ap) => sum + ap.hortas.length, 0)}
              </ThemedText>
              <ThemedText style={[styles.statLabel, { color: colors.muted }]}>Hortas</ThemedText>
            </View>
            <View style={[styles.statCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <ThemedText style={[styles.statValue, { color: colors.tint }]}>5</ThemedText>
              <ThemedText style={[styles.statLabel, { color: colors.muted }]}>APs</ThemedText>
            </View>
            <View style={[styles.statCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <ThemedText style={[styles.statValue, { color: colors.tint }]}>2025</ThemedText>
              <ThemedText style={[styles.statLabel, { color: colors.muted }]}>Ano</ThemedText>
            </View>
          </View>
        )}

        {/* App Info */}
        <View style={styles.section}>
          <ThemedText style={[styles.sectionTitle, { color: colors.foreground }]}>Sobre o App</ThemedText>
          <View style={[styles.infoCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            {[
              { label: "Versão", value: "1.0.0" },
              { label: "Desenvolvido para", value: "Hortas Cariocas" },
              { label: "Fonte de dados", value: "Google Sheets" },
              { label: "Áreas monitoradas", value: "5 APs do Rio de Janeiro" },
            ].map((item, index, arr) => (
              <View key={item.label}>
                <View style={styles.infoRow}>
                  <ThemedText style={[styles.infoLabel, { color: colors.muted }]}>{item.label}</ThemedText>
                  <ThemedText style={[styles.infoValue, { color: colors.foreground }]}>{item.value}</ThemedText>
                </View>
                {index < arr.length - 1 && (
                  <View style={[styles.divider, { backgroundColor: colors.border }]} />
                )}
              </View>
            ))}
          </View>
        </View>

        {/* Logout */}
        <View style={styles.section}>
          <Pressable
            style={[styles.logoutButton, { borderColor: colors.error }]}
            onPress={handleLogout}
            disabled={isLoggingOut}
          >
            {isLoggingOut ? (
              <ActivityIndicator color={colors.error} />
            ) : (
              <>
                <IconSymbol name="xmark" size={20} color={colors.error} />
                <ThemedText style={[styles.logoutText, { color: colors.error }]}>Sair</ThemedText>
              </>
            )}
          </Pressable>
        </View>
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollView: { flex: 1 },
  scrollContent: { padding: Spacing.md, paddingBottom: Spacing.xl * 2 },
  loadingContainer: { flex: 1, justifyContent: "center", alignItems: "center" },
  loginContainer: { flex: 1, justifyContent: "center", alignItems: "center", padding: Spacing.xl },
  iconContainer: {
    width: 96,
    height: 96,
    borderRadius: 24,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: Spacing.lg,
  },
  loginTitle: { fontSize: 24, fontWeight: "bold", marginBottom: Spacing.xs },
  loginSubtitle: { fontSize: 16, textAlign: "center", marginBottom: Spacing.xl },
  inputContainer: { width: "100%", marginBottom: Spacing.md },
  codeInput: {
    width: "100%",
    height: 50,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    paddingHorizontal: Spacing.md,
    fontSize: 16,
    textAlign: "center",
  },
  errorText: { fontSize: 14, marginTop: Spacing.xs, textAlign: "center" },
  loginButton: {
    width: "100%",
    height: 50,
    borderRadius: BorderRadius.md,
    justifyContent: "center",
    alignItems: "center",
  },
  loginButtonDisabled: { opacity: 0.5 },
  loginButtonText: { color: "#FFF", fontSize: 16, fontWeight: "600" },
  header: { marginBottom: Spacing.lg },
  headerTitle: { fontSize: 28, fontWeight: "bold" },
  userCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    marginBottom: Spacing.md,
    gap: Spacing.md,
  },
  avatarContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
  },
  userInfo: { flex: 1 },
  userName: { fontSize: 16, fontWeight: "600" },
  userRole: { fontSize: 14, marginTop: 2 },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: BorderRadius.full,
    gap: 4,
  },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { fontSize: 12, fontWeight: "500" },
  statsRow: {
    flexDirection: "row",
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  statCard: {
    flex: 1,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    alignItems: "center",
  },
  statValue: { fontSize: 22, fontWeight: "bold" },
  statLabel: { fontSize: 12, marginTop: 2 },
  section: { marginBottom: Spacing.lg },
  sectionTitle: { fontSize: 18, fontWeight: "600", marginBottom: Spacing.md },
  infoCard: {
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    overflow: "hidden",
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: Spacing.md,
  },
  infoLabel: { fontSize: 14 },
  infoValue: { fontSize: 14, fontWeight: "500" },
  divider: { height: StyleSheet.hairlineWidth, marginHorizontal: Spacing.md },
  logoutButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    height: 50,
    borderRadius: BorderRadius.md,
    borderWidth: 2,
    gap: Spacing.sm,
  },
  logoutText: { fontSize: 16, fontWeight: "600" },
});
