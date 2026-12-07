This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Changing StoreTracker

- Keep routes thin. Shops owns catalog behavior and Favorites owns saved membership. Consume Shops through `src/features/shops/index.ts` from Favorites. Opening a shop detail should preserve the originating tab and its back stack.
- Keep shop records in TanStack Query. Include language in list and detail query keys and the search term in list keys. MMKV stores favorite IDs and timestamps. Zustand exposes the ordered membership to React.
- Preserve favorites across app updates. Before changing the storage format, check which formats existing installations can contain and how native readers and writers use them. If a change affects compatibility, test the upgrade using data in the previous format. See the [storage contract](README.md#favorites-shared-with-native-code).
- Use the shared API client. When the shops API contract changes, update the validators, mock, and [provider checks](contracts/shops/README.md) together. Add UI messages in English and French and map API errors to localized messages.
- Preserve search and favorites behavior when editing lists. Clearing an active search restores the unfiltered first page and refreshes it. Use shop IDs as row keys. A saved shop that returns 404 must still be removable.
- Keep credentials out of commits, logs, and fixtures.

## Verification

- Start with the suite closest to the change. For catalog search, run `npm test -- --runTestsByPath src/features/shops/ShopListScreen.test.tsx --runInBand`. Run `npm run check` before handoff.
- Cover bug fixes with a focused regression test. In screen tests, locate controls by accessible role, name, or visible text and assert what the user sees. For search, enter a term, check the filtered rows, clear the field, and check that the catalog returns.
- Exercise platform-specific changes on the affected platform. For Android Maps, open a shop detail in an Android development build and confirm both the base map and the shop marker appear. If a device or credential is unavailable, state what you verified and which behavior still needs checking.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- Treat root-level `android/` and `ios/` produced by Expo Prebuild as generated output even when present locally. Put durable host configuration in Expo app config or a config plugin. Keep app-specific Kotlin and Swift implementations in a version-controlled local Expo module under `modules/`.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md
