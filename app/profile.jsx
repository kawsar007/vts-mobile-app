import { Ionicons } from "@expo/vector-icons";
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
import { useSafeAreaInsets } from "react-native-safe-area-context";
import ThemedButton from "../components/ThemedButton";
import ThemedText from "../components/ThemedText";
import { useUser } from "../hooks/useUser";

// Accent purple used only on this screen, to closely match the reference
// design. The rest of the app uses a blue accent (#2563eb) — this is a
// deliberate, isolated exception for the Profile page's visual identity,
// not a app-wide palette change.
const ACCENT_COLOR = "#8B5CF6";
const ACCENT_TINT = "#8B5CF615";

const Profile = () => {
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

  return (
    <View style={styles.root}>
      {/* Overrides whatever header the enclosing (dashboard) navigator
          would otherwise show for this route (its default native header
          + back button, which was floating on top of the custom header
          below and overlapping the status bar). A screen can always
          override its own options this way regardless of the parent
          layout's settings, so this is self-contained — it doesn't
          require touching that layout file. */}
      <Stack.Screen options={{ headerShown: false }} />

      {/* Purple header extends behind the status bar; its own top padding
          (insets.top + base spacing) keeps the title row clear of the
          clock/battery/network icons, rather than letting SafeAreaView
          clip the colored background short of the top edge. */}
      <StatusBar barStyle='dark-content' />

      <View
        style={[
          styles.header,
          { paddingTop: insets.top + 14, backgroundColor: ACCENT_COLOR },
        ]}>
        <View style={styles.headerRow}>
          <Text style={styles.headerTitle}>Your Profile</Text>
          <TouchableOpacity
            onPress={() => router.push("/settings")}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <Ionicons name='settings-outline' size={22} color='#fff' />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + 32 },
        ]}
        showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
          {/* Avatar overlaps the header/page boundary: it's placed after
              the header in normal flow with a negative top margin, so it
              paints on top of the header without any absolute positioning
              (keeps this robust across screen sizes). */}
          <View style={styles.avatarWrap}>
            <View style={styles.avatarRing}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {user?.name?.charAt(0)?.toUpperCase() || 'U'}
                </Text>
              </View>
            </View>
          </View>

          <ThemedText style={styles.name}>{user?.name}</ThemedText>
          {primaryRoleLabel && (
            <Text style={styles.roleSubtitle}>{primaryRoleLabel}</Text>
          )}
          <Text style={styles.username}>@{user?.username}</Text>

          <Spacer height={18} />

          {/* Field list — single flowing card, matching the reference's
              layout (no grouped section headers). */}
          <View style={styles.card}>
            <InfoRow icon="mail-outline" label="Your Email" value={user?.email} />
            <Divider />
            <InfoRow icon="call-outline" label="Phone Number" value={user?.phone} />
            <Divider />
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
            <Divider />
            <InfoRow
              icon={user?.is_active ? "checkmark-circle" : "close-circle"}
              iconColor={user?.is_active ? "#22c55e" : "#ef4444"}
              label="Status"
              value={user?.is_active ? "Active" : "Inactive"}
              valueStyle={user?.is_active ? styles.activeStatus : styles.inactiveStatus}
            />
            <Divider />
            <InfoRow icon="card-outline" label="User ID" value={user?.id ? `#${user.id}` : null} />
          </View>

          <Spacer height={24} />

          {/* Action Buttons */}
          <View style={styles.actionButtons}>
            <TouchableOpacity style={styles.editButton} activeOpacity={0.85}>
              <Ionicons name="create-outline" size={18} color={ACCENT_COLOR} />
              <Text style={styles.editButtonText}>Edit Profile</Text>
            </TouchableOpacity>

            <ThemedButton onPress={handleLogout} style={styles.logoutButton}>
              <View style={styles.logoutButtonContent}>
                <Ionicons name="log-out-outline" size={18} color="#fff" />
                <Text style={styles.logoutButtonText}>Logout</Text>
              </View>
            </ThemedButton>
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

// Thin divider between field rows (reference's rows are separated by a
// full-width hairline inside the card, not individually bordered).
const Divider = () => <View style={styles.divider} />;

// Reusable Info Row Component — label above, value below, icon chip on
// the right, matching the reference's field layout.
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
      <Ionicons name={icon} size={17} color={iconColor || ACCENT_COLOR} />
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
    paddingBottom: 56,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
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
    marginTop: -48,
    marginBottom: 12,
  },
  avatarRing: {
    width: 104,
    height: 104,
    borderRadius: 52,
    backgroundColor: "#fff",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 10,
    elevation: 8,
  },
  avatar: {
    width: 92,
    height: 92,
    borderRadius: 46,
    backgroundColor: ACCENT_COLOR,
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: {
    fontSize: 36,
    fontWeight: "700",
    color: "#fff",
  },
  name: {
    fontSize: 20,
    fontWeight: "700",
    color: "#0f172a",
    textAlign: "center",
  },
  roleSubtitle: {
    fontSize: 14,
    fontWeight: "600",
    color: ACCENT_COLOR,
    marginTop: 4,
    textAlign: "center",
  },
  username: {
    fontSize: 13.5,
    color: "#94a3b8",
    marginTop: 4,
    textAlign: "center",
  },
  card: {
    width: "100%",
    backgroundColor: "#ffffff",
    borderRadius: 20,
    paddingHorizontal: 18,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(15,23,42,0.06)",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 2,
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 14,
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
    width: 34,
    height: 34,
    borderRadius: 11,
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
  actionButtons: {
    width: "100%",
    gap: 12,
  },
  editButton: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#fff",
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: ACCENT_COLOR,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  editButtonText: {
    color: ACCENT_COLOR,
    fontSize: 15.5,
    fontWeight: "600",
  },
  logoutButton: {
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: "#ef4444",
  },
  logoutButtonContent: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
  },
  logoutButtonText: {
    color: "#fff",
    fontSize: 15.5,
    fontWeight: "600",
  },
});