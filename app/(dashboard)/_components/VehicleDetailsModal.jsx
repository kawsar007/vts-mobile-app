// app/(dashboard)/_components/VehicleDetailsModal.js
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import {
  ActivityIndicator,
  Dimensions,
  Modal,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View
} from "react-native";
import ThemedText from "../../../components/ThemedText";
import { useReverseGeocoding } from "../../../hooks/useReverseGeocode";
import InfoRow from "./InfoRow";

// Height is capped the same way VehicleListModal caps its own `wrapper`:
// a fixed fraction of screen height, clamped to 520px so it doesn't
// balloon on tablets/desktop. Matching that exact formula here (instead of
// this modal's previous, taller `height * 0.85` cap) is what makes the two
// modals the same height; internal layout (header, ScrollView, sections)
// is unchanged, so the ScrollView simply scrolls sooner for the same content.
const { height: SCREEN_HEIGHT } = Dimensions.get("window");
const MODAL_MAX_HEIGHT = Math.min(SCREEN_HEIGHT * 0.5, 520);

/**
 * Single Vehicle Details modal, shown when a vehicle marker is tapped.
 * Extracted out of map.js (GoogleMap) so that component stays focused on
 * map/marker rendering; this owns only the popup's own layout and its own
 * Bangla reverse-geocoding lookup for the selected vehicle's coordinates.
 *
 * Must be rendered as a SIBLING of <MapView> in the parent, never as its
 * child: MapView's native view only accepts map-primitive children
 * (Marker/Polyline/etc.), so mounting a <Modal> inside it crashes the
 * native map. `selectedVehicle` state stays owned by map.js (it's also
 * written by each marker's onPress handler) — this component just renders
 * from it.
 *
 * All business-logic helpers (running/stopped check, marker color,
 * timestamp formatting) are taken as props rather than reimplemented here,
 * so there is exactly one copy of that logic — the one already used for
 * markers elsewhere in map.js — and no risk of the two drifting apart.
 *
 * @param {object|null} vehicle - the selected vehicle's merged location +
 *   details record (same shape as the old `selectedVehicle` state), or
 *   null when the popup is closed.
 * @param {() => void} onClose
 * @param {(engine: any) => boolean} isEngineRunning
 * @param {(engine: any) => string} getMarkerColor
 * @param {(ts: any) => string} formatTime
 * @param {object} theme
 */
