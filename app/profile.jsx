import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { Stack, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import ThemedButton from "../components/ThemedButton";
import ThemedText from "../components/ThemedText";
import { useUser } from "../hooks/useUser";

const ACCENT_START = "#7C3AED";
const ACCENT_END = "#8B5CF6";
const ACCENT = "#8B5CF6";
const ACCENT_TINT = "#8B5CF61A";
const RING = 108;
const AVATAR = 96;

const Profile = () => {
  const { logout, user } = useUser();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const handleLogout = () => {
    Alert.alert("Logout", "Are you sure you want to logout?", [
      { text: "Cancel", style: "cancel" },
      { text: "Logout", style: "destructive", onPress: logout },
    ]);
  };

  const formatRole = (role) =>
    role
      .split("_")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ");

  const formattedRoles = user?.roles?.map(formatRole) || [];
  const primaryRoleLabel = formattedRoles[0] || null;
  const isActive = !!user?.is_active;

  return (
    // The root view reserves the bottom system inset, so the ScrollView
    // ends ABOVE the nav/gesture bar and nothing can scroll behind it.
    <View style={[styles.root, { paddingBottom: insets.bottom }]}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar style='light' />

      {/* Fixed app bar. Solid color paints under the status bar and its
          height grows by the real top inset, so scrolling content can
          never appear behind the clock/battery icons. */}
      <View style={[styles.appBar, { paddingTop: insets.top }]}>
        <View style={styles.appBarRow}>
          <Text style={styles.appBarTitle}>My Profile</Text>
          <TouchableOpacity
            style={styles.iconButton}
            onPress={() => router.push("/settings")}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <Ionicons name='settings-outline' size={19} color='#fff' />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        {/* Gradient cap continues the app bar color. It lives INSIDE the
            scroll content, so it scrolls away with the page. */}
        <LinearGradient
          colors={[ACCENT_START, ACCENT_END]}
          style={styles.cap}
        />

        <View style={styles.body}>
          {/* Hero card. The avatar overlaps the card's top edge but sits
              inside the scroll content, so the ScrollView cannot clip it. */}
          <View style={styles.heroCard}>
            <View style={styles.avatarWrap}>
              <View style={styles.avatarRing}>
                <LinearGradient
                  colors={[ACCENT_START, ACCENT_END]}
                  style={styles.avatar}>
                  <Text style={styles.avatarText}>
                    {user?.name?.charAt(0)?.toUpperCase() || "U"}
                  </Text>
                </LinearGradient>
              </View>
              <View
                style={[
                  styles.presenceDot,
                  { backgroundColor: isActive ? "#22c55e" : "#94a3b8" },
                ]}
              />
            </View>

            <ThemedText style={styles.name} numberOfLines={1}>
              {user?.name}
            </ThemedText>
            <Text style={styles.username}>@{user?.username}</Text>

            {primaryRoleLabel && (
              <View style={styles.rolePill}>
                <Ionicons
                  name='shield-checkmark-outline'
                  size={12}
                  color={ACCENT}
                />
                <Text style={styles.rolePillText}>{primaryRoleLabel}</Text>
              </View>
            )}

            <View style={styles.statsRow}>
              <View style={styles.statItem}>
                <Text
                  style={[
                    styles.statValue,
                    { color: isActive ? "#16a34a" : "#ef4444" },
                  ]}>
                  {isActive ? "Active" : "Inactive"}
                </Text>
                <Text style={styles.statLabel}>STATUS</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Text style={styles.statValue}>
                  {user?.id ? `#${user.id}` : "N/A"}
                </Text>
                <Text style={styles.statLabel}>USER ID</Text>
              </View>
            </View>
          </View>

          <Section title='Contact'>
            <InfoRow icon='mail-outline' label='Email' value={user?.email} />
            <Divider />
            <InfoRow
              icon='call-outline'
              label='Phone'
              value={user?.phone}
            />
          </Section>

          <Section title='Location & Role'>
            <InfoRow
              icon='location-outline'
              label='Address'
              value={user?.address}
              multiline
            />
            <Divider />
            <InfoRow
              icon='business-outline'
              label='Division'
              value={user?.division}
            />
            <Divider />
            <InfoRow
              icon='map-outline'
              label='District'
              value={user?.district}
            />
            <Divider />
            <InfoRow
              icon='people-outline'
              label='Role(s)'
              value={formattedRoles.length ? formattedRoles.join(", ") : null}
              multiline
            />
          </Section>

          <TouchableOpacity style={styles.editButtonWrap} activeOpacity={0.9}>
            <LinearGradient
              colors={[ACCENT_START, ACCENT_END]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.editButton}>
              <Ionicons name='create-outline' size={18} color='#fff' />
              <Text style={styles.editButtonText}>Edit Profile</Text>
            </LinearGradient>
          </TouchableOpacity>

          <ThemedButton onPress={handleLogout} style={styles.logoutButton}>
            <View style={styles.logoutContent}>
              <Ionicons name='log-out-outline' size={17} color='#ef4444' />
              <Text style={styles.logoutText}>Logout</Text>
            </View>
          </ThemedButton>
        </View>
      </ScrollView>
    </View>
  );
};

const Section = ({ title, children }) => (
  <View style={styles.section}>
    <Text style={styles.sectionLabel}>{title.toUpperCase()}</Text>
    <View style={styles.card}>{children}</View>
  </View>
);

const Divider = () => <View style={styles.divider} />;

const InfoRow = ({ icon, label, value, multiline }) => (
  <View style={styles.infoRow}>
    <View style={styles.infoIconWrap}>
      <Ionicons name={icon} size={17} color={ACCENT} />
    </View>
    <View style={styles.infoTextWrap}>
      <Text style={styles.infoLabel}>{label}</Text>
      <ThemedText
        style={styles.infoValue}
        numberOfLines={multiline ? undefined : 1}>
        {value || "N/A"}
      </ThemedText>
    </View>
  </View>
);

export default Profile;

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#F6F5FB" },

  appBar: { backgroundColor: ACCENT_START, paddingHorizontal: 20 },
  appBarRow: {
    height: 52,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  appBarTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#fff",
    letterSpacing: 0.2,
  },
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.18)",
    justifyContent: "center",
    alignItems: "center",
  },

  scroll: { flex: 1 },
  scrollContent: { paddingBottom: 28 },
  cap: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 90,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  body: {
    width: "100%",
    maxWidth: 480,
    alignSelf: "center",
    paddingHorizontal: 16,
    paddingTop: 12,
  },

  heroCard: {
    marginTop: RING / 2,
    paddingTop: RING / 2 + 12,
    paddingHorizontal: 18,
    paddingBottom: 16,
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 24,
    shadowColor: "#1e1b4b",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 14,
    elevation: 3,
  },
  avatarWrap: {
    position: "absolute",
    top: -RING / 2,
    left: 0,
    right: 0,
    alignItems: "center",
  },
  avatarRing: {
    width: RING,
    height: RING,
    borderRadius: RING / 2,
    backgroundColor: "#fff",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 10,
    elevation: 6,
  },
  avatar: {
    width: AVATAR,
    height: AVATAR,
    borderRadius: AVATAR / 2,
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: { fontSize: 38, fontWeight: "700", color: "#fff" },
  presenceDot: {
    position: "absolute",
    bottom: 4,
    right: "50%",
    marginRight: -RING / 2 + 4,
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 3,
    borderColor: "#fff",
  },
  name: {
    fontSize: 22,
    fontWeight: "800",
    color: "#0f172a",
    textAlign: "center",
  },
  username: { fontSize: 13.5, color: "#94a3b8", marginTop: 2 },
  rolePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 10,
    paddingHorizontal: 13,
    paddingVertical: 5,
    borderRadius: 20,
    backgroundColor: ACCENT_TINT,
  },
  rolePillText: { fontSize: 12.5, fontWeight: "700", color: ACCENT },

  statsRow: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "rgba(15,23,42,0.1)",
  },
  statItem: { flex: 1, alignItems: "center" },
  statValue: { fontSize: 16, fontWeight: "800", color: "#0f172a" },
  statLabel: {
    fontSize: 10.5,
    fontWeight: "700",
    color: "#94a3b8",
    letterSpacing: 0.6,
    marginTop: 3,
  },
  statDivider: {
    width: StyleSheet.hairlineWidth,
    height: 30,
    backgroundColor: "rgba(15,23,42,0.12)",
  },

  section: { marginTop: 22 },
  sectionLabel: {
    fontSize: 11.5,
    fontWeight: "700",
    color: "#94a3b8",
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
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    gap: 12,
  },
  infoIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: ACCENT_TINT,
    justifyContent: "center",
    alignItems: "center",
  },
  infoTextWrap: { flex: 1 },
  infoLabel: { fontSize: 12, color: "#94a3b8", marginBottom: 2 },
  infoValue: {
    fontSize: 14.5,
    fontWeight: "600",
    color: "#0f172a",
    lineHeight: 20,
  },
  divider: { height: 1, backgroundColor: "#f1f5f9", marginLeft: 48 },

  editButtonWrap: {
    marginTop: 26,
    borderRadius: 16,
    shadowColor: ACCENT,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
  },
  editButton: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
    paddingVertical: 15,
    borderRadius: 16,
  },
  editButtonText: { color: "#fff", fontSize: 15.5, fontWeight: "700" },
  logoutButton: {
    marginTop: 6,
    paddingVertical: 12,
    backgroundColor: "transparent",
  },
  logoutContent: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 7,
  },
  logoutText: { color: "#ef4444", fontSize: 14.5, fontWeight: "600" },
});