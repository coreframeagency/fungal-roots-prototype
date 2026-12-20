# iPhone app: App Store

The iPhone app is built from the same code as Android (`mobile/`, Capacitor). GitHub builds it on a Mac on every push (workflow "iPhone app"); that build runs in the simulator and proves the app compiles. Putting it on real iPhones needs an Apple Developer account.

## What the client needs

1. An Apple Developer Program membership for the organisation (USD 99 a year). Enrolling as an organisation needs a D-U-N-S number.
2. Add COREFRAME (coreframeagency@gmail.com) to App Store Connect with the App Manager role.

## What we do once that exists

1. Create the App ID `com.fungalroots.app` and an App Store distribution certificate and provisioning profile.
2. Add four GitHub secrets: `IOS_CERT_P12_BASE64`, `IOS_CERT_PASSWORD`, `IOS_PROFILE_BASE64`, `APPLE_TEAM_ID`, and an App Store Connect API key (`ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_KEY_P8_BASE64`).
3. Extend `.github/workflows/ios.yml` with an archive and export step (`xcodebuild archive` then `-exportArchive` with method `app-store-connect`) and upload with `xcrun altool` or `notarytool`.
4. TestFlight first, then App Store review.

## App Store listing

Reuse `mobile/store/` (icon, screenshots, texts). Apple needs 6.7-inch and 6.5-inch iPhone screenshots; we render those from the same screens.

Privacy answers ("App Privacy" in App Store Connect) match the privacy policy: name, email, photos, precise location (linked to the user, used for app functionality), no tracking.