export default function VehicleDetailsModal({
  vehicle,
  onClose,
  isEngineRunning,
  getMarkerColor,
  formatTime,
  theme,
}) {
  // Same hook, same import path map.js already uses successfully — not
  // renamed or moved here, just reused for this popup's own lookup.
  const {
    addressBn: vehicleAddressBn,
    loading: vehicleAddressLoading,
    error: vehicleAddressError,
  } = useReverseGeocoding(vehicle?.latitude, vehicle?.longitude);

  const running = isEngineRunning(vehicle?.engine);

  return (
    <Modal
      visible={!!vehicle}
      transparent={true}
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
                name={running ? "truck-fast" : "truck"}
                size={24}
                color={getMarkerColor(vehicle?.engine)}
              />
              <ThemedText style={styles.modalTitle}>
                {vehicle?.vehicle}
              </ThemedText>
            </View>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name='close' size={24} color='#000' />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalScroll}>
            {/* <View
              style={[
                styles.statusBadge,
                { backgroundColor: running ? "#22c55e" : "#ef4444" },
              ]}>
              <Text style={styles.statusText}>
                {running ? "Running" : "Stopped"}
              </Text>
            </View> */}

            <View style={styles.infoSection}>
              <ThemedText style={styles.sectionTitle}>
                Location Details
              </ThemedText>
              <View style={styles.addressRow}>
                <View
                  style={[
                    styles.addressIconWrap,
                    { backgroundColor: "rgba(15,23,42,0.06)" },
                  ]}>
                  <MaterialCommunityIcons
                    name='map-marker-radius'
                    size={16}
                    color={theme.iconColorFocused}
                  />
                </View>
                <View style={styles.addressTextWrap}>
                  <ThemedText style={styles.addressLabel}>Address</ThemedText>
                  {vehicleAddressLoading ? (
                    <View style={styles.addressLoadingRow}>
                      <ActivityIndicator
                        size='small'
                        color={theme.iconColorFocused}
                      />
                      <ThemedText style={styles.addressLoadingText}>
                        Resolving location…
                      </ThemedText>
                    </View>
                  ) : (
                    <ThemedText style={styles.addressValue} numberOfLines={3}>
                      {vehicleAddressBn ||
                        (vehicleAddressError ? "Address unavailable" : "N/A")}
                    </ThemedText>
                  )}
                </View>
              </View>

              <InfoRow
                icon='crosshairs-gps'
                label='Coordinates'
                value={
                  vehicle?.latitude && vehicle?.longitude
                    ? `${Number(vehicle.latitude).toFixed(5)}, ${Number(
                        vehicle.longitude,
                      ).toFixed(5)}`
                    : "N/A"
                }
                isDark={false}
              />
              <InfoRow
                icon='speedometer'
                label='Speed'
                value={`${vehicle?.speed || 0} km/h`}
                isDark={false}
              />
              <InfoRow
                icon='clock-outline'
                label='Last Update'
                value={formatTime(vehicle?.time)}
                isDark={false}
              />
            </View>

            <View style={styles.infoSection}>
              <ThemedText style={styles.sectionTitle}>
                Vehicle Information
              </ThemedText>
              <InfoRow
                icon='car-info'
                label='Model'
                value={vehicle?.model || "N/A"}
                isDark={false}
              />
              <InfoRow
                icon='car-cog'
                label='Type'
                value={vehicle?.vehicle_type || "N/A"}
                isDark={false}
              />
              <InfoRow
                icon='account'
                label='Driver'
                value={vehicle?.driver_name || "Not Assigned"}
                isDark={false}
              />
              <InfoRow
                icon='account-tie'
                label='Owner'
                value={vehicle?.owner_name || "N/A"}
                isDark={false}
              />
            </View>

            

            <View style={styles.infoSection}>
              <ThemedText style={styles.sectionTitle}>
                Device Status
              </ThemedText>
              <InfoRow
                icon='battery'
                label='Battery'
                value={`${vehicle?.batt_level || 0}%`}
                isDark={false}
              />
              <InfoRow
                icon='signal'
                label='Network'
                value={`${vehicle?.network_strength || 0}%`}
                isDark={false}
              />
              <InfoRow
                icon='satellite-variant'
                label='Satellites'
                value={vehicle?.satellite || 0}
                isDark={false}
              />
              <InfoRow
                icon='air-conditioner'
                label='AC Status'
                value={vehicle?.ac === 1 ? "On" : "Off"}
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
    maxHeight: MODAL_MAX_HEIGHT,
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
  modalTitleContainer: { flexDirection: "row", alignItems: "center", gap: 12, color: "#0f172a" },
  modalTitle: { fontSize: 20, fontWeight: "700", color: "#0f172a" },
  modalScroll: { padding: 20 },
  statusBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginBottom: 20,
  },
  statusText: { color: "#fff", fontSize: 14, fontWeight: "700" },
  infoSection: { marginBottom: 20 },
  sectionTitle: { fontSize: 16, fontWeight: "700", marginBottom: 10, color: "#0f172a" },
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
  },
  addressTextWrap: { flex: 1 },
  addressLabel: {
    fontSize: 11,
    fontWeight: "600",
    opacity: 0.55,
    letterSpacing: 0.3,
    marginBottom: 2,
  },
  addressValue: { fontSize: 14, fontWeight: "500", lineHeight: 19, color: "#0f172a" },
  addressLoadingRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  addressLoadingText: { fontSize: 13, opacity: 0.6 },
});