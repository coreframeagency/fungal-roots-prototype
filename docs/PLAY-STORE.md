# Google Play release: Fungal Roots

Everything Play Console asks for, in the order it asks. Images are in `mobile/store/`.

## 0. Before the first upload

| Item | Who | Status |
|---|---|---|
| Google Play developer account (USD 25, once), in the Fungal Roots name | Client | Needed. An organisation account needs a D-U-N-S number (1–3 weeks). A personal account needs ID checks, and Google has required new personal accounts to run a closed test (12 testers, 14 days) before production. Confirm the current rule in Play Console when the account is made |
| COREFRAME added as a user with "Release" permissions | Client | After the account exists |
| Live server at `https://fungalroots.com` (or a staging URL for testers) | COREFRAME | The app talks to this address. Set the `API_BASE` repository variable if it is not fungalroots.com |
| Contact email set in Users and logins › Settings | Admin | Shown in the privacy policy and the store listing |
| Upload key (see section 6) | COREFRAME | Generated once, kept in a password manager |

## 1. App details

- **App name** (30 max): `Fungal Roots`
- **Package name**: `com.fungalroots.app` (permanent, cannot change after the first upload)
- **Default language**: English (United Kingdom)
- **App or game**: App
- **Free or paid**: Free
- **Category**: Education
- **Contact email**: the address set in Settings
- **Website**: `https://fungalroots.com`
- **Privacy policy URL**: `https://fungalroots.com/privacy`

## 2. Store listing

**Short description** (80 max, 74 used):

```
Photograph fungi, pin where they grow, and get them checked by experts.
```

**Full description** (4,000 max):

```
Fungal Roots is a shared record of the fungi of Sri Lanka, built by the people who find them.

RECORD A FIND
Take three photos: the top, the underside and where it grows. Pin the place on the map, add the habitat, and send it. No signal in the forest? Field mode keeps your finds on the phone and sends them when you are back online.

GET IT CHECKED
The Fungal Roots review team looks at every record. They confirm the genus, ask for another photo, or ask a question you can answer from the app.

EXPLORE
Browse every sighting on a map of Sri Lanka, compare two districts, and read profiles of the fungi found here, with the months they appear and where they grow.

PRIVACY BY DEFAULT
The public map shows an approximate location, rounded to about 5 km, unless you choose otherwise. Sensitive species stay hidden. Location data is removed from your photos before they are stored. You can download a copy of your records or delete your account at any time.

NEVER EAT A WILD MUSHROOM
No identification on Fungal Roots, by AI or by an expert, says a mushroom is safe to eat. Photo identification cannot confirm safety.

Accounts are created by the Fungal Roots team or requested from the sign-in page.
```

**Graphics**

| Asset | File | Size |
|---|---|---|
| App icon | `mobile/store/icon-512.png` | 512 × 512 |
| Feature graphic | `mobile/store/feature-graphic-1024x500.png` | 1024 × 500 |
| Phone screenshots (2–8) | `mobile/store/phone-01-home.png` … `phone-07-profile.png` | 1080 × 1920 |

Retake the screenshots on the live server once real records are in: `python3 store_shots.py` against the live URL.

## 3. App content (Policy section)

**Privacy policy**: `https://fungalroots.com/privacy`

**Ads**: No, the app contains no ads.

**App access**: All or some functionality is restricted. Give the review team a contributor login:
- Name: `Play review`
- Username: a login created in Users and logins with role Contributor, e.g. `play-review@fungalroots.com`
- Password: set it, and tick "must change password" off by changing it once yourself before you submit
- Instructions: `Sign in, then tap Record to add a find. Browsing the map and species needs no login.`

**Content rating** (IARC questionnaire): category "Reference, News, or Educational". Answer No to violence, sexuality, language, controlled substances, gambling. Answer **Yes** to "users can interact or exchange content" only if asked about user-generated content: records are public and reviewed. Expected rating: Everyone / PEGI 3.

