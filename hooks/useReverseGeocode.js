// hooks/useReverseGeocoding.js
//
// Mobile (React Native / Expo) reverse-geocoding hook. Named to match the
// web app's `useReverseGeocoding` hook for consistency across the two
// codebases, but the implementation is necessarily different:
//
// The web hook calls `window.google.maps.Geocoder()`, a browser-only
// object that is part of the Google Maps JavaScript API — it only exists
// because a <script> tag loads it into `window` in a browser. React
// Native has no `window` and runs no browser engine, so that object is
// never defined here; importing/running the web hook as-is in this app
// would throw immediately.
//
// This hook does the equivalent job using `expo-location`'s native
// reverse geocoding instead, which is the mobile-native counterpart. The
// cache shape and `{ address, loading, error }` return convention mirror
// the web hook's style on purpose, so both hooks are easy to reason about
// side by side — only the underlying platform API differs, because it
// has to.
import * as Location from "expo-location";
import { useEffect, useRef, useState } from "react";

// Module-level (outside the hook, so it survives re-renders and remounts
// of whatever screen uses it) cache for reverse-geocoding results. Keyed
// by coordinates rounded to ~11m precision so nearby re-reads of the same
// vehicle don't re-hit the geocoder, and so re-opening the same vehicle's
// modal is instant on the second look. Stores both the English and Bangla
// formatted strings together, since both are derived from the same single
// expo-location call — no extra network request is needed for Bangla.
const addressCache = new Map();
const addressCacheKey = (lat, lng) => `${lat.toFixed(4)},${lng.toFixed(4)}`;

// ---- Bangla place-name support ------------------------------------------
// expo-location's reverseGeocodeAsync wraps the OS's own geocoder
// (CLGeocoder on iOS, Geocoder on Android), which has no per-call language
// parameter — unlike the web app's Google Geocoder, which can be asked for
// `language: "bn"` directly. Forcing mobile to go through Google's
// Geocoding REST API instead (the only way to get an explicit `language`
// param there) would mean a new network call and a new API key
// requirement, which this change intentionally avoids.
//
// Instead, the same single expo-location result already being fetched is
// run through a local, offline translation layer: these are small, static,
// well-known lists (Bangladesh's divisions, major districts, and common
// Dhaka-metro area names), mirroring the same maps and জেলা/বিভাগ
// suffixing convention already used by the web app's useReverseGeocoding
// hook. No network calls, no new permissions — purely string mapping over
// data already on hand. Extend the maps as new gaps are found.
const BN_DIVISIONS = {
  Dhaka: "ঢাকা",
  Chattogram: "চট্টগ্রাম",
  Chittagong: "চট্টগ্রাম",
  Rajshahi: "রাজশাহী",
  Khulna: "খুলনা",
  Barishal: "বরিশাল",
  Barisal: "বরিশাল",
  Sylhet: "সিলেট",
  Rangpur: "রংপুর",
  Mymensingh: "ময়মনসিংহ",
};

const BN_DISTRICTS = {
  Dhaka: "ঢাকা",
  Gazipur: "গাজীপুর",
  Narayanganj: "নারায়ণগঞ্জ",
  Narsingdi: "নরসিংদী",
  Tangail: "টাঙ্গাইল",
  Manikganj: "মানিকগঞ্জ",
  Munshiganj: "মুন্সিগঞ্জ",
  Faridpur: "ফরিদপুর",
  Gopalganj: "গোপালগঞ্জ",
  Madaripur: "মাদারীপুর",
  Shariatpur: "শরীয়তপুর",
  Rajbari: "রাজবাড়ী",
  Kishoreganj: "কিশোরগঞ্জ",
  Chattogram: "চট্টগ্রাম",
  Chittagong: "চট্টগ্রাম",
  "Cox's Bazar": "কক্সবাজার",
  Cumilla: "কুমিল্লা",
  Comilla: "কুমিল্লা",
  Noakhali: "নোয়াখালী",
  Feni: "ফেনী",
  Rajshahi: "রাজশাহী",
  Bogura: "বগুড়া",
  Pabna: "পাবনা",
  Sirajganj: "সিরাজগঞ্জ",
  Khulna: "খুলনা",
  Jashore: "যশোর",
  Jessore: "যশোর",
  Kushtia: "কুষ্টিয়া",
  Barishal: "বরিশাল",
  Barisal: "বরিশাল",
  Sylhet: "সিলেট",
  Moulvibazar: "মৌলভীবাজার",
  Habiganj: "হবিগঞ্জ",
  Rangpur: "রংপুর",
  Dinajpur: "দিনাজপুর",
  Mymensingh: "ময়মনসিংহ",
};

// Common Dhaka-metro sublocality / thana / neighborhood names. Not
// exhaustive — anything missing just falls back to the original value.
const BN_AREAS = {
  Gulshan: "গুলশান",
  Banani: "বনানী",
  Badda: "বাড্ডা",
  Dhanmondi: "ধানমন্ডি",
  Mirpur: "মিরপুর",
  Uttara: "উত্তরা",
  Mohammadpur: "মোহাম্মদপুর",
  Motijheel: "মতিঝিল",
  Tejgaon: "তেজগাঁও",
  Ramna: "রমনা",
  Lalbagh: "লালবাগ",
  Khilgaon: "খিলগাঁও",
  Rampura: "রামপুরা",
  Bashundhara: "বসুন্ধরা",
  Jatrabari: "যাত্রাবাড়ী",
  Demra: "ডেমরা",
  Kafrul: "কাফরুল",
  Pallabi: "পল্লবী",
  "Shah Ali": "শাহ আলী",
  Cantonment: "সেনানিবাস",
  Adabor: "আদাবর",
  Hazaribagh: "হাজারীবাগ",
  Kamrangirchar: "কামরাঙ্গীরচর",
  Sutrapur: "সূত্রাপুর",
  Kotwali: "কোতোয়ালী",
  Chawkbazar: "চকবাজার",
  Wari: "ওয়ারী",
  Shyampur: "শ্যামপুর",
  Kadamtali: "কদমতলী",
  Gendaria: "গেন্ডারিয়া",
  Shahbagh: "শাহবাগ",
  Savar: "সাভার",
  Turag: "তুরাগ",
};

