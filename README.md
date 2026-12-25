# Attendance Tracker — Student Attendance & In-App Notification Portal

A modern, zero-dependency full-stack web application for tracking student attendance (**Present**, **Late**, **Absent**), managing student and teacher accounts, visualizing attendance zones, and delivering **in-app + browser desktop notifications**, backed by a persistent JSON database (`database.json`).

---

## Dashboard Previews

### 1. Home Portal & Attendance Overview
![Home Portal](screenshots/home-portal.jpg)

### 2. Teacher Dashboard & Shortage Watchlist
![Teacher Dashboard](screenshots/teacher-dashboard.jpg)

### 3. Mark Daily Attendance & Late Mark Section
![Mark Daily Attendance](screenshots/mark-attendance.jpg)

### 4. Student Portal & In-App Notification Inbox
![Student Portal and Notifications](screenshots/student-portal.jpg)

---

## Technology Stack (What We Are Using)

| Layer | Technologies & APIs Used |
| --- | --- |
| **Markup & Layout** | HTML5 (`index.html`) |
| **Styling & UI** | Vanilla CSS3 (`style.css`) — CSS Custom Properties, Grid, Flexbox, Light/Dark theme switcher |
| **Frontend Logic** | Vanilla JavaScript ES6+ (`script.js`) — SPA routing, conic-gradient donut charts, CSV export, JSON backup/restore |
| **Notifications** | In-App Notification Bell & Inbox + Browser **Web Notifications API** (`Notification.requestPermission`, live 5s polling) |
| **Backend Server** | Node.js built-in modules (`http`, `fs`, `path` in `server.js`) — zero external `npm` dependencies |
| **Database** | File-backed JSON storage (`database.json` synced via `GET /api/db` and `PUT /api/db`, with `localStorage` fallback) |
| **Fonts & Icons** | Google Fonts (`Inter`, `JetBrains Mono`) and inline SVG icons |

---

## Codebase & Lines of Code Breakdown

| File | Purpose | Lines of Code | Size |
| --- | --- | ---: | ---: |
| [`script.js`](script.js) | Frontend SPA views, attendance math, late marking, notifications, charts, CSV/JSON export | 1,867 | 79,851 bytes |
| [`style.css`](style.css) | Responsive design system, Light/Dark theme variables, cards, tables, notification styles | 583 | 20,846 bytes |
| [`server.js`](server.js) | Zero-dependency Node HTTP server & `/api/db` JSON persistence endpoints | 93 | 3,045 bytes |
| [`database.json`](database.json) | Persistent JSON database (students, teachers, subjects, sessions, notifications) | 1,231 | 30,319 bytes |
| [`index.html`](index.html) | Application HTML shell and font imports | 31 | 1,171 bytes |
| [`README.md`](README.md) | Project documentation, previews, stack, and codebase metrics | 81 | — |
| **Total** | **All 6 project files** | **3,886** | — |

---

## Key Features

- **Role-Based Sign In & Teacher-Managed Accounts:** Main login is Sign In only (no public registration). Signed-in teachers register both **Students** and **Teachers** from the **Accounts** tab.
- **Student Profile & Picture Upload:** Logged-in students can open **Profile** (from the header tab or profile pill) to upload, crop, update, or remove a profile photo stored directly in `database.json`.
- **Teacher Dashboard:** Cohort KPIs, per-subject attendance cards (`SUB-101`–`SUB-105`), zone donut chart, and a **Shortage Watchlist** with one-click **Notify** actions.
- **3-State Attendance + Late Mark Section:** Mark students **Present**, **Late**, or **Absent** with group/status filters, search, bulk buttons, and a dedicated **Late Mark Section** with quick-add dropdown and removable chips.
- **In-App & Browser Desktop Notifications:** Teachers send predefined alerts (**Continuous Late**, **Warning 75%–79.9%**, **Below 75%**) to individual students or groups; students receive unread bell badges, inbox controls, and live desktop popups.
- **Reports & Data Portability:** Filterable attendance matrix, CSV export, JSON backup/restore, and database reset.

---

## Attendance Zones

- **Safe:** 80% and above
- **Warning:** 75% to below 80%
- **Shortage:** Below 75%

---

## How to Run

1. Start the Node server (no `npm install` needed):
   ```bash
   node student-attendance-system/server.js
   ```
2. Open **http://localhost:8765** in your browser.

### Teacher Login
- **Username:** `prof_sharma`
- **Password:** `5555`
- Public self-registration is disabled. Teachers can register new students and new teachers inside the Teacher Portal (**Accounts** tab).