**Target audience**: 13 and over (matches the privacy policy). Not designed for children.

**News app**: No.

**Government app**: No.

**Financial features**: None.

**Health**: None.

## 4. Data safety form

Data is encrypted in transit: **Yes** (HTTPS only).
Users can request deletion: **Yes**. Deletion URL: `https://fungalroots.com/delete-account`. In-app: Profile › Delete account.
Data shared with third parties: **No** (hosting, database and the AI provider act as service providers on our behalf, which Play does not count as sharing).

| Data type | Collected | Optional | Purpose |
|---|---|---|---|
| Personal info › Name | Yes | Required | Account management, App functionality (shown on records as first name and initial, or hidden) |
| Personal info › Email address | Yes | Required | Account management |
| Location › Precise location | Yes | Required to record | App functionality (where a fungus was found). Public map shows about 5 km unless the user chooses exact |
| Location › Approximate location | Yes | Required to record | App functionality |
| Photos and videos › Photos | Yes | Required to record | App functionality. EXIF location is removed |
| App activity › Other user-generated content | Yes (notes, answers to reviewers) | Optional | App functionality |
| Device or other IDs | No | | |
| App info and performance (crash logs, diagnostics) | No | | |

Is all user data processed ephemerally? **No** (records are stored).

## 5. Permissions the app asks for

| Permission | When | Why (also in the store's permission list) |
|---|---|---|
| Camera | When the person opens the camera on Record | Take the three photos of a find |
| Location (precise and approximate) | When the person taps Use my location | Pin where the fungus was found |
| Internet, network state | Always | Send and load records |

No background location, no contacts, no storage permission (photos are picked through the system picker).

## 6. Upload key and builds

The app is built by GitHub Actions (`.github/workflows/android.yml`) because the Android SDK is not available in the COREFRAME workspace.

**Create the upload key once** (on any computer with Java):

```
keytool -genkeypair -v -keystore fungal-roots-upload.jks -alias upload -keyalg RSA -keysize 2048 -validity 10000
```

Keep the `.jks` file and both passwords in a password manager. Play App Signing holds the real signing key; if the upload key is lost, Play can reset it.

**Add four repository secrets** (GitHub › Settings › Secrets and variables › Actions):

| Secret | Value |
|---|---|
| `ANDROID_KEYSTORE_BASE64` | `base64 -w0 fungal-roots-upload.jks` (macOS: `base64 -i fungal-roots-upload.jks`) |
| `ANDROID_KEYSTORE_PASSWORD` | the keystore password |
| `ANDROID_KEY_ALIAS` | `upload` |
| `ANDROID_KEY_PASSWORD` | the key password |

And one repository **variable**: `API_BASE` = `https://fungalroots.com` (or the staging URL while testing).

**Build**: GitHub › Actions › Android app › Run workflow. Each run gives:
- `fungal-roots-debug-1.0.N`: a debug APK testers install directly (allow "install unknown apps").
- `fungal-roots-release-1.0.N`: the signed `.aab` for Play Console, once the secrets exist.

The version code is the run number, so every build is higher than the last, as Play requires.

## 7. Release track order

1. **Internal testing**: upload the `.aab`, add COREFRAME and client testers by email. Minutes to go live.
2. **Closed testing**: required for new personal developer accounts under Google's rule at the time of writing (12 testers, 14 days). Organisation accounts have not needed it. Check Play Console for the current rule.
3. **Production**: staged rollout at 20%, then 100% after a few days without crash reports.

## 8. Checks before submitting

- [ ] Server live and `API_BASE` points at it; sign-in works in the debug APK
- [ ] Camera opens and takes a photo on a real Android phone
- [ ] Location pin works with the phone's GPS
- [ ] A find recorded with no signal sends when the phone is back online
- [ ] Android back button closes dialogs, then goes back, then leaves the app from Home
- [ ] Privacy, terms and account deletion pages load at the URLs above
- [ ] Contact email set in Settings
- [ ] Review login created and tested
