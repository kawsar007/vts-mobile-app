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
  View
} from "react-native";
import {
  initialWindowMetrics,
  SafeAreaProvider,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import ThemedButton from "../components/ThemedButton";
import ThemedText from "../components/ThemedText";
import { useUser } from "../hooks/useUser";

const ACCENT_START = "#7C3AED";
const ACCENT_END = "#8B5CF6";
const ACCENT_COLOR = "#8B5CF6";
const ACCENT_TINT = "#8B5CF614";

// Root-cause fix, self-contained to this screen: rather than trusting a
// SafeAreaProvider somewhere up the app's tree (which this file has no
// control over, and which earlier wasn't reliably in place), Profile
// renders its OWN provider, seeded with initialWindowMetrics so it has
// correct real-device insets on the very first render — no async
// measurement delay, no dependency on anything outside this file.
// Nesting a provider like this is safe even if the app root also has one:
// both read the same real device metrics, so there's nothing to conflict
// with — "nearest provider wins" is how React context already works, and
// here the nearest one is guaranteed correct.
const Profile = () => (
  <SafeAreaProvider initialMetrics={initialWindowMetrics}>
    <ProfileContent />
  </SafeAreaProvider>
);

const ProfileContent = () => {
  const { logout, user } = useUser();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const handleLogout = () => {
    Alert.alert(
      "Logout",
      "Are you sure you want to logout?",
      [
        {
          text: "Cancel",
          style: "cancel"
        },
        {
          text: "Logout",
          style: "destructive",
          onPress: logout
        }
      ]
    );
  };

  // Helper function to format roles
  const formatRole = (role) => {
    return role.split('_').map(word =>
      word.charAt(0).toUpperCase() + word.slice(1)
    ).join(' ');
  };

  const formattedRoles = user?.roles?.map(formatRole) || [];
  const primaryRoleLabel = formattedRoles[0] || null;
  const isActive = !!user?.is_active;

  return (
    <View style={styles.root}>
      {/* Suppresses whatever header the enclosing navigator would
          otherwise show for this route (its default native header +
          back button). */}
      <Stack.Screen options={{ headerShown: false }} />

      {/* Header is purple, so status bar icons need to stay light/white
          for contrast. */}
      <StatusBar style="light" />

      <LinearGradient
        colors={[ACCENT_START, ACCENT_END]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.header, { paddingTop: insets.top + 14 }]}>
        <View style={styles.headerRow}>
          <Text style={styles.headerTitle}>My Profile</Text>
          <TouchableOpacity
            style={styles.headerIconButton}
            onPress={() => router.push("/settings")}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <Ionicons name='settings-outline' size={19} color='#fff' />
          </TouchableOpacity>
        </View>
      </LinearGradient>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + 32 },
        ]}
        showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
          {/* Avatar overlaps the header/page boundary: placed after the
              header in normal flow with a negative top margin, so it
              paints on top without any absolute positioning (stays
              correct across screen sizes). */}
          <View style={styles.avatarWrap}>
            <View style={styles.avatarRing}>
              <LinearGradient
                colors={[ACCENT_START, ACCENT_END]}
                style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {user?.name?.charAt(0)?.toUpperCase() || 'U'}
                </Text>
              </LinearGradient>
            </View>
            {/* Presence dot, driven by the real is_active field rather
                than decorative — green when active, gray when not. */}
            <View
              style={[
                styles.presenceDot,
                { backgroundColor: isActive ? "#22c55e" : "#94a3b8" },
              ]}
            />
          </View>

          <ThemedText style={styles.name}>{user?.name}</ThemedText>
          <Text style={styles.username}>@{user?.username}</Text>
          {primaryRoleLabel && (
            <View style={styles.rolePill}>
              <Ionicons name="shield-checkmark-outline" size={12} color={ACCENT_COLOR} />
              <Text style={styles.rolePillText}>{primaryRoleLabel}</Text>
            </View>
          )}

          {/* Quick-glance stats row — pulls Status and User ID out of the
              long field list into a scannable strip, a common pattern in
              modern profile screens. */}
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={[styles.statValue, isActive ? styles.activeStatus : styles.inactiveStatus]}>
                {isActive ? "Active" : "Inactive"}
              </Text>
              <Text style={styles.statLabel}>STATUS</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{user?.id ? `#${user.id}` : "N/A"}</Text>
              <Text style={styles.statLabel}>USER ID</Text>
            </View>
          </View>

          <Spacer height={24} />

          {/* Contact Information */}
          <Text style={styles.sectionLabel}>CONTACT INFORMATION</Text>
          <View style={styles.card}>
            <InfoRow icon="mail-outline" label="Email" value={user?.email} />
            <Divider />
            <InfoRow icon="call-outline" label="Phone Number" value={user?.phone} />
          </View>

          <Spacer height={20} />

          {/* Location & Role */}
          <Text style={styles.sectionLabel}>LOCATION & ROLE</Text>
          <View style={styles.card}>
            <InfoRow icon="location-outline" label="Address" value={user?.address} multiline />
            <Divider />
            <InfoRow icon="business-outline" label="Division" value={user?.division} />
            <Divider />
            <InfoRow icon="map-outline" label="District" value={user?.district} />
            <Divider />
            <InfoRow
              icon="people-outline"
              label="Role(s)"
              value={formattedRoles.length ? formattedRoles.join(', ') : null}
            />
          </View>

          <Spacer height={28} />

          {/* Edit Profile stays the one solid/primary action; Logout is
              now a plain, lightweight text row below it rather than its
              own bordered button — de-emphasizing a destructive, rare
              action is a common pattern in modern profile/settings
              screens. */}
          <TouchableOpacity style={styles.editButtonWrap} activeOpacity={0.9}>
            <LinearGradient
              colors={[ACCENT_START, ACCENT_END]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.editButton}>
              <Ionicons name="create-outline" size={18} color="#fff" />
              <Text style={styles.editButtonText}>Edit Profile</Text>
            </LinearGradient>
          </TouchableOpacity>

          <ThemedButton onPress={handleLogout} style={styles.logoutButton}>
            <View style={styles.logoutButtonContent}>
              <Ionicons name="log-out-outline" size={17} color="#ef4444" />
              <Text style={styles.logoutButtonText}>Logout</Text>
            </View>
          </ThemedButton>
        </View>
      </ScrollView>
    </View>
  );
};

