# Ideas for the mobile app, ported from capital-cities-trainer

Notes from a read-only comparison (2026-06-15) between `capital-cities-trainer`
(Expo mobile app) and this repo's `mobile/` (branch `feature/mobile-expo-scaffold`).
Nothing here has been implemented yet — decide later which to pick up.

## High priority

- [ ] **Add `mobile/babel.config.js`** — currently missing. capital-cities-trainer hit
  the same issue and it broke swipe gestures (reanimated worklets need
  `babel-preset-expo` + `react-native-worklets/plugin`). `mobile/components/FlashCard.tsx`
  uses the same `Gesture.Pan()` + `runOnJS` + reanimated pattern, and `_layout.tsx`
  already has `GestureHandlerRootView`, so swipe-to-reveal / swipe-to-rate is very
  likely broken right now for the same reason. Fix:
  ```js
  module.exports = function (api) {
    api.cache(true);
    return {
      presets: ['babel-preset-expo'],
      plugins: ['react-native-worklets/plugin'],
    };
  };
  ```

- [ ] **Check accuracy-sort null-handling on the Report screen** (`mobile/app/(tabs)/two.tsx`).
  Currently: `rows.sort((a, b) => (a.accuracy ?? -1) - (b.accuracy ?? -1))` — this
  likely puts never-practiced verbs (accuracy `null` -> `-1`) at the top when sorted
  by accuracy ascending. capital-cities-trainer was fixed to always push `null`
  accuracy rows to the bottom regardless of direction, via an explicit comparator:
  ```js
  rows = [...rows].sort((a, b) => {
    if (a.accuracy === null) return b.accuracy === null ? 0 : 1;
    if (b.accuracy === null) return -1;
    return a.accuracy - b.accuracy;
  });
  ```

## Medium priority

- [ ] **Rename Report filter label "All practiced" -> "Practiced"** in
  `mobile/app/(tabs)/two.tsx` (`REPORT_FILTERS`), matching the change already made
  in capital-cities-trainer.

- [ ] **Port `reload`/`reset`/`writeSeq` into `mobile/hooks/useProgress.ts`** —
  current version is the pre-fix one (no reload-on-focus, no reset). Needed as a
  prerequisite for the Reset button below. Reference implementation (from
  capital-cities-trainer/hooks/useProgress.ts):
  ```ts
  import AsyncStorage from '@react-native-async-storage/async-storage';
  import { useCallback, useEffect, useRef, useState } from 'react';

  const STORAGE_KEY = 'irregular-verbs-progress';

  export function useProgress() {
    const [progress, setProgress] = useState<Progress>({});
    const [loaded, setLoaded] = useState(false);
    const writeSeq = useRef(0);

    const reload = useCallback(() => {
      const seqAtStart = writeSeq.current;
      return AsyncStorage.getItem(STORAGE_KEY)
        .then((raw) => {
          if (writeSeq.current !== seqAtStart) return;
          setProgress(raw ? JSON.parse(raw) : {});
        })
        .finally(() => setLoaded(true));
    }, []);

    useEffect(() => { reload(); }, [reload]);

    const save = useCallback((next: Progress) => {
      writeSeq.current += 1;
      setProgress(next);
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
    }, []);

    const reset = useCallback(() => {
      writeSeq.current += 1;
      setProgress({});
      return AsyncStorage.removeItem(STORAGE_KEY).catch(() => {});
    }, []);

    return { progress, setProgress: save, loaded, reload, reset };
  }
  ```

- [ ] **Add "Reset progress" button to the Report screen**, with a confirmation
  `Alert` (destructive style), wired to `reset()` — depends on the `useProgress`
  port above. Also add `useFocusEffect(() => reload())` on the Report screen so it
  picks up progress changes made on the Practice tab.

- [ ] **Tap-to-reveal on Report rows** — make each row a `Pressable` that toggles
  showing the past simple / past participle inline, like capital-cities-trainer
  reveals the capital on tap.

## Lower priority / bigger lift

- [ ] **Mobile CI -> EAS build -> Firebase App Distribution workflow** — this repo
  only has `.github/workflows/deploy.yml` for the web GitHub Pages build (per
  CLAUDE.md). capital-cities-trainer has a separate workflow
  (`.github/workflows/deploy.yml` there) that builds an Android APK via
  `eas-cli` on `v*` tags and uploads it to Firebase App Distribution
  (project `fg-verbs`, `testers` group). Could add an analogous workflow for
  `mobile/`, registering a new Android app under the same Firebase project.

- [ ] **Custom app icon for the mobile app** — check whether `mobile/`'s app icon
  is still a placeholder; capital-cities-trainer has a generated icon (white "C" on
  `#0066cc`) plus adaptive icon foreground/background/monochrome images. Could do
  something similar (e.g. a "V" icon) for the verbs mobile app.
