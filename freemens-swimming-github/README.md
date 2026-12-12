# Freemen’s Swimming

A static six-lane manual swimming meet timer. No build, dependencies, database, API keys or account required.

## Publish with GitHub Pages

1. Create a new repository called `freemens-swimming` under your GitHub account. Public repositories work with GitHub Free. Do not put any real pupil names, meet CSVs, backups or results in the repository.
2. Upload the contents of this folder (not the enclosing folder or ZIP), including `index.html`, `sw.js`, manifest, icons, `swimming-template.csv` and `CNAME`. Commit to `main`. `.nojekyll` is optional for this static app.
3. Repository Settings → Pages → Build and deployment → Deploy from a branch → `main` → `/(root)` → Save.
4. The included `CNAME` reserves the intended hostname `swimming.freemens-scoreboard.co.uk` for this project. In Pages → Custom domain, enter that exact hostname if it is not already shown. Verify ownership in GitHub account Settings → Pages if not already verified.
5. In Cloudflare DNS for `freemens-scoreboard.co.uk`, add a CNAME named `swimming` with target `YOUR-GITHUB-USERNAME.github.io` (no path, no `https://`). Set DNS only initially. Do not change your existing apex, www or scoreboard records. If your account is `jbeaumont-coach`, the target is `jbeaumont-coach.github.io`; verify your actual repository owner first.
6. Once GitHub validates DNS and provisions a certificate, enable Enforce HTTPS. Visit https://swimming.freemens-scoreboard.co.uk. GitHub's official instructions: https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site

For a test without a custom domain, remove the CNAME file and clear any custom domain in Pages settings. The standard project URL will depend on your existing GitHub Pages configuration. You can also open `index.html` directly for a basic local trial, but local file browser storage and offline installation may be limited.

## Prepare a meet

- Open Race schedule → Download CSV template. Keep the header row and replace the sample races. Save as comma-separated UTF-8 CSV from Excel.
- Each row is one race. Row order is running order. Race Number is a label, not a sort key. Heat and Scheduled Time can be blank. Each lane has one name cell; use team name for a relay. Blank lanes can still be manually timed. Example names are fictional placeholders.
- Import schedule CSV. Choose Replace meet for a fresh schedule (destructive confirmation), or Append to retain existing races and results. Invalid CSV is rejected before changing the meet.
- Edit pending races to change names, swap lanes, add a swimmer, change event/heat, or insert more races. Use arrows to reorder adjacent pending races. Select any pending race when the timer is stopped. Adding a race from the timer selects the new race; from the schedule it retains the selection.

## On poolside

- Start Race when the starter signals. Tap lane buttons or use keyboard 1–6 to capture elapsed time and finish order. A lane records only once.
- Undo Last Finish removes the latest tap; tap the correct lane afterwards. Reset Timer clears this race's times and returns it to ready without changing swimmers or advancing.
- End Race stores the result. If fewer than six lanes are recorded, confirm the end. Unpressed lanes have no recorded time or rank. Next Race selects the next pending race; skipped races can be restored in the schedule.
- Completed results are read-only in this version. Use the exported CSV to correct official results if required; DQ/DNS/DNF flags, splits and house scoring are not implemented.
- Use Results & backup to export all recorded finishers as CSV, including names, event, heat, lane, order, timestamp and times in numeric seconds and formatted time. An in-progress race is labelled accordingly. A JSON backup retains the entire meet and can restore it on another device. Export periodically.

## Device and privacy notes

- Names and results are kept in the current browser's localStorage, not sent to a server. The website itself is public; no authentication or sync. Use a school-approved device, one timing tab, and private approved storage for CSV and backups. Do not commit actual pupil data to GitHub.
- Data from the previous standalone timer is not automatically migrated. Back it up separately if needed. Changing domain/browser or using a new home-screen app may use separate storage.
- On an iPad, open the HTTPS site in Safari, Share → Add to Home Screen. After the app reports Offline-ready, test in airplane mode before the meet. Wake lock is requested during a race when supported. No guarantee of browser storage retention; backup regularly.
- The stopwatch uses a monotonic browser clock while open. If a running race is restored after reload, it reconstructs elapsed time from the wall clock and warns you. Manual timing is limited by human reaction time and is not electronic touchpad timing.
- When deploying an updated version, change CACHE in sw.js to a new version. Finish the current meet before updating.

## Validation

Core interactions tested in Chromium with the HTML injected into a test page and mock browser storage: import/replace, lane swap/addition, finish order, reset, undo, end, export exclusion of unclicked lanes, next/add race, malformed CSV, storage writes, and backup/restore. Live hosting, real browser persistence across navigation, installation and service-worker offline reload could not be verified in the restricted environment; test those on the intended iPad before use.
