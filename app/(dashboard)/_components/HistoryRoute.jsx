// app/(dashboard)/_components/HistoryRoute.jsx
import { MaterialCommunityIcons } from "@expo/vector-icons";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Marker, Polyline } from "react-native-maps";
import { calculateBearing } from "../../../helper/calculateBearing";

// How long a custom-view marker keeps re-snapshotting after it mounts.
const MARKER_SETTLE_MS = 500;

// True only for a short window after mount. Each marker settles once, so
// zoom/pan never switches view tracking back on for existing markers.
const useInitialViewTracking = () => {
  const [tracking, setTracking] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setTracking(false), MARKER_SETTLE_MS);
    return () => clearTimeout(t);
  }, []);
  return tracking;
};

// Visual equivalent of the web app's FORWARD_CLOSED_ARROW. The view is
// identical for every arrow; direction is applied with the native
// `rotation` prop, so a bearing change needs no new bitmap.
const ArrowMarker = React.memo(function ArrowMarker() {
  return (
    <View style={styles.proArrow}>
      <MaterialCommunityIcons name='navigation' size={14} color='#3b82f6' />
    </View>
  );
});

const ArrowSlot = React.memo(function ArrowSlot({ lat, lng, bearing }) {
  const tracksViewChanges = useInitialViewTracking();
  return (
    <Marker
      coordinate={{ latitude: lat, longitude: lng }}
      anchor={{ x: 0.5, y: 0.5 }}
      flat={true}
      rotation={bearing}
      zIndex={15}
      tracksViewChanges={tracksViewChanges}>
      <ArrowMarker />
    </Marker>
  );
});

const RoutePolylines = React.memo(function RoutePolylines({ chunks }) {
  return (
    <>
      {chunks.map((chunk, chunkIndex) => (
        <Polyline
          key={`polyline-chunk-${chunkIndex}`}
          coordinates={chunk}
          strokeColor='#3b82f6'
          strokeWidth={3}
          zIndex={10}
        />
      ))}
    </>
  );
});

// Keys are slot numbers, not point indices: on zoom/pan the existing native
// markers are moved instead of being destroyed and recreated.
const DirectionArrows = React.memo(function DirectionArrows({ points }) {
  return (
    <>
      {points.map((point, slot) => (
        <ArrowSlot
          key={`arrow-slot-${slot}`}
          lat={point.lat}
          lng={point.lng}
          bearing={point.bearing}
        />
      ))}
    </>
  );
});

const HistoryFlag = React.memo(function HistoryFlag({
  coordinate,
  icon,
  color,
  onPress,
}) {
  const tracksViewChanges = useInitialViewTracking();
  return (
    <Marker
      coordinate={coordinate}
      anchor={{ x: 0.5, y: 1 }}
      zIndex={30}
      tracksViewChanges={tracksViewChanges}
      onPress={onPress}>
      <View style={styles.flagContainer}>
        <MaterialCommunityIcons name={icon} size={40} color={color} />
      </View>
    </Marker>
  );
});

const POLYLINE_CHUNK_SIZE = 1000; // Max points per Polyline to prevent crashes

const SIMPLIFY_POINT_THRESHOLD = 300;
const SIMPLIFY_EPSILON_DEGREES = 0.00008; // ~8m tolerance at these latitudes
const RDP_PREFILTER_CAP = 3000; // bounds RDP's own O(n²) worst case
const MAX_RENDERED_ROUTE_POINTS = 1500; // hard ceiling on the drawn polyline

// Hard ceiling on simultaneously-rendered direction-arrow markers.
const MAX_VISIBLE_ARROWS = 100;

const isPointInRegion = (point, region) => {
  if (!region) return false;
  const { latitude, longitude, latitudeDelta, longitudeDelta } = region;
  const latMin = latitude - latitudeDelta / 2;
  const latMax = latitude + latitudeDelta / 2;
  const lngMin = longitude - longitudeDelta / 2;
  const lngMax = longitude + longitudeDelta / 2;
  return (
    point.lat >= latMin &&
    point.lat <= latMax &&
    point.lng >= lngMin &&
    point.lng <= lngMax
  );
};

