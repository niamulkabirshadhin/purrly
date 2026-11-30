# Purrly: Pet Health Passport and Urgent Blood Donation

> Capstone project, Software Engineering, Daffodil International University
> **Live website:** [https://niamulkabirshadhin.github.io/purrly/login.html](https://niamulkabirshadhin.github.io/purrly/login.html)  
> **Repository:** [github.com/niamulkabirshadhin/purrly](https://github.com/niamulkabirshadhin/purrly)

Purrly lets pet owners keep every animal's vaccine history in one passport, lets approved veterinarians verify the records,
sends in-app reminders three days before a booster is due, and helps clinics find blood donors (dogs and cats) quickly.
Phone numbers are shown only to the people allowed to see them.

## Team and contributions

| Member | Student ID | GitHub | Role |
|---|---|---|---|
| Md. Niamul Kabir Shadin | 232-35-455 | [@niamulkabirshadhin](https://github.com/niamulkabirshadhin) | Owner side, UI design, hosting |
| Md. Sanjid Reza | 232-35-272 | [@sanjidreza](https://github.com/sanjidreza) | Blood donation, vet, admin, security rules, testing |

### Md. Niamul Kabir Shadin (232-35-455)
- Registration and login: `login.html`; phone number to login ID, 5-failure / 15-minute lock
- Home dashboard: `index.html`
- My pets: `pets.html`; add, edit and delete pets; unique Pet ID that is never reused
- Pet health passport: `passport.html`; vaccine records, status (Up to date / Due soon / Overdue), reminders three days before the due date
- Design and layout: `css/style.css`, `js/ui.js`; mobile-friendly pages, pop-ups and messages
- Firebase project setup, `js/firebase-config.js`, GitHub repository, GitHub Pages hosting, README, journal and Notion

### Md. Sanjid Reza (232-35-272)
- Blood donor registration: `donor.html`; six-item eligibility checklist
- Urgent blood requests: `urgent.html`; create, respond, close; maximum 3 open requests, 48-hour auto-close
- Vet page: `vet.html`; search by Pet ID and verify vaccine records
- Admin panel: `admin.html`; approve vets, enable or disable users, manage requests, settings, audit log
- Database security rules: `firestore.rules`; who can read and write what, phone-number privacy
- Tests and documents: `tests/`, `docs/DATA-MODEL.md`, `docs/ACCEPTANCE-TESTS.md`

Every change is recorded in the Git history (`git log`, or the **Commits** and **Insights → Contributors** pages on GitHub).
The day-by-day work is in [JOURNAL.md](JOURNAL.md) and is mirrored in our Notion page: [PASTE NOTION LINK HERE].

## Features (from the SRS)
- Phone-number and password accounts for pet owners and veterinarians, plus an administrator role (FR-01 to FR-03)
- Pets of any species with a unique Pet ID that is never reused; pet passport with vaccine history (FR-04 to FR-06)
- Unverified / Verified vaccine records, verified by an approved vet (FR-06, FR-18)
- Reminders and notifications (FR-07 to FR-09), Home dashboard (FR-08)
- Blood donor registration with a six-item eligibility checklist (FR-10, FR-11)
- Urgent blood requests, matching, accept/decline, contact numbers revealed only after a donor accepts (FR-12 to FR-17)
- Admin tools: approve/suspend vets, manage requests and users, audit log, editable settings (FR-19)
- Form validation and helpful empty states (FR-20)

## Technology
HTML, CSS, JavaScript · Firebase Authentication and Cloud Firestore (database) · GitHub Pages (hosting)

## Run it on your computer
1. Open the folder in VS Code and install the **Live Server** extension.
2. Right-click `login.html` → **Open with Live Server**.
3. With `js/firebase-config.js` set to `null` it runs in **demo mode** (fake data kept in the browser). Demo accounts:
   owner `01711111111` / `pass1234`, vet `01822222222` / `pass1234`, admin `01933333333` / `admin1234`.
4. To use the real database, follow [docs/FIREBASE-SETUP.md](docs/FIREBASE-SETUP.md).

## Project structure
| Path | What |
|---|---|
| `login.html`, `index.html`, `pets.html`, `passport.html`, `donor.html`, `urgent.html`, `vet.html`, `admin.html` | The 8 pages |
| `js/store.js` | Data layer and business rules |
| `firestore.rules` | Database security rules |
| `docs/` | Data model, acceptance tests, release checklist, Firebase setup |
| `tests/` | Automated tests |
| `JOURNAL.md` | Daily work journal |

## Known limits
No SMS or email (SRS 1.4). Reminders and the 48-hour auto-close run when someone opens the site because there is no server.