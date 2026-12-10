import Constants from "expo-constants";
import { Image, Platform, StyleSheet, Text, View } from "react-native";
import { Divider, Row, ScreenShell, Section, ui } from "../components/ScreenShell";

const FEATURES = [
  { icon: "locate-outline", title: "Live tracking", subtitle: "See every vehicle's position and engine state" },
  { icon: "time-outline", title: "Route history", subtitle: "Replay past trips with start and end points" },
  { icon: "navigate-outline", title: "Follow mode", subtitle: "Track a single vehicle as it moves" },
  { icon: "notifications-outline", title: "Notifications", subtitle: "Stay informed about your fleet" },
];

const About = () => (
  <ScreenShell title='About'>
    <View style={styles.hero}>
      <View style={styles.logoWrap}>
        <Image
          source={require("../assets/img/logo.png")}
          style={styles.logo}
          resizeMode='contain'
          accessibilityLabel='Oton GPS logo'
        />
      </View>
      <Text style={styles.tagline}>Vehicle tracking, made simple.</Text>
      <View style={styles.versionPill}>
        <Text style={styles.versionText}>
          Version {Constants.expoConfig?.version ?? "1.0.0"}
        </Text>
      </View>
    </View>

    <Section title='What you can do'>
      {FEATURES.map((f, i) => (
        <View key={f.title}>
          {i > 0 && <Divider />}
          <Row icon={f.icon} title={f.title} subtitle={f.subtitle} />
        </View>
      ))}
    </Section>

    <Section title='App info'>
      <Row
        icon='phone-portrait-outline'
        title='Platform'
        right={<Text style={styles.value}>{Platform.OS === "ios" ? "iOS" : "Android"}</Text>}
      />
      <Divider />
      <Row
        icon='pricetag-outline'
        title='Version'
        right={<Text style={styles.value}>{Constants.expoConfig?.version ?? "1.1.3"}</Text>}
      />
    </Section>

    <Text style={styles.footer}>
      © {new Date().getFullYear()} Oton GPS. All rights reserved.
    </Text>
  </ScreenShell>
);

export default About;

const styles = StyleSheet.create({
  hero: {
    marginTop: 18,
    alignItems: "center",
    paddingVertical: 24,
    paddingHorizontal: 18,
    backgroundColor: "#fff",
    borderRadius: 24,
    shadowColor: "#1e1b4b",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 14,
    elevation: 3,
  },
  logoWrap: { width: "70%", height: 64, justifyContent: "center" },
  logo: { width: "100%", height: "100%" },
  tagline: { marginTop: 12, fontSize: 14, color: "#475569", textAlign: "center" },
  versionPill: {
    marginTop: 12,
    paddingHorizontal: 13,
    paddingVertical: 5,
    borderRadius: 20,
    backgroundColor: ui.accentTint,
  },
  versionText: { fontSize: 12.5, fontWeight: "700", color: ui.accent },
  value: { fontSize: 14, fontWeight: "600", color: ui.text },
  footer: { textAlign: "center", fontSize: 12, color: ui.muted, marginTop: 24 },
});