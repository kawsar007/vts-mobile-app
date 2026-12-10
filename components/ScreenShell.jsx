import { Ionicons } from "@expo/vector-icons";
import { Stack, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
// import ThemedText from "../ThemedText";

// Same tokens as the Profile page.
export const ui = {
  accent: "#8B5CF6",
  accentStart: "#7C3AED",
  accentTint: "#8B5CF61A",
  bg: "#F6F5FB",
  text: "#0f172a",
  muted: "#94a3b8",
  danger: "#ef4444",
};

/**
 * Page frame: fixed purple app bar (padded by the real top inset), a back
 * button, and a ScrollView that ends above the bottom system bar.
 */
export const ScreenShell = ({ title, children }) => {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/");
  };

  return (
    <View style={[styles.root, { paddingBottom: insets.bottom }]}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar style='light' />

      <View style={[styles.appBar, { paddingTop: insets.top }]}>
        <View style={styles.appBarRow}>
          <TouchableOpacity
            style={styles.iconButton}
            onPress={goBack}
            accessibilityRole='button'
            accessibilityLabel='Go back'
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <Ionicons name='chevron-back' size={20} color='#fff' />
          </TouchableOpacity>
          <Text style={styles.appBarTitle} accessibilityRole='header'>
            {title}
          </Text>
          <View style={styles.iconButtonSpacer} />
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        <View style={styles.body}>{children}</View>
      </ScrollView>
    </View>
  );
};

export const Section = ({ title, children }) => (
  <View style={styles.section}>
    {title ? <Text style={styles.sectionLabel}>{title.toUpperCase()}</Text> : null}
    <View style={styles.card}>{children}</View>
  </View>
);

export const Divider = () => <View style={styles.divider} />;

/**
 * Generic row: icon chip, title (+ optional subtitle), optional right
 * element. Pressable when onPress is given.
 */
export const Row = ({
  icon,
  title,
  subtitle,
  onPress,
  right,
  danger,
  accessibilityHint,
}) => {
  const color = danger ? ui.danger : ui.accent;
  const content = (
    <View style={styles.row}>
      <View
        style={[
          styles.chip,
          { backgroundColor: danger ? "#ef44441A" : ui.accentTint },
        ]}>
        <Ionicons name={icon} size={17} color={color} />
      </View>
      <View style={styles.rowText}>
        <Text
          style={[styles.rowTitle, danger && { color: ui.danger }]}
          numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? <Text style={styles.rowSubtitle}>{subtitle}</Text> : null}
      </View>
      {right !== undefined ? (
        right
      ) : onPress ? (
        <Ionicons name='chevron-forward' size={18} color={ui.muted} />
      ) : null}
    </View>
  );

  if (!onPress) return content;
  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={onPress}
      accessibilityRole='button'
      accessibilityLabel={title}
      accessibilityHint={accessibilityHint}>
      {content}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: ui.bg },
  appBar: { backgroundColor: ui.accentStart, paddingHorizontal: 20 },
  appBarRow: {
    height: 52,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  appBarTitle: { fontSize: 18, fontWeight: "700", color: "#fff", letterSpacing: 0.2 },
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.18)",
    justifyContent: "center",
    alignItems: "center",
  },
  iconButtonSpacer: { width: 36, height: 36 },
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: 28 },
  body: {
    width: "100%",
    maxWidth: 480,
    alignSelf: "center",
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  section: { marginTop: 22 },
  sectionLabel: {
    fontSize: 11.5,
    fontWeight: "700",
    color: ui.muted,
    letterSpacing: 0.7,
    marginBottom: 8,
    marginLeft: 4,
  },
  card: {
    backgroundColor: "#fff",
    borderRadius: 18,
    paddingHorizontal: 14,
    shadowColor: "#1e1b4b",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  divider: { height: 1, backgroundColor: "#f1f5f9", marginLeft: 48 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 56,
    paddingVertical: 10,
    gap: 12,
  },
  chip: {
    width: 36,
    height: 36,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  rowText: { flex: 1 },
  rowTitle: { fontSize: 14.5, fontWeight: "600", color: ui.text },
  rowSubtitle: { fontSize: 12, color: ui.muted, marginTop: 2 },
});