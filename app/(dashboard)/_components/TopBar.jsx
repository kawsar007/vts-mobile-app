// app/(dashboard)/_components/TopBar.js
import { Ionicons } from "@expo/vector-icons";
import { Image, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const ICON_COLOR = "#0f172a";

// Layout constants shared with map.js so overlays can sit below the bar.
// TOP_BAR_HEIGHT = distance from the safe-area top to the pill's bottom edge.
const TOP_GAP = 8;
const BAR_HEIGHT = 56;
export const TOP_BAR_HEIGHT = TOP_GAP + BAR_HEIGHT;
export default function TopBar({ logoSource, unseenCount = 0, onMenuPress, onNotificationsPress }) {
  // Absolute children ignore the parent SafeAreaView's padding, so offset by the status bar / notch height here.
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.topNav, { paddingTop: insets.top + TOP_GAP }]} pointerEvents='box-none'>
      <View style={styles.bar}>
      <TouchableOpacity
        style={styles.iconButton}
        onPress={onMenuPress}
        activeOpacity={0.7}
        accessibilityRole='button'
        accessibilityLabel='Open menu'
        hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}>
        <Ionicons name='menu' size={24} color={ICON_COLOR} />
      </TouchableOpacity>

      <Image source={logoSource} style={styles.logo} resizeMode='contain' />

      <TouchableOpacity
        style={styles.iconButton}
        onPress={onNotificationsPress}
        activeOpacity={0.7}
        accessibilityRole='button'
        accessibilityLabel={
          unseenCount > 0 ? `Notifications, ${unseenCount} unseen` : "Notifications"
        }
        hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}>
        <Ionicons name='notifications-outline' size={22} color={ICON_COLOR} />
        {unseenCount > 0 && (
          <View style={styles.notificationBadge}>
            <Text style={styles.notificationBadgeText}>
              {unseenCount > 99 ? "99+" : unseenCount}
            </Text>
          </View>
        )}
      </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Transparent overlay wrapper: the map shows through everywhere except the pill.
  topNav: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 6,
    backgroundColor: "transparent",
  },
  // Curved, translucent floating bar — mirrors the pill TabBar
  bar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    height: BAR_HEIGHT,
    paddingHorizontal: 6,
    borderRadius: 28,
    backgroundColor: "rgba(255,255,255,0.88)",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(15,23,42,0.08)",
    elevation: 8,
    shadowColor: "#0f172a",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
  },
  // Soft tinted circle inside the bar
  iconButton: {
    width: 44,
    height: 44,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 22,
    position: "relative",
    backgroundColor: "rgba(15,23,42,0.05)",
  },
  appTitle: {
    flex: 1,
    textAlign: "center",
    fontSize: 18,
    fontWeight: "700",
    letterSpacing: 0.2,
    color: "#0f172a",
  },
  notificationBadge: {
    position: "absolute",
    top: -2,
    right: -2,
    backgroundColor: "#ef4444",
    borderRadius: 9,
    minWidth: 18,
    height: 18,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 4,
    borderWidth: 1.5,
    borderColor: "#fff",
  },
  notificationBadgeText: {
    color: "#fff",
    fontSize: 10,
    fontWeight: "700",
    lineHeight: 12,
  },
  // Both side buttons are the same width, so the logo stays centered.
  logo: {
    flex: 1,
    height: 32,
    marginHorizontal: 12,
  },
});