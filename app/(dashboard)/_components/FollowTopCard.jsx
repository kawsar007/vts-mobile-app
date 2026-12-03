// app/(dashboard)/_components/FollowTopCard.js
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import React, { useState } from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import ThemedText from "../../../components/ThemedText";
import { useReverseGeocoding } from "../../../hooks/useReverseGeocode";

const ACCENT_COLOR = "#2563eb"; // matches the blue accent used elsewhere in the app (TabBar, markers)

const getStatusColor = (value, type, fallbackColor) => {
  if (type === "battery") {
    if (value >= 80) return "#22c55e";
    if (value >= 40) return "#f59e0b";
    return "#ef4444";
  }
  if (type === "network") {
    if (value >= 70) return "#22c55e";
    if (value >= 40) return "#f59e0b";
    return "#ef4444";
  }
  if (type === "satellite") {
    if (value >= 6) return "#22c55e";
    if (value >= 4) return "#f59e0b";
    return "#ef4444";
  }
  return fallbackColor;
};

function FollowTopCard({ followingVehicle, followPath, theme, formatTime }) {
  const [isExpanded, setIsExpanded] = useState(false);

  // Hooks must run unconditionally on every render of this component, so
  // this is called before any early return below (previously it ran
  // AFTER an early `return null`, which meant this component called a
  // different number of hooks between renders whenever followPath toggled
  // empty/non-empty — a real crash risk, not just a style issue).
  // Optional chaining keeps this safe to call even when followPath is
  // empty; useReverseGeocoding already handles undefined lat/lng cleanly.
  const latestData =
    followPath && followPath.length > 0
      ? followPath[followPath.length - 1]
      : null;

  const {
    addressBn: vehicleAddressBn,
    loading: vehicleAddressLoading,
    error: vehicleAddressError,
  } = useReverseGeocoding(latestData?.latitude, latestData?.longitude);

  if (!latestData) return null;

  const isRunning = Number(latestData.engine) === 1;

  const toggleExpand = () => setIsExpanded((prev) => !prev);

  const addressText = vehicleAddressLoading
    ? "Resolving location…"
    : vehicleAddressBn || (vehicleAddressError ? "Address unavailable" : "—");

  return (
    <TouchableOpacity
      style={styles.container}
      onPress={toggleExpand}
      activeOpacity={0.85}>
      {/* Header */}
      <BlurView
        intensity={60}
        tint='light'
        experimentalBlurMethod='dimezisBlurView'
        style={styles.glass}
        pointerEvents='none'
      />
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <MaterialCommunityIcons
            name='target-account'
            size={20}
            color={ACCENT_COLOR}
          />
          <ThemedText
            style={styles.vehicleName}
            numberOfLines={1}
            ellipsizeMode='tail'>
            {followingVehicle}
          </ThemedText>
          <View
            style={[
              styles.statusDot,
              { backgroundColor: isRunning ? "#22c55e" : "#ef4444" },
            ]}
          />
        </View>
        <MaterialCommunityIcons
          name={isExpanded ? "chevron-up" : "chevron-down"}
          size={20}
          color='#64748b'
        />
      </View>

      {/* Address subtitle — full width, truncated, so a long (especially
          Bangla) address can never squeeze or overflow the header row. */}
      <View style={styles.subtitleRow}>
        <MaterialCommunityIcons name='map-marker' size={13} color='#94a3b8' />
        <ThemedText
          style={styles.subtitleText}
          numberOfLines={1}
          ellipsizeMode='tail'>
          {addressText}
        </ThemedText>
      </View>

      {/* Compact View - Always Visible */}
      <View style={styles.compactStats}>
        <View style={styles.compactStatItem}>
          <MaterialCommunityIcons
            name='speedometer'
            size={16}
            color={theme.iconColorFocused}
          />
          <ThemedText style={styles.compactValue}>
            {latestData.speed || 0}
          </ThemedText>
          <ThemedText style={styles.compactLabel}>km/h</ThemedText>
        </View>

        <View style={styles.divider} />

        <View style={styles.compactStatItem}>
          <MaterialCommunityIcons
            name={isRunning ? "engine" : "engine-off"}
            size={16}
            color={isRunning ? "#22c55e" : "#ef4444"}
          />
          <ThemedText style={styles.compactValue}>
            {isRunning ? "Running" : "Stopped"}
          </ThemedText>
        </View>

        <View style={styles.divider} />

        <View style={styles.compactStatItem}>
          <MaterialCommunityIcons
            name='map-marker-path'
            size={16}
            color={theme.iconColorFocused}
          />
          <ThemedText style={styles.compactValue}>
            {followPath.length}
          </ThemedText>
          <ThemedText style={styles.compactLabel}>pts</ThemedText>
        </View>
      </View>

      {/* Expanded View - Detailed Stats */}
      {isExpanded && (
        <View style={styles.expandedContent}>
          <View style={styles.separator} />

          {/* Device Health Section */}
          <View style={styles.section}>
            <ThemedText style={styles.sectionTitle}>Device Health</ThemedText>
            <View style={styles.statsGrid}>
              <View style={styles.gridItem}>
                <MaterialCommunityIcons
                  name='battery-70'
                  size={18}
                  color={getStatusColor(
                    latestData.batt_level,
                    "battery",
                    theme.iconColorFocused,
                  )}
                />
                <ThemedText style={styles.gridValue}>
                  {latestData.batt_level || 0}%
                </ThemedText>
                <ThemedText style={styles.gridLabel}>Battery</ThemedText>
              </View>

              <View style={styles.gridItem}>
                <MaterialCommunityIcons
                  name='signal'
                  size={18}
                  color={getStatusColor(
                    latestData.network_strength,
                    "network",
                    theme.iconColorFocused,
                  )}
                />
                <ThemedText style={styles.gridValue}>
                  {latestData.network_strength || 0}%
                </ThemedText>
                <ThemedText style={styles.gridLabel}>Network</ThemedText>
              </View>

              <View style={styles.gridItem}>
                <MaterialCommunityIcons
                  name='satellite-variant'
                  size={18}
                  color={getStatusColor(
                    latestData.satellite,
                    "satellite",
                    theme.iconColorFocused,
                  )}
                />
                <ThemedText style={styles.gridValue}>
                  {latestData.satellite || 0}
                </ThemedText>
                <ThemedText style={styles.gridLabel}>Satellites</ThemedText>
              </View>
            </View>
          </View>

          {/* Vehicle Status Section */}
          <View style={styles.section}>
            <ThemedText style={styles.sectionTitle}>
              Vehicle Status
            </ThemedText>
            <View style={styles.statsGrid}>
              <View style={styles.gridItem}>
                <MaterialCommunityIcons
                  name='air-conditioner'
                  size={18}
                  color={Number(latestData.ac) === 1 ? "#22c55e" : "#9ca3af"}
                />
                <ThemedText style={styles.gridValue}>
                  {Number(latestData.ac) === 1 ? "On" : "Off"}
                </ThemedText>
                <ThemedText style={styles.gridLabel}>AC</ThemedText>
              </View>

              <View style={styles.gridItem}>
                <MaterialCommunityIcons
                  name='fuel'
                  size={18}
                  color={theme.iconColorFocused}
                />
                <ThemedText style={styles.gridValue}>
                  {latestData.fuel || 0}
                </ThemedText>
                <ThemedText style={styles.gridLabel}>Fuel</ThemedText>
              </View>

              <View style={styles.gridItem}>
                <MaterialCommunityIcons
                  name='thermometer'
                  size={18}
                  color={theme.iconColorFocused}
                />
                <ThemedText style={styles.gridValue}>
                  {latestData.temp || 0}°C
                </ThemedText>
                <ThemedText style={styles.gridLabel}>Temp</ThemedText>
              </View>
            </View>
          </View>

          {/* Location Info */}
          <View style={styles.section}>
            <ThemedText style={styles.sectionTitle}>Location</ThemedText>
            <View style={styles.locationRow}>
              <MaterialCommunityIcons
                name='map-marker'
                size={14}
                color='#9ca3af'
              />
              <ThemedText
                style={styles.coordText}
                numberOfLines={2}
                ellipsizeMode='tail'>
                {addressText}
              </ThemedText>
            </View>
            <View style={styles.locationRow}>
              <MaterialCommunityIcons
                name='clock-outline'
                size={14}
                color='#9ca3af'
              />
              <ThemedText style={styles.coordText}>
                {formatTime(latestData.time)}
              </ThemedText>
            </View>
            <View style={styles.locationRow}>
              <MaterialCommunityIcons
                name='check-circle'
                size={14}
                color='#22c55e'
              />
              <ThemedText style={styles.coordText}>
                Signal: {latestData.data_status === "A" ? "Active" : "Inactive"}
              </ThemedText>
            </View>
          </View>

          {/* Tap Hint */}
          <View style={styles.hintContainer}>
            <ThemedText style={styles.hintText}>Tap to collapse</ThemedText>
          </View>
        </View>
      )}

      {/* Collapsed Hint */}
      {!isExpanded && (
        <View style={styles.collapsedHint}>
          <ThemedText style={styles.hintText}>Tap for details</ThemedText>
        </View>
      )}
    </TouchableOpacity>
  );
}

