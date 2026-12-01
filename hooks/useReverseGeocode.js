import { useEffect, useState } from "react";

// Module-level cache shared by every component using this hook:
// the same coordinates are only geocoded once per language.
const addressCache = new Map();

// Google address component types, smallest area first
const ADDRESS_PARTS = [
  "route",
  "neighborhood",
  "sublocality_level_2",
  "sublocality_level_1",
  "sublocality",
  "administrative_area_level_3",
  "locality",
  "administrative_area_level_2",
  "administrative_area_level_1",
  "postal_code",
  "country",
];

const PLUS_CODE_PREFIX = /^[A-Z0-9]{4,8}\+[A-Z0-9]*,?\s*/;

// ---- Bangla place-name fallback ---------------------------------------
// Google's `language: "bn"` geocoding translates most components, but for
// some component types (sublocality/neighborhood names, and the
// "<Name> District" / "<Name> Division" labels) its own localized data is
// incomplete and it silently falls back to English. These are small,
// static, well-known lists (Bangladesh's divisions, major districts, and
// common Dhaka-metro area names) used only to fill in what Google left in
// English — never to override what Google already localized. Purely
// local: no extra network calls. Extend the maps as new gaps are found.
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
// exhaustive — anything missing just falls back to Google's own value.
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

// Patches a single address component's value for Bangla display. Leaves
// anything Google already localized (or anything we don't recognize)
// untouched aside from digit transliteration.
const toBanglaComponent = (value, types) => {
  if (!value) return value;
  const withBnDigits = toBnDigits(value);

  if (types.includes("postal_code")) return withBnDigits;
  if (hasBengaliScript(value)) return withBnDigits;
  if (value === "Bangladesh") return "বাংলাদেশ";

  const districtMatch = value.match(/^(.+?)\s+District$/i);
  if (districtMatch && BN_DISTRICTS[districtMatch[1]]) {
    return `${BN_DISTRICTS[districtMatch[1]]} জেলা`;
  }
  const divisionMatch = value.match(/^(.+?)\s+Division$/i);
  if (divisionMatch && BN_DIVISIONS[divisionMatch[1]]) {
    return `${BN_DIVISIONS[divisionMatch[1]]} বিভাগ`;
  }

  return (
    BN_AREAS[value] || BN_DISTRICTS[value] || BN_DIVISIONS[value] || withBnDigits
  );
};

// Combine components from ALL results (most specific result first wins),
// skipping any that are missing, e.g. "Road 25, Rupnagar, Dhaka, ..., Bangladesh"
// `language` only changes behavior for "bn" (fills Google's translation
// gaps); the default "en" path is exactly as before.
const buildDetailedAddress = (results, language = "en") => {
  const found = {};
  results.forEach((result) => {
    (result.address_components || []).forEach((component) => {
      component.types.forEach((type) => {
        if (!found[type]) {
          found[type] =
            language === "bn"
              ? toBanglaComponent(component.long_name, component.types)
              : component.long_name;
        }
      });
    });
  });

  const parts = [];
  ADDRESS_PARTS.forEach((type) => {
    const value = found[type];
    if (value && !parts.includes(value)) parts.push(value);
  });
  return parts.join(", ");
};

// Runs one geocode request in the given language and resolves to a detailed address string.
const geocodeIn = (lat, lng, language) =>
  new Promise((resolve, reject) => {
    new window.google.maps.Geocoder().geocode(
      { location: { lat, lng }, language },
      (results, geocodeStatus) => {
        if (geocodeStatus === "OK" && results?.[0]) {
          const detailed =
            buildDetailedAddress(results, language) ||
            (() => {
              const fallback = (results[0].formatted_address || "").replace(
                PLUS_CODE_PREFIX,
                "",
              );
              return language === "bn" ? toBnDigits(fallback) : fallback;
            })();
          resolve(detailed);
        } else {
          reject(geocodeStatus);
        }
      },
    );
  });

/**
 * Reverse geocodes a coordinate pair with the Google Maps Geocoder.
 * Returns both the English address (unchanged behavior) and a Bangla
 * translation of the same address, fetched in parallel.
 *
 * @param {number|string} latitude
 * @param {number|string} longitude
 * @param {number} precision decimals used for the cache key (default 6, same as before).
 *                           Use 5 (~1 m) for live-moving vehicles to get more cache hits.
 * @returns {{
 *   address: string|null, status: "loading"|"success"|"error",
 *   addressBn: string|null, statusBn: "loading"|"success"|"error"
 * }}
 */
export const useReverseGeocode = (latitude, longitude, precision = 6) => {
  const [address, setAddress] = useState(null);
  const [status, setStatus] = useState("loading"); // loading | success | error
  const [addressBn, setAddressBn] = useState(null);
  const [statusBn, setStatusBn] = useState("loading");

  useEffect(() => {
    const lat = parseFloat(latitude);
    const lng = parseFloat(longitude);

    if (isNaN(lat) || isNaN(lng)) {
      setAddress(null);
      setStatus("error");
      setAddressBn(null);
      setStatusBn("error");
      return;
    }

    const baseKey = `${lat.toFixed(precision)},${lng.toFixed(precision)}`;
    const keyEn = `${baseKey}:en`;
    const keyBn = `${baseKey}:bn`;

    if (!window.google?.maps?.Geocoder) {
      setAddress(null);
      setStatus("error");
      setAddressBn(null);
      setStatusBn("error");
      return;
    }

    let cancelled = false;

    // --- English (unchanged behavior) ---
    if (addressCache.has(keyEn)) {
      setAddress(addressCache.get(keyEn));
      setStatus("success");
    } else {
      setAddress(null);
      setStatus("loading");
      geocodeIn(lat, lng, "en")
        .then((detailed) => {
          if (cancelled) return;
          addressCache.set(keyEn, detailed);
          setAddress(detailed);
          setStatus("success");
        })
        .catch((geocodeStatus) => {
          if (cancelled) return;
          console.warn("Reverse geocoding (en) failed:", geocodeStatus);
          setStatus("error");
        });
    }

    // --- Bangla ---
    if (addressCache.has(keyBn)) {
      setAddressBn(addressCache.get(keyBn));
      setStatusBn("success");
    } else {
      setAddressBn(null);
      setStatusBn("loading");
      geocodeIn(lat, lng, "bn")
        .then((detailed) => {
          if (cancelled) return;
          addressCache.set(keyBn, detailed);
          setAddressBn(detailed);
          setStatusBn("success");
        })
        .catch((geocodeStatus) => {
          if (cancelled) return;
          console.warn("Reverse geocoding (bn) failed:", geocodeStatus);
          setStatusBn("error");
        });
    }

    return () => {
      cancelled = true;
    };
  }, [latitude, longitude, precision]);

  return { address, status, addressBn, statusBn };
};

export default useReverseGeocode;