# FreeKaam Android Trusted Web Activity

Package ID locked for the first Android release: `in.freekaam.app`.

## Current state

The web app is still served from the canonical Render URL. The 192px and 512px launcher icons, PWA manifest entries and Bubblewrap configuration are prepared. **No signed APK is published yet.** The website association file must not be created with a placeholder certificate; it must contain the SHA-256 fingerprint of the exact release keystore.

## Build outline

1. Install Node.js and Java 17 or newer, then install Bubblewrap:

   `npm install --global @bubblewrap/cli`

2. In a separate working directory, initialize from the live web manifest:

   `bubblewrap init --manifest=https://freekaam.onrender.com/manifest.webmanifest --directory=./freekaam-twa`

3. Replace the generated `twa-manifest.json` with this repository's `android/twa-manifest.json`, then run `bubblewrap update --manifest=./freekaam-twa`.

4. Create the persistent release signing key in the build directory (never commit it):

   `keytool -genkeypair -v -keystore android.keystore -alias android -keyalg RSA -keysize 2048 -validity 10000`

5. Build a signed APK with Bubblewrap. Keep the keystore and both passwords backed up securely; future APK updates must use the same signing key.

6. Obtain the release certificate SHA-256 fingerprint:

   `keytool -list -v -keystore android.keystore -alias android`

7. Publish `/.well-known/assetlinks.json` on the canonical website with package ID `in.freekaam.app` and that exact fingerprint. Then validate the TWA association and test the signed APK on Android.

## Release safety

- Never commit `android.keystore`, passwords, signing key material or debug certificates.
- Do not publish an APK link or change `nativeApkPublished` to `true` until the release APK is signed, the matching Digital Asset Links file is live, and installation has been tested.
- The TWA renders the live FreeKaam website. New web features still deploy through the existing GitHub main → CI → Render pipeline; the Android wrapper itself needs a new APK for wrapper-level changes.
