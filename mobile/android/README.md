# Bora for Android

Kotlin WebView shell around the Bora app (`app.html`), packaged as
`org.kijanicoop.bora` with a splash screen, adaptive launcher icon and
hardware back handling.

## Run

Requirements: JDK 17 and the Android SDK (compile SDK 34).

```sh
cd mobile/android
./gradlew assembleDebug
adb install -r app/build/outputs/apk/debug/app-debug.apk
```

The app loads `app_url` from `app/src/main/res/values/strings.xml`, which points
at `http://10.0.2.2:8000/app.html` — the host machine as seen from the emulator.
Start the demo server from the project root first:

```sh
python3 -m http.server 8000
```

For a physical device or a hosted build, change `app_url` to the deployed
`app.html` URL (HTTPS). Cleartext HTTP is only allowed for `localhost` and
`10.0.2.2` in `res/xml/network_security_config.xml`.

## QR scanning

The wallet's **Scan** action first looks for the bridge that `MainActivity`
installs as `window.ZsNative`. `ZsNative.scan()` starts Google Code Scanner
(`com.google.android.gms:play-services-code-scanner`), which decodes a QR code
without the app drawing its own camera preview. The decoded string returns to
the page through `ZS.onNativeScan(text)` and the wallet routes it: a saved
recipient, a paybill, a hosted paylink, or a rewards pass.

If the scanner module is missing or fails to start (an emulator without Play
Services, for example) the page falls back to its own `getUserMedia` +
`BarcodeDetector` view. That path uses the `CAMERA` permission declared in the
manifest and granted to the WebView through `WebChromeClient.onPermissionRequest`.
When the permission is refused the sheet still offers demo codes and manual
entry, so the flow can be exercised without a camera.

Decoded frames never leave the device and every result settles in the demo
ledger only.

## BoraLaw

The wallet home links to BoraLaw under **More from Bora → Law**, opening
`boralaw.html` in the same WebView. Same-host navigation is allowed by
`shouldOverrideUrlLoading`, so the whole marketplace works inside the app:
speciality filters, rankings and fees, advocate profiles, booking with
M-Pesa/Airtel, bank, card or crypto, the 20% fee split on every receipt, and
client or lawyer registration with the KES 2,000 monthly plan. Hardware back
returns to the wallet. The page and its assets are in the service-worker
precache, so it also opens offline once installed.

## Release

```sh
./gradlew bundleRelease
```

Signing is not configured. Add a keystore and `signingConfigs` in
`app/build.gradle.kts`, then upload `app/build/outputs/bundle/release/app-release.aab`
to Play Console, or push the listing with fastlane:

```sh
fastlane supply --package_name org.kijanicoop.bora
```

`fastlane/Appfile` expects a Play service account at
`mobile/android/fastlane/play-service-account.json`. Listing copy, changelog,
icon (512) and feature graphic (1024x500) are under
`fastlane/metadata/android/en-US/`.

Store screenshots are not included — capture them from a device or emulator
running the build. Minimum: two phone screenshots, 1080 px wide. Include the
wallet home (showing the Law tile) and the BoraLaw marketplace.