const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
const toBnDigits = (value) =>
  String(value).replace(/[0-9]/g, (d) => BN_DIGITS[d]);

const hasBengaliScript = (value) => /[ঀ-৿]/.test(value);

// expo-location's result gives the division/district name directly in
// `region`/`subregion` (no " District"/" Division" suffix the way Google's
// address_components sometimes do) — so these attach the জেলা/বিভাগ suffix
// themselves rather than stripping one first.
const translateDivision = (value) => {
  if (!value) return value;
  if (hasBengaliScript(value)) return toBnDigits(value);
  const name = BN_DIVISIONS[value];
  return name ? `${name} বিভাগ` : value;
};

const translateDistrict = (value) => {
  if (!value) return value;
  if (hasBengaliScript(value)) return toBnDigits(value);
  const name = BN_DISTRICTS[value];
  return name ? `${name} জেলা` : value;
};

const translateArea = (value) => {
  if (!value) return value;
  if (hasBengaliScript(value)) return toBnDigits(value);
  return BN_AREAS[value] || BN_DISTRICTS[value] || BN_DIVISIONS[value] || value;
};

const translateCountry = (value) => {
  if (!value) return value;
  if (hasBengaliScript(value)) return value;
  return value === "Bangladesh" ? "বাংলাদেশ" : value;
};

const formatAddress = (result) => {
  if (!result) return null;
  const { name, street, district, city, subregion, region, country } =
    result;
  // Build a short, readable address from whichever parts the platform
  // geocoder actually returned (coverage varies by area/country).
  const parts = [
    street || name,
    district,
    city || subregion,
    region,
    country,
  ].filter(Boolean);
  // De-dupe consecutive identical parts (e.g. city === subregion)
  const deduped = parts.filter((p, i) => p !== parts[i - 1]);
  return deduped.length ? deduped.join(", ") : null;
};

// Same shape/ordering as formatAddress, with each part translated to
// Bangla. Keeps city and subregion as separate parts (rather than
// collapsing them like formatAddress does) so a district name isn't lost
// when a city is also present — matching the richer example address
// format (area, area, city, district জেলা, division বিভাগ, postal code,
// country).
const formatAddressBn = (result) => {
  if (!result) return null;
  const { name, street, district, city, subregion, region, country, postalCode } =
    result;
  const parts = [
    translateArea(street || name),
    translateArea(district),
    translateArea(city),
    translateDistrict(subregion),
    translateDivision(region),
    postalCode ? toBnDigits(postalCode) : null,
    translateCountry(country),
  ].filter(Boolean);
  const deduped = parts.filter((p, i) => p !== parts[i - 1]);
  return deduped.length ? deduped.join(", ") : null;
};

/**
 * Reverse-geocodes a coordinate pair into a short, readable address using
 * expo-location's native geocoder. Returns both an English address
 * (unchanged behavior) and a Bangla-formatted version of the same address,
 * derived locally from the same single geocode call — no extra API calls.
 *
 * @param {number|string|undefined|null} latitude
 * @param {number|string|undefined|null} longitude
 * @returns {{
 *   address: string|null, addressBn: string|null,
 *   loading: boolean, error: boolean
 * }}
 */
export const useReverseGeocoding = (latitude, longitude) => {
  const [state, setState] = useState({
    address: null,
    addressBn: null,
    loading: false,
    error: false,
  });
  const locationPermissionRef = useRef(null); // caches the permission check across opens

  useEffect(() => {
    if (
      latitude === undefined ||
      latitude === null ||
      longitude === undefined ||
      longitude === null
    ) {
      setState({ address: null, addressBn: null, loading: false, error: false });
      return;
    }

    const lat = parseFloat(latitude);
    const lng = parseFloat(longitude);
    if (isNaN(lat) || isNaN(lng) || (lat === 0 && lng === 0)) {
      setState({ address: null, addressBn: null, loading: false, error: false });
      return;
    }

    const key = addressCacheKey(lat, lng);
    const cached = addressCache.get(key);
    if (cached) {
      setState({
        address: cached.address,
        addressBn: cached.addressBn,
        loading: false,
        error: false,
      });
      return;
    }

    let cancelled = false;
    setState({ address: null, addressBn: null, loading: true, error: false });

    (async () => {
      try {
        if (locationPermissionRef.current === null) {
          const { status } =
            await Location.requestForegroundPermissionsAsync();
          locationPermissionRef.current = status === "granted";
        }
        if (!locationPermissionRef.current) {
          if (!cancelled)
            setState({
              address: null,
              addressBn: null,
              loading: false,
              error: true,
            });
          return;
        }

        const results = await Location.reverseGeocodeAsync({
          latitude: lat,
          longitude: lng,
        });
        const result = results?.[0];
        const formatted = formatAddress(result);
        const formattedBn = formatAddressBn(result);

        if (formatted || formattedBn) {
          addressCache.set(key, { address: formatted, addressBn: formattedBn });
        }
        if (!cancelled)
          setState({
            address: formatted,
            addressBn: formattedBn,
            loading: false,
            error: !formatted && !formattedBn,
          });
      } catch {
        if (!cancelled)
          setState({
            address: null,
            addressBn: null,
            loading: false,
            error: true,
          });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [latitude, longitude]);

  return state;
};
