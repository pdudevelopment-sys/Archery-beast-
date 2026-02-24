# Rork Archery Beast – AI Playbook

## Core Facts
- **Stack**: React Native + Expo Router (file-based routing); tRPC + Hono backend at `/api/trpc`; state via React Query + AsyncStorage + custom context hooks.
- **Package manager**: Bun (not npm/yarn); lockfile is `bun.lockb`.
- **Path alias**: `@/*` resolves to project root (configured in tsconfig.json); always use for imports.
- **Styling**: Dark theme enforced; colors in [constants/colors.ts](../constants/colors.ts) (background: #070B14, accent: #FF6A00). Use `colors.text`/`colors.textSecondary` for all text, `colors.card` for containers, `colors.border` for dividers.
- **Icons**: lucide-react-native (Target, Users, Play, etc.) at 18-22px typical.

## Run / Debug
```bash
bun install              # Install dependencies
bun run start            # Expo dev server (press 'i' for iOS Simulator)
bun run start-web        # Fastest web preview for quick UI testing
bun run start-web-dev    # Web preview with verbose Expo debugging
bun run lint             # ESLint check
```
- **Backend**: Hono server in [backend/hono.ts](../backend/hono.ts); tRPC client in [lib/trpc.ts](../lib/trpc.ts) reads `EXPO_PUBLIC_RORK_API_BASE_URL` (defaults to http://localhost:8082).
- **Device testing**: Use Expo Go app (iOS/Android) or Rork app from App Store; scan QR from `bun run start`.

## App Shell & Navigation
- **Root layout** [app/_layout.tsx](../app/_layout.tsx) wires providers in critical order: `Settings → Session → Course → Equipment`, wrapped by `trpc.Provider` and React Query. Changing this breaks context dependencies.
- **Stack screens**: 
  - `gestureEnabled: false` on `active-session` and `active-static-line` prevents accidental back swipes during sessions.
  - `presentation: "modal"` for creation/summary flows (new-session, session-summary, create-course, edit-equipment, static-line-session).
- **Tabs**: [app/(tabs)/_layout.tsx](../app/(tabs)/_layout.tsx) defines index (home), courses, equipment, history, profile, settings.
- **Navigation**: Use `router.push()` for forward nav, `router.back()` to close modals, `router.replace()` to switch modes (e.g., leaving a session).

## State & Persistence Patterns
- **Contexts** built with `@nkzw/create-context-hook`; export tuple `[Provider, useHook]`. See:
  - [providers/SessionProvider.tsx](../providers/SessionProvider.tsx) – sessions, active session state
  - [providers/CourseProvider.tsx](../providers/CourseProvider.tsx) – course CRUD
  - [providers/EquipmentProvider.tsx](../providers/EquipmentProvider.tsx) – equipment profiles
  - [providers/SettingsProvider.tsx](../providers/SettingsProvider.tsx) – user settings
- **React Query pattern**: 
  - `useQuery` fetches from AsyncStorage; enable query only after seeding completes (see SessionProvider seed check).
  - `useMutation` + `onSuccess: () => queryClient.invalidateQueries({ queryKey: [...] })` keeps cache fresh.
  - Always call `queryClient.invalidateQueries()` after writes to trigger refetch in consuming components.
- **AsyncStorage keys**: 
  - `archery_sessions`, `archery_courses`, `archery_equipment_profiles`, `archery_last_equipment_id`, `archery_settings`
  - `archery_active_session` – ephemeral in-progress session for offline safety (saved on every shot/round).
- **First app load**: Providers seed from [constants/dummyData.ts](../constants/dummyData.ts) if storage is empty; never overwrite user data after seeding.
- **Offline safety**: Always persist to `archery_active_session` during mutations (shots, rounds, targets) so data survives app crash. On session complete, merge fresher local data before clearing temp storage.

## Domain Model (types/archery.ts)
- **Session**: core entity with `sessionMode: 'walking' | 'static_line'`
  - Walking mode: uses `shots[]` array (traditional archery course)
  - Static line: uses `staticLineConfig` + `roundScores[]` (Vegas/Standard scoring)
- **StaticLineConfig**: `distance`, `totalRounds`, `shotsPerRound`, `isVegas`
  - Vegas mode: VEGAS_SCORES=['X', 10, 9, 8, 7, 6] where 'X'=10
  - Standard mode: 0-13 scoring
- **Shot**: individual arrow with `score`, `holdTime`, `stance`, `beastModeExercise`, `photoUri`, `timestamp`
- **Target**: course target with `distance`, `targetAnimalType` ('Deer', 'Elk', etc.), `photoUri`
- **Scoring helpers**: `getVegasScoreValue('X')` returns 10; sum `roundScores[].total` for session score
- **Session flags**:
  - `buildAsYouShoot`: auto-creates course from Shot targets at session end
  - `beastModeEnabled`: triggers exercise prompts between shots
  - `randomHoldEnabled`: randomizes hold time per difficulty level
  - `stepCount`: pedometer tracking (optional, iOS/Android only)

## Dummy Data & Seeding
- [constants/dummyData.ts](../constants/dummyData.ts): 
  - `DUMMY_COURSES`: 5 preset courses (10-target, 20-target ranges) with varied distances
  - `DUMMY_SESSIONS`: 5 example sessions (4 walking + 1 static line) with realistic shot data and step counts
  - `DUMMY_EQUIPMENT_PROFILES`: 3 bow setups (Mathews compound, Hoyt target, recurve)
- Helper `createTargets(distances, brand)` generates Target objects; used in course definitions
- Providers check AsyncStorage on first `useQuery` and seed from dummyData if empty (see `enabled: seeded` flag pattern in SessionProvider)

## Backend/tRPC
- Router in [backend/trpc/app-router.ts](../backend/trpc/app-router.ts) imports subrouters
- Add new routes: create file in [backend/trpc/routes/](../backend/trpc/routes/) and register in `appRouter`
- Example router: [backend/trpc/routes/example.ts](../backend/trpc/routes/example.ts) shows `createTRPCRouter({ procedure: publicProcedure... })` pattern
- superjson transformer already wired in [lib/trpc.ts](../lib/trpc.ts); enables Date, BigInt, Map serialization
- Hono CORS enabled; backend serves at http://localhost:8082 locally

## UI/UX Conventions
- **Dark theme by default**: `colors.background` (#070B14), `colors.card` (#0F1A2E), `colors.accent` (#FF6A00 orange)
- **Text layers**: `colors.text` for primary, `colors.textSecondary` for captions/disabled
- **Cards and stat items**: use `borderColor: colors.border` (#2B3C57) for subtle dividers
- **Session UI**: StatusBar is light-content; modals have padding from safe area insets
- **Icons**: lucide-react-native (Target, Users, Play, Settings, etc.) sized 18-22px typical
- **Interactive elements**: Use TouchableOpacity/Pressable with activeOpacity={0.7}; accent color for primary actions

## Common Tasks
- **Add new equipment field**: extend [types/archery.ts](../types/archery.ts) `EquipmentProfile`, seed in dummyData, add UI in edit-equipment.tsx, invalidate `['equipment_profiles']` after mutations
- **New session mode**: 1) add sessionMode type variant, 2) extend Session interface with new config, 3) add `createXxxSession` method in SessionProvider, 4) new screen in app/, 5) wire in _layout.tsx Stack config
- **Add scoring variant**: create new SCORES constant, add helper function in types/archery.ts, wire in score selection UI, handle scoring in shot recording logic
- **Offline safety**: always persist to `archery_active_session` after mutations so user data survives app crash; merge fresher local data before write-through on sync

## Gotchas
- **Missing EXPO_PUBLIC_RORK_API_BASE_URL**: defaults to localhost:8082; in deployed builds, must set via env vars or Expo secrets
- **AsyncStorage loss**: can be cleared by OS (low storage) or user (app data reset); always reseed gracefully; expect fresh starts
- **Provider order in _layout**: Settings must wrap Session (session reads user name/images); Session before Course; Equipment last; moving breaks context dependencies
- **React Query queryKey arrays**: treat as unique identifiers; `['sessions']` !== `['session']`; keep consistent across invalidate calls and useQuery definitions
- **gestureEnabled false**: prevents back gesture on active-session/active-static-line; modal screens can have gestures enabled (users expect to swipe to close)
- **Static line roundScores**: each round is a separate entry in array; if you cancel mid-round, you must not commit the incomplete RoundScore
- **Platform-specific features**: Pedometer (step tracking) only works on iOS/Android, not web; always check `Platform.OS === 'web'` and `Pedometer.isAvailableAsync()`
- **Audio feedback**: [utils/timerFeedback.ts](../utils/timerFeedback.ts) generates synthetic tones via WAV data URIs; web has different audio APIs than native
