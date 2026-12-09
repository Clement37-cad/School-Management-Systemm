# USTED Student Portal v2

A mobile-first student portal for the **University of Skills Training and Entrepreneurial Development (USTED), Kumasi Campus**. It is an upgrade of the earlier PHP and MySQL app. Students log in with their index number, register for courses, view results, pay fees and send requests. Staff and administrators manage students, review requests, mark attendance and export reports.

It runs on **Android, iOS (Expo Go) and the web** from one JavaScript code base. All data is stored in an on-device **SQLite** database that is created and filled with demo data on first launch.

> **Status:** v2.0.0, a fully offline demonstration build. Read [Known limitations](#known-limitations) before any real use.

## Contents

1. [Features](#features)
2. [Tech stack](#tech-stack)
3. [Getting started](#getting-started)
4. [Demo accounts](#demo-accounts)
5. [Project structure](#project-structure)
6. [Business rules](#business-rules)
7. [Automated login scripts](#automated-login-scripts)
8. [Documentation](#documentation)
9. [Testing](#testing)
10. [Team and contributions](#team-and-contributions)
11. [Working with Git](#working-with-git)
12. [Known limitations](#known-limitations)

## Features

**Student**
- Home dashboard: CGPA, fee balance, registered credits, today's classes, latest announcements
- Course registration with eligibility checks (fees paid, holds, credit load)
- Results by term with GPA, CGPA and degree classification; printable transcript
- Fees: invoices, payments (MoMo, cards, bank deposit), printable receipts
- Requests: Resits and ICs, Complaint, Medicals, Internship logbook (240-hour target)
- Course evaluation, timetable and attendance summary
- Profile (Personal, Programme and Security tabs), notifications, light and dark mode

**Staff and administrator**
- Analytics dashboard (students, fees, requests, registration)
- Student management: add, edit, registration hold, deactivate, reset password, delete (admin only)
- Request inbox: approve, reject or resolve with a response; the student is notified
- Attendance marking, announcements, CSV export of students, fees and results
- Open or close registration, audit trail (admin only)

**Security and quality**
- Salted SHA-256 password hashes, lockout after 5 failed logins (10 minutes)
- Password rules (8 or more characters, a letter and a number) with a strength meter
- Forgot-password flow (Email, SMS or Telegram) with a 6-digit code valid for 10 minutes
- Role-based access: students, staff and admin see only their own screens
- Audit log of sensitive actions; SQL uses parameters only
- Responsive layout: sidebar on tablets and web, drawer on phones

## Tech stack

| Area | Technology |
| --- | --- |
| Framework | React Native 0.88 with Expo SDK 58, React 19, react-native-web |
| Storage | expo-sqlite (on-device SQLite) |
| Security | expo-crypto (salted hashing, random codes) |
| Documents | expo-print and expo-sharing (PDF and CSV) |
| Test automation | Python with Playwright (web) and Appium (Android) |

## Getting started

You need [Node.js](https://nodejs.org) (LTS). For a phone, install **Expo Go** from the app store.

```bash
cd usted_portal
npm install
npx expo start
```

- Press **w** to open the web version, or scan the QR code with Expo Go. The phone and the computer must be on the same Wi-Fi.
- If you use a different Expo SDK in Expo Go, run `npm install expo@^<SDK number>` and then `npx expo install react react-native react-dom react-native-web @expo/metro-runtime expo-status-bar expo-sqlite expo-crypto expo-print expo-sharing react-native-safe-area-context @expo/vector-icons` so versions match.
- If something misbehaves after an update, clear the cache: `npx expo start -c`.
- Admin, Settings, *Reset demo data* restores the sample data at any time.

## Demo accounts

| Role | Username | Password |
| --- | --- | --- |
| Student | `5211041001` (has a failed course for the resit demo, about 70 percent of fees paid) | `student123` |
| Student | `5211041002` to `5211041010` | `student123` |
| Staff | `staff` | `staff123` |
| Admin | `admin` | `admin123` |

## Project structure

```
usted_portal/
├── App.js                      Entry point, providers, role-based routing
├── app.json, package.json      Expo configuration and dependencies
├── assets/                     Logo and images
├── auto_login.py               Web auto-login and menu tour (Playwright)
├── auto_login_phone.py         Phone auto-login and menu tour (Appium, Android)
├── docs/                       SRS, UML diagrams and design documentation (PDF)
├── TEAM_WORK_PLAN.md           Work division and Git workflow for the group
├── .github/CODEOWNERS          Who owns which files
└── src/
    ├── config.js               Institution settings and business rules
    ├── theme.js                Portal colours (maroon, teal, blue)
    ├── context/AppContext.js   Theme, toast messages, signed-in user
    ├── navigation/             Router, menus per role, screen registry
    ├── components/             ui.js (UI kit), Shell.js (drawer/sidebar), RequestList.js
    ├── utils/                  gpa, security, format, validate, hooks, share, documents
    ├── db/
    │   ├── database.js         Schema, migrations, transactions, audit and notify helpers
    │   ├── seed.js             Demo data
    │   ├── repo.js             Entry point that re-exports the modules below
    │   └── modules/            All SQL, one file per area:
    │       ├── auth.js         Login, session, password change and reset
    │       ├── students.js     Students and terms
    │       ├── admin.js        Announcements, dashboard stats, reports, audit trail
    │       ├── academics.js    Registration, results, evaluation, timetable, attendance
    │       ├── finance.js      Invoices and payments
    │       └── requests.js     Requests, internship logbook, notifications
    └── screens/
        ├── (student screens)   Login, Home, Registration, Results, Fees, ...
        └── admin/              AdminHome, AdminStudents, AdminRequests, AdminAttendance, ...
```

All database access goes through `src/db/`. Screens never run SQL, so the data layer can later be replaced by API calls without changing the screens.

## Business rules

All rules are in `src/config.js` and can be changed there.

| Rule | Value |
| --- | --- |
| Fees paid before registration | at least 60 percent |
| Credit load per semester | 15 to 24 |
| Failed logins before lockout | 5 (locked for 10 minutes) |
| Reset code validity | 10 minutes, single use |
| Resit fee | GHS 50 per course |
| Internship target | 240 hours |
| Pass mark | grade point of 1.5 or more |
| Degree classes (CGPA) | First 3.6, Second Upper 3.0, Second Lower 2.5, Third 2.0, Pass 1.5 |

## Automated login scripts

Two Python scripts open the app, type the index number and password by themselves, log in and click through every menu item for the role. They use the demo accounts by default.

**Web** (`auto_login.py`, uses Playwright):

```bash
pip install playwright
playwright install chromium
npx expo start --web            # in one terminal
python auto_login.py            # in another terminal
python auto_login.py --user admin --password admin123
python auto_login.py --start-app --project "C:\path\to\usted_portal"
```

**Android phone** (`auto_login_phone.py`, uses Appium and Expo Go):

```bash
pip install Appium-Python-Client
npm install -g appium
appium driver install uiautomator2
```

Turn on USB debugging on the phone, plug it in (`adb devices` should list it), then use three terminals: `npx expo start`, `appium`, and `python auto_login_phone.py --expo-url exp://<your-PC-IP>:8081`. Full setup notes are at the top of the script.

Options common to both: `--user`, `--password`, `--no-tour`. For the phone script to find the menu button reliably, `IconButton` in `src/components/ui.js` should have `accessibilityLabel={name}`.

## Documentation

The `docs/` folder holds **USTED_Portal_SRS_UML_Design.pdf** (30 pages):

- **Part A:** requirements and the final Software Requirements Specification (IEEE 830 style): about 90 numbered functional requirements, non-functional requirements, 12 business rules and known limitations
- **Part B:** 13 UML diagrams: use case, class, entity-relationship, sequence (login, registration, request review, password reset), activity, state (request, account, invoice), component and deployment
- **Part C:** design documentation: architecture, modules, database tables, access control, security, algorithms, UI, error handling, test cases and a requirements-to-code traceability table

## Testing

- **Manual test cases:** 16 cases (TC-01 to TC-16) are listed in the design document, section C10, covering login, lockout, registration limits, payments, requests, password reset and exports.
- **Automated smoke tests:** the two login scripts above check that login works and every menu screen opens.
- **Suggested next step:** add unit tests for `gpa.js`, `security.js` and the business rules in `src/db/modules/`.

## Team and contributions

Work is split by feature area so every member owns their files. Details, tasks and the Git workflow are in [TEAM_WORK_PLAN.md](TEAM_WORK_PLAN.md).

| Member | GitHub | Area | Main files |
| --- | --- | --- | --- |
| Member 1 (lead) | @ | Foundation, login, security | `App.js`, `config.js`, `navigation/`, `security.js`, Login and Forgot Password screens, `modules/auth.js` |
| Member 2 | @ | Database and admin tools | `database.js`, `seed.js`, `modules/students.js`, `modules/admin.js`, Admin Home, Students, Announcements, Reports |
| Member 3 | @ | Academics | Home, Registration, Results, Timetable, Evaluation, Profile, Attendance, `gpa.js`, `documents.js`, `modules/academics.js` |
| Member 4 | @ | Finance and requests | Fees, Resits, Complaint, Medicals, Internship, Notifications, Admin Requests, `modules/finance.js`, `modules/requests.js` |
| Member 5 | @ | UI, testing, documentation | `ui.js`, `Shell.js`, automation scripts, `docs/`, this README |

Fill in names and GitHub usernames, and update `.github/CODEOWNERS` with the same usernames.

## Working with Git

1. Never commit straight to `main`. Create a branch: `feature/<name>-<task>`.
2. Make small commits with clear messages, for example `feat(auth): force password change at first login`.
3. Set your own name and the e-mail of your GitHub account, so your commits are credited to you:
   ```bash
   git config user.name "Your Name"
   git config user.email "your-github-email@example.com"
   ```
4. Open a pull request. A teammate reviews it before it is merged (1 reviews 2, 2 reviews 3, 3 reviews 4, 4 reviews 5, 5 reviews 1).
5. Link the pull request to an issue (`Closes #12`).

## Known limitations

This build is fully offline, so some parts are demonstrations and must change before real use:

1. **Authentication and data:** the database lives on each device, so login checks are not a real security boundary and data is not shared. A production portal needs a server API and central database with bcrypt or argon2 and server-side permission checks. Because all SQL is in `src/db/`, the functions can be swapped for API calls without changing the screens.
2. **Payments:** the Fees screen only records a payment locally. Connect a real MoMo or card gateway on the server.
3. **Password reset codes:** shown on screen in demo mode. Send them through an SMS, e-mail or Telegram provider.
4. **Default passwords:** the seeded demo passwords, the demo hint on the login screen and the default `student123` for new or reset students must be changed or removed. A forced password change at first login is recommended.

## Credits

Built by the USTED group project team (see [Team and contributions](#team-and-contributions)). Original PHP and MySQL application: `usted_php`.
