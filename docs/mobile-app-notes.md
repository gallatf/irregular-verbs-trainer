# Plan: Mobile Application — Architecture & Lifecycle

## Context

The web app is a complete, polished irregular-verbs trainer with SM-2 spaced repetition, two practice modes (flashcard + typing), Supabase sync, and a progress report. This plan covers what it would mean to ship a native mobile app that a learner can install from the App Store or Google Play — with the same backend, the same verb data, and as much shared logic as possible.

---

## Option Comparison

| Approach | Effort | iOS/Android quality | Code reuse | Deploy path |
|---|---|---|---|---|
| **PWA** (enhance existing web app) | Low (1–2 days) | Fair on Android, poor on iOS | 100% | Browser install |
| **Capacitor** (wrap web app in native shell) | Medium (1–2 weeks) | Good | ~90% | App Store + Play Store |
| **Expo / React Native** (recommended) | High (4–8 weeks) | Excellent | ~40% (logic only) | App Store + Play Store |
| Flutter | Very high (8–12 weeks) | Excellent | ~0% (Dart rewrite) | App Store + Play Store |

### Recommendation: Expo (React Native)

Expo is the right balance of quality and developer experience:
- The app's **pure logic** (`logic.js` — SM-2, filtering, scoring, weighting) is DOM-free and imports directly into React Native without any changes.
- Expo Go lets you test on a real phone during development without a Mac or Xcode.
- EAS (Expo Application Services) handles building and submitting to both stores from a single command.
- OTA (over-the-air) JS updates mean bug fixes ship without going through app store review.
- React Native gives true native `TextInput`, keyboard handling, haptics, and dark mode — all important for a typing-mode flashcard app.

### PWA as a quick interim step

Before the full native app, the web app can be made installable today with small additions (≈ 1 day work):
- `manifest.json` (name, icons, theme colour, `display: standalone`)
- A service worker for offline caching of the verb JSON and app shell
- `<link rel="manifest">` in the HTML head

This gives Android users a good install experience now. iOS is limited (no push notifications, WebKit-only) but acceptable for this app.

---

## Recommended Architecture: Expo Monorepo

### Repository layout

```
irregular-verbs-trainer/           ← existing git repo
├── app/                           ← existing web app (unchanged)
├── data/
│   └── irregular-verbs.json       ← shared verb data
├── shared/
│   └── logic.js                   ← MOVED from app/ (pure functions, no DOM)
├── mobile/                        ← new Expo project
│   ├── app/                       ← Expo Router (file-based navigation)
│   │   ├── _layout.tsx            ← root layout, Supabase provider
│   │   ├── (tabs)/
│   │   │   ├── _layout.tsx        ← bottom tab bar
│   │   │   ├── practice.tsx       ← main flashcard/type screen
│   │   │   ├── report.tsx         ← progress report screen
│   │   │   └── settings.tsx       ← filter, mode, export/import, auth
│   │   └── auth.tsx               ← sign-in / sign-up modal
│   ├── components/
│   │   ├── FlashCard.tsx          ← infinitive + reveal + rate buttons
│   │   ├── TypeInputCard.tsx      ← TextInput fields + submit
│   │   ├── ResultCard.tsx         ← correct/incorrect result display
│   │   ├── FilterBar.tsx          ← Due / Difficult / All segment
│   │   └── EmptyState.tsx         ← "All caught up" screen
│   ├── hooks/
│   │   ├── useSession.ts          ← session queue state, nextCard logic
│   │   └── useProgress.ts         ← load/save via AsyncStorage + Supabase
│   ├── lib/
│   │   └── supabase.ts            ← Supabase client (AsyncStorage adapter)
│   ├── assets/
│   │   └── icon.png / splash.png
│   ├── app.json                   ← Expo config (bundle ID, version, permissions)
│   ├── eas.json                   ← EAS build profiles
│   └── package.json
├── index.html                     ← web redirect
└── package.json                   ← workspace root (npm workspaces)
```

### Shared code

`shared/logic.js` is **identical** to the current `app/logic.js` — pure JS, no DOM. Both the web app and the mobile app import from `shared/logic.js`. The web `app/logic.js` becomes a re-export or symlink. No logic needs to be rewritten.

Functions shared directly:
- `computeNextDue`, `filteredDeck`, `verbStatus`, `pickWeighted`, `pickFillerVerb`
- `matchesExpected`, `isNearMiss`, `normalizeInput`, `nextDueIn`
- `reportRow`, `reportSummary`, `recentAccuracy`, `verbTrend`, `currentStreak`

### Data persistence

| Web | Mobile |
|---|---|
| `localStorage` | `@react-native-async-storage/async-storage` |
| Supabase JS SDK (CDN) | `@supabase/supabase-js` + `AsyncStorage` adapter |

Same Supabase project, same `user_progress` table. A user who signs in on both platforms sees the same progress.

### Key dependencies

```json
{
  "expo": "~52.x",
  "expo-router": "~4.x",
  "react-native": "0.76.x",
  "@supabase/supabase-js": "^2",
  "@react-native-async-storage/async-storage": "^2",
  "expo-haptics": "~14.x",
  "expo-font": "~13.x"
}
```

