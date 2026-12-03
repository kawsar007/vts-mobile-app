// app/(dashboard)/_components/HistoryStartEndModal.js
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import {
  ActivityIndicator,
  Dimensions,
  Modal,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import ThemedText from "../../../components/ThemedText";
import { useReverseGeocoding } from "../../../hooks/useReverseGeocode";
import InfoRow from "./InfoRow";

const { height } = Dimensions.get("window");

/**
 * Info popup shown when a Start/End flag on the History route is tapped.
 * Extracted out of map.js (GoogleMap) so that component stays focused on
 * map/marker rendering; this owns only the popup's own layout and its
 * Bangla reverse-geocoding lookup for the tapped point.
 *
 * Must be rendered as a SIBLING of <MapView> in the parent, never as its
 * child: MapView's native view only accepts map-primitive children
 * (Marker/Polyline/etc.), so mounting a <Modal> inside it crashes the
 * native map. `selectedHistoryPoint` state stays owned by map.js (it's
 * also written by HistoryRoute's onPointPress callback) — this component
 * just renders from it.
 *
 * @param {object|null} point - the tapped point's data (lat, lng, label,
 *   vehicleLabel, time, status, speed, ...), or null when the popup is closed.
 * @param {() => void} onClose
 * @param {(ts: any) => string} formatTime
 * @param {object} theme
 */
export default function HistoryStartEndModal({ point, onClose, formatTime, theme }) {
  // Same hook, same import path your map.js already uses successfully —
  // not renamed or moved here, just reused for this popup's own lookup.
  const {
    addressBn,
    loading: addressLoading,
    error: addressError,
  } = useReverseGeocoding(point?.lat, point?.lng);

  const isStart = point?.label === "Start Point";

  return (
    <Modal
      visible={!!point}
      transparent
      animationType='slide'
      onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <TouchableOpacity
          style={StyleSheet.absoluteFillObject}
          onPress={onClose}
        />
        <View style={[styles.modalContent, { backgroundColor: "#fff" }]}>
          <View style={styles.modalHeader}>
            <View style={styles.modalTitleContainer}>
              <MaterialCommunityIcons
                name={isStart ? "flag" : "flag-checkered"}
                size={22}
                color={isStart ? "#22c55e" : "#ef4444"}
              />
              <ThemedText style={styles.modalTitle}>{point?.label}</ThemedText>
            </View>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name='close' size={24} color='#000' />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalScroll}>
            <View style={styles.infoSection}>

              {/* Reverse-geocoded Bangla address, shown in place of raw
                  coordinates. Same loading/error pattern as the Vehicle
                  modal's Address row (map.js) for a consistent look. */}
              <View style={styles.addressRow}>
                <View style={styles.addressIconWrap}>
                  <MaterialCommunityIcons
                    name='map-marker-radius'
                    size={16}
                    color={theme?.iconColorFocused}
                  />
                </View>
                <View style={styles.addressTextWrap}>
                  <ThemedText style={styles.addressLabel}>Address</ThemedText>
                  {addressLoading ? (
                    <View style={styles.addressLoadingRow}>
                      <ActivityIndicator
                        size='small'
                        color={theme?.iconColorFocused}
                      />
                      <ThemedText style={styles.addressLoadingText}>
                        Resolving location…
                      </ThemedText>
                    </View>
                  ) : (
                    <ThemedText style={styles.addressValue} numberOfLines={3}>
                      {addressBn ||
                        (addressError ? "Address unavailable" : "N/A")}
                    </ThemedText>
                  )}
                </View>
              </View>
              
              <InfoRow
                icon='car-info'
                label='Vehicle'
                value={point?.vehicleLabel || "N/A"}
                isDark={false}
              />
              <InfoRow
                icon='clock-outline'
                label='Time'
                value={formatTime(point?.time)}
                isDark={false}
              />
              <InfoRow
                icon={point?.status === "Running" ? "truck-fast" : "truck"}
                label='Status'
                value={point?.status || "N/A"}
                isDark={false}
              />
              <InfoRow
                icon='speedometer'
                label='Speed'
                value={`${point?.speed || 0} km/h`}
                isDark={false}
              />

              
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  modalContent: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: height * 0.85,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 16,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#e5e7eb",
  },
  modalTitleContainer: { flexDirection: "row", alignItems: "center", gap: 12 },
  modalTitle: { fontSize: 20, fontWeight: "700", color: "#0f172a" },
  modalScroll: { padding: 20 },
  infoSection: { marginBottom: 20 },
  addressRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    paddingVertical: 8,
    marginBottom: 2,
  },
  addressIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 9,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 1,
    backgroundColor: "rgba(15,23,42,0.06)",
  },
  addressTextWrap: { flex: 1 },
  addressLabel: {
    fontSize: 11,
    fontWeight: "600",
    opacity: 0.55,
    letterSpacing: 0.3,
    marginBottom: 2,
    color: "#0f172a",
  },
  addressValue: { fontSize: 14, fontWeight: "500", lineHeight: 19, color: "#0f172a" },
  addressLoadingRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  addressLoadingText: { fontSize: 13, opacity: 0.6 },
});