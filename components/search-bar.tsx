import { useState, useCallback } from "react";
import {
  StyleSheet,
  TextInput,
  View,
  Pressable,
  Platform,
} from "react-native";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { ThemedView } from "@/components/themed-view";
import { Colors } from "@/constants/theme";
import { useColorScheme } from "@/hooks/use-color-scheme";

interface SearchBarProps {
  placeholder?: string;
  onSearch: (query: string) => void;
  onClear?: () => void;
}

export function SearchBar({
  placeholder = "Buscar horta ou bairro...",
  onSearch,
  onClear,
}: SearchBarProps) {
  const [query, setQuery] = useState("");
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? "light"];

  const handleChangeText = useCallback(
    (text: string) => {
      setQuery(text);
      onSearch(text);
    },
    [onSearch]
  );

  const handleClear = useCallback(() => {
    setQuery("");
    onClear?.();
  }, [onClear]);

  return (
    <ThemedView style={[styles.container, { borderColor: colors.icon }]}>
      <IconSymbol
        name="magnifyingglass"
        size={20}
        color={colors.icon}
        style={styles.searchIcon}
      />
      <TextInput
        style={[
          styles.input,
          {
            color: colors.text,
            borderColor: colors.icon,
          },
        ]}
        placeholder={placeholder}
        placeholderTextColor={colors.icon}
        value={query}
        onChangeText={handleChangeText}
        clearButtonMode={Platform.OS === "ios" ? "while-editing" : "never"}
      />
      {query.length > 0 && (
        <Pressable onPress={handleClear} style={styles.clearButton}>
          <IconSymbol name="xmark.circle.fill" size={20} color={colors.icon} />
        </Pressable>
      )}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    marginHorizontal: 16,
    marginVertical: 12,
  },
  searchIcon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    fontSize: 16,
    paddingVertical: 8,
    paddingHorizontal: 0,
  },
  clearButton: {
    padding: 4,
  },
});