---

## Screen & Feature Design

### Practice screen (`practice.tsx`)

**Flashcard mode**
- Verb card: infinitive centred, large text
- "Reveal" button (primary)
- After reveal: past simple + past participle shown; "I knew it" / "I didn't know it" buttons
- Swipe right = "I knew it", swipe left = "I didn't know it" (gesture layer over card)
- Haptic feedback: light on reveal, success on knew, warning on missed

**Type mode**
- Two `TextInput` fields (past simple, past participle)
- `returnKeyType="next"` on first field auto-focuses second
- `returnKeyType="done"` on second field submits
- Near-miss retry: amber border on wrong field, same hint text as web
- Result card: correct/incorrect banner + per-field feedback

**Both modes**
- Filter bar at top: Due / Difficult / All segment control
- Mode toggle in navigation bar header: Flashcard | Type
- Session stats (Seen / Knew / Missed) in subtitle or compact header row
- Empty state with dynamic action buttons (same logic as web)

### Report screen (`report.tsx`)

- Summary tiles (Practiced, Accuracy, Mastered, Difficult, Not seen)
- Filter + sort controls (same as web)
- `FlatList` of verb rows (scrollable, performant for 150+ verbs)
- Export: `expo-sharing` + `expo-file-system` to write JSON and open share sheet
- Import: `expo-document-picker` to select a JSON file

### Settings screen (`settings.tsx`)

- Auth section: signed-out shows Log in button; signed-in shows email + menu (Reset local, Reset everywhere, Delete account, Log out)
- Sync status indicator
- Privacy Policy link (opens in-app browser via `expo-web-browser`)

---

## App Lifecycle

### 1. Development

```bash
cd mobile
npx expo start          # starts Metro bundler + QR code
```
- Scan QR with **Expo Go** on any iOS or Android phone — no Xcode or Android Studio needed
- Hot reload on file save
- Supabase dev project credentials in `.env` (not committed)

### 2. Internal testing

```bash
eas build --profile preview --platform all
```
- Produces `.apk` (Android) and `.ipa` (iOS) unsigned/ad-hoc builds
- Share `.apk` directly for Android sideloading
- iOS: requires Apple Developer account; distribute via TestFlight

### 3. Production build

```bash
eas build --profile production --platform all
```
- Fully signed builds ready for store submission
- iOS: requires Apple Developer Program ($99/year USD)
- Android: requires Google Play Developer account ($25 one-time)

### 4. Store submission

```bash
eas submit --platform ios      # uploads to App Store Connect
eas submit --platform android  # uploads to Google Play Console
```
- iOS review: typically 1–3 days
- Android review: typically hours to 1 day
- First submission requires: privacy policy URL, screenshots (6.5" iPhone, iPad, Android), app description, age rating

### 5. OTA updates (JS-only changes)

```bash
eas update --branch production --message "Fix near-miss logic"
```
- Ships to all users within 24–48 hours (on next app open) without app store review
- Native module changes (new Expo SDK, new native dep) still require a full rebuild + resubmission

### 6. Version strategy

```
app.json:
  version: "1.0.0"          ← human-readable (shown in store)
  ios.buildNumber: "1"       ← increments with every TestFlight/prod build
  android.versionCode: 1     ← increments with every Play Store build
```

---

## Credentials & Secrets

| Secret | Web | Mobile |
|---|---|---|
| Supabase URL + anon key | `supabase_config.js` (gitignored) | `.env` / EAS secrets |
| Apple credentials | n/a | Apple Developer account + EAS credentials store |
| Android keystore | n/a | EAS manages, or self-managed `.jks` |

EAS stores Apple/Google credentials securely; they never need to live on your local machine.

---

## Effort Estimate

| Phase | Scope | Estimated effort |
|---|---|---|
| **0. PWA** | manifest + service worker for web app | 1 day |
| **1. Scaffold** | Expo project, routing, shared logic wiring, Supabase client | 2–3 days |
| **2. Practice screen** | Flashcard + type modes, session queue, filters | 5–7 days |
| **3. Report screen** | Stats, filter/sort, FlatList | 2–3 days |
| **4. Auth + Settings** | Sign in/up, sync status, reset, export/import | 2–3 days |
| **5. Polish** | Gestures, haptics, dark mode, icons, splash | 2–3 days |
| **6. Store submission** | Screenshots, metadata, first submission | 1–2 days |
| **Total** | | **~3–4 weeks** |

---

## Critical decisions before starting

1. **Monorepo or separate repo?** Monorepo recommended — shared logic lives in `shared/`, one git history.
2. **TypeScript?** Yes — Expo projects default to TypeScript; `logic.js` can stay JS and be imported with `allowJs: true`.
3. **Expo Router vs React Navigation?** Expo Router (file-based) — simpler, less boilerplate.
4. **Apple Developer account active?** Required for any iOS testing beyond Expo Go. $99/year.
5. **Bundle identifier / package name?** e.g. `cz.gallat.irregularverbs` — must be unique in stores, chosen once and cannot change.
