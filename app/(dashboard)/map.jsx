// app/(dashboard)/map.js
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ActivityIndicator,
  Dimensions,
  Image,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from "react-native";
import MapView, { Marker, PROVIDER_GOOGLE } from "react-native-maps";
import ThemedText from "../../components/ThemedText";
import ThemedView from "../../components/ThemedView";
import { Colors } from "../../constants/Colors";
import { useVehicleFollow } from "../../hooks/useVehicleFollow";
import { useVehicleHistory } from "../../hooks/useVehicleHistory";
import { useVehicleLocations } from "../../hooks/useVehicleLocations";
import { useVehicles } from "../../hooks/useVehicles";
import FollowPath from "./_components/FollowPath";
import FollowTopCard from "./_components/FollowTopCard";
import HistoryModal from "./_components/HistoryModal";
import HistoryRoute from "./_components/HistoryRoute";
import HistoryStartEndModal from "./_components/HistoryStartEndModal";
// import { TOP_BAR_HEIGHT } from "./_components/TopBar";
import VehicleDetailsModal from "./_components/VehicleDetailsModal";
import VehicleListModal from "./_components/VehicleListModal";
import VehicleMarkerIcon from "./_components/VehicleMarkerIcon";
import VehiclePlateOverlay from "./_components/VehiclePlateOverlay";

const TOP_BAR_HEIGHT = 0;

const { height } = Dimensions.get("window");
const TOP_CLEARANCE = TOP_BAR_HEIGHT + 12;

const MIN_ZOOM = 3;
const MAX_ZOOM = 20;

// Builds a soft, low-opacity tint behind a stat icon. Only tries to append
// an alpha suffix when `color` is a plain 6-digit hex (the normal case for
// theme/icon colors here); anything else (named color, rgba(...), etc.)
// falls back to a neutral tint so the chip never ends up fully opaque.
const tint = (color, hexAlpha = "1F", fallback = "rgba(100,116,139,0.12)") =>
  typeof color === "string" && /^#[0-9a-fA-F]{6}$/.test(color)
    ? `${color}${hexAlpha}`
    : fallback;

