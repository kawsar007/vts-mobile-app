import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Alert, Linking, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Divider, ScreenShell, Section, ui } from "../components/ScreenShell";

// TODO: replace with your real support details.
const SUPPORT_PHONE = "+880 1751-704061";
const SUPPORT_EMAIL = "orbigpstracker@gmail.com";

// Answers describe how the app already behaves.
const FAQS = [
  {
    q: "How do I see my vehicles on the map?",
    a: "Open the Map tab. Every vehicle with a valid GPS position appears as a marker. Green means the engine is running and red means it is stopped. Tap a marker for details.",
  },
  {
    q: "Why does the map show fewer vehicles than I own?",
    a: "The “On Map” counter shows vehicles with a valid location out of your total. A vehicle without a recent GPS fix can't be placed on the map until it reports a position.",
  },
  {
    q: "How do I view a vehicle's past route?",
    a: "Open the History tab, choose a vehicle and a date range, then submit. The route is drawn on the map with start and end points you can tap.",
  },
  {
    q: "How do I follow a vehicle live?",
    a: "Open the Vehicles tab and choose Follow on a vehicle. Tap the red target button on the map to stop following.",
  },
  {
    q: "The locations look out of date. What should I do?",
    a: "Tap the blue refresh button on the map. If a vehicle still isn't updating, check that its device has power and a network connection, then contact support.",
  },
];

const open = async (url, failMessage) => {
  try {
    await Linking.openURL(url);
  } catch {
    Alert.alert("Unable to open", failMessage);
  }
};

const ContactCard = ({ icon, label, value, onPress }) => (
  <TouchableOpacity
    style={styles.contactCard}
    activeOpacity={0.8}
    onPress={onPress}
    accessibilityRole='button'
    accessibilityLabel={`${label}: ${value}`}>
    <View style={styles.contactIcon}>
      <Ionicons name={icon} size={20} color={ui.accent} />
    </View>
    <Text style={styles.contactLabel}>{label}</Text>
  </TouchableOpacity>
);

const FaqItem = ({ item, expanded, onToggle }) => (
  <TouchableOpacity
    activeOpacity={0.7}
    onPress={onToggle}
    accessibilityRole='button'
    accessibilityState={{ expanded }}
    accessibilityLabel={item.q}>
    <View style={styles.faqHead}>
      <Text style={styles.faqQ}>{item.q}</Text>
      <Ionicons
        name={expanded ? "chevron-up" : "chevron-down"}
        size={18}
        color={ui.muted}
      />
    </View>
    {expanded ? <Text style={styles.faqA}>{item.a}</Text> : null}
  </TouchableOpacity>
);

const Help = () => {
  const [openIndex, setOpenIndex] = useState(0);

  return (
    <ScreenShell title='Help & Support'>
      <View style={styles.intro}>
        <Text style={styles.introTitle}>How can we help?</Text>
        <Text style={styles.introText}>
          Browse common questions or reach our team directly.
        </Text>
      </View>

      <View style={styles.contactRow}>
        <ContactCard
          icon='call-outline'
          label='Call'
          value={SUPPORT_PHONE}
          onPress={() => open(`tel:${SUPPORT_PHONE}`, "Calling isn't available on this device.")}
        />
        <ContactCard
          icon='mail-outline'
          label='Email'
          value={SUPPORT_EMAIL}
          onPress={() => open(`mailto:${SUPPORT_EMAIL}`, "No email app was found.")}
        />
      </View>

      <Section title='Frequently asked questions'>
        {FAQS.map((item, i) => (
          <View key={item.q}>
            {i > 0 && <Divider />}
            <FaqItem
              item={item}
              expanded={openIndex === i}
              onToggle={() => setOpenIndex(openIndex === i ? -1 : i)}
            />
          </View>
        ))}
      </Section>
    </ScreenShell>
  );
};

export default Help;

const styles = StyleSheet.create({
  intro: { marginTop: 18, paddingHorizontal: 4 },
  introTitle: { fontSize: 22, fontWeight: "800", color: ui.text },
  introText: { fontSize: 14, color: "#475569", lineHeight: 20, marginTop: 4 },
  contactRow: { flexDirection: "row", gap: 12, marginTop: 18 },
  contactCard: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 16,
    backgroundColor: "#fff",
    borderRadius: 18,
    shadowColor: "#1e1b4b",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  contactIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: ui.accentTint,
    justifyContent: "center",
    alignItems: "center",
  },
  contactLabel: { marginTop: 8, fontSize: 13.5, fontWeight: "700", color: ui.text },
  faqHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    minHeight: 56,
    paddingVertical: 12,
  },
  faqQ: { flex: 1, fontSize: 14.5, fontWeight: "600", color: ui.text, lineHeight: 20 },
  faqA: { fontSize: 13.5, color: "#475569", lineHeight: 20, paddingBottom: 14 },
});