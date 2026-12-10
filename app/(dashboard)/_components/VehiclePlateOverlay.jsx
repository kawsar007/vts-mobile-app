import {
  forwardRef,
  memo,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { Platform, StyleSheet, Text, View } from "react-native";

// Distance (dp) from the vehicle's coordinate up to the top of the car icon.
// Android markers are bottom-anchored, iOS markers are center-anchored.
// Increase to lift the plate, decrease to bring it closer to the car.
const ICON_TOP_OFFSET = Platform.select({ android: 34, default: 16 });
const SLOT_HEIGHT = 40;
const LABEL_WIDTH = 280; // wide slot so a long plate is never wrapped/truncated

const PlateLabel = memo(function PlateLabel({ plate, x, y }) {
  return (
    <View
      pointerEvents='none'
      style={[
        styles.slot,
        { left: x - LABEL_WIDTH / 2, top: y - ICON_TOP_OFFSET - SLOT_HEIGHT },
      ]}>
      <View style={styles.bubble}>
        <Text style={styles.text} allowFontScaling={false}>
          {String(plate)}
        </Text>
      </View>
      <View style={styles.caret} />
    </View>
  );
});

/**
 * Draws each vehicle's full number plate above its marker. It is rendered
 * as normal views over the map (not inside <Marker>), so Android's
 * fixed-size marker bitmap can't crop it. Call ref.refresh() on map moves.
 */
const VehiclePlateOverlay = forwardRef(function VehiclePlateOverlay(
  { mapRef, locations, ready, hidden },
  ref,
) {
  const [points, setPoints] = useState({});
  const mounted = useRef(true);
  const busy = useRef(false);
  const queued = useRef(false);
  const latest = useRef(locations);
  latest.current = locations;

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const refresh = useCallback(async () => {
    const map = mapRef.current;
    if (!map?.pointForCoordinate) return;
    if (busy.current) {
      queued.current = true; // coalesce bursts of region events
      return;
    }
    busy.current = true;
    try {
      const entries = await Promise.all(
        latest.current.map(async (l) => {
          try {
            const p = await map.pointForCoordinate({
              latitude: parseFloat(l.latitude),
              longitude: parseFloat(l.longitude),
            });
            return [String(l.vehicle), p];
          } catch {
            return null;
          }
        }),
      );
      if (mounted.current) {
        setPoints(Object.fromEntries(entries.filter(Boolean)));
      }
    } finally {
      busy.current = false;
      if (queued.current && mounted.current) {
        queued.current = false;
        refresh();
      }
    }
  }, [mapRef]);

  useImperativeHandle(ref, () => ({ refresh }), [refresh]);

  // Re-project when live locations change or the map becomes ready.
  useEffect(() => {
    if (ready && !hidden) refresh();
  }, [ready, hidden, locations, refresh]);

  if (hidden) return null;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents='none'>
      {locations.map((l) => {
        const p = points[String(l.vehicle)];
        if (!p) return null;
        return <PlateLabel key={l.vehicle} plate={l.vehicle} x={p.x} y={p.y} />;
      })}
    </View>
  );
});

export default VehiclePlateOverlay;

const styles = StyleSheet.create({
  slot: {
    position: "absolute",
    width: LABEL_WIDTH,
    height: SLOT_HEIGHT,
    justifyContent: "flex-end",
    alignItems: "center",
  },
  bubble: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 8,
    backgroundColor: "#fff",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(15,23,42,0.18)",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.18,
    shadowRadius: 3,
    elevation: 3,
  },
  text: {
    fontSize: 11.5,
    lineHeight: 15,
    fontWeight: "700",
    letterSpacing: 0.3,
    color: "#0f172a",
    includeFontPadding: false,
  },
  caret: {
    width: 0,
    height: 0,
    marginTop: -0.5,
    borderLeftWidth: 5,
    borderRightWidth: 5,
    borderTopWidth: 6,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
    borderTopColor: "#fff",
  },
});