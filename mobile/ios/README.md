# Bora for iOS

A SwiftUI + WKWebView shell that hosts the Bora wallet (`app.html`) exactly as it
runs on the web. Nothing is duplicated for iOS: the wrapper points at the same
wallet build the PWA installs, so a change to `assets/js/wallet.js` ships to both.

```
Bora.xcodeproj      Xcode project (objectVersion 56, iOS 15.0+)
Bora/
  BoraApp.swift     @main entry, dark colour scheme
  ContentView.swift     WebView container, loading + retry states, native QR scanner sheet
  Info.plist            bundle keys, portrait phone, ATS localhost exception
  PrivacyInfo.xcprivacy privacy manifest (no tracking, no collected data)
  Assets.xcassets       AppIcon (18 slots), AccentColor, LaunchBackground
fastlane/               App Store metadata (deliver)
```

## Run it

1. Open `Bora.xcodeproj` in Xcode 15 or later.
2. Set your signing team on the Bora target (Signing & Capabilities).
3. Start the demo server from the repository root:
   ```sh
   python3 -m http.server 8000
   ```
4. Pick an iPhone simulator and Run. The wrapper loads
   `http://localhost:8000/app.html`.

No bundle id or version has to be touched to run the demo; the checked-in values
(`org.kijanicoop.bora`, 3.5.0 / 350) are the store values.

## Point it at another host

`ContentView.swift` reads `home` at the top of the file:

```swift
private let home = URL(string: "http://localhost:8000/app.html")!
```

Change it to the https origin that serves the same wallet. A non-local http host is
blocked by ATS on purpose — `Info.plist` only allows cleartext for `localhost`.

## QR scanning

The wallet's **Scan** action posts to `window.webkit.messageHandlers.zsScan`,
which presents `QRScannerView` — an AVFoundation sheet that reads QR codes and
returns the string through `ZS.onNativeScan`. `NSCameraUsageDescription` in
`Info.plist` is the only camera prompt; frames are never stored or uploaded.

If the camera is denied or unavailable, the sheet offers "Enter the code
instead", handing control back to the web scanner (manual entry plus demo
codes). Camera access for that in-page fallback is granted to the wallet origin
by `WKUIDelegate.requestMediaCapturePermissionFor`; other origins are denied.

## BoraLaw

The wallet home links to BoraLaw under **More from Bora → Law**. It opens
`boralaw.html` in the same WKWebView, so the whole marketplace runs inside the
app: speciality filters, rankings and fees, advocate profiles, booking with
M-Pesa/Airtel, bank, card or crypto, the 20% fee split on every receipt, and
client or lawyer registration with the KES 2,000 monthly plan. The swipe-back
gesture returns to the wallet, and the page is in the service-worker precache
for offline reading after the first visit.

## Build and upload

- **Simulator / device debug:** `⌘R` (or `xcodebuild -scheme Bora -destination 'generic/platform=iOS' build`).
- **Archive:** Product › Archive, or
  ```sh
  xcodebuild -project Bora.xcodeproj -scheme Bora \
    -configuration Release -destination 'generic/platform=iOS' \
    -archivePath build/Bora.xcarchive archive
  ```
  Sign with an App Store distribution profile or automatic signing, then
  Organizer › Distribute App › App Store Connect.
- **Metadata only:** `cd mobile/ios && bundle exec fastlane deliver`
  (needs `FASTLANE_USER`/App Store Connect API key and the app record already created).

`fastlane/Appfile` holds placeholder team and Apple ID values — replace them with
your developer account before uploading. The support, marketing and privacy URLs in
`fastlane/metadata/en-US/` point at `bora.example.com` and must be swapped for
real pages.

## Screenshots to capture

App Store Connect wants 6.9" (1320×2868), 6.5" (1242×2688) and 5.5" (1242×2208)
sets. Grab the wallet on Home (balance + quick actions, Law tile visible), Activity
(day groups with running balance), Cards (card controls) and the BoraLaw
marketplace inside the simulator, then drop them in `fastlane/screenshots/en-US/`
and let `deliver` upload them.

## Honest status

The sources here are complete and consistent, but nothing in this repository can be
compiled on this machine: Xcode and an Apple developer account are required to
produce an `.ipa` and to submit. Do that on a Mac with Xcode 15+, then archive and
upload as described above.
