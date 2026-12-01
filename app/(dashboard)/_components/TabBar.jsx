// components/layout/TabBar.js
import { Ionicons } from "@expo/vector-icons";
import FontAwesome5 from "@expo/vector-icons/FontAwesome5";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

const ACTIVE_COLOR = "#2563eb";
const INACTIVE_COLOR = "#9ca3af";

const TABS = [
  { key: "map", icon: "map", label: "Map" },
  { key: "history", icon: "history", label: "History", isFontAwesome: true },
  { key: "vehicles", icon: "car", label: "Vehicles" },
];

/**
 * Bottom tab bar. `activeTab` is one of the TABS keys ("map" | "history" | "vehicles"),
 * `onTabPress` is called with that key when a tab is tapped.
 */
export default function TabBar({ activeTab, onTabPress }) {
  return (
    <View style={styles.tabBar}>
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
  );
}


const TabButton = ({ icon, label, active, onPress, isFontAwesome }) => (
  <TouchableOpacity style={styles.tabButton} onPress={onPress} activeOpacity={0.7}>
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
    <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>{label}</Text>
  </TouchableOpacity>
);



const styles = StyleSheet.create({
  tabBar: {
    flexDirection: "row",
    height: 60,
    backgroundColor: "#fff",
    borderTopWidth: 1,
    borderTopColor: "#f1f5f9",
    elevation: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
  },
  tabButton: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: 3,
  },
  iconWrap: {
    width: 42,
    height: 28,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 14,
  },
  iconWrapActive: {
    backgroundColor: "#eff6ff",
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