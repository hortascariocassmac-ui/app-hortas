// Fallback for using MaterialIcons on Android and web.
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { SymbolWeight, SymbolViewProps } from "expo-symbols";
import { ComponentProps } from "react";
import { OpaqueColorValue, type StyleProp, type TextStyle } from "react-native";

type IconMapping = Record<SymbolViewProps["name"], ComponentProps<typeof MaterialIcons>["name"]>;
type IconSymbolName = keyof typeof MAPPING;

/**
 * SF Symbols to Material Icons mappings for Hortas Cariocas app
 */
const MAPPING = {
  // Navigation icons
  "house.fill": "home",
  "map.fill": "map",
  "trophy.fill": "emoji-events",
  "person.fill": "person",

  // Action icons
  "paperplane.fill": "send",
  "chevron.left.forwardslash.chevron.right": "code",
  "chevron.right": "chevron-right",
  "chevron.left": "chevron-left",
  "gearshape.fill": "settings",
  "magnifyingglass": "search",
  "bell.fill": "notifications",
  "plus": "add",
  "xmark": "close",
  "xmark.circle.fill": "cancel",
  "doc.fill": "description",

  // Data icons
  "chart.bar.fill": "bar-chart",
  "chart.line.uptrend.xyaxis": "show-chart",
  "leaf.fill": "eco",
  "location.fill": "location-on",

  // Status icons
  "checkmark.circle.fill": "check-circle",
  "exclamationmark.triangle.fill": "warning",
  "info.circle.fill": "info",

  // Misc icons
  "arrow.up": "arrow-upward",
  "arrow.down": "arrow-downward",
  "calendar": "calendar-today",
  "clock.fill": "schedule",
  "square.and.arrow.up": "share",
  "doc.text.fill": "description",
  "person.3.fill": "group",
  "book.fill": "menu-book",
  "star.fill": "star",
  "arrow.clockwise": "refresh",
  "number": "tag",
} as IconMapping;

/**
 * An icon component that uses native SF Symbols on iOS, and Material Icons on Android and web.
 * This ensures a consistent look across platforms, and optimal resource usage.
 * Icon `name`s are based on SF Symbols and require manual mapping to Material Icons.
 */
export function IconSymbol({
  name,
  size = 24,
  color,
  style,
}: {
  name: IconSymbolName;
  size?: number;
  color: string | OpaqueColorValue;
  style?: StyleProp<TextStyle>;
  weight?: SymbolWeight;
}) {
  return <MaterialIcons color={color} size={size} name={MAPPING[name]} style={style} />;
}
