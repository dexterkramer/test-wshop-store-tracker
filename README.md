# StoreTracker

StoreTracker is a small React Native app for finding shops, viewing their details, and saving favorites. I kept the product scope small and used the exercise to show how I would start a mobile app that other developers will maintain. Two features are enough to illustrate a few decisions that matter as a team grows.

For example, the mock catalog lets a reviewer run the app immediately, and a shared contract test lets a backend developer check that a real API behaves the same way. I chose MMKV because React Native and future Kotlin or Swift code can read the same favorites on the device. That choice has a cost: running on Android requires a native development build. Automated tests and CI give the next developer a quick way to check that changes still preserve those behaviors.

## Run locally

Install Node.js 26.13.0 (see `.nvmrc`). From the project root, install the locked dependencies once for both platforms:

```sh
npm ci
```

### Web

```sh
npm run web
```

Open the local URL printed by Expo. The default catalog runs in the browser with no backend, account, or environment file. The shop detail screen loads its OpenStreetMap tiles over the internet.

### Android

1. Install a JDK and Android Studio with the Android SDK and Platform Tools. Start an emulator with Google Play services, or connect an Android device with Google Play services and USB debugging enabled. Run `adb devices` to confirm it appears as `device`. [Expo Android environment setup](https://docs.expo.dev/get-started/set-up-your-environment/)
2. Enable **Maps SDK for Android** in a billing-enabled Google Cloud project. Create an API key restricted to that SDK. Under **Android apps**, authorize the package `app.storetracker.mobile` and the SHA-1 fingerprint of the certificate signing your local debug build. [Google Maps Android setup](https://developers.google.com/maps/documentation/android-sdk/get-api-key)
3. Before building, add the following line to `.env.local` in the project root, replacing the placeholder with your key:

   ```dotenv
   GOOGLE_MAPS_API_KEY=your_android_maps_key
   ```

4. Run `npm run android`. On a fresh clone Expo generates the Android project, builds and installs the development app, and starts Metro. MMKV and Nitro Modules require this native build. For subsequent JavaScript-only changes, start Metro with `npm start` and open the installed app.

If you need the debug SHA-1, run `.\gradlew.bat :app:signingReport` on Windows or `./gradlew :app:signingReport` on macOS/Linux from the generated `android/` directory. Use the SHA-1 from the app's `debug` variant.

The Android catalog also runs locally. Its shop detail screen needs internet access and an authorized Maps key. A missing key can crash that screen, and an authorization failure can leave the map gray. If you change the key in `.env.local` after generating the Android project, run `npx expo prebuild --platform android` and then `npm run android` to install the updated native configuration.

## Architecture and technical choices

Expo Router routes in `src/app/` compose two features, Shops and Favorites. Each tab has its own navigation stack. Opening a shop from Favorites keeps the detail screen inside that tab, so Back returns to the saved list.

When a user saves a shop, the Favorites action writes its ID and the time it was added to MMKV. Zustand exposes the ordered IDs to React and updates the UI after the write succeeds. Opening Favorites resolves each ID through the same TanStack Query detail cache used by the catalog, keyed by shop ID and language. This keeps names and addresses consistent across tabs and lets users remove a favorite even if the backend later returns 404. After a cold start, membership survives locally. In remote mode, loading the shop details again requires connectivity. [Public Shops interface](src/features/shops/index.ts)

Shops owns pagination, response validation, and the mapping from API data to screens. List queries include the language and search term in their cache keys. The search input uses RxJS to debounce typing. Clearing it restores the cached first page when available and refreshes the unfiltered catalog. Stable shop IDs identify rows as pages arrive. In remote mode, NetInfo supplies connection status so TanStack Query can resume paused requests.

The in-app mock and remote backend use the same client and HTTP contract, including localized responses. Mobile CI runs the contract against the mock. Backend teams can run the same assertions against a seeded deployment to check pagination, translations, and missing-shop responses. [Shops contract and verification command](contracts/shops/README.md)

### Working with native code

Expo generates the root `android/` and `ios/` host projects. You can open the Android project in Android Studio and edit Kotlin there for a local experiment. Gradle compiles those edits, but Git ignores the generated project, so teammates won’t receive them. A clean prebuild deletes and recreates the host project.

For a feature you intend to ship, run `npx create-expo-module@latest --local` from the repository root and commit the resulting module. Its Kotlin source lives in `modules/<feature>/android/` and its Swift source in `modules/<feature>/ios/`. Expo links the module into the native build. Put host configuration changes in the Expo app config or a config plugin so Prebuild can reproduce them. [Expo local module guide](https://docs.expo.dev/modules/get-started/)

## Connect a backend

To use a remote catalog, add or update these two entries in `.env.local`, preserving any Android Maps key and substituting your backend address.

```dotenv
EXPO_PUBLIC_API_MODE=remote
EXPO_PUBLIC_API_BASE_URL=https://staging.example.com/api/v1
```

Restart Expo and reload the app after editing the file. On a physical phone, use an address reachable from the phone. For web, the backend must allow the app's origin through CORS.

| Variable | Behavior |
| --- | --- |
| `EXPO_PUBLIC_API_MODE` | `mock` by default. Set to `remote` to use the platform fetch implementation. |
| `EXPO_PUBLIC_API_BASE_URL` | Required in remote mode. Use an absolute HTTP(S) URL. A path prefix and trailing slash are supported. |

The backend should implement `GET /shops?search=&page=1&pageSize=20` and `GET /shops/:id` under that base URL. Both receive `Accept-Language`. The client expects JSON matching the types in `src/features/shops/api/shops.ts`.

Expo embeds public variables in the client bundle. Keep credentials on the server. For production releases, explicitly set remote mode and the production backend URL in the build environment.

## Favorites shared with native code

MMKV gives JavaScript, Kotlin, and Swift a common storage format for favorites on each device. A native reader or writer must open the same app-private instance (`storetracker.favorites`) with the same root directory and default single-process configuration as the React Native binding.

Each favorite has one key, `favorite.<escaped shop ID>`. Escape percent signs as `%25` first, then backslashes as `%5C`. Store the time of addition as an MMKV **double** containing milliseconds since the Unix epoch, matching the JavaScript number written by `Date.now()`. Adding an existing favorite preserves its timestamp. Removing a favorite deletes its key. Favorites sorts valid positive timestamps newest first and breaks ties by shop ID. [Storage implementation](src/features/favorites/favoritesStorage.ts)

Jest exercises the storage contract with an in-memory adapter. To verify interoperability on a device, save a favorite in the app and read its timestamp from native code. Change membership while the app is backgrounded, then reopen it. The foreground handler reloads the IDs from MMKV.

## Styling

Screens use NativeWind v4 with Tailwind CSS v3. Shared colors, type sizes, page width, and gutters live in `src/ui/tokens.json`. Use the semantic utilities in screens and the same tokens for native props such as tab tint. `ListPage` owns the shared list layout and `ScreenTitle` provides the accessible heading. After changing Metro or Babel configuration, restart with `npx expo start --clear`.

## Error monitoring

Set `EXPO_PUBLIC_SENTRY_DSN` to enable Sentry. Local development logs handled failures to the console and tests mock the SDK. Handled events use operation and category tags and omit API messages and query parameters. Missing-shop responses and cancellations are skipped.

Configure `SENTRY_ORG`, `SENTRY_PROJECT` and the secret `SENTRY_AUTH_TOKEN` in the build environment for source map uploads. For an EAS Update, run `npx sentry-expo-upload-sourcemaps dist` after publishing. For a staging smoke test, return HTTP 503 for a shop detail request. After retries, verify one event tagged `shops.detail` with the correct release and a readable source location.

## Checks

Use the Node.js version in `.nvmrc`. GitHub Actions runs the same checks on pushes and pull requests after installing dependencies with `npm ci`.

```sh
npm run check
```

Jest selects mock mode independently of local environment settings. The remote-mode test uses a fetch spy and makes no network requests.

## Native release check

For Android cloud builds, set `GOOGLE_MAPS_API_KEY` in the EAS build environment. Authorize the package and signing certificate used by each build. Preview uses `app.storetracker.mobile.preview`, and production uses `app.storetracker.mobile`.

The EAS preview profile builds an internally distributed app with its own identifier so it can be installed alongside production. Preview defaults to the mock catalog. To exercise a backend, set the remote API mode and staging URL in the EAS preview environment. Production requires remote mode and an HTTPS backend in the production environment. Confirm ownership and availability of the bundle/package identifier `app.storetracker.mobile` before store registration.

Link the checkout to your Expo project before the first cloud build. With dynamic app configuration, put the linked project ID in `extra.eas.projectId` if the CLI requests it. Configure signing credentials and register the test iPhone for internal distribution. Build the preview binaries with:

```sh
npx eas-cli@latest build --profile preview --platform all
```

Install the resulting builds on Android and iOS. On each, open a shop, add it to favorites, fully terminate the app, relaunch it, and open the same shop from Favorites. Verify the name and selected favorite state. Remove the favorite and repeat the cold start to confirm removal.

For the Sentry check, build preview with remote mode, the staging DSN, and the Sentry build variables listed above. Have the staging backend return a controlled 503 for one shop detail. Verify the localized error, one Sentry event tagged `shops.detail` with status 503, the preview release, and a frame pointing to the TypeScript source. Restore the endpoint and tap Retry. Record the platform, build ID and result for each preview before creating a production build.
