// app/(dashboard)/_components/VehicleListModal.js
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useState } from "react";
import {
  Dimensions,
  FlatList,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from "react-native";
import ThemedText from "../../../components/ThemedText";

const ACCENT_COLOR = "#2563eb"; // matches the blue accent used elsewhere in the app (TabBar, FollowTopCard)

// This modal is rendered inside a shared `modalContent` wrapper (in
// map.js, reused by the other modals) that only caps height at 85% of the
// screen — it doesn't give this content a flex/explicit height, so a long
// vehicle list previously just grew to fill that cap rather than scrolling
// predictably within a compact sheet. Capping height here, locally, to
// ~50% of the screen (clamped to 520px so it doesn't balloon on tablets/
// desktop) is what makes this modal ~40% shorter than before.
//
// IMPORTANT: neither `wrapper` nor its own parent (`modalContent` in
// map.js) ever resolves to a definite, stretched height — both only have
// `maxHeight` and size to their content. A `flex: 1` FlatList inside that
// chain of "size to content" ancestors has nothing concrete to grow into,
// and Yoga resolves that ambiguity by collapsing it to 0 height (the list
// silently disappears, even though it still has data). So the FlatList
// below is given a concrete, numeric `maxHeight` instead — measured from
// the real header height via onLayout, not flex — which sizes to its own
// content up to that cap with no ambiguity, and scrolls internally once
// content exceeds it.
const { height: SCREEN_HEIGHT } = Dimensions.get("window");
const MODAL_MAX_HEIGHT = Math.min(SCREEN_HEIGHT * 0.5, 520);
const DEFAULT_HEADER_HEIGHT = 56; // sane fallback for the one frame before onLayout measures the real header
const MIN_LIST_HEIGHT = 120; // keeps at least a couple of rows visible even if the header estimate is off
const SHEET_RADIUS = 24; // matches map.js's modalContent corner radius

export default function VehicleListModal({
  vehicles,
  locations,
  onClose,
  mapRef,
  followingVehicle,
  onToggleFollow,
}) {
  const [headerHeight, setHeaderHeight] = useState(DEFAULT_HEADER_HEIGHT);
  const listMaxHeight = Math.max(
    MODAL_MAX_HEIGHT - headerHeight,
    MIN_LIST_HEIGHT,
  );

  const handleVehiclePress = (plate) => {
    const loc = locations.find((l) => l.vehicle === plate);
    if (!loc || !mapRef.current) return;

    const lat = parseFloat(loc.latitude);
    const lng = parseFloat(loc.longitude);
    if (isNaN(lat) || isNaN(lng)) return;

    mapRef.current.animateToRegion(
      {
        latitude: lat,
        longitude: lng,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      },
      800,
    );
    onClose();
  };

  const handleFollowPress = (plate, e) => {
    e.stopPropagation();
    onToggleFollow(plate);
  };

  const renderItem = ({ item }) => {
    const loc = locations.find((l) => l.vehicle === item.number_plate);
    const isRunning = loc && Number(loc.engine) === 1;
    const isFollowing = followingVehicle === item.number_plate;

    return (
      <TouchableOpacity
        style={styles.item}
        onPress={() => handleVehiclePress(item.number_plate)}>
        <View style={styles.info}>
          <Image
            source={
              isRunning
                ? require("../../../assets/img/start-car.png")
                : require("../../../assets/img/stop-car.png")
            }
            style={styles.markerImage}
            resizeMode='contain'
            fadeDuration={0}
          />
          <View style={styles.texts}>
            <Text style={styles.plate}>{item.number_plate}</Text>
            <Text style={styles.subtitle}>
              {item.model} • {loc ? `${loc.speed || 0} km/h` : "Offline"}
            </Text>
          </View>
        </View>

        <View style={styles.actions}>
          <TouchableOpacity
            style={[styles.followBtn, isFollowing && styles.followBtnActive]}
            onPress={(e) => handleFollowPress(item.number_plate, e)}>
            <MaterialCommunityIcons
              name={isFollowing ? "target-account" : "target"}
              size={18}
              color={isFollowing ? "#fff" : ACCENT_COLOR}
            />
          </TouchableOpacity>
          <Ionicons name='chevron-forward' size={20} color='#9ca3af' />
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <LinearGradient
      colors={["#ffffff", "#f8fafc"]}
      style={styles.wrapper}>
      <View
        style={styles.header}
        onLayout={(e) => setHeaderHeight(e.nativeEvent.layout.height)}>
        <View>
          <ThemedText style={styles.title}>
            All Vehicles ({vehicles.length})
          </ThemedText>
          {followingVehicle && (
            <Text style={styles.followingText}>
              Following: {followingVehicle}
            </Text>
          )}
        </View>
        <TouchableOpacity onPress={onClose} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Ionicons name='close' size={24} color='#0f172a' />
        </TouchableOpacity>
      </View>
      <FlatList
        data={vehicles}
        keyExtractor={(item) => item.number_plate}
        renderItem={renderItem}
        style={[styles.list, { maxHeight: listMaxHeight }]}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      />
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    maxHeight: MODAL_MAX_HEIGHT,
    borderTopLeftRadius: SHEET_RADIUS,
    borderTopRightRadius: SHEET_RADIUS,
    overflow: "hidden",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#e5e7eb",
  },
  title: { fontSize: 17, fontWeight: "700", color: "#0f172a" },
  followingText: {
    fontSize: 11.5,
    color: ACCENT_COLOR,
    fontWeight: "600",
    marginTop: 2,
  },
  list: {},
  listContent: {
    paddingBottom: 8,
  },
  item: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#f1f5f9",
  },
  info: { flexDirection: "row", alignItems: "center", gap: 10, flex: 1 },
  texts: { justifyContent: "center", flex: 1 },
  plate: { fontSize: 15, fontWeight: "600", color: "#0f172a" },
  subtitle: { fontSize: 12.5, color: "#94a3b8", marginTop: 1 },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  followBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#eff6ff",
    justifyContent: "center",
    alignItems: "center",
  },
  followBtnActive: {
    backgroundColor: ACCENT_COLOR,
  },
  markerImage: {
    width: 30,
    height: 30,
  },
});