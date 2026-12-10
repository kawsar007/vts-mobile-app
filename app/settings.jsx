import Constants from "expo-constants";
import { useRouter } from "expo-router";
import { Alert, StyleSheet, Text } from "react-native";
import { Divider, Row, ScreenShell, Section, ui } from "../components/ScreenShell";
import { useUser } from "../hooks/useUser";

const Settings = () => {
  const router = useRouter();
  const { logout, user } = useUser();

  // Same confirm dialog and logout call as the Profile page.
  const handleLogout = () => {
    Alert.alert("Logout", "Are you sure you want to logout?", [
      { text: "Cancel", style: "cancel" },
      { text: "Logout", style: "destructive", onPress: logout },
    ]);
  };

  return (
    <ScreenShell title='Settings'>
      <Section title='Account'>
        <Row
          icon='person-outline'
          title='My Profile'
          subtitle={user?.name ? `${user.name} · @${user.username}` : undefined}
          onPress={() => router.push("/profile")}
          accessibilityHint='Opens your profile'
        />
      </Section>

      <Section title='Support'>
        <Row
          icon='help-buoy-outline'
          title='Help & Support'
          subtitle='FAQs and contact options'
          onPress={() => router.push("/help")}
        />
        <Divider />
        <Row
          icon='information-circle-outline'
          title='About'
          subtitle='App info and features'
          onPress={() => router.push("/about")}
        />
      </Section>

      <Section title='Session'>
        <Row icon='log-out-outline' title='Logout' danger onPress={handleLogout} />
      </Section>

      <Text style={styles.footer}>
        Version {Constants.expoConfig?.version ?? "1.1.3"}
      </Text>
    </ScreenShell>
  );
};

export default Settings;

const styles = StyleSheet.create({
  footer: {
    textAlign: "center",
    fontSize: 12,
    color: ui.muted,
    marginTop: 24,
  },
});