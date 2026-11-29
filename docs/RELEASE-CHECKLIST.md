# Release preparation checklist (SRS 1.5 "Release preparation")

- [ ] **Donor limits confirmed by a licensed veterinarian.** Enter the vet's name, registration number and date in Admin > Settings.
- [ ] **District list loaded.** All 64 districts are built in (`js/store.js`, `DISTRICTS`). Confirm spelling with your users.
- [ ] **Firebase project created, Email/Password sign-in enabled, config pasted** into `js/firebase-config.js` (the site must not say "Demo mode").
- [ ] **`firestore.rules` published** (Firestore > Rules) and `npm run test:rules` passes against the emulator.
- [ ] **First admin created** by editing one user's `role` to `admin` in the Firebase console.
- [ ] **Site hosted over HTTPS** (GitHub Pages and Firebase Hosting both use HTTPS) and the hosting domain added to Authentication > Authorized domains.
- [ ] **Privacy review.** Confirm phone numbers are only shown as the rules allow: run acceptance tests 23, 24 and 29.
- [ ] **Security review.** No admin password shared; the Firebase console account uses two-step verification; `.gitignore` is in place.
- [ ] **Backup and restore tested.** Free plan: export data by script or copy by hand and restore into a test project. Scheduled exports need the Blaze plan.
- [ ] **Usage alerts.** Set a budget alert in Google Cloud so free-plan limits do not surprise you.
- [ ] **Acceptance tests** (`ACCEPTANCE-TESTS.md`) signed off by an owner, a vet and an administrator.
- [ ] Known limits understood: no SMS or email (SRS 1.4); reminders and auto-close run when someone opens the site.
