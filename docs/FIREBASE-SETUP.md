# Purrly on Firebase (no Laravel, no MySQL, no server)

Same 8 pages, now storing data in **Firebase Authentication + Cloud Firestore**. It runs on the free Spark plan.
Until you paste your Firebase config it runs in **demo mode** (fake in-browser Firebase with sample data), so you can open `login.html` right now.

## Set up (about 10 minutes)
1. Go to https://console.firebase.google.com and create a project (Analytics is not needed).
2. **Build > Authentication > Get started > Sign-in method:** enable **Email/Password**. (Purrly turns each phone number into a private ID like `01711111111@phone.purrly.app`. Nothing is ever emailed. Firebase has no phone-and-password login, and SMS login would need a paid plan.)
3. **Build > Firestore Database > Create database** (production mode, a region near you).
4. **Project settings > Your apps > Web (`</>`)**, register an app, copy the `firebaseConfig` into `js/firebase-config.js` (replace `null`).
5. Deploy the security rules: `npm i -g firebase-tools`, `firebase login`, `firebase init` (choose Firestore and Hosting, keep `firestore.rules` and `firebase.json`), then `firebase deploy --only firestore:rules,hosting`.
   Or paste `firestore.rules` into **Firestore > Rules** and press Publish. Then run the site from Firebase Hosting, or any static host.
6. **Create the first admin** (rules stop anyone creating one from the website): register a normal owner account on the site, open **Firestore > users > (that user's document)**, change `role` to `admin`, and delete the fields `regNo`/`vetStatus` if present. Log in again.

Add your hosting domain under **Authentication > Settings > Authorized domains** if you use something other than Firebase Hosting.

## What is in this folder
| Path | What |
|---|---|
| `login.html`, `index.html`, `pets.html`, `passport.html`, `donor.html`, `urgent.html`, `vet.html`, `admin.html` | The 8 pages |
| `js/store.js` | Data layer (Firebase Auth + Firestore) and business rules |
| `firestore.rules`, `firebase.json` | Security rules and hosting config |
| `docs/` | Data model, acceptance tests, release checklist |
| `tests/e2e.js` | 13 browser workflow tests (all pass in demo mode): `npm i playwright && node tests/e2e.js` |
| `tests/rules.test.js` | Permission-rule tests for the Firebase emulator (not yet run): `npm install && npm run test:rules` |

## What is enforced where
| Rule | Where |
|---|---|
| One account per phone number | Firebase Auth (unique login ID) |
| Verified vaccine records are read-only; owners add Unverified only | `firestore.rules` |
| Only approved vets can read other owners' pets and verify; vets never see owner phone or other pets | `firestore.rules` (the pet holds owner name and district only) |
| Requester phone visible only to requester, admin, or a donor who accepted | `firestore.rules` (phone stored in `requests/{id}/private/contact`) |
| Donor phone visible only to the requester and admin | `firestore.rules` (stored in `requests/{id}/responses/{donor}`) |
| Only admins approve/suspend vets, disable users, remove requests; actions go to `auditLogs` | `firestore.rules` |
| Pet ID counter only goes up by 1, so IDs are never reused | `firestore.rules` + transaction in `store.js` |
| Reminder 3 days before due; auto-close after 48 h; max 3 open requests; checklist values | `js/store.js` (runs when a user opens the site). **Limits are editable by an admin in Admin > Settings** (FR-10, FR-17), including the licensed vet's confirmation |
| Lock after 5 wrong passwords | Firebase Auth throttling, plus a 15-minute lock kept in the browser |

## Limits you should know (no server code means no background jobs)
- **Reminders and auto-close run when someone opens the site**, not on a timer. A request nobody opens is hidden after 48 h and formally closed the next time its owner visits. A real timer needs Cloud Functions (paid Blaze plan).
- **The 3-open-requests limit, donor checklist values and the 15-minute lock are checked in the browser**, so a technically skilled user could bypass them. The privacy and permission rules above cannot be bypassed.
- **Alerts to donors are written by the requester's browser.** The rules stop overwriting, but a signed-in user could send extra alerts. Cloud Functions would close this.
- **Donor registrations are readable by any signed-in user** (district and species only, no phone) so requests can find donors.
- No SMS or email (SRS limitation 1.4). The donor limits are still placeholders until a licensed vet confirms them (`CONFIG` in `js/store.js`).

## Status
- Tested: 13 workflow tests in a real browser against the demo-mode mock (`tests/e2e.js`, all pass): sign-up, duplicate phone, lockout, roles, pets, never-reused Pet IDs, vaccines, reminders, vet verification, donor checklist, urgent requests with phone privacy, 3-request limit, admin actions and settings, disabled accounts, empty states, mobile layout.
- **Written but not yet run:** `tests/rules.test.js` (needs the Firebase emulator and Java).
- **Not tested against real Firebase**: this environment could not reach Firebase, so `firestore.rules` and the live SDK calls have not run. Before launch, deploy to a test project and check each role in **Firestore > Rules > Rules Playground**, or use the Firebase Emulator Suite. If a screen shows "You do not have permission", a rule is the cause.

## Demo mode accounts
Owner 01711111111 / pass1234 · Vet 01822222222 / pass1234 · Admin 01933333333 / admin1234. "Reset demo data" is in the footer.
