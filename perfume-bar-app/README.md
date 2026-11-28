# Make My Own perfume bar: staff app (Android)

The app the shop staff use to take orders from the QR form, make trial
batches, name each customer's fragrance and print the bill.

- `www/`: the app itself (one HTML file, plus `config.js` with the Google script URL)
- `resources/`: app icon and splash screen
- The APK is built by GitHub Actions (`.github/workflows/perfume-apk.yml`)
  on every push to the `perfume-bar-app` branch. Download it from the
  repo's **Releases** page.

## Where the data lives
Nothing is stored in this repo. Formulas, bills, settings and orders live in
the owner's Google Drive ("Perfume Formula Register" sheet and "Perfume Bills"
folder), reached through a private Google Apps Script web app. Each phone
connects once with the script URL and the shop key (kept private, not here).

## Installing on a phone
1. Open the latest release on your phone and download the `.apk` file.
2. Open it and allow "Install unknown apps" for your browser when Android asks.
3. Open **Make My Own**, go to Settings → App connection, enter the shop key.

Builds are signed with a temporary debug key, so to install a newer build,
uninstall the old app first (no data is lost: everything is in Google Drive).
