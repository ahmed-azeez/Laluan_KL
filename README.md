# Laluan KL

Interactive map of the Klang Valley (Kuala Lumpur) rail network: LRT, MRT, KTM Komuter, ERL, Monorail and BRT, drawn in the style and colours of the Klang Valley Integrated Transit Map (June 2026).

**Website:** https://ahmed-azeez.github.io/Laluan_KL/ · **Android APK:** [latest release](../../releases/latest)

## Features
- Station search with autocomplete (also finds landmarks such as Pavilion, KLCC, klia2, Central Market)
- Route planner: fastest, fewest stops or fewest changes, with the route highlighted on the map, line colours, direction of travel, interchanges and walkway links
- Station panel: lines served, neighbouring stations, linked stations, "From here" / "To here"
- Line highlighting, pan / pinch / wheel zoom, phone-friendly bottom sheet
- Works offline (service worker on the website; bundled in the APK)

Journey times are estimates (average minutes per stop + 5 min per change), not timetable data. Unofficial; not affiliated with any operator.

## Repository layout
| Path | What |
|---|---|
| `web/` | The built static site (single `index.html` with map, data and code inline). Deployed to GitHub Pages. |
| `android/` | Capacitor Android project that wraps `web/`. |
| `tools/src/` | Editable sources: `template.html`, `style.css`, `app.js`, PWA files. |
| `tools/build_web.py` | Rebuilds `web/` from `tools/src` and `tools/pipeline` data. |
| `tools/pipeline/` | Scripts that extract the map and network from the source PDF (PyMuPDF + scikit-image): `ex.py` → `sk.py` → `ord.py` → `names.py` → `build.py` → `gen_svg.py` / `gen_data.py`; `android_icons.py` makes launcher icons. |

## Build
```bash
python3 tools/build_web.py          # rebuild web/
npm ci && npx cap sync android      # Node 24+
cd android && ./gradlew assembleRelease
```
Pushing to `main` runs two workflows: **Deploy website** (GitHub Pages) and **Build Android APK** (attaches the APK to a new GitHub Release).

### Stable APK signing (optional)
Without signing secrets the APK is signed with a temporary debug key: it installs, but each new build must replace the old one by uninstalling first. To sign every build with the same key, add these repository secrets: `ANDROID_KEYSTORE_BASE64` (base64 of the `.jks` file), `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`.

## Navigation and location

- Bottom navigation (right to left): Route, Stations, Map (home), Lines, Settings. The Android back button returns to Map, then exits.
- GPS: Capacitor Geolocation on Android (fine/coarse location permissions), browser geolocation on the web. Your position is projected onto the schematic map from real station coordinates (`tools/pipeline/geo.json`, OpenStreetMap-derived data from the MIT-licensed Metro Memory project; BRT from Prasarana GTFS). Location never leaves the device.