const decimateTo = (points, maxCount) => {
  if (points.length <= maxCount) return points;
  const step = points.length / maxCount;
  const result = [];
  for (let i = 0; i < maxCount; i++) {
    result.push(points[Math.floor(i * step)]);
  }
  const last = points[points.length - 1];
  if (result[result.length - 1] !== last) result.push(last);
  return result;
};

const perpendicularDistance = (p, a, b) => {
  const dx = b.latitude - a.latitude;
  const dy = b.longitude - a.longitude;
  if (dx === 0 && dy === 0) {
    return Math.hypot(p.latitude - a.latitude, p.longitude - a.longitude);
  }
  const t =
    ((p.latitude - a.latitude) * dx + (p.longitude - a.longitude) * dy) /
    (dx * dx + dy * dy);
  const clampedT = Math.max(0, Math.min(1, t));
  const projLat = a.latitude + clampedT * dx;
  const projLng = a.longitude + clampedT * dy;
  return Math.hypot(p.latitude - projLat, p.longitude - projLng);
};

const simplifyPath = (points, epsilon) => {
  if (points.length < 3) return points;

  const keep = new Array(points.length).fill(false);
  keep[0] = true;
  keep[points.length - 1] = true;

  const stack = [[0, points.length - 1]];

  while (stack.length) {
    const [start, end] = stack.pop();
    let maxDist = 0;
    let maxIndex = -1;

    for (let i = start + 1; i < end; i++) {
      const dist = perpendicularDistance(points[i], points[start], points[end]);
      if (dist > maxDist) {
        maxDist = dist;
        maxIndex = i;
      }
    }

    if (maxIndex !== -1 && maxDist > epsilon) {
      keep[maxIndex] = true;
      stack.push([start, maxIndex]);
      stack.push([maxIndex, end]);
    }
  }

  return points.filter((_, i) => keep[i]);
};

const getBoundingCorners = (points) => {
  if (!points.length) return [];
  let minLat = points[0].latitude;
  let maxLat = points[0].latitude;
  let minLng = points[0].longitude;
  let maxLng = points[0].longitude;

  for (let i = 1; i < points.length; i++) {
    const { latitude, longitude } = points[i];
    if (latitude < minLat) minLat = latitude;
    if (latitude > maxLat) maxLat = latitude;
    if (longitude < minLng) minLng = longitude;
    if (longitude > maxLng) maxLng = longitude;
  }

  return [
    { latitude: minLat, longitude: minLng },
    { latitude: maxLat, longitude: maxLng },
  ];
};

