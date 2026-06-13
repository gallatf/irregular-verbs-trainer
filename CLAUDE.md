# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

# Project overview
This project is a small web application for practicing English irregular verbs using a flashcards and typing learning flow, with optional Supabase-backed account sync.

## Goal
Build the app incrementally.
Always prefer the smallest working version first, then extend it in later steps.

## Running the app
No build step for development. Open `app/irregular-verbs-flashcards.html` directly in a browser, or serve via a local HTTP server (e.g. `python -m http.server`) since the app fetches `data/irregular-verbs.json` and uses ES module imports, which browsers block under `file://`.

For Supabase login/sync to work locally, copy `app/supabase_config.example.js` to `app/supabase_config.js` and fill in a dev Supabase project's URL/anon key. Without this file, the app still works fully offline (localStorage only).

## Tests
- `npm test` — run all tests once (vitest, jsdom environment)
- `npm run test:watch` — watch mode
- Test files: `tests/logic.test.js` (pure logic) and `tests/app.test.js` (DOM/app behavior)
- To run a single test file: `npx vitest run tests/logic.test.js`
- To run a single test by name: `npx vitest run -t "test name"`

## Packaging / release
- `npm run package` — builds both `dist/dev` and `dist/prod` zip bundles
- `npm run package:dev` / `npm run package:prod` — build one environment only
- Each build requires `app/supabase_config.<env>.js` (gitignored; copy from `supabase_config.example.js`) with real credentials — the script fails if it still contains placeholder values
- The dev build uses `data/irregular-verbs.short.json` as the active verb list; prod uses `data/irregular-verbs.full.json`. Both files are always included in the bundle as well.
- The package version/ref is taken from `git describe --tags --exact-match`, falling back to the short commit hash.
- GitHub Actions (`.github/workflows/deploy.yml`) builds the prod bundle and deploys to GitHub Pages on any `v*` tag push, writing `app/supabase_config.prod.js` from repo secrets (`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `EMAIL_CONFIRMATION_REQUIRED`).

## Reference docs
- `SPEC.md` — full feature spec and UX requirements
- `TASKS.md` — task backlog organized by milestone
- `docs/product.md`, `docs/roadmap.md`, `docs/ux-notes.md`, `docs/mobile-app-notes.md` — product/UX background
- `docs/supabase-persistence.md` — design doc for the server-sync feature (architecture, sync strategy, schema)

## File layout
- `index.html` — redirects to `app/irregular-verbs-flashcards.html`
- `app/irregular-verbs-flashcards.html` — single-page app shell
- `app/styles.css` — all styles
- `app/app.js` — DOM wiring, state, and Supabase sync (imports pure helpers from `logic.js`)
- `app/logic.js` — pure functions: matching, scheduling, filtering, reporting (fully unit-tested, no DOM)
- `app/privacy.html` — privacy policy page
- `app/supabase_config.example.js` — template for `supabase_config.js` (gitignored), defines `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `EMAIL_CONFIRMATION_REQUIRED`
- `data/irregular-verbs.full.json` — full verb list (prod)
- `data/irregular-verbs.short.json` — short verb list (dev)
- `scripts/package.js` — builds dev/prod release zips into `dist/`
- `supabase/migrations/*.sql` — schema, RLS policies, account deletion, retention (apply manually via Supabase SQL editor)

## Verb data schema
```json
{
  "id": "be",
  "infinitive": "be",
  "pastSimple": "was/were",
  "pastParticiple": "been",
  "translationCs": "být",
  "difficulty": 1
}
```
`difficulty` is 1–3. `translationCs` is optional in the UI but present in the data. `pastSimple`/`pastParticiple` may contain multiple slash-separated accepted variants (e.g. `"was/were"`).

## Architecture notes

### State and persistence (`app/app.js`)
- All UI state lives in a single `state` object (current verb, mode, filter, progress map, session queue, report settings, auth).
- `progress` is keyed by verb id and holds `{ seen, knew, missed, history, easeFactor, repetitions, interval, due }` — the SM-2 fields are added lazily so legacy entries without them still work (see `verbStatus`/`computeNextDue` in `logic.js`).
- `saveProgress()`/`loadProgress()` persist to `localStorage` and, when signed in, also sync to Supabase (`user_progress` table, one JSONB row per user). See `docs/supabase-persistence.md` for the full sync strategy (login merge, offline fallback, etc.).
- Anonymous/offline use never touches Supabase; the app works fully without `supabase_config.js`.

### Pure logic (`app/logic.js`)
- Answer matching: `normalizeInput`, `matchesExpected`, `isNearMiss` (near-miss = 1 substitution or 1 adjacent transposition away from an accepted variant).
- Deck selection: `filteredDeck` (filters: `all` / `new` / `difficult` / `due`), `pickWeighted` (weighted random pick favoring difficult/due verbs), `verbStatus`.
- Spaced repetition: `computeNextDue` implements SM-2 (ease factor bounds `MIN_EASE`/`MAX_EASE`, initial intervals `INIT_INTERVALS`), `nextDueIn` formats the time until the next due verb.
- Reporting: `reportRow`, `reportSummary`, `recentAccuracy`, `verbTrend`, `currentStreak`.
- This module has no DOM dependencies — keep it that way so `tests/logic.test.js` can test it directly under Node/jsdom.

### Two learning modes
- `flashcard` mode: show infinitive, reveal answer, self-rate known/missed.
- `type` mode: user types past simple + past participle, app checks via `matchesExpected`/`isNearMiss` and allows one retry on a near miss before revealing the correct answer.

## Product rules
- The application is for learners practicing English irregular verbs.
- Core learning unit is one flashcard with: infinitive, past simple, past participle, optional Czech translation, optional example sentence later.
- The app should stay simple, fast, and easy to understand.
- Prefer clarity over visual complexity.

## Tech rules
- Use plain HTML, CSS, and vanilla JavaScript unless explicitly asked to use a framework.
- Keep the app fully client-side; Supabase is an optional sync layer, not a custom backend.
- Store verb data in `data/irregular-verbs.*.json`.
- Main app files are in `app/`.

## UX rules
- Mobile-first layout.
- Accessible keyboard-friendly interactions.
- Clear primary action on each screen.
- Avoid unnecessary animations.
- Use simple, readable English in the UI.

## Implementation workflow
- For non-trivial tasks: first inspect relevant files, then write a short plan, then implement.
- For each feature, make the smallest useful change that works end to end.
- Reuse existing patterns and avoid premature abstraction.
- Keep code easy to refactor in later iterations.

## Verification
After each meaningful change:
- Run `npm test` and check for broken HTML/CSS/JS.
- Manually verify the main flashcard and typing flows.
- Confirm there are no obvious console errors.
- Summarize what changed and what still needs work.

## Coding style
- Prefer small pure functions in JavaScript, especially in `logic.js`.
- Keep DOM manipulation straightforward and localized to `app.js`.
- Use descriptive names.
- Avoid adding libraries for simple problems.