// Thin divider between field rows.
const Divider = () => <View style={styles.divider} />;

// Reusable Info Row Component — label above, value below, icon chip on
// the right.
const InfoRow = ({ icon, iconColor, label, value, multiline, valueStyle }) => (
  <View style={styles.infoRow}>
    <View style={styles.infoTextWrap}>
      <Text style={styles.infoLabel}>{label}</Text>
      <ThemedText
        style={[styles.infoValue, multiline && styles.infoValueMultiline, valueStyle]}
        numberOfLines={multiline ? undefined : 1}
      >
        {value || 'N/A'}
      </ThemedText>
    </View>
    <View style={[styles.infoIconWrap, { backgroundColor: iconColor ? `${iconColor}15` : ACCENT_TINT }]}>
      <Ionicons name={icon} size={16} color={iconColor || ACCENT_COLOR} />
    </View>
  </View>
);

// Lightweight local replacement for the shared <Spacer> component (kept
// here rather than importing the shared one, since its height values
// changed for this redesign and this avoids any chance of affecting other
// screens that import the shared Spacer).
const Spacer = ({ height = 16 }) => <View style={{ height }} />;

export default Profile;

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#ffffff",
  },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 58,
    borderBottomLeftRadius: 36,
    borderBottomRightRadius: 36,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#fff",
    letterSpacing: 0.2,
  },
  headerIconButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "rgba(255,255,255,0.18)",
    justifyContent: "center",
    alignItems: "center",
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
  },
  // Caps content width on larger screens (tablets/web) so the layout
  // stays readable and centered instead of stretching edge to edge.
  content: {
    width: "100%",
    maxWidth: 480,
    alignSelf: "center",
    alignItems: "center",
  },
  avatarWrap: {
    marginTop: -50,
    marginBottom: 14,
    position: "relative",
  },
  avatarRing: {
    width: 108,
    height: 108,
    borderRadius: 54,
    backgroundColor: "#fff",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 10,
  },
  avatar: {
    width: 96,
    height: 96,
    borderRadius: 48,
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: {
    fontSize: 38,
    fontWeight: "700",
    color: "#fff",
  },
  presenceDot: {
    position: "absolute",
    bottom: 4,
    right: 4,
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
    letterSpacing: 0.1,
  },
  username: {
    fontSize: 13.5,
    color: "#94a3b8",
    marginTop: 3,
    textAlign: "center",
  },
  rolePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: ACCENT_TINT,
    paddingHorizontal: 13,
    paddingVertical: 5,
    borderRadius: 20,
    marginTop: 10,
  },
  rolePillText: {
    fontSize: 12.5,
    fontWeight: "700",
    color: ACCENT_COLOR,
    letterSpacing: 0.2,
  },
  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 22,
    width: "100%",
  },
  statItem: {
    alignItems: "center",
    paddingHorizontal: 28,
  },
  statValue: {
    fontSize: 16,
    fontWeight: "800",
    color: "#0f172a",
  },
  statLabel: {
    fontSize: 10.5,
    fontWeight: "700",
    color: "#94a3b8",
    letterSpacing: 0.5,
    marginTop: 3,
  },
  statDivider: {
    width: StyleSheet.hairlineWidth,
    height: 30,
    backgroundColor: "rgba(15,23,42,0.12)",
  },
  sectionLabel: {
    width: "100%",
    fontSize: 11.5,
    fontWeight: "700",
    color: "#94a3b8",
    letterSpacing: 0.6,
    marginBottom: 8,
    marginLeft: 2,
  },
  card: {
    width: "100%",
    backgroundColor: "#ffffff",
    borderRadius: 18,
    paddingHorizontal: 18,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(15,23,42,0.06)",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 13,
    gap: 12,
  },
  infoTextWrap: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 12.5,
    color: "#94a3b8",
    marginBottom: 4,
  },
  infoValue: {
    fontSize: 14.5,
    fontWeight: "600",
    color: "#0f172a",
  },
  infoValueMultiline: {
    lineHeight: 19,
  },
  infoIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  activeStatus: {
    color: "#22c55e",
  },
  inactiveStatus: {
    color: "#ef4444",
  },
  divider: {
    height: 1,
    backgroundColor: "#f1f5f9",
  },
  editButtonWrap: {
    width: "100%",
    borderRadius: 16,
    shadowColor: ACCENT_COLOR,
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
  editButtonText: {
    color: "#fff",
    fontSize: 15.5,
    fontWeight: "700",
  },
  logoutButton: {
    marginTop: 4,
    paddingVertical: 12,
    backgroundColor: "transparent",
  },
  logoutButtonContent: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 7,
  },
  logoutButtonText: {
    color: "#ef4444",
    fontSize: 14.5,
    fontWeight: "600",
  },
});