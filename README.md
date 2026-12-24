# Centa

![License: MIT](https://img.shields.io/badge/License-MIT-7b5cb8.svg)
![Platform: Android](https://img.shields.io/badge/platform-Android-0078D6.svg)
![Built with Capacitor](https://img.shields.io/badge/built%20with-Capacitor-47848F.svg)

**A private personal finance tracker for Android.** Log what comes in, what goes out
and what you save, plan budgets, goals and bills, and see where your money went, in
English or Brazilian Portuguese.

Your money, your data, on your phone. Centa has no servers, no account, no ads and no
tracking. It is free and open source.

---

## Install

Centa isn't on the Play Store. You install it from this page with
[Obtainium](https://obtainium.imranr.dev), a free app that installs apps straight from
GitHub and tells you when there's an update.

1. Install Obtainium from [its website](https://obtainium.imranr.dev) or F-Droid.
2. In Obtainium, tap **Add app**, paste `https://github.com/Gativrek/centa-finance`
   and tap **Add**.
3. Tap **Install**. Android will ask you to allow Obtainium to install apps; allow it.

From then on, Obtainium checks for new versions and updates Centa in place. Your data
stays.

Prefer not to use Obtainium? Download the `.apk` from the
[latest release](https://github.com/Gativrek/centa-finance/releases/latest) and open it
on your phone. You'll have to come back here for updates.

---

## Features

- **Fast entry:** a keypad-first sheet for expenses, income and savings
- **Home:** running balance, what's free to spend this month, upcoming bills, budgets at risk
- **Plan:** monthly budgets (with optional rollover), savings goals, recurring bills and paychecks
- **Investments:** an optional tab with what they are worth and earned, CDI estimates included
- **Insights:** spending by category and by card, the last 6 months, month-end projection, a yearly review
- **Cards and payment methods,** including credit-card installments (1x to 12x)
- **Profiles:** separate finances, such as personal and business
- **Sprouty** (Brotinho in Portuguese): an optional companion who comments on your month, in the tone you choose
- **Privacy:** PIN or fingerprint lock, open with amounts hidden, password-protected backups
- **Backups:** to a file, or automatically to your own Google Drive
- **Import and export:** CSV import from a bank statement, CSV and PDF reports
- **Two currencies:** show amounts in a second currency at live rates
- **Light and dark themes** with accent colors
- **Works offline**

---

## Development

Centa is a plain HTML/CSS/JavaScript web app wrapped as an Android app with
[Capacitor](https://capacitorjs.com/). There is no framework and no bundler: the
browser loads the files in `www/` directly.

### Run it in a browser

```bash
npx serve www
```

Edit a file in `www/`, refresh the browser.

### Build for Android

```bash
npm install
npx cap add android      # first time only: generates android/
npx cap sync android     # copies www/ into the Android project
cd android && ./gradlew assembleRelease
```

Release builds are signed with a key that isn't in this repo, so your own build can't
update an install from the releases page (Android refuses a different signature).

### Releasing

`scripts/release.sh <version>` bumps the version, builds and signs the APK, tags the
commit and publishes a GitHub release with the APK attached. Obtainium picks it up from
there.

### How the code is organised

- **One page, one global scope.** Every screen and sheet lives in `www/index.html`.
  The JavaScript in `www/js/` loads as ordinary `<script>` tags, not modules, so a
  function in one file can be called from any other and from inline `onclick=`.
  `data.js` loads first (the `state` object and the `KEYS` storage map); `boot.js`
  loads last (the single `DOMContentLoaded` handler).
- **No reactivity.** Change `state`, call `save()`, call the right `render…()`.
- **Storage.** Everything is JSON in `localStorage`. Every key is declared once in
  `KEYS` in `data.js`, and the values never change, because existing installs depend on
  them. Per-profile data is namespaced by `storeKey()` in `profiles.js`.
- **Two languages.** Every user-facing string has an English and a Portuguese entry in
  `i18n.js`.

| File | Responsibility |
|---|---|
| `data.js` | `state`, categories, the `KEYS` storage map |
| `i18n.js` | EN/PT strings, `tr()`, category and payment-method lookups |
| `icons.js` | Line-icon set and icon pickers |
| `profiles.js` | Profiles, `save()` / `load()`, per-profile storage |
| `settings.js` | Currencies, live exchange rates, theme and accent, the You page |
| `invest-math.js`, `invest.js` | Investments: CDI estimates and the maths; the Plan tab, its sheet and settings |
| `lock.js` | PIN and fingerprint lock, erase data |
| `core.js` | Helpers (money, dates, ids), hidden amounts, navigation |
| `dashboard.js` | Home |
| `transactions.js` | Activity: list, calendar, search, delete |
| `entry.js` | The add/edit sheet, installments |
| `plan.js` | Plan: budgets, goals, rollover, custom categories |
| `plan-sheet.js` | The add/edit sheet for budgets, goals and bills |
| `charts.js` | Insights |
| `review.js` | Year in review |
| `sprouty.js` | Sprouty: when he shows up, his card, pop-up, recap and settings |
| `sprouty-lines.js` | What Sprouty says, in four tones (EN/PT) |
| `sprouty-art.js` | Sprouty's drawing |
| `methods-recurring.js` | Cards and payment methods, recurring bills and income |
| `backup.js` | Toasts, file backup and restore, Google Drive backup |
| `csv.js` | CSV import |
| `pdf.js` | PDF monthly report |
| `edit.js` | Icon picker, duplicate, move to profile, onboarding |
| `boot.js` | Startup; loads last |

---

## License

[MIT](LICENSE) © Gabriel Vieira
