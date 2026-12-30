# Ignite Fest: Event Management Website (Project 44)

Plain HTML, CSS and JavaScript. No internet, install or server needed.

## Run it
Unzip and double-click `index.html` (Chrome, Edge or Firefox).
Organiser login: footer link, password `fest2026`.
Tests (needs Node.js): `node tests/test.js`

## Before you submit
1. Put your college name, city, email and phone in `data/config.js`.
2. If you change dates there, open Admin > Settings > **Reset demo data** (data is saved in the browser).

## Deploy
- Netlify: drag the project folder onto https://app.netlify.com/drop
- Vercel: push the folder to GitHub, import it, framework preset "Other", no build command.

**Warning: the admin login is a simulation, not real authentication.** The password is visible in the source code, and all data lives in one browser's localStorage. Never put real participant data here.

## Folder guide
| File | What it does |
|---|---|
| `data/` | config, 12 events, 8 speakers, 30 sessions, passes/sponsors, 40 sample registrations |
| `js/logic.js` | rules: time parsing, clashes, capacity, fees, eligibility, validation, attendance, CSV |
| `js/store.js` | localStorage |
| `js/public.js` | home, events, detail, schedule, speakers, gallery, sponsors, contact |
| `js/register.js` | registration form and waitlist |
| `js/ticket.js` | ticket, barcode, certificate, my registrations |
| `js/admin.js` | dashboard, participants, attendance, event CRUD, settings |
| `js/app.js` | page routing and separate public/admin navigation |
| `css/print.css` | clean ticket and badge printing |

## Organiser's guide
- **Dashboard:** counts, revenue, capacity, waitlist.
- **Participants:** search and filter, mark desk payments as paid, export CSV, print badges (both use the filtered list).
- **Attendance:** choose the event at your gate, then type the ID or scan the ticket barcode with a USB scanner. A second entry is rejected.
- **Events:** add, edit, delete. Events with active registrations cannot be deleted. Changing an event's time replaces its sessions with one session at the new time.
- **Settings:** change the cancellation cutoff, reset demo data.

## Demo script
1. Register, select Hackathon 24h: AI Seminar becomes blocked with the reason.
2. Robo Race is already full: show the waitlist button.
3. Finish a registration, print the ticket.
4. Mark it present twice in Attendance: the second is refused.
5. My registrations > Cancel: the seat is released.

## Design decisions (tell your examiner)
- The sample `use24` function in the problem sheet returns `NaN` for `"09:00+1"`, so overnight clashes are missed. `toMinutes` in `logic.js` fixes this, and times are compared on one timeline across days.
- Data files are `.js` instead of `.json` because browsers block loading JSON from a double-clicked file.
- Dates are in February 2027 so that registration and the countdown work now (the sheet's October 2026 dates have passed).
- Teams are stored per event (`teams`), so one person can join two team events. A team takes one unit of capacity.
- Pending (unpaid) registrations hold seats.
- The barcode is a real Code 39 barcode. The square "QR-style" block is decorative, as the sheet asks, and cannot be scanned.

## Viva answers
**73. How are overlaps detected and shared?** Two slots overlap if `aStart < bEnd && bStart < aEnd`. `findClashes` compares every pair. The schedule page calls it on the sessions you added; registration calls it through `eventClashes`. There is one implementation.

**74. Where is capacity enforced? What race condition exists?** The form disables full events, and on submit it re-reads storage and validates again. In a real multi-user system, two people could both read "1 seat left" and both save. The fix is a server with a database transaction or lock that checks and inserts in one step.

**75. Why is the login a simulation?** The check runs in the browser, so anyone can read the password or skip the check. Real authentication needs a server, hashed passwords (bcrypt or Argon2), HTTPS, secure session cookies, and a permission check on every admin request.

## Suggested split for 4 members
1. Data and public pages. 2. Registration and `logic.js`. 3. Tickets, my registrations, print. 4. Admin panel and tests.

## Not included
Camera QR scanning, leaderboard, feedback form and photo badges (stretch goals). Included stretch goals: certificate, WhatsApp share, sponsors page.
