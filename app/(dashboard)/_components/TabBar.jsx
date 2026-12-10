// components/layout/TabBar.js
import { Ionicons } from "@expo/vector-icons";
import FontAwesome5 from "@expo/vector-icons/FontAwesome5";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const ACTIVE_COLOR = "#2563eb";
const INACTIVE_COLOR = "#4b5563";

const TABS = [
  { key: "menu", icon: "menu", label: "Menu" },
  { key: "map", icon: "map", label: "Map" },
  { key: "history", icon: "history", label: "History", isFontAwesome: true },
  { key: "vehicles", icon: "car", label: "Vehicles" },
];

/**
 * Bottom tab bar. `activeTab` is one of the TABS keys ("map" | "history" | "vehicles"),
 * `onTabPress` is called with that key when a tab is tapped.
 */
export default function TabBar({ activeTab, onTabPress }) {
  // Absolute children ignore the parent SafeAreaView's padding, so lift the bar
  // above the system navigation bar / home indicator here.
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[styles.tabBar, { paddingBottom: insets.bottom + 10 }]}
      pointerEvents="box-none"
    >
      <View style={styles.pill}>
        {TABS.map((tab) => (
          <TabButton
            key={tab.key}
            icon={tab.icon}
            label={tab.label}
            isFontAwesome={tab.isFontAwesome}
            active={activeTab === tab.key}
            onPress={() => onTabPress(tab.key)}
          />
        ))}
      </View>
    </View>
  );
}

const TabButton = ({ icon, label, active, onPress, isFontAwesome }) => (
  <TouchableOpacity
    style={styles.tabButton}
    onPress={onPress}
    activeOpacity={0.7}
    accessibilityRole="tab"
    accessibilityLabel={label}
    accessibilityState={{ selected: active }}
  >
    <View style={[styles.iconWrap, active && styles.iconWrapActive]}>
      {isFontAwesome ? (
        <FontAwesome5
          name={icon}
          size={19}
          color={active ? ACTIVE_COLOR : INACTIVE_COLOR}
        />
      ) : (
        <Ionicons
          name={active ? icon : `${icon}-outline`}
          size={22}
          color={active ? ACTIVE_COLOR : INACTIVE_COLOR}
        />
      )}
    </View>
    <Text
      style={[styles.tabLabel, active && styles.tabLabelActive]}
      numberOfLines={1}
    >
      {label}
    </Text>
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  // Overlays the map: absolutely positioned at the bottom, fully transparent.
  tabBar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 10,
    backgroundColor: "transparent",
    paddingHorizontal: 20,
    paddingTop: 6,
    paddingBottom: 10,
  },
  // Floating pill
  pill: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    height: 68,
    paddingHorizontal: 8,
    backgroundColor: "#f4f5f8",
    borderRadius: 30,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "#e5e7eb",
    elevation: 8,
    shadowColor: "#0f172a",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
  },
  tabButton: {
    flex: 1,
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
    gap: 2,
  },
  // Rounded tile behind the icon
  iconWrap: {
    width: 44,
    height: 32,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 14,
  },
  iconWrapActive: {
    backgroundColor: "#dbeafe",
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: INACTIVE_COLOR,
  },
  tabLabelActive: {
    color: ACTIVE_COLOR,
    fontWeight: "700",
  },
});