// app/(dashboard)/_components/HistoryRoute.jsx
import { MaterialCommunityIcons } from "@expo/vector-icons";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Marker, Polyline } from "react-native-maps";
import { calculateBearing } from "../../../helper/calculateBearing";



// Custom Arrow Component — visual equivalent of the web app's
// `window.google.maps.SymbolPath.FORWARD_CLOSED_ARROW` icon (blue fill,
// white stroke). That Google Maps JS API symbol only exists in a browser
// context, so react-native-maps — which renders through the native
// iOS/Android map SDKs, not that JS API — has no direct equivalent.
const ArrowMarker = React.memo(function ArrowMarker({ bearing }) {
  return (
    <View style={{ transform: [{ rotate: `${bearing}deg` }] }}>
      <View style={styles.proArrow}>
        <MaterialCommunityIcons name='navigation' size={14} color='#3b82f6' />
      </View>
    </View>
  );
});

// Isolated, memoized so it only re-renders when `chunks` itself changes —
// which, since `chunks` is derived purely from `history` (not from zoom
// or pan), means this never re-renders during a zoom/pan gesture at all.
// That's the fix for "polylines possibly re-pushed to native on every
// unrelated re-render": there's no longer an unrelated re-render that can
// reach this component.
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

// Isolated, memoized group for the direction arrows. Re-renders only when
// `points` (the already density-capped visible set) or `tracksViewChanges`
// actually change — not on every HistoryRoute re-render for unrelated
// reasons.
const DirectionArrows = React.memo(function DirectionArrows({
  points,
  tracksViewChanges,
}) {
  return (
    <>
      {points.map((point) => (
        <Marker
          key={`point-${point.index}`}
          coordinate={{ latitude: point.lat, longitude: point.lng }}
          anchor={{ x: 0.5, y: 0.5 }}
          flat={true}
          zIndex={15}
          tracksViewChanges={tracksViewChanges}>
          <ArrowMarker bearing={point.bearing} />
        </Marker>
      ))}
    </>
  );
});

const POLYLINE_CHUNK_SIZE = 1000; // Max points per Polyline to prevent crashes

const SIMPLIFY_POINT_THRESHOLD = 300;
const SIMPLIFY_EPSILON_DEGREES = 0.00008; // ~8m tolerance at these latitudes
const RDP_PREFILTER_CAP = 3000; // bounds RDP's own O(n²) worst case
const MAX_RENDERED_ROUTE_POINTS = 1500; // hard ceiling on the drawn polyline

// Hard ceiling on simultaneously-rendered direction-arrow markers. Sizing
// the sampling step from how many points are ACTUALLY in the current
// viewport (rather than from zoom level alone) keeps the rendered count
// bounded no matter how densely packed that part of the route is (e.g. a
// vehicle idling in one spot for a long stretch of the history).
const MAX_VISIBLE_ARROWS = 200;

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

  // Cheap content signature (length + first/last timestamp). Used instead
  // of the raw `history` reference to decide whether the heavy pipeline
  // below needs to rerun. If an upstream hook ever hands back a new array
  // reference for what is logically the same data (e.g. a background
  // refresh), this prevents re-parsing, re-validating, and re-running RDP
  // simplification on 4,000+ points for no reason — work that otherwise
  // could land in the same frame as an active zoom gesture.
  const historySignature = useMemo(() => {
    if (!isHistoryActive || !Array.isArray(history) || history.length === 0) {
      return "empty";
    }
    const first = history[0];
    const last = history[history.length - 1];
    return `${history.length}:${first?.time ?? ""}:${last?.time ?? ""}`;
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
    // Intentionally keyed on the signature, not `history` itself — see
    // comment above. `history`/`isHistoryActive` are read inside the
    // factory for their current value, which is correct: the factory only
    // re-runs when the signature says the data actually changed.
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

  const polylineChunks = useMemo(() => {
    const chunks = [];
    for (let i = 0; i < renderCoords.length; i += POLYLINE_CHUNK_SIZE) {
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

  // Density-adaptive arrow sampling, capped at MAX_VISIBLE_ARROWS
  // regardless of zoom level or point density in the viewport.
  const visibleArrows = useMemo(() => {
    if (!markersReady || !currentRegion) return [];

    const inRegionIndices = [];
    for (let i = 0; i < pointsWithBearings.length; i++) {
      if (isPointInRegion(pointsWithBearings[i], currentRegion)) {
        inRegionIndices.push(i);
      }
    }

    if (inRegionIndices.length === 0) return [];

    const step = Math.max(
      1,
      Math.ceil(inRegionIndices.length / MAX_VISIBLE_ARROWS),
    );

    const visible = [];
    for (let i = 0; i < inRegionIndices.length; i += step) {
      visible.push(pointsWithBearings[inRegionIndices[i]]);
    }
    return visible;
  }, [markersReady, currentRegion, pointsWithBearings]);

  const [viewsStable, setViewsStable] = useState(false);
  useEffect(() => {
    setViewsStable(false);
    const t = setTimeout(() => setViewsStable(true), 300);
    return () => clearTimeout(t);
  }, [visibleArrows, markersReady]);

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

      <DirectionArrows points={visibleArrows} tracksViewChanges={!viewsStable} />

      {markersReady && validPoints[0] && (
        <Marker
          coordinate={coords[0]}
          anchor={{ x: 0.5, y: 1 }}
          zIndex={30}
          tracksViewChanges={!viewsStable}
          onPress={() =>
            onPointPress?.(buildPointPayload(validPoints[0], "Start Point"))
          }>
          <View style={styles.flagContainer}>
            <MaterialCommunityIcons name='flag' size={40} color='#22c55e' />
          </View>
        </Marker>
      )}

      {markersReady && validPoints.length > 1 && (
        <Marker
          coordinate={coords[coords.length - 1]}
          anchor={{ x: 0.5, y: 1 }}
          zIndex={30}
          tracksViewChanges={!viewsStable}
          onPress={() =>
            onPointPress?.(
              buildPointPayload(
                validPoints[validPoints.length - 1],
                "End Point",
              ),
            )
          }>
          <View style={styles.flagContainer}>
            <MaterialCommunityIcons
              name='flag-checkered'
              size={40}
              color='#ef4444'
            />
          </View>
        </Marker>
      )}
    </>
  );
};

const styles = StyleSheet.create({
  proArrow: {
    width: 22,
    height: 22,
    borderRadius: 11,
    // backgroundColor: "#2563EB",
    // borderWidth: 1.5,
    // borderColor: "#FFFFFF",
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