const HistoryRoute = ({
  history,
  mapRef,
  isHistoryActive,
  currentRegion,
  onPointPress,
  vehicleLabel,
}) => {
  const hasFittedRef = useRef(false);
  const [markersReady, setMarkersReady] = useState(false);

  // Cheap content signature. Includes the end coordinates so two different
  // trips with equal length and timestamps are not treated as the same.
  const historySignature = useMemo(() => {
    if (!isHistoryActive || !Array.isArray(history) || history.length === 0) {
      return "empty";
    }
    const first = history[0];
    const last = history[history.length - 1];
    return [
      history.length,
      first?.time,
      first?.latitude,
      first?.longitude,
      last?.time,
      last?.latitude,
      last?.longitude,
    ].join(":");
  }, [history, isHistoryActive]);

  const validPoints = useMemo(() => {
    if (!isHistoryActive || !Array.isArray(history) || history.length === 0) {
      return [];
    }

    return history
      .map((p, i) => ({
        ...p,
        index: i,
        lat: parseFloat(p.latitude),
        lng: parseFloat(p.longitude),
      }))
      .filter(
        (p) => !isNaN(p.lat) && !isNaN(p.lng) && !(p.lat === 0 && p.lng === 0),
      );
    // Intentionally keyed on the signature, not `history` itself.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [historySignature]);

  const coords = useMemo(() => {
    return validPoints.map((p) => ({
      latitude: p.lat,
      longitude: p.lng,
    }));
  }, [validPoints]);

  const boundingCorners = useMemo(() => getBoundingCorners(coords), [coords]);

  const renderCoords = useMemo(() => {
    if (coords.length <= SIMPLIFY_POINT_THRESHOLD) return coords;
    const prefiltered = decimateTo(coords, RDP_PREFILTER_CAP);
    const simplified = simplifyPath(prefiltered, SIMPLIFY_EPSILON_DEGREES);
    return decimateTo(simplified, MAX_RENDERED_ROUTE_POINTS);
  }, [coords]);

  // Neighbouring chunks share one point so the line has no gap between them.
  const polylineChunks = useMemo(() => {
    const chunks = [];
    for (let i = 0; i < renderCoords.length - 1; i += POLYLINE_CHUNK_SIZE - 1) {
      chunks.push(renderCoords.slice(i, i + POLYLINE_CHUNK_SIZE));
    }
    return chunks;
  }, [renderCoords]);

  const pointsWithBearings = useMemo(() => {
    return validPoints.map((point, i) => {
      const next = validPoints[i + 1];
      const prev = validPoints[i - 1];

      let bearing = 0;
      if (next) {
        bearing = calculateBearing(point.lat, point.lng, next.lat, next.lng);
      } else if (prev) {
        bearing = calculateBearing(prev.lat, prev.lng, point.lat, point.lng);
      }

      return { ...point, bearing };
    });
  }, [validPoints]);

  // Viewport-based sampling, capped at MAX_VISIBLE_ARROWS.
  const visibleArrows = useMemo(() => {
    if (!markersReady || !currentRegion) return [];

    const inRegion = pointsWithBearings.filter((p) =>
      isPointInRegion(p, currentRegion),
    );
    const step = Math.max(1, Math.ceil(inRegion.length / MAX_VISIBLE_ARROWS));

    return inRegion.filter((_, i) => i % step === 0);
  }, [markersReady, currentRegion, pointsWithBearings]);

  useEffect(() => {
    if (!isHistoryActive || !mapRef.current || coords.length < 2) {
      hasFittedRef.current = false;
      setMarkersReady(false);
      return;
    }

    if (!hasFittedRef.current) {
      hasFittedRef.current = true;

      const timer = setTimeout(() => {
        mapRef.current?.fitToCoordinates(boundingCorners, {
          edgePadding: { top: 120, right: 120, bottom: 120, left: 120 },
          animated: true,
        });

        setTimeout(() => setMarkersReady(true), 500);
      }, 400);

      return () => clearTimeout(timer);
    } else {
      setMarkersReady(true);
    }
  }, [coords.length, boundingCorners, isHistoryActive, mapRef]);

  if (!isHistoryActive || validPoints.length < 2) {
    return null;
  }

  const buildPointPayload = (point, label) => ({
    ...point,
    label,
    vehicleLabel: vehicleLabel ?? null,
    status: Number(point.engine) === 1 ? "Running" : "Stopped",
  });

  return (
    <>
      <RoutePolylines chunks={polylineChunks} />

      <DirectionArrows points={visibleArrows} />

      {markersReady && (
        <HistoryFlag
          coordinate={coords[0]}
          icon='flag'
          color='#22c55e'
          onPress={() =>
            onPointPress?.(buildPointPayload(validPoints[0], "Start Point"))
          }
        />
      )}

      {markersReady && (
        <HistoryFlag
          coordinate={coords[coords.length - 1]}
          icon='flag-checkered'
          color='#ef4444'
          onPress={() =>
            onPointPress?.(
              buildPointPayload(
                validPoints[validPoints.length - 1],
                "End Point",
              ),
            )
          }
        />
      )}
    </>
  );
};

const styles = StyleSheet.create({
  proArrow: {
    width: 22,
    height: 22,
    borderRadius: 11,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 6,
  },
  flagContainer: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 6,
  },
});

export default React.memo(HistoryRoute);