export default React.memo(FollowTopCard);

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    top: 16,
    left: 16,
    right: 16,
    borderRadius: 18,
    padding: 16,
    backgroundColor: "rgba(255,255,255,0.6)",   // was "#ffffff"
    borderWidth: 1,                              // was hairlineWidth
    borderColor: "rgba(255,255,255,0.7)",        // bright glass edge
    shadowColor: "#0f172a",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 0,                                // see note below
  },
  glass: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 17,
    overflow: "hidden",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  headerLeft: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginRight: 8,
  },
  vehicleName: {
    flexShrink: 1,
    fontSize: 16,
    fontWeight: "700",
    color: "#0f172a",
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  subtitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 6,
    marginBottom: 12,
  },
  subtitleText: {
    flex: 1,
    fontSize: 12.5,
    color: "#64748b",
  },
  compactStats: {
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
  },
  compactStatItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  compactValue: {
    fontSize: 16,
    fontWeight: "700",
    color: "#0f172a",
  },
  compactLabel: {
    fontSize: 11,
    opacity: 0.7,
    color: "#0f172a",
  },
  divider: {
    width: 1,
    height: 20,
    backgroundColor: "#e5e7eb",
  },
  expandedContent: {
    marginTop: 8,
  },
  separator: {
    height: 1,
    backgroundColor: "#e5e7eb",
    marginVertical: 12,
  },
  section: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "700",
    marginBottom: 8,
    opacity: 0.7,
    color: "#0f172a",
  },
  statsGrid: {
    flexDirection: "row",
    justifyContent: "space-around",
  },
  gridItem: {
    alignItems: "center",
    gap: 4,
  },
  gridValue: {
    fontSize: 15,
    fontWeight: "700",
    color: "#64748b",
  },
  gridLabel: {
    fontSize: 10,
    opacity: 0.7,
    color: "#64748b"
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 4,
  },
  coordText: {
    flex: 1,
    fontSize: 12,
    opacity: 0.8,
    color: "#64748b",
  },
  collapsedHint: {
    alignItems: "center",
    marginTop: 8,
  },
  hintContainer: {
    alignItems: "center",
    marginTop: 4,
  },
  hintText: {
    fontSize: 10,
    opacity: 0.5,
    color: "#0f172a",
  },
});