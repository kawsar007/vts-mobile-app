// app/(dashboard)/_components/VehicleMarkerIcon.js
import React from "react";
import { Image, StyleSheet, View } from "react-native";

/**
 * Visual for a live vehicle marker on the map: the car icon, plus a small
 * "stopped" badge when the engine is off.
 *
 * Wrapped in React.memo so a locations poll tick that doesn't change this
 * particular vehicle's `running` state does not force react-native-maps to
 * tear down and re-create that marker's native view. This is a pure,
 * props-only component (no hooks, no access to map.js's state/refs), so
 * moving it to its own file changes nothing about that memoization or
 * about marker re-render behavior — React.memo compares props the same
 * way regardless of which module the component is defined in.
 *
 * @param {boolean} running - whether the vehicle's engine is currently on.
 */
const VehicleMarkerIcon = React.memo(function VehicleMarkerIcon({ running }) {
  return (
    <View style={styles.markerContainer}>
      <View style={styles.markerInner}>
        <Image
          source={
            running
              ? require("../../../assets/img/start-car.png")
              : require("../../../assets/img/stop-car.png")
          }
          style={styles.markerImage}
          resizeMode='contain'
          fadeDuration={0}
        />
      </View>
      {!running && (
        <View>
          <Image
            source={require("../../../assets/img/stop-car.png")}
            style={styles.stopBadgeImage}
            resizeMode='contain'
            fadeDuration={0}
          />
        </View>
      )}
    </View>
  );
});

export default VehicleMarkerIcon;

const styles = StyleSheet.create({
  markerContainer: { position: "relative" },
  markerInner: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
  markerImage: {
    width: 34,
    height: 34,
  },
  stopBadgeImage: {
    width: 10,
    height: 10,
  },
});