export default function GoogleMap({
  showVehicles,
  onCloseVehicles,
  showHistory,
  onCloseHistory,
}) {
  const theme = Colors.light;

  const mapRef = useRef(null);
  const plateOverlayRef = useRef(null);
  const [mapReady, setMapReady] = useState(false);
  const [markersRendered, setMarkersRendered] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState(null);
  const [currentRegion, setCurrentRegion] = useState(null);

  // Holds the full GPS record for whichever Start/End history flag was
  // tapped, plus `label` ("Start Point"/"End Point"), `status`, and
  // `vehicleLabel` (added by HistoryRoute). null when the popup is closed.
  // Owned HERE, not inside HistoryRoute: HistoryRoute is rendered as a
  // child of <MapView>, and MapView's native view only accepts
  // map-primitive children (Marker/Polyline/etc.) — mounting a <Modal>
  // there crashes the native map. This state also feeds HistoryStartEndModal
  // (which renders the actual popup, outside MapView) via its `point` prop.
  const [selectedHistoryPoint, setSelectedHistoryPoint] = useState(null);

  const regionChangeTimeoutRef = useRef(null);

  // History states
  const [selectedPlate, setSelectedPlate] = useState("");
  const [startDate, setStartDate] = useState(new Date(Date.now() - 86400000));
  const [endDate, setEndDate] = useState(new Date());

  const { vehicles, loading: vehiclesLoading, getNumberPlates } = useVehicles();
  const numberPlates = getNumberPlates();
  const {
    locations,
    loading: locationsLoading,
    error,
    refresh,
  } = useVehicleLocations(numberPlates);

  const {
    history,
    loading: loadingHistory,
    fetchHistory,
    clearHistory,
    isHistoryActive,
  } = useVehicleHistory();

  // Follow feature
  const {
    followingVehicle,
    followPath,
    isFollowing,
    startFollowing,
    stopFollowing,
  } = useVehicleFollow(mapRef);

  const initialRegion = useMemo(
    () => ({
      latitude: 23.8103,
      longitude: 90.4125,
      latitudeDelta: 5,
      longitudeDelta: 5,
    }),
    [],
  );

  const isEngineRunning = useCallback((engine) => {
    if (engine === null || engine === undefined) return false;
    return Number(engine) === 1;
  }, []);

  // De-duplicate live locations by vehicle id before anything downstream
  // touches the data, so every <Marker key=...> is guaranteed unique
  // (prevents the native-layer crash from duplicate marker keys).
  const dedupedLocations = useMemo(() => {
    const byVehicle = new Map();
    for (const loc of locations) {
      if (!loc || loc.vehicle === undefined || loc.vehicle === null) continue;
      byVehicle.set(loc.vehicle, loc);
    }
    return Array.from(byVehicle.values());
  }, [locations]);

  const validLocations = useMemo(() => {
    return dedupedLocations.filter((l) => {
      const lat = parseFloat(l.latitude);
      const lng = parseFloat(l.longitude);
      return !isNaN(lat) && !isNaN(lng) && !(lat === 0 && lng === 0);
    });
  }, [dedupedLocations]);

  // Fit live vehicles
  useEffect(() => {
    if (
      !mapReady ||
      isHistoryActive ||
      isFollowing ||
      validLocations.length === 0
    )
      return;

    const coords = validLocations.map((l) => ({
      latitude: parseFloat(l.latitude),
      longitude: parseFloat(l.longitude),
    }));

    if (coords.length && mapRef.current) {
      const timer = setTimeout(() => {
        mapRef.current?.fitToCoordinates(coords, {
          edgePadding: { top: 150, left: 80, bottom: 150, right: 80 },
          animated: true,
        });
      }, 300);

      return () => clearTimeout(timer);
    }
  }, [validLocations, mapReady, isHistoryActive, isFollowing]);

  // Re-render markers when follow mode ends
  useEffect(() => {
    if (!isFollowing && !isHistoryActive && locations.length > 0) {
      setMarkersRendered(false);
      const timer = setTimeout(() => {
        setMarkersRendered(true);
      }, 100);

      return () => clearTimeout(timer);
    }
  }, [isFollowing, isHistoryActive, locations.length]);

  // Settle markers after the initial batch mounts.
  useEffect(() => {
    if (validLocations.length && mapReady) {
      const t = setTimeout(() => setMarkersRendered(true), 1000);
      return () => clearTimeout(t);
    }
  }, [validLocations.length, mapReady]);

  const getVehicleDetails = useCallback(
    (plate) => vehicles.find((v) => v.number_plate === plate),
    [vehicles],
  );

  const formatTime = useCallback((ts) => {
    if (!ts) return "N/A";
    try {
      return new Date(Number(ts) * 1000).toLocaleString();
    } catch {
      return "N/A";
    }
  }, []);

  const getMarkerColor = useCallback(
    (engine) => {
      return isEngineRunning(engine) ? "#22c55e" : "#ef4444";
    },
    [isEngineRunning],
  );

  const handleFetchHistory = useCallback(
    (plate, start, end) => {
      fetchHistory(plate, start, end);
    },
    [fetchHistory],
  );

  const handleToggleFollow = useCallback(
    (plate) => {
      startFollowing(plate);
    },
    [startFollowing],
  );

  const handleZoom = useCallback(async (delta) => {
    try {
      const camera = await mapRef.current?.getCamera();
      if (!camera || typeof camera.zoom !== "number") return;
      const zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, camera.zoom + delta));
      mapRef.current?.animateCamera({ zoom }, { duration: 250 });
    } catch {
      // map not ready or camera unavailable: ignore
    }
  }, []);

  const renderMarker = useCallback(
    (loc) => {
      const lat = parseFloat(loc.latitude);
      const lng = parseFloat(loc.longitude);
      const running = isEngineRunning(loc.engine);

      return (
        <Marker
          key={loc.vehicle}
          coordinate={{ latitude: lat, longitude: lng }}
          onPress={() => {
            const details = getVehicleDetails(loc.vehicle) || {};
            setSelectedVehicle({ ...loc, ...details });
          }}
          tracksViewChanges={!markersRendered}>
          <VehicleMarkerIcon running={running} />
        </Marker>
      );
    },
    [markersRendered, getVehicleDetails, isEngineRunning],
  );

  const handleRegionChangeComplete = useCallback((region) => {
    if (regionChangeTimeoutRef.current) {
      clearTimeout(regionChangeTimeoutRef.current);
    }
    regionChangeTimeoutRef.current = setTimeout(() => {
      setCurrentRegion(region);
    }, 120);
  }, []);

  useEffect(() => {
    return () => {
      if (regionChangeTimeoutRef.current) {
        clearTimeout(regionChangeTimeoutRef.current);
      }
    };
  }, []);

  const stats = useMemo(() => {
    const running = validLocations.filter((l) =>
      isEngineRunning(l.engine),
    ).length;
    const stopped = validLocations.length - running;
    return { running, stopped };
  }, [validLocations, isEngineRunning]);

  const safeFollowPath = Array.isArray(followPath) ? followPath : [];
  const safeHistory = Array.isArray(history) ? history : [];

  if (vehiclesLoading) {
    return (
      <ThemedView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size='large' color={theme.iconColorFocused} />
          <ThemedText>Loading vehicles...</ThemedText>
        </View>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <MapView
        ref={mapRef}
        provider={PROVIDER_GOOGLE}
        style={StyleSheet.absoluteFillObject}
        initialRegion={initialRegion}
        onMapReady={() => setMapReady(true)}
        showsUserLocation
        showsMyLocationButton
        showsCompass
        loadingEnabled
        // zoomControlEnabled={true}
        // onRegionChangeComplete={handleRegionChangeComplete}
        onRegionChange={() => plateOverlayRef.current?.refresh()}
        onRegionChangeComplete={(region) => {
          handleRegionChangeComplete(region);
          plateOverlayRef.current?.refresh();
        }}
      >
        {!isHistoryActive && !isFollowing && validLocations.map(renderMarker)}
        <HistoryRoute
          history={safeHistory}
          mapRef={mapRef}
          isHistoryActive={isHistoryActive}
          currentRegion={currentRegion}
          onPointPress={setSelectedHistoryPoint}
          vehicleLabel={selectedPlate}
        />
        <FollowPath path={safeFollowPath} isActive={isFollowing} />
      </MapView>
      <VehiclePlateOverlay
        ref={plateOverlayRef}
        mapRef={mapRef}
        locations={validLocations}
        ready={mapReady}
        hidden={isHistoryActive || isFollowing}
      />

      {/* Loading Overlay */}
      {locationsLoading && !locations.length && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size='large' color={theme.iconColorFocused} />
          <ThemedText>Loading locations...</ThemedText>
        </View>
      )}

      {isFollowing && safeFollowPath.length > 0 ? (
        <View style={styles.followCardWrap} pointerEvents='box-none'>
          <FollowTopCard
            followingVehicle={followingVehicle}
            followPath={safeFollowPath}
            isDark={false}
            theme={theme}
            formatTime={formatTime}
          />
        </View>
      ) : (
        <View
          style={[
            styles.topCard,
            {
              backgroundColor: "rgba(255, 255, 255, 0.78)",
              borderColor: "rgba(15,23,42,0.06)",
            },
          ]}>
          <View style={styles.topCardRow}>
            <View style={styles.statItem}>
              <View
                style={[
                  styles.statIconWrap,
                  { backgroundColor: tint(theme.iconColorFocused) },
                ]}>
                <MaterialCommunityIcons
                  name='truck-check'
                  size={15}
                  color={theme.iconColorFocused}
                />
              </View>
              <ThemedText style={styles.statValue}>
                {validLocations.length}/{vehicles.length}
              </ThemedText>
              <ThemedText style={styles.statLabel}>ON MAP</ThemedText>
            </View>

            <View style={styles.statDivider} />

            <View style={styles.statItem}>
              <View>
                {/* <MaterialCommunityIcons name='engine' size={15} color='#22c55e' /> */}
                <Image
                  source={require("../../assets/img/start-car.png")}
                  style={styles.markerImage}
                  resizeMode='contain'
                  fadeDuration={0}
                />
              </View>
              <ThemedText style={styles.statValue}>{stats.running}</ThemedText>
              <ThemedText style={styles.statLabel}>RUNNING</ThemedText>
            </View>

            <View style={styles.statDivider} />

            <View style={styles.statItem}>
              <View>
                {/* <MaterialCommunityIcons name='stop' size={15} color='#ef4444' /> */}
                <Image
                  source={require("../../assets/img/stop-car.png")}
                  style={styles.markerImage}
                  resizeMode='contain'
                  fadeDuration={0}
                />
              </View>
              <ThemedText style={styles.statValue}>{stats.stopped}</ThemedText>
              <ThemedText style={styles.statLabel}>STOPPED</ThemedText>
            </View>
          </View>
        </View>
      )}

      <TouchableOpacity
        style={[styles.refreshBtn]}
        onPress={refresh}
        disabled={locationsLoading}
      >
        {locationsLoading ? (
          <ActivityIndicator size='small' color='#fff' />
        ) : (
          <Ionicons name='refresh' size={24} color='#fff' />
        )}
      </TouchableOpacity>

      {/* Zoom controls */}
      <View style={styles.zoomControls}>
        <TouchableOpacity
          style={styles.zoomBtn}
          onPress={() => handleZoom(1)}
          accessibilityLabel='Zoom in'
          hitSlop={{ top: 2, bottom: 2, left: 6, right: 6 }}>
          <Ionicons name='add' size={20} color='#1f2937' />
        </TouchableOpacity>
        <View style={styles.zoomDivider} />
        <TouchableOpacity
          style={styles.zoomBtn}
          onPress={() => handleZoom(-1)}
          accessibilityLabel='Zoom out'
          hitSlop={{ top: 2, bottom: 2, left: 6, right: 6 }}>
          <Ionicons name='remove' size={20} color='#1f2937' />
        </TouchableOpacity>
      </View>

      {isFollowing && (
        <TouchableOpacity
          style={[styles.stopFollowBtn, { backgroundColor: "#ef4444" }]}
          onPress={stopFollowing}>
          <MaterialCommunityIcons name='target-off' size={24} color='#fff' />
        </TouchableOpacity>
      )}

      {/* Error Banner */}
      {error && (
        <View style={styles.errorBanner}>
          <Ionicons name='alert-circle' size={20} color='#fff' />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      {/* Single Vehicle Details Modal — extracted into its own component;
          map.js only owns the `selectedVehicle` state (also written by each
          marker's onPress handler) and the close handler. */}
      <VehicleDetailsModal
        vehicle={selectedVehicle}
        onClose={() => setSelectedVehicle(null)}
        isEngineRunning={isEngineRunning}
        getMarkerColor={getMarkerColor}
        formatTime={formatTime}
        theme={theme}
      />

      {/* Vehicles List Modal */}
      <Modal
        visible={showVehicles}
        transparent
        animationType='slide'
        onRequestClose={onCloseVehicles}>
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={StyleSheet.absoluteFillObject}
            onPress={onCloseVehicles}
          />
          <View style={[styles.modalContent, { backgroundColor: "#fff" }]}>
            <VehicleListModal
              vehicles={vehicles}
              locations={validLocations}
              onClose={onCloseVehicles}
              mapRef={mapRef}
              isDark={false}
              followingVehicle={followingVehicle}
              onToggleFollow={handleToggleFollow}
            />
          </View>
        </View>
      </Modal>

      {/* History Modal */}
      <Modal
        visible={showHistory}
        transparent
        animationType='slide'
        onRequestClose={onCloseHistory}>
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={StyleSheet.absoluteFillObject}
            onPress={onCloseHistory}
          />
          <View style={[styles.modalContent, { backgroundColor: "#fff" }]}>
            <HistoryModal
              vehicles={vehicles}
              selectedPlate={selectedPlate}
              setSelectedPlate={setSelectedPlate}
              startDate={startDate}
              setStartDate={setStartDate}
              endDate={endDate}
              setEndDate={setEndDate}
              loading={loadingHistory}
              onSubmit={handleFetchHistory}
              onClear={clearHistory}
              onClose={onCloseHistory}
              isDark={false}
            />
          </View>
        </View>
      </Modal>

      {/* History Point Info Modal (Start/End flag tap) — extracted into
          its own component; map.js only owns the state and the close
          handler. */}
      <HistoryStartEndModal
        point={selectedHistoryPoint}
        onClose={() => setSelectedHistoryPoint(null)}
        formatTime={formatTime}
        theme={theme}
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  loadingContainer: { flex: 1, justifyContent: "center", alignItems: "center" },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.3)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 1000,
  },
  followCardWrap: {
    position: "absolute",
    top: TOP_CLEARANCE - 16,
    left: 0,
    right: 0,
    bottom: 0,
  },
  topCard: {
    position: "absolute",
    top: TOP_CLEARANCE,
    left: 16,
    right: 16,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    paddingVertical: 10,
    paddingHorizontal: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  topCardRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  statItem: { flex: 1, alignItems: "center", gap: 2 },
  statIconWrap: {
    width: 24,
    height: 24,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 2,
  },
  statValue: { fontSize: 15, fontWeight: "700", lineHeight: 18, color: "#111" },
  statLabel: {
    fontSize: 9.5,
    fontWeight: "600",
    opacity: 0.55,
    letterSpacing: 0.4,
    color: "#111",
  },
  statDivider: {
    width: StyleSheet.hairlineWidth,
    height: 26,
    backgroundColor: "rgba(128,128,128,0.25)",
    marginHorizontal: 4,
  },
  refreshBtn: {
    position: "absolute",
    bottom: 100,
    right: 16,
    width: 48,
    height: 48,
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#1657c8",
    // backgroundColor: "rgba(15,23,42,0.05)",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  stopFollowBtn: {
    position: "absolute",
    bottom: 170,
    right: 16,
    width: 48,
    height: 48,
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  errorBanner: {
    position: "absolute",
    top: 120,
    left: 16,
    right: 16,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#ef4444",
    padding: 12,
    borderRadius: 12,
    gap: 8,
    zIndex: 100,
  },
  errorText: { color: "#fff", fontSize: 14, fontWeight: "600", flex: 1 },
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
  markerImage: {
    width: 34,
    height: 34,
  },
  zoomControls: {
    position: "absolute",
    right: 12,
    top: "50%",
    transform: [{ translateY: -34 }], // half of the control's ~68px height
    width: 34,
    borderRadius: 10,
    backgroundColor: "rgba(255,255,255,0.72)",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(15,23,42,0.12)",
  },
  zoomBtn: { height: 34, justifyContent: "center", alignItems: "center" },
  zoomDivider: {
    height: StyleSheet.hairlineWidth,
    marginHorizontal: 6,
    backgroundColor: "rgba(15,23,42,0.15)",
  },
});