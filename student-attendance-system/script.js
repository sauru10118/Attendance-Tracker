const $ = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

const STORAGE_KEY = 'attendance-tracker-v4';
const THEME_KEY = 'attendance-theme';
const SAFE = 80;
const MIN = 75;

const SUBJECTS = [
  ['SUB-101', 'Mathematics & Logic', 'A & B', 24, 'Prof. Rajesh Sharma'],
  ['SUB-102', 'Data Structures', 'A & B', 22, 'Prof. Rajesh Sharma'],
  ['SUB-103', 'Object Oriented Programming', 'A', 26, 'Dr. Meenakshi Verma'],
  ['SUB-104', 'Operating Systems', 'A & B', 20, 'Prof. Arvind Kulkarni'],
  ['SUB-105', 'Database Systems', 'B', 18, 'Dr. Meenakshi Verma']
];

const ICONS = {
  logo: `<svg width="36" height="36" viewBox="0 0 36 36" aria-hidden="true">
    <defs>
      <linearGradient id="lg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#6d1a2e"/>
        <stop offset="100%" stop-color="#4e0f1f"/>
      </linearGradient>
    </defs>
    <rect width="36" height="36" rx="10" fill="url(#lg)" stroke="#d4af63" stroke-width="1.5"/>
    <path d="M10 18.5l5.5 5.5L26 13" fill="none" stroke="#fdfaf5" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`,
  sun: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>`,
  moon: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`,
  users: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
  chart: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/></svg>`,
  shield: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>`,
  alert: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>`,
  bell: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>`
};

function seed() {
  const teachers = [
    {
      username: 'prof_sharma',
      name: 'Prof. Rajesh Sharma',
      roleTitle: 'Instructor',
      email: '',
      password: '5555'
    }
  ];

  const sessions = Object.fromEntries(SUBJECTS.map(([code]) => [code, []]));
  return { students: [], teachers, sessions, notifications: [] };
}

function loadDb() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return seed();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed.students) || !SUBJECTS.every(c => Array.isArray(parsed.sessions?.[c[0]]))) {
      return seed();
    }
    if (!Array.isArray(parsed.teachers) || !parsed.teachers.length) parsed.teachers = seed().teachers;
    if (!Array.isArray(parsed.notifications)) parsed.notifications = [];
    return parsed;
  } catch {
    return seed();
  }
}

let db = loadDb();
let dbApiConnected = false;

let user = null;
let page = 'home';
let authRole = 'student';
let course = 'SUB-101';
let date = today;
let draft = null;
let query = '';
let groupFilter = 'ALL';
let markStatusFilter = 'ALL';
let zoneFilter = 'ALL';
let studentLogCourse = 'ALL';
let pendingDelete = null;

const ALERT_FORMATS = {
  late: {
    label: 'Continuous Late',
    hint: 'Compulsory punctuality order',
    title: 'OFFICIAL ORDER: CONTINUOUS LATE ARRIVALS ({{id}})',
    message:
      'Student Name: {{name}} | Student ID: {{id}} | Group: {{group}}\n' +
      'Attendance Record: {{got}} / {{held}} Sessions Attended ({{overall}}) | Total Late Marks: {{lateCount}}\n' +
      'Violation Classification: Repeated Tardiness Notice\n' +
      'Mandatory Order: Report to every scheduled session before commencement time without exception.\n' +
      'Compulsory Instruction: Subsequent late arrivals will be treated as unexcused absences for disciplinary review.\n' +
      'Immediate Compliance: Acknowledge this directive upon receipt and maintain strict punctuality effective immediately.'
  },
  warn: {
    label: 'Warning (75%–79.9%)',
    hint: 'Mandatory attendance directive',
    title: 'OFFICIAL DIRECTIVE: ATTENDANCE WARNING ({{overall}})',
    message:
      'Student Name: {{name}} | Student ID: {{id}} | Group: {{group}}\n' +
      'Attendance Record: {{got}} / {{held}} Sessions Attended ({{overall}}) | Late Marks: {{lateCount}}\n' +
      'Status Classification: Warning Zone (75.0% to below 80.0%) | Allowed Buffer: {{margin}} session(s)\n' +
      'Mandatory Order: Uninterrupted attendance in all upcoming lectures and practicals is hereby compulsory.\n' +
      'Compulsory Instruction: Any further absence will immediately drop your standing below the 75.0% mandatory cutoff.\n' +
      'Immediate Compliance: Submit written justification to the course instructor for all prior absences without delay.'
  },
  short: {
    label: 'Below 75%',
    hint: 'Compulsory shortage order',
    title: 'COMPULSORY ORDER: CRITICAL ATTENDANCE SHORTAGE ({{overall}})',
    message:
      'Student Name: {{name}} | Student ID: {{id}} | Group: {{group}}\n' +
      'Attendance Record: {{got}} / {{held}} Sessions Attended ({{overall}}) | Late Marks: {{lateCount}}\n' +
      'Affected Shortage Subjects (Below 75.0%): {{shortSubjects}}\n' +
      'Mandatory Order: Attend the next {{needed}} consecutive session(s) without a single absence to restore 75.0%.\n' +
      'Compulsory Instruction: Non-compliance with this order will result in automatic disqualification from assessment eligibility.\n' +
      'Immediate Compliance: Report in person to your instructor within 24 hours and execute an attendance recovery undertaking.'
  }
};

let notifTargetMode = 'single'; // 'single' | 'short' | 'warn' | 'late'
let notifStudentId = db.students[0]?.id || '';
let notifFormat = 'short';
let pollTimer = null;
let knownNotifIds = new Set();

function initTheme() {
  const saved = localStorage.getItem(THEME_KEY);
  const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches;
  document.documentElement.setAttribute('data-theme', saved || (prefersDark ? 'dark' : 'light'));
}
initTheme();

function toggleTheme() {
  const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  try { localStorage.setItem(THEME_KEY, next); } catch {}
  header();
}

function toast(message, type = 'info') {
  const box = $('#toast-container');
  if (!box) return;
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = message;
  box.appendChild(el);
  setTimeout(() => el.remove(), 4200);
}

function syncDbToServer() {
  if (!dbApiConnected) return;
  fetch('/api/db', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(db)
  }).catch(() => {});
}

function persist(message, type = 'success') {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    if (!dbApiConnected) toast('Saved in session only. Download a JSON backup to keep changes.', 'info');
  }
  syncDbToServer();
  if (message) toast(message, type);
}

function normMark(val) {
  if (val === 'late') return 'late';
  return val === 'absent' || val === false ? 'absent' : 'present';
}

function stat(id, code) {
  let held = 0, got = 0, late = 0;
  (code ? [code] : SUBJECTS.map(c => c[0])).forEach(c => {
    db.sessions[c].forEach(s => {
      if (id in s.marks) {
        held++;
        const m = normMark(s.marks[id]);
        if (m === 'present' || m === 'late') got++;
        if (m === 'late') late++;
      }
    });
  });
  const pct = held ? (got / held) * 100 : null;
  const zone = pct === null ? 'none' : pct < MIN ? 'short' : pct < SAFE ? 'warn' : 'safe';
  return { held, got, late, pct, zone };
}

function subjectStats(code) {
  const stats = db.students.map(s => stat(s.id, code)).filter(t => t.pct !== null);
  const avg = stats.length ? stats.reduce((sum, t) => sum + t.pct, 0) / stats.length : null;
  const zone = avg === null ? 'none' : avg < MIN ? 'short' : avg < SAFE ? 'warn' : 'safe';
  return { sessions: db.sessions[code].length, avg, zone };
}

const fmt = p => (p === null ? '—' : (Math.floor(p * 10) / 10).toFixed(1) + '%');
const ZONE_LABEL = { safe: 'Safe', warn: 'Warning', short: 'Shortage', none: 'No Classes' };
const badge = t => `<span class="z ${t.zone}">${ZONE_LABEL[t.zone]} · ${fmt(t.pct)}</span>`;

function advice(t) {
  if (t.pct === null) return 'No classes recorded yet';
  if (t.pct < MIN) {
    const need = Math.ceil((MIN * t.held - 100 * t.got) / (100 - MIN));
    return `Attend next <strong>${Math.max(1, need)}</strong> class${need > 1 ? 'es' : ''} to reach 75%`;
  }
  const canMiss = Math.floor((100 * t.got - MIN * t.held) / MIN);
  if (t.zone === 'warn') return `Borderline — can miss ${Math.max(0, canMiss)} before dropping under 75%`;
  return `Healthy — buffer of ${Math.max(0, canMiss)} class${canMiss === 1 ? '' : 'es'} above 75%`;
}

function donutChart(stats, title, centerSub = 'Records') {
  const counts = ['safe', 'warn', 'short'].map(z => stats.filter(t => t.zone === z).length);
  const total = counts[0] + counts[1] + counts[2];
  const denom = total || 1;
  const a = (counts[0] / denom) * 100;
  const b = a + (counts[1] / denom) * 100;
  const bg = total
    ? `conic-gradient(var(--safe) 0 ${a}%, var(--warn) ${a}% ${b}%, var(--short) ${b}% 100%)`
    : `conic-gradient(var(--line) 0 100%)`;

  return `
    <div class="card">
      <div class="card-header">
        <h2>${title}</h2>
        <span class="tag">${total} evaluated</span>
      </div>
      <div class="pie-wrap">
        <div class="pie" role="img" aria-label="Safe ${counts[0]}, Warning ${counts[1]}, Shortage ${counts[2]}" style="background:${bg}">
          <div class="pie-hole">
            <strong>${total}</strong>
            <span>${esc(centerSub)}</span>
          </div>
        </div>
        <div class="legend-list">
          <div class="legend-item">
            <span class="legend-left"><span class="dot" style="background:var(--safe)"></span>Safe (≥ 80%)</span>
            <strong>${counts[0]}</strong>
          </div>
          <div class="legend-item">
            <span class="legend-left"><span class="dot" style="background:var(--warn)"></span>Warning (75%–79.9%)</span>
            <strong>${counts[1]}</strong>
          </div>
          <div class="legend-item">
            <span class="legend-left"><span class="dot" style="background:var(--short)"></span>Shortage (&lt; 75%)</span>
            <strong>${counts[2]}</strong>
          </div>
        </div>
      </div>
    </div>`;
}

const table = (head, rows) => `
  <div class="scroll">
    <table>
      <thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead>
      <tbody>${rows}</tbody>
    </table>
  </div>`;

function myNotifications(studentId) {
  return (db.notifications || []).filter(n => n.studentId === studentId);
}

function unreadCount(studentId) {
  return myNotifications(studentId).filter(n => !n.read).length;
}

function isSafeImageDataUrl(url) {
  return typeof url === 'string' && /^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(url);
}

function avatarHtml(student, sizeClass = 'avatar-sm') {
  const name = student?.name || '?';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const initials = ((parts[0]?.[0] || '') + (parts[1]?.[0] || '')).toUpperCase() || '?';
  if (student && isSafeImageDataUrl(student.avatar)) {
    return `<span class="avatar ${sizeClass}"><img src="${student.avatar}" alt="${esc(name)}"></span>`;
  }
  return `<span class="avatar ${sizeClass}" aria-hidden="true">${esc(initials)}</span>`;
}

function header() {
  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  const navItems = !user
    ? [
        ['home', 'Home'],
        ['help', 'Help']
      ]
    : user.role === 'teacher'
      ? [
          ['dash', 'Dashboard'],
          ['mark', 'Mark Attendance'],
          ['alerts', 'Notifications'],
          ['reports', 'Reports'],
          ['search', 'Accounts']
        ]
      : [
          ['report', 'My Attendance'],
          ['inbox', 'Notifications'],
          ['profile', 'Profile'],
          ['home', 'Overview'],
          ['help', 'Help']
        ];

  const unread = user?.role === 'student' ? unreadCount(user.id) : 0;
  const bellBtn = user?.role === 'student'
    ? `<button class="icon-btn bell-btn" data-go="inbox" title="Notifications" aria-label="Notifications (${unread} unread)">
        ${ICONS.bell}
        ${unread ? `<span class="bell-badge">${unread > 99 ? '99+' : unread}</span>` : ''}
      </button>`
    : '';

  const meStu = user?.role === 'student' ? db.students.find(s => s.id === user.id) : null;
  const userBadge = !user
    ? ''
    : user.role === 'student'
      ? `<button class="user-pill user-pill-btn" data-go="profile" title="Open My Profile">${avatarHtml(meStu, 'avatar-xs')}<span>${esc(user.name)} (${esc(user.id)})</span></button>`
      : `<span class="user-pill"><span class="user-dot"></span>${esc(user.name)}</span>`;

  $('#top').innerHTML = `
    <div class="header-inner">
      <button class="brand" data-go="${user ? (user.role === 'teacher' ? 'dash' : 'report') : 'home'}" aria-label="Attendance Tracker Home">
        ${ICONS.logo}
        <span class="brand-title">
          <span class="brand-name">Attendance Tracker</span>
          <span class="brand-sub">Student Attendance &amp; Alerts</span>
        </span>
      </button>
      <nav class="nav-wrap" aria-label="Main navigation">
        ${navItems.map(([k, label]) => `<button class="nav-btn ${page === k ? 'on' : ''}" data-go="${k}">${label}</button>`).join('')}
        ${bellBtn}
        ${userBadge}
        ${user ? `<button class="nav-btn" id="logout">Sign Out</button>` : `<button class="nav-btn nav-cta" data-auth-tab="student:login">Sign In</button>`}
        <button class="icon-btn" id="theme-toggle" title="Toggle light/dark theme" aria-label="Toggle theme">
          ${isDark ? ICONS.sun : ICONS.moon}
        </button>
      </nav>
    </div>`;
}

function footer() {
  $('#site-footer').innerHTML = `
    <div class="footer-inner">
      <span><strong>Attendance Tracker</strong> · ${db.students.length} Students · ${dbApiConnected ? 'Connected to database.json' : 'Browser Storage'}</span>
      <span>Zones: Safe ≥ 80% · Warning 75%–79.9% · Shortage &lt; 75%</span>
    </div>`;
}

function renderHome() {
  const S = db.students;
  const studentOveralls = S.map(s => stat(s.id));
  const evaluated = studentOveralls.filter(t => t.pct !== null);
  const overallAvg = evaluated.length ? evaluated.reduce((a, b) => a + b.pct, 0) / evaluated.length : null;
  const shortCount = evaluated.filter(t => t.zone === 'short').length;
  const totalSessions = SUBJECTS.reduce((sum, c) => sum + db.sessions[c[0]].length, 0);

  const subjectBars = SUBJECTS.map(([code, title, grp, , lead]) => {
    const cs = subjectStats(code);
    return `
      <div class="subject-bar-item">
        <div class="subject-bar-head">
          <div>
            <strong class="mono">${code}</strong> · <strong>${esc(title)}</strong>
            <div class="muted small">Group ${esc(grp)} · ${esc(lead)} · ${cs.sessions} classes</div>
          </div>
          ${badge({ pct: cs.avg, zone: cs.zone })}
        </div>
        <div class="progress-track">
          <div class="progress-fill ${cs.zone}" style="width:${Math.min(100, cs.avg || 0)}%"></div>
        </div>
      </div>`;
  }).join('');

  return `
    <section class="hero">
      <div class="hero-inner">
        <h1>Smart Student Attendance &amp; Alert Portal</h1>
        <p class="hero-lead">
          Track attendance across subjects, monitor late marks, spot low-attendance warnings early, and manage student or teacher accounts.
        </p>
        <div class="hero-actions">
          ${!user ? `
            <button class="btn-hero-primary" data-auth-tab="student:login">Sign In</button>
          ` : `
            <button class="btn-hero-primary" data-go="${user.role === 'teacher' ? 'dash' : 'report'}">Open ${user.role === 'teacher' ? 'Teacher Dashboard' : 'My Report'}</button>
          `}
        </div>
        <div class="hero-metrics">
          <div class="hero-metric"><span>Students</span><strong>${S.length}</strong></div>
          <div class="hero-metric"><span>Subjects</span><strong>${SUBJECTS.length}</strong></div>
          <div class="hero-metric"><span>Classes Held</span><strong>${totalSessions}</strong></div>
          <div class="hero-metric"><span>Average Attendance</span><strong>${fmt(overallAvg)}</strong></div>
          <div class="hero-metric"><span>Shortage Alerts</span><strong>${shortCount}</strong></div>
        </div>
      </div>
    </section>

    <section class="grid-2">
      <div class="card">
        <div class="card-header">
          <h2>Subject Attendance Summary</h2>
          <span class="tag">${SUBJECTS.length} Subjects</span>
        </div>
        ${subjectBars}
      </div>
      ${donutChart(studentOveralls, 'Attendance Zone Overview', 'Students')}
    </section>

    <section class="grid-3">
      <div class="card">
        <span class="z safe" style="align-self:flex-start;margin-bottom:8px">Safe · 80% &amp; above</span>
        <p class="muted small">Consistent attendance with a healthy buffer above the minimum limit.</p>
      </div>
      <div class="card">
        <span class="z warn" style="align-self:flex-start;margin-bottom:8px">Warning · 75% to &lt;80%</span>
        <p class="muted small">Close to the minimum threshold. Avoid missing upcoming classes.</p>
      </div>
      <div class="card">
        <span class="z short" style="align-self:flex-start;margin-bottom:8px">Shortage · Below 75%</span>
        <p class="muted small">Below required attendance; requires immediate improvement.</p>
      </div>
    </section>`;
}

function renderAuth() {
  const isStudent = authRole === 'student';

  const studentLoginForm = `
    <h2>Student Sign In</h2>
    <p class="muted small" style="margin-bottom:16px">View your subject-wise attendance report and notifications.</p>
    <div class="field">
      <label for="s-login-id">Student ID</label>
      <input id="s-login-id" placeholder="Enter Student ID" autocomplete="username">
    </div>
    <div class="field">
      <label for="s-login-pw">Password</label>
      <input id="s-login-pw" type="password" placeholder="Enter password" autocomplete="current-password">
    </div>
    <button class="primary" id="sbtn" style="width:100%">Sign In as Student</button>`;

  const teacherLoginForm = `
    <h2>Teacher Sign In</h2>
    <p class="muted small" style="margin-bottom:16px">Mark daily attendance, register students or teachers, and export reports.</p>
    <div class="field">
      <label for="tu">Username</label>
      <input id="tu" placeholder="Enter username" autocomplete="username">
    </div>
    <div class="field">
      <label for="tp">Password</label>
      <input id="tp" type="password" placeholder="Enter password" autocomplete="current-password">
    </div>
    <button class="primary" id="tbtn" style="width:100%">Sign In as Teacher</button>`;

  return `
    <div class="auth-shell">
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:14px;margin-bottom:20px">
        <div>
          <h1>Portal Sign In</h1>
          <p class="muted">Sign in only. Student and teacher accounts are registered inside the Teacher Portal.</p>
        </div>
        <div class="segmented" role="tablist" aria-label="Select role">
          <button class="${isStudent ? 'active' : ''}" data-auth-tab="student:login">Student</button>
          <button class="${!isStudent ? 'active' : ''}" data-auth-tab="teacher:login">Teacher</button>
        </div>
      </div>

      <div class="card">
        ${isStudent ? studentLoginForm : teacherLoginForm}
      </div>
    </div>`;
}

function renderStudentPortal() {
  const me = db.students.find(s => s.id === user.id);
  if (!me) { user = null; return renderHome(); }
  const overall = stat(me.id);
  const subs = SUBJECTS.map(c => [c, stat(me.id, c[0])]);
  const shortSubs = subs.filter(([, t]) => t.zone === 'short');
  const warnSubs = subs.filter(([, t]) => t.zone === 'warn');

  const logRows = SUBJECTS
    .filter(([code]) => studentLogCourse === 'ALL' || studentLogCourse === code)
    .flatMap(([code, title]) =>
      db.sessions[code]
        .filter(sess => me.id in sess.marks)
        .map(sess => ({ date: sess.date, code, title, status: normMark(sess.marks[me.id]) }))
    )
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 20);

  const unread = unreadCount(me.id);
  const pushSupported = typeof window.Notification !== 'undefined';
  const pushPerm = pushSupported ? Notification.permission : 'unsupported';

  return `
    ${unread ? `
      <div class="notice-banner" style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px">
        <div>
          <strong>You have ${unread} unread app notification${unread > 1 ? 's' : ''}</strong>
          <div class="small muted">Check your inbox for attendance notices from your teacher.</div>
        </div>
        <button class="primary" data-go="inbox">Open Notifications (${unread})</button>
      </div>` : ''}

    ${pushSupported && pushPerm === 'default' ? `
      <div class="notice-banner" style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px">
        <span class="small">Enable browser desktop popups to get instant alerts when your teacher sends a notification.</span>
        <button class="secondary" id="enable-push">Enable Desktop Alerts</button>
      </div>` : ''}

    <div class="card">
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:16px">
        <div style="display:flex;align-items:center;gap:16px;flex-wrap:wrap">
          ${avatarHtml(me, 'avatar-md')}
          <div>
            <span class="tag" style="margin-bottom:8px">Student Attendance Report</span>
            <h1>${esc(me.name)}</h1>
            <p class="muted">
              <span class="mono">${esc(me.id)}</span> · Group ${esc(me.group || 'A')}
              ${me.email ? ` · ${esc(me.email)}` : ''}
            </p>
          </div>
        </div>
        <div style="text-align:right">
          <div class="kpi-val">${fmt(overall.pct)}</div>
          <div style="margin-top:6px;display:flex;gap:8px;align-items:center;justify-content:flex-end;flex-wrap:wrap">
            ${badge(overall)}
            <button class="secondary" data-go="profile">Profile Photo</button>
          </div>
        </div>
      </div>
      <div class="progress-track" style="margin-top:16px">
        <div class="progress-fill ${overall.zone}" style="width:${Math.min(100, overall.pct || 0)}%"></div>
      </div>
    </div>

    ${shortSubs.length ? `
      <div class="alert-banner" role="alert">
        <strong>Attendance Shortage Alert (${shortSubs.length} Subject${shortSubs.length > 1 ? 's' : ''})</strong>
        <p class="small">You are below 75% in <strong>${shortSubs.map(([c]) => c[0]).join(', ')}</strong>. Attend upcoming classes to recover.</p>
      </div>` : warnSubs.length ? `
      <div class="warn-banner" role="alert">
        <strong>Warning (${warnSubs.length} Subject${warnSubs.length > 1 ? 's' : ''})</strong>
        <p class="small">You are close to the 75% limit in <strong>${warnSubs.map(([c]) => c[0]).join(', ')}</strong>.</p>
      </div>` : `
      <div class="notice-banner">
        <strong>Good Standing</strong>
        <p class="small">Your attendance meets the 80% safe zone benchmark across subjects.</p>
      </div>`}

    <div class="card">
      <div class="card-header">
        <h2>Subject-Wise Attendance</h2>
        <button class="primary" id="csv">Download CSV Report</button>
      </div>
      ${table(
        ['Subject', 'Conducted', 'Attended', 'Late', 'Progress', 'Zone', 'Guidance'],
        subs.map(([c, t]) => `
          <tr>
            <td><strong class="mono">${c[0]}</strong><br><span class="small muted">${esc(c[1])}</span></td>
            <td>${t.held}</td>
            <td>${t.got}</td>
            <td>${t.late}</td>
            <td style="min-width:130px"><div class="progress-track"><div class="progress-fill ${t.zone}" style="width:${Math.min(100, t.pct || 0)}%"></div></div></td>
            <td>${badge(t)}</td>
            <td class="small">${advice(t)}</td>
          </tr>
        `).join('')
      )}
    </div>

    <div class="grid-2">
      ${donutChart(subs.map(([, t]) => t), 'My Subjects by Zone', 'Subjects')}
      <div class="card">
        <div class="card-header">
          <h2>Recent Attendance Log</h2>
          <select id="student-log-filter" class="inline-control" aria-label="Filter log by subject">
            <option value="ALL">All Subjects</option>
            ${SUBJECTS.map(([code, title]) => `<option value="${code}" ${studentLogCourse === code ? 'selected' : ''}>${code} · ${esc(title)}</option>`).join('')}
          </select>
        </div>
        ${logRows.length ? table(
          ['Date', 'Subject', 'Status'],
          logRows.map(r => {
            const cls = r.status === 'present' ? 'safe' : r.status === 'late' ? 'warn' : 'short';
            const lbl = r.status === 'present' ? 'Present' : r.status === 'late' ? 'Late' : 'Absent';
            return `
            <tr>
              <td class="mono small">${esc(r.date)}</td>
              <td><strong class="mono">${esc(r.code)}</strong> <span class="muted small">${esc(r.title)}</span></td>
              <td><span class="z ${cls}">${lbl}</span></td>
            </tr>`;
          }).join('')
        ) : '<p class="muted small">No classes recorded yet for this student ID.</p>'}
      </div>
    </div>`;
}

function renderTeacherDash() {
  const S = db.students;
  const overalls = S.map(s => ({ student: s, stat: stat(s.id) }));
  const evaluated = overalls.filter(x => x.stat.pct !== null);
  const avgAll = evaluated.length ? evaluated.reduce((a, b) => a + b.stat.pct, 0) / evaluated.length : null;
  const shortStudents = overalls.filter(x => x.stat.zone === 'short').sort((a, b) => a.stat.pct - b.stat.pct);
  const totalSessions = SUBJECTS.reduce((sum, c) => sum + db.sessions[c[0]].length, 0);

  return `
    <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;margin-bottom:20px">
      <div>
        <span class="tag" style="margin-bottom:6px">${esc(user.roleTitle || 'Teacher')}</span>
        <h1>Welcome, ${esc(user.name)}</h1>
        <p class="muted">Mark daily attendance, review shortage alerts, and export reports.</p>
      </div>
      <div class="bar" style="margin:0">
        <button class="primary" data-go="mark">Mark Attendance</button>
        <button class="secondary" data-go="alerts">Send Notifications</button>
        <button class="secondary" data-go="reports">View Reports</button>
      </div>
    </div>

    <section class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-top"><span>Total Students</span><span class="kpi-icon">${ICONS.users}</span></div>
        <div class="kpi-val">${S.length}</div>
        <div class="kpi-sub">Groups A &amp; B</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-top"><span>Average Attendance</span><span class="kpi-icon">${ICONS.chart}</span></div>
        <div class="kpi-val">${fmt(avgAll)}</div>
        <div class="kpi-sub">Minimum required: ${MIN}%</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-top"><span>Classes Held</span><span class="kpi-icon safe">${ICONS.shield}</span></div>
        <div class="kpi-val">${totalSessions}</div>
        <div class="kpi-sub">Across ${SUBJECTS.length} subjects</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-top"><span>Shortage Alerts</span><span class="kpi-icon short">${ICONS.alert}</span></div>
        <div class="kpi-val">${shortStudents.length}</div>
        <div class="kpi-sub">Students below 75%</div>
      </div>
    </section>

    <h2 style="margin-bottom:12px">Subjects — Quick Mark Attendance</h2>
    <div class="grid-3">
      ${SUBJECTS.map(([code, title, grp, , lead]) => {
        const cs = subjectStats(code);
        return `
          <div class="card">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px">
              <span class="tag mono">${code}</span>
              ${badge({ pct: cs.avg, zone: cs.zone })}
            </div>
            <h3>${esc(title)}</h3>
            <p class="muted small" style="margin-bottom:12px">Group ${esc(grp)} · ${esc(lead)} · <strong>${cs.sessions}</strong> classes</p>
            <div class="progress-track" style="margin-bottom:14px">
              <div class="progress-fill ${cs.zone}" style="width:${Math.min(100, cs.avg || 0)}%"></div>
            </div>
            <button class="primary" data-course="${code}" style="margin-top:auto">Mark Attendance</button>
          </div>`;
      }).join('')}
    </div>

    <div class="grid-2">
      ${donutChart(overalls.map(x => x.stat), 'Student Zone Breakdown', 'Students')}
      <div class="card">
        <div class="card-header">
          <h2>Shortage Watchlist</h2>
          <button class="secondary" id="notify-all-short">Notify All (${shortStudents.length})</button>
        </div>
        ${shortStudents.length ? table(
          ['ID', 'Name', 'Overall', 'Action'],
          shortStudents.slice(0, 6).map(({ student, stat: t }) => `
            <tr>
              <td class="mono small">${esc(student.id)}</td>
              <td>${esc(student.name)}</td>
              <td>${badge(t)}</td>
              <td><button class="secondary" data-notify-student="${esc(student.id)}">Notify</button></td>
            </tr>
          `).join('')
        ) : '<p class="muted">No students are currently below 75% overall.</p>'}
      </div>
    </div>`;
}

function defaultFormatForStudent(student) {
  if (!student) return 'short';
  const t = stat(student.id);
  const hasShortSub = SUBJECTS.some(c => stat(student.id, c[0]).zone === 'short');
  if (t.zone === 'short' || hasShortSub) return 'short';
  if (t.zone === 'warn') return 'warn';
  if (t.late > 0) return 'late';
  return 'short';
}

function getNotifTargets() {
  const S = db.students;
  if (notifTargetMode === 'single') {
    const s = S.find(x => x.id === notifStudentId) || S[0];
    return s ? [s] : [];
  }
  return S.filter(s => {
    const t = stat(s.id);
    const hasShortSub = SUBJECTS.some(c => stat(s.id, c[0]).zone === 'short');
    if (notifTargetMode === 'short') return t.zone === 'short' || hasShortSub;
    if (notifTargetMode === 'warn') return t.zone === 'warn';
    if (notifTargetMode === 'late') return t.late > 0;
    return false;
  });
}

function fillNotifText(template, student) {
  const t = stat(student.id);
  const shortSubs = SUBJECTS.filter(c => stat(student.id, c[0]).zone === 'short').map(c => c[0]).join(', ') || 'None';
  const needed = t.held && t.pct < MIN ? Math.max(1, Math.ceil((MIN * t.held - 100 * t.got) / (100 - MIN))) : 0;
  const margin = t.held && t.pct >= MIN ? Math.max(0, Math.floor((100 * t.got - MIN * t.held) / MIN)) : 0;
  return template
    .replaceAll('{{name}}', student.name)
    .replaceAll('{{id}}', student.id)
    .replaceAll('{{group}}', student.group || 'A')
    .replaceAll('{{got}}', String(t.got))
    .replaceAll('{{held}}', String(t.held))
    .replaceAll('{{overall}}', fmt(t.pct))
    .replaceAll('{{lateCount}}', String(t.late))
    .replaceAll('{{shortSubjects}}', shortSubs)
    .replaceAll('{{needed}}', String(needed))
    .replaceAll('{{margin}}', String(margin));
}

function renderTeacherAlerts() {
  const targets = getNotifTargets();
  const sample = targets[0] || db.students[0];
  const fmtCfg = ALERT_FORMATS[notifFormat] || ALERT_FORMATS.short;
  const previewTitle = sample ? fillNotifText(fmtCfg.title, sample) : fmtCfg.title;
  const previewMsg = sample ? fillNotifText(fmtCfg.message, sample) : fmtCfg.message;
  const sentList = db.notifications || [];

  return `
    <div style="margin-bottom:18px">
      <h1>In-App Notifications</h1>
      <p class="muted">Send instant attendance notifications to students inside the portal and via browser desktop popups.</p>
    </div>

    <div class="grid-2" style="align-items:start">
      <div class="card">
        <div class="card-header">
          <h2>Send Notification</h2>
          <span class="tag">${targets.length} recipient${targets.length === 1 ? '' : 's'}</span>
        </div>

        <div class="field-row">
          <div class="field">
            <label for="notif-mode">Send To</label>
            <select id="notif-mode">
              <option value="single" ${notifTargetMode === 'single' ? 'selected' : ''}>Single Student</option>
              <option value="short" ${notifTargetMode === 'short' ? 'selected' : ''}>All Below 75% (Shortage)</option>
              <option value="warn" ${notifTargetMode === 'warn' ? 'selected' : ''}>All Warning (75%–79.9%)</option>
              <option value="late" ${notifTargetMode === 'late' ? 'selected' : ''}>Students with Late Marks</option>
            </select>
          </div>
          ${notifTargetMode === 'single' ? `
            <div class="field">
              <label for="notif-student">Select Student</label>
              <select id="notif-student">
                ${db.students.map(s => `<option value="${esc(s.id)}" ${notifStudentId === s.id ? 'selected' : ''}>${esc(s.id)} · ${esc(s.name)}</option>`).join('')}
              </select>
            </div>` : ''}
        </div>

        <div class="field" style="margin-bottom:8px">
          <label>Select Predefined Notification Format</label>
        </div>
        <div class="format-grid" role="radiogroup" aria-label="Notification formats">
          ${Object.entries(ALERT_FORMATS).map(([key, item]) => `
            <button type="button" class="format-card ${notifFormat === key ? 'active' : ''}" data-format="${key}">
              <strong>${esc(item.label)}</strong>
              <span class="muted small">${esc(item.hint)}</span>
            </button>
          `).join('')}
        </div>

        <div class="small muted" style="margin-bottom:6px">Preview (${sample ? esc(sample.name) : 'No match'}):</div>
        <div class="notif-preview"><strong>${esc(previewTitle)}</strong>

${esc(previewMsg)}</div>

        <div style="margin-top:16px;display:flex;justify-content:flex-end">
          <button class="primary" id="send-app-notif" ${targets.length ? '' : 'disabled'}>
            Send App Notification (${targets.length})
          </button>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h2>Sent Notifications (${sentList.length})</h2>
          ${sentList.length ? '<button id="clear-notifs">Clear All</button>' : ''}
        </div>
        ${sentList.length ? table(
          ['Date', 'Student', 'Format', 'Status'],
          sentList.slice(0, 20).map(n => `
            <tr>
              <td class="mono small">${esc(n.date)}<br><span class="muted">${esc(n.time || '')}</span></td>
              <td><strong>${esc(n.studentName)}</strong> <span class="mono small muted">(${esc(n.studentId)})</span></td>
              <td><span class="tag">${esc(ALERT_FORMATS[n.type]?.label || n.type)}</span></td>
              <td><span class="z ${n.read ? 'safe' : 'warn'}">${n.read ? 'Read' : 'Unread'}</span></td>
            </tr>
          `).join('')
        ) : '<p class="muted small">No notifications sent yet.</p>'}
      </div>
    </div>`;
}

function renderStudentInbox() {
  const list = myNotifications(user.id);
  const unread = list.filter(n => !n.read).length;
  const pushSupported = typeof window.Notification !== 'undefined';
  const pushPerm = pushSupported ? Notification.permission : 'unsupported';

  return `
    <div class="card">
      <div class="card-header">
        <div>
          <h1>My Notifications</h1>
          <p class="muted small">${unread} unread of ${list.length} total notification${list.length === 1 ? '' : 's'}.</p>
        </div>
        <div class="bar" style="margin:0">
          ${pushSupported ? (
            pushPerm === 'granted'
              ? '<button class="secondary" id="test-push">Test Desktop Popup</button>'
              : pushPerm === 'denied'
                ? '<span class="z short">Desktop Popups Blocked</span>'
                : '<button class="secondary" id="enable-push">Enable Desktop Popups</button>'
          ) : ''}
          ${unread ? '<button class="primary" id="mark-all-read">Mark All Read</button>' : ''}
        </div>
      </div>

      ${pushSupported && pushPerm === 'granted' ? `
        <div class="notice-banner small">
          <strong>Desktop Popups Active:</strong> While signed in here, new notifications from your teacher will also pop up automatically on your screen.
        </div>` : ''}

      ${list.length ? list.map(n => `
        <div class="notif-item ${n.read ? '' : 'unread'}">
          <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
              <span class="z ${n.type === 'short' ? 'short' : n.type === 'warn' ? 'warn' : 'none'}">${esc(ALERT_FORMATS[n.type]?.label || 'Notice')}</span>
              <strong>${esc(n.title)}</strong>
            </div>
            <span class="muted small mono">${esc(n.date)} ${esc(n.time || '')}</span>
          </div>
          <p class="small notif-msg">${esc(n.message)}</p>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px">
            <span class="muted small">From: ${esc(n.sender || 'Teacher')}</span>
            ${n.read ? '<span class="muted small">Read</span>' : `<button class="secondary" data-read-notif="${esc(n.id)}">Mark as Read</button>`}
          </div>
        </div>
      `).join('') : '<p class="muted">You have no notifications right now.</p>'}
    </div>`;
}

function renderMarkAttendance() {
  const S = db.students;
  if (!S.length) {
    return `
      <div class="card">
        <h1>Mark Daily Attendance</h1>
        <p class="muted" style="margin-bottom:14px">No students have been added yet. Add students manually first before marking attendance.</p>
        <button class="primary" data-go="search">Add Students</button>
      </div>`;
  }
  const saved = db.sessions[course].find(s => s.date === date);
  draft ??= Object.fromEntries(S.map(s => [s.id, saved ? normMark(saved.marks[s.id]) : 'present']));
  const presentCount = S.filter(s => draft[s.id] === 'present').length;
  const lateStudents = S.filter(s => draft[s.id] === 'late');
  const lateCount = lateStudents.length;
  const absentCount = S.length - presentCount - lateCount;
  const attendedCount = presentCount + lateCount;
  const pctNow = S.length ? Math.round((attendedCount / S.length) * 100) : 0;

  return `
    <div class="card">
      <div class="card-header">
        <div>
          <h1>Mark Daily Attendance</h1>
          <p class="muted small">${saved ? `Updating session on ${date}.` : `New session for ${date}.`}</p>
        </div>
        <div class="bar" style="margin:0">
          <span class="z safe">${presentCount} Present</span>
          <span class="z warn">${lateCount} Late</span>
          <span class="z short">${absentCount} Absent</span>
          <span class="tag">${pctNow}% Attended</span>
        </div>
      </div>

      <div class="bar">
        <select id="course" class="inline-control" aria-label="Subject">
          ${SUBJECTS.map(c => `<option value="${c[0]}" ${c[0] === course ? 'selected' : ''}>${c[0]} · ${esc(c[1])}</option>`).join('')}
        </select>
        <input type="date" id="date" class="inline-control" value="${date}" max="${today}" aria-label="Date">
        <select id="grp-filter" class="inline-control" aria-label="Filter by group">
          <option value="ALL" ${groupFilter === 'ALL' ? 'selected' : ''}>All Groups</option>
          <option value="A" ${groupFilter === 'A' ? 'selected' : ''}>Group A</option>
          <option value="B" ${groupFilter === 'B' ? 'selected' : ''}>Group B</option>
        </select>
        <select id="mark-status-filter" class="inline-control" aria-label="Filter by mark status">
          <option value="ALL" ${markStatusFilter === 'ALL' ? 'selected' : ''}>All Statuses</option>
          <option value="present" ${markStatusFilter === 'present' ? 'selected' : ''}>Present Only</option>
          <option value="late" ${markStatusFilter === 'late' ? 'selected' : ''}>Late Only</option>
          <option value="absent" ${markStatusFilter === 'absent' ? 'selected' : ''}>Absent Only</option>
        </select>
        <input id="q" class="inline-control" style="flex:1;min-width:190px" placeholder="Search ID or student name..." value="${esc(query)}">
      </div>

      <div class="late-section">
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px">
          <div>
            <strong>Late Mark Section (${lateCount})</strong>
            <div class="muted small">Quickly mark late arrivals here or click <strong>Late</strong> on any row below. Late marks count as attended and are tracked separately.</div>
          </div>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
            <select id="quick-late-add" class="inline-control" aria-label="Quick mark student late">
              <option value="">+ Quick mark student late...</option>
              ${S.filter(s => draft[s.id] !== 'late').map(s => `<option value="${esc(s.id)}">${esc(s.id)} · ${esc(s.name)}</option>`).join('')}
            </select>
            ${lateCount ? `<button type="button" id="clear-late">Clear Late (${lateCount})</button>` : ''}
          </div>
        </div>
        ${lateCount ? `
          <div class="late-chips">
            ${lateStudents.map(s => `
              <span class="late-chip">
                <span class="mono">${esc(s.id)}</span> ${esc(s.name)}
                <button type="button" data-set-mark="${esc(s.id)}:present" title="Switch back to Present" aria-label="Remove late mark for ${esc(s.name)}">✕</button>
              </span>
            `).join('')}
          </div>` : ''}
      </div>

      <div class="bar">
        <button class="secondary" data-all="present">Mark All Present</button>
        <button data-all="late">Mark All Late</button>
        <button data-all="absent">Mark All Absent</button>
      </div>

      ${table(
        ['Mark Attendance', 'ID', 'Student Name', 'Group', 'Record (Late)', 'Zone'],
        S.map(s => {
          const t = stat(s.id, course);
          const st = draft[s.id];
          return `
            <tr class="stu" data-grp="${esc(s.group || 'A')}" data-status="${st}">
              <td>
                <div class="mark-group" role="group" aria-label="Attendance for ${esc(s.name)}">
                  <button type="button" class="mark-opt present ${st === 'present' ? 'active' : ''}" data-set-mark="${esc(s.id)}:present">✓ Present</button>
                  <button type="button" class="mark-opt late ${st === 'late' ? 'active' : ''}" data-set-mark="${esc(s.id)}:late">◷ Late</button>
                  <button type="button" class="mark-opt absent ${st === 'absent' ? 'active' : ''}" data-set-mark="${esc(s.id)}:absent">✕ Absent</button>
                </div>
              </td>
              <td class="mono">${esc(s.id)}</td>
              <td><strong>${esc(s.name)}</strong></td>
              <td>${esc(s.group || 'A')}</td>
              <td>${t.got} / ${t.held} <span class="muted small">(${t.late} late)</span></td>
              <td>${badge(t)}</td>
            </tr>`;
        }).join('')
      )}

      <div class="bar" style="justify-content:space-between;margin-bottom:0">
        <span class="muted small">${presentCount} Present · ${lateCount} Late · ${absentCount} Absent</span>
        <div style="display:flex;gap:10px">
          <button data-go="dash">Cancel</button>
          <button class="primary" id="submit">Submit &amp; Save</button>
        </div>
      </div>
    </div>`;
}

function renderReports() {
  const rows = db.students
    .map(s => [s, stat(s.id)])
    .sort((a, b) => (a[1].pct ?? -1) - (b[1].pct ?? -1));
  const filtered = rows.filter(([, t]) => zoneFilter === 'ALL' || t.zone === zoneFilter);

  return `
    <div class="card-header" style="margin-bottom:16px">
      <div>
        <h1>Reports &amp; Backups</h1>
        <p class="muted">Filter students by attendance zone, export CSV reports, or restore JSON backups.</p>
      </div>
      <div class="bar" style="margin:0">
        <button class="primary" id="csv">Export CSV Report</button>
        <button id="backup">Download JSON Backup</button>
      </div>
    </div>

    <div class="grid-2">
      ${donutChart(rows.map(x => x[1]), 'Cohort Zone Breakdown', 'Students')}
      <div class="card">
        <h2>Backup &amp; Restore</h2>
        <p class="muted small" style="margin-bottom:14px">
          All students, teachers, and attendance sessions are saved automatically to <span class="mono">database.json</span>.
        </p>
        <div class="field">
          <label for="restore">Restore from JSON Backup</label>
          <input type="file" id="restore" accept=".json">
        </div>
        <div style="margin-top:auto;padding-top:10px;border-top:1px solid var(--line);display:flex;justify-content:space-between;align-items:center;gap:10px">
          <span class="muted small">Clear all students, attendance sessions, and notifications</span>
          <button class="danger-btn" id="reset-portal">Clear All Data</button>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <h2>Student Attendance Summary</h2>
        <div class="bar" style="margin:0">
          <select id="zone-filter" class="inline-control" aria-label="Filter by zone">
            <option value="ALL" ${zoneFilter === 'ALL' ? 'selected' : ''}>All Zones (${rows.length})</option>
            <option value="short" ${zoneFilter === 'short' ? 'selected' : ''}>Shortage (&lt; 75%)</option>
            <option value="warn" ${zoneFilter === 'warn' ? 'selected' : ''}>Warning (75%–79.9%)</option>
            <option value="safe" ${zoneFilter === 'safe' ? 'selected' : ''}>Safe (≥ 80%)</option>
            <option value="none" ${zoneFilter === 'none' ? 'selected' : ''}>No Classes</option>
          </select>
          <input id="q" class="inline-control" placeholder="Search ID or name..." value="${esc(query)}">
        </div>
      </div>
      ${table(
        ['ID', 'Name', 'Group', 'Attended', 'Late', 'Overall', 'Low Subjects'],
        filtered.map(([s, t]) => `
          <tr class="stu">
            <td class="mono">${esc(s.id)}</td>
            <td><strong>${esc(s.name)}</strong></td>
            <td>${esc(s.group || 'A')}</td>
            <td>${t.got} / ${t.held}</td>
            <td>${t.late}</td>
            <td>${badge(t)}</td>
            <td class="small mono">${SUBJECTS.filter(c => stat(s.id, c[0]).zone === 'short').map(c => c[0]).join(', ') || 'None'}</td>
          </tr>
        `).join('')
      )}
    </div>`;
}

function renderManageStudents() {
  const S = db.students;
  const T = db.teachers || [];
  return `
    <div class="grid-2" style="align-items:start">
      <div class="card">
        <h2>Register New Student</h2>
        <p class="muted small" style="margin-bottom:14px">Only teachers can register student accounts and assign login passwords.</p>
        <div class="field-row">
          <div class="field"><label for="nu">Student ID</label><input id="nu" placeholder="Enter Student ID"></div>
          <div class="field"><label for="nn">Full Name</label><input id="nn" placeholder="Enter full name"></div>
        </div>
        <div class="field-row">
          <div class="field"><label for="ns">Group</label><select id="ns"><option value="A">Group A</option><option value="B">Group B</option></select></div>
          <div class="field"><label for="np">Student Password</label><input id="np" type="password" placeholder="Min. 4 characters"></div>
        </div>
        <div class="field"><label for="ne">Email Address (Optional)</label><input id="ne" type="email" placeholder="Enter email address"></div>
        <button class="primary" id="add">Register Student</button>
      </div>

      <div class="card">
        <h2>Register New Teacher</h2>
        <p class="muted small" style="margin-bottom:14px">Add another teacher account from inside the Teacher Portal.</p>
        <div class="field-row">
          <div class="field"><label for="tr-name">Full Name</label><input id="tr-name" placeholder="Enter full name"></div>
          <div class="field"><label for="tr-user">Username (Unique)</label><input id="tr-user" placeholder="Enter username"></div>
        </div>
        <div class="field-row">
          <div class="field">
            <label for="tr-title">Title / Role</label>
            <select id="tr-title">
              <option value="Instructor">Instructor</option>
              <option value="Senior Instructor">Senior Instructor</option>
              <option value="Lead Instructor">Lead Instructor</option>
              <option value="Coordinator">Coordinator</option>
            </select>
          </div>
          <div class="field"><label for="tr-email">Email Address (Optional)</label><input id="tr-email" type="email" placeholder="Enter email address"></div>
        </div>
        <div class="field-row">
          <div class="field"><label for="tr-pw">Password</label><input id="tr-pw" type="password" placeholder="Min. 4 characters"></div>
          <div class="field"><label for="tr-pw2">Confirm Password</label><input id="tr-pw2" type="password" placeholder="Re-enter password"></div>
        </div>
        <button class="primary" id="tr-btn">Register Teacher</button>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <h2>Student Directory (${S.length})</h2>
        <input id="q" class="inline-control" placeholder="Search ID or name..." value="${esc(query)}">
      </div>
      ${S.length ? table(
        ['ID', 'Name', 'Group', 'Email', 'Overall', 'Action'],
        S.map((s, i) => `
          <tr class="stu">
            <td class="mono">${esc(s.id)}</td>
            <td><div style="display:flex;align-items:center;gap:10px">${avatarHtml(s, 'avatar-sm')}<strong>${esc(s.name)}</strong></div></td>
            <td>${esc(s.group || 'A')}</td>
            <td class="small muted">${esc(s.email || '—')}</td>
            <td>${badge(stat(s.id))}</td>
            <td>
              <button class="${pendingDelete === s.id ? 'danger-btn' : ''}" data-del="${i}">
                ${pendingDelete === s.id ? 'Confirm Remove' : 'Remove'}
              </button>
            </td>
          </tr>
        `).join('')
      ) : '<p class="muted small">No students registered yet. Use the Register New Student form above.</p>'}
    </div>

    <div class="card">
      <div class="card-header">
        <h2>Registered Teachers (${T.length})</h2>
      </div>
      ${table(
        ['Username', 'Name', 'Role', 'Email'],
        T.map(t => `
          <tr>
            <td class="mono">${esc(t.username)}</td>
            <td><strong>${esc(t.name)}</strong></td>
            <td><span class="tag">${esc(t.roleTitle || 'Instructor')}</span></td>
            <td class="small muted">${esc(t.email || '—')}</td>
          </tr>
        `).join('')
      )}
    </div>`;
}

function renderHelp() {
  return `
    <div class="grid-2">
      <div class="card">
        <h2>Attendance Thresholds</h2>
        <div class="notice-item"><strong style="color:var(--safe)">Safe (80% and above)</strong><div class="muted small">Healthy attendance with comfortable buffer.</div></div>
        <div class="notice-item"><strong style="color:var(--warn)">Warning (75% to below 80%)</strong><div class="muted small">Close to the minimum cutoff; avoid missing upcoming classes.</div></div>
        <div class="notice-item"><strong style="color:var(--short)">Shortage (Below 75%)</strong><div class="muted small">Below required attendance; requires immediate improvement.</div></div>
      </div>
      <div class="card">
        <h2>Portal Guide</h2>
        <div class="notice-item"><strong>Student Access</strong><div class="muted small">Students cannot self-register. Sign in using the Student ID and password provided by your teacher to view attendance and notifications.</div></div>
        <div class="notice-item"><strong>Teacher Access</strong><div class="muted small">Sign in to mark attendance (Present / Late / Absent), register new students or teachers under <strong>Accounts</strong>, export reports, and send in-app notifications.</div></div>
      </div>
    </div>`;
}

function applyFilter() {
  const q = query.trim().toLowerCase();
  $$('.stu').forEach(row => {
    const matchesText = !q || row.textContent.toLowerCase().includes(q);
    const matchesGrp = groupFilter === 'ALL' || !row.dataset.grp || row.dataset.grp === groupFilter;
    const matchesStatus = markStatusFilter === 'ALL' || !row.dataset.status || row.dataset.status === markStatusFilter;
    row.hidden = !(matchesText && matchesGrp && matchesStatus);
  });
}

function renderStudentProfile() {
  const me = db.students.find(s => s.id === user.id);
  if (!me) { user = null; return renderHome(); }
  const overall = stat(me.id);
  const hasPhoto = isSafeImageDataUrl(me.avatar);

  return `
    <div style="max-width:760px;margin:0 auto">
      <div class="card">
        <div class="card-header">
          <div>
            <h1>My Profile</h1>
            <p class="muted small">Upload or update your profile picture stored in the database.</p>
          </div>
          <button class="secondary" data-go="report">Back to Attendance</button>
        </div>

        <div class="profile-upload-row" style="margin-bottom:20px">
          ${avatarHtml(me, 'avatar-lg')}
          <div style="flex:1;min-width:220px">
            <h2 style="margin-bottom:4px">${esc(me.name)}</h2>
            <p class="muted small" style="margin-bottom:12px">
              Student ID: <strong class="mono">${esc(me.id)}</strong> · Group ${esc(me.group || 'A')}
            </p>
            <div class="bar" style="margin-bottom:8px">
              <label class="file-upload-btn primary">
                ${hasPhoto ? 'Change Profile Picture' : 'Upload Profile Picture'}
                <input type="file" id="avatar-upload" accept="image/*" hidden>
              </label>
              ${hasPhoto ? '<button type="button" class="danger-btn" id="remove-avatar">Remove Photo</button>' : ''}
            </div>
            <p class="muted small">Supports JPG, PNG, or WebP. Automatically cropped to square and saved to <span class="mono">database.json</span>.</p>
          </div>
        </div>

        <div class="grid-2" style="margin-bottom:0">
          <div class="notice-item">
            <div class="muted small">Student ID</div>
            <strong class="mono">${esc(me.id)}</strong>
          </div>
          <div class="notice-item">
            <div class="muted small">Group</div>
            <strong>Group ${esc(me.group || 'A')}</strong>
          </div>
          <div class="notice-item">
            <div class="muted small">Email</div>
            <strong>${esc(me.email || 'Not set')}</strong>
          </div>
          <div class="notice-item">
            <div class="muted small">Overall Attendance</div>
            <div style="margin-top:4px">${badge(overall)}</div>
          </div>
        </div>
      </div>
    </div>`;
}

function view() {
  header();
  footer();
  const v = $('#view');
  if (page === 'help') { v.innerHTML = renderHelp(); return; }
  if (page === 'home') { v.innerHTML = renderHome(); return; }
  if (page === 'auth' || !user) { v.innerHTML = renderAuth(); return; }

  if (user.role === 'student') {
    v.innerHTML = page === 'inbox'
      ? renderStudentInbox()
      : page === 'profile'
        ? renderStudentProfile()
        : renderStudentPortal();
    return;
  }

  if (page === 'dash') v.innerHTML = renderTeacherDash();
  else if (page === 'mark') { v.innerHTML = renderMarkAttendance(); applyFilter(); }
  else if (page === 'alerts') v.innerHTML = renderTeacherAlerts();
  else if (page === 'reports') { v.innerHTML = renderReports(); applyFilter(); }
  else if (page === 'search') { v.innerHTML = renderManageStudents(); applyFilter(); }
  else v.innerHTML = renderTeacherDash();
}

function go(nextPage) {
  page = nextPage;
  draft = null;
  query = '';
  pendingDelete = null;
  groupFilter = 'ALL';
  markStatusFilter = 'ALL';
  view();
  window.scrollTo?.({ top: 0, behavior: 'smooth' });
}

function resizeImageToAvatar(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Read failed'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Decode failed'));
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('Canvas unavailable'));
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL('image/jpeg', 0.84));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

function download(name, text, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  a.click();
}

function fireBrowserPopup(title, body) {
  if (typeof window.Notification === 'undefined' || Notification.permission !== 'granted') return;
  try {
    new Notification(title, { body });
  } catch {}
}

function stopNotifPolling() {
  if (pollTimer) {
    clearInterval(pollTimer);
    pollTimer = null;
  }
  knownNotifIds = new Set();
}

function startNotifPolling(studentId) {
  stopNotifPolling();
  knownNotifIds = new Set(myNotifications(studentId).map(n => n.id));
  const initialUnread = unreadCount(studentId);
  if (initialUnread) {
    toast(`You have ${initialUnread} unread notification${initialUnread > 1 ? 's' : ''}!`, 'info');
  }

  pollTimer = setInterval(async () => {
    if (!user || user.role !== 'student' || !dbApiConnected) return;
    try {
      const res = await fetch('/api/db', { cache: 'no-store' });
      if (!res.ok) return;
      const latest = await res.json();
      if (!Array.isArray(latest.notifications)) return;
      const freshForMe = latest.notifications.filter(
        n => n.studentId === user.id && !n.read && !knownNotifIds.has(n.id)
      );
      if (freshForMe.length) {
        db = { notifications: [], ...latest };
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(db)); } catch {}
        freshForMe.forEach(n => {
          knownNotifIds.add(n.id);
          toast(`New Alert: ${n.title}`, 'info');
          fireBrowserPopup(n.title, n.message);
        });
        view();
      }
    } catch {}
  }, 5000);
}

function loginStudent(idInput, pwInput = '') {
  const id = idInput.trim().toUpperCase();
  const stu = db.students.find(s => s.id === id);
  if (!stu) return toast('No student found with that Student ID.', 'error');
  if (stu.password && stu.password !== pwInput) return toast('Incorrect password.', 'error');
  user = { role: 'student', id: stu.id, name: stu.name };
  toast(`Welcome back, ${stu.name}!`, 'success');
  startNotifPolling(stu.id);
  go('report');
}

function loginTeacher(usernameInput, pwInput) {
  stopNotifPolling();
  const uname = usernameInput.trim().toLowerCase();
  const t = db.teachers.find(x => x.username.toLowerCase() === uname);
  if (!t || t.password !== pwInput) return toast('Invalid username or password.', 'error');
  user = { role: 'teacher', username: t.username, name: t.name, roleTitle: t.roleTitle };
  toast(`Signed in as ${t.name}`, 'success');
  go('dash');
}

document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'q') {
    query = t.value;
    applyFilter();
  }
});

document.addEventListener('change', async e => {
  const t = e.target;
  if (t.id === 'course') { course = t.value; draft = null; view(); }
  else if (t.id === 'date') { date = t.value && t.value <= today ? t.value : today; draft = null; view(); }
  else if (t.id === 'grp-filter') { groupFilter = t.value; applyFilter(); }
  else if (t.id === 'mark-status-filter') { markStatusFilter = t.value; applyFilter(); }
  else if (t.id === 'quick-late-add' && t.value) { draft[t.value] = 'late'; view(); }
  else if (t.id === 'zone-filter') { zoneFilter = t.value; view(); }
  else if (t.id === 'student-log-filter') { studentLogCourse = t.value; view(); }
  else if (t.id === 'notif-mode') {
    notifTargetMode = t.value;
    if (notifTargetMode === 'short' || notifTargetMode === 'warn' || notifTargetMode === 'late') {
      notifFormat = notifTargetMode;
    }
    view();
  }
  else if (t.id === 'notif-student') {
    notifStudentId = t.value;
    const stu = db.students.find(s => s.id === notifStudentId);
    notifFormat = defaultFormatForStudent(stu);
    view();
  }
  else if (t.id === 'avatar-upload' && t.files?.[0]) {
    if (!user || user.role !== 'student') return;
    const file = t.files[0];
    if (!file.type.startsWith('image/')) return toast('Select an image file (JPG, PNG, or WebP).', 'error');
    if (file.size > 10 * 1024 * 1024) return toast('Image file must be under 10 MB.', 'error');
    try {
      const dataUrl = await resizeImageToAvatar(file);
      if (!isSafeImageDataUrl(dataUrl)) throw new Error();
      const stu = db.students.find(s => s.id === user.id);
      if (!stu) return;
      stu.avatar = dataUrl;
      persist('Profile picture uploaded and saved!');
      view();
    } catch {
      toast('Could not process that image file.', 'error');
    }
  }
  else if (t.id === 'restore' && t.files[0]) {
    try {
      const parsed = JSON.parse(await t.files[0].text());
      if (!Array.isArray(parsed.students) || !SUBJECTS.every(c => Array.isArray(parsed.sessions?.[c[0]]))) throw new Error();
      if (!Array.isArray(parsed.teachers)) parsed.teachers = db.teachers;
      if (!Array.isArray(parsed.notifications)) parsed.notifications = [];
      db = parsed;
      persist('JSON backup restored!');
      view();
    } catch {
      toast('Invalid JSON backup file.', 'error');
    }
  }
});

document.addEventListener('keydown', e => {
  if (e.key !== 'Enter') return;
  const id = e.target.id;
  if (id === 's-login-id' || id === 's-login-pw') $('#sbtn')?.click();
  else if (id === 'tu' || id === 'tp') $('#tbtn')?.click();
});

document.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;

  if (b.id === 'theme-toggle') return toggleTheme();
  if (b.dataset.go) return go(b.dataset.go);

  if (b.dataset.authTab) {
    const [r] = b.dataset.authTab.split(':');
    authRole = r === 'teacher' ? 'teacher' : 'student';
    return go('auth');
  }

  if (b.id === 'logout') {
    stopNotifPolling();
    user = null;
    toast('Signed out.', 'info');
    return go('home');
  }

  if (b.id === 'sbtn') return loginStudent($('#s-login-id').value, $('#s-login-pw').value);
  if (b.id === 'tbtn') return loginTeacher($('#tu').value, $('#tp').value);

  if (b.id === 'tr-btn') {
    if (!user || user.role !== 'teacher') return toast('Only signed-in teachers can register teacher accounts.', 'error');
    const name = $('#tr-name').value.trim();
    const username = $('#tr-user').value.trim().toLowerCase();
    const roleTitle = $('#tr-title').value;
    const email = $('#tr-email').value.trim();
    const pw = $('#tr-pw').value;
    const pw2 = $('#tr-pw2').value;

    if (!name || !username) return toast('Enter full name and username.', 'error');
    if (!/^[a-z0-9_.-]{3,30}$/.test(username)) return toast('Username must be 3–30 characters (letters, numbers, _, ., -).', 'error');
    if (db.teachers.some(t => t.username.toLowerCase() === username)) return toast('That username is already taken.', 'error');
    if (email && !email.includes('@')) return toast('Enter a valid email address.', 'error');
    if (pw.length < 4) return toast('Password must be at least 4 characters.', 'error');
    if (pw !== pw2) return toast('Passwords do not match.', 'error');

    const teacher = { username, name, roleTitle, email, password: pw };
    db.teachers.push(teacher);
    persist(`Registered teacher ${name} (${username}).`);
    return view();
  }

  if (b.dataset.course) { course = b.dataset.course; date = today; return go('mark'); }
  if (b.dataset.setMark) {
    const [id, st] = b.dataset.setMark.split(':');
    draft[id] = st;
    return view();
  }
  if (b.id === 'clear-late') {
    Object.keys(draft).forEach(id => { if (draft[id] === 'late') draft[id] = 'present'; });
    return view();
  }

  if (b.dataset.all !== undefined) {
    const val = b.dataset.all;
    db.students.forEach(s => {
      if (groupFilter === 'ALL' || (s.group || 'A') === groupFilter) draft[s.id] = val;
    });
    return view();
  }

  if (b.id === 'submit') {
    db.sessions[course] = db.sessions[course]
      .filter(s => s.date !== date)
      .concat({ date, markedBy: user.username, marks: { ...draft } });
    persist(`Attendance saved for ${course} (${date}).`);
    return view();
  }

  if (b.dataset.notifyStudent) {
    notifTargetMode = 'single';
    notifStudentId = b.dataset.notifyStudent;
    const stu = db.students.find(s => s.id === notifStudentId);
    notifFormat = defaultFormatForStudent(stu);
    return go('alerts');
  }

  if (b.id === 'notify-all-short') {
    notifTargetMode = 'short';
    notifFormat = 'short';
    return go('alerts');
  }

  if (b.dataset.format) { notifFormat = b.dataset.format; return view(); }

  if (b.id === 'send-app-notif') {
    const targets = getNotifTargets();
    if (!targets.length) return toast('No matching students to notify.', 'error');
    const fmtCfg = ALERT_FORMATS[notifFormat] || ALERT_FORMATS.short;
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    if (!Array.isArray(db.notifications)) db.notifications = [];
    targets.forEach((stu, idx) => {
      db.notifications.unshift({
        id: `N${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
        studentId: stu.id,
        studentName: stu.name,
        type: notifFormat,
        title: fillNotifText(fmtCfg.title, stu),
        message: fillNotifText(fmtCfg.message, stu),
        sender: user.name,
        date: today,
        time,
        read: false
      });
    });
    persist(`Sent ${targets.length} app notification${targets.length > 1 ? 's' : ''}!`);
    return view();
  }

  if (b.id === 'clear-notifs') {
    db.notifications = [];
    persist('Notification history cleared.', 'info');
    return view();
  }

  if (b.dataset.readNotif) {
    const n = (db.notifications || []).find(x => x.id === b.dataset.readNotif);
    if (n) {
      n.read = true;
      persist();
      view();
    }
    return;
  }

  if (b.id === 'mark-all-read') {
    (db.notifications || []).forEach(n => { if (n.studentId === user.id) n.read = true; });
    persist('All notifications marked as read.', 'info');
    return view();
  }

  if (b.id === 'enable-push') {
    if (typeof window.Notification === 'undefined') return toast('Browser does not support desktop popups.', 'error');
    Notification.requestPermission().then(perm => {
      if (perm === 'granted') {
        toast('Desktop popup notifications enabled!', 'success');
        fireBrowserPopup('Attendance Tracker', 'Desktop alerts are now active for your account.');
      } else {
        toast('Desktop popup permission was not granted.', 'info');
      }
      view();
    });
    return;
  }

  if (b.id === 'test-push') {
    fireBrowserPopup('Attendance Tracker Test', 'Desktop popup notifications are working!');
    return toast('Test desktop popup triggered.', 'info');
  }

  if (b.id === 'remove-avatar') {
    if (!user || user.role !== 'student') return;
    const stu = db.students.find(s => s.id === user.id);
    if (stu) {
      delete stu.avatar;
      persist('Profile picture removed.', 'info');
      view();
    }
    return;
  }

  if (b.id === 'add') {
    if (!user || user.role !== 'teacher') return toast('Only signed-in teachers can register students.', 'error');
    const id = $('#nu').value.trim().toUpperCase();
    const name = $('#nn').value.trim();
    const group = $('#ns').value;
    const password = $('#np').value;
    const email = $('#ne').value.trim();
    if (!id || !name) return toast('Enter both a Student ID and name.', 'error');
    if (id.length < 4) return toast('Student ID must be at least 4 characters.', 'error');
    if (db.students.some(s => s.id === id)) return toast('That Student ID already exists.', 'error');
    if (password.length < 4) return toast('Student password must be at least 4 characters.', 'error');
    if (email && !email.includes('@')) return toast('Enter a valid email address.', 'error');
    db.students.push({ id, name, group, email, password });
    persist(`Registered student ${name} (${id}).`);
    return view();
  }

  if (b.dataset.del !== undefined) {
    const idx = Number(b.dataset.del);
    const stu = db.students[idx];
    if (!stu) return;
    if (pendingDelete !== stu.id) { pendingDelete = stu.id; return view(); }
    db.students.splice(idx, 1);
    Object.values(db.sessions).flat().forEach(sess => delete sess.marks[stu.id]);
    pendingDelete = null;
    persist(`Removed ${stu.name} (${stu.id}).`);
    return view();
  }

  if (b.id === 'backup') {
    download(`attendance-backup-${today}.json`, JSON.stringify(db, null, 2), 'application/json');
    return toast('JSON backup downloaded.', 'info');
  }

  if (b.id === 'reset-portal') {
    if (!confirm('Clear all students, attendance sessions, and notifications?')) return;
    db = seed();
    persist('Database cleared.', 'info');
    return view();
  }

  if (b.id === 'csv') {
    const q = v => '"' + String(v).replace(/^[=+\-@]/, "'$&").replace(/"/g, '""') + '"';
    const list = db.students.filter(s => user.role === 'teacher' || s.id === user.id);
    const rows = [
      ['Student ID', 'Name', 'Group', 'Email', 'Subject', 'Conducted', 'Attended', 'Late', 'Percentage', 'Zone'],
      ...list.flatMap(s => SUBJECTS.map(c => {
        const t = stat(s.id, c[0]);
        return [s.id, s.name, s.group || 'A', s.email || '', c[0], t.held, t.got, t.late, fmt(t.pct), ZONE_LABEL[t.zone]];
      }))
    ];
    download(`attendance-report-${today}.csv`, rows.map(r => r.map(q).join(',')).join('\n'), 'text/csv');
    return toast('CSV report downloaded.', 'info');
  }
});

async function initApp() {
  try {
    const apiRes = await fetch('/api/db', { cache: 'no-store' });
    if (apiRes.ok) {
      const data = await apiRes.json();
      if (Array.isArray(data.students) && SUBJECTS.every(c => Array.isArray(data.sessions?.[c[0]]))) {
        db = { notifications: [], ...data };
        dbApiConnected = true;
        if (!notifStudentId && db.students[0]) notifStudentId = db.students[0].id;
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(db)); } catch {}
        return;
      }
    }
  } catch {}

  try {
    if (!localStorage.getItem(STORAGE_KEY)) {
      const fileRes = await fetch('database.json', { cache: 'no-store' });
      if (fileRes.ok) {
        const data = await fileRes.json();
        if (Array.isArray(data.students) && SUBJECTS.every(c => Array.isArray(data.sessions?.[c[0]]))) {
          db = { notifications: [], ...data };
          if (!notifStudentId && db.students[0]) notifStudentId = db.students[0].id;
        }
      }
    }
  } catch {}
}

function runPortalIntro() {
  const canvas = $('#portal-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) { canvas.remove(); return; }

  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    canvas.remove();
    return;
  }

  document.body.classList.add('portal-lock');

  const TEXT = 'ATTENDANCE';
  const FONT_FAMILY = "'Arial Black', 'Segoe UI Black', 'Inter', system-ui, sans-serif";
  let vw = 0, vh = 0, dpr = 1, fontSize = 140, yPos = 320;
  let cx = 600, cy = 320, maxScale = 140;
  let isZooming = false;

  function setupMetrics() {
    vw = Math.max(320, window.innerWidth || 1200);
    vh = Math.max(480, window.innerHeight || 700);
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(vw * dpr);
    canvas.height = Math.round(vh * dpr);

    yPos = Math.min(vh * 0.42, 330);

    fontSize = Math.max(34, Math.round(vw * 0.145));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.font = `900 ${fontSize}px ${FONT_FAMILY}`;
    const measuredW = ctx.measureText(TEXT).width;
    if (measuredW > 0) {
      fontSize = Math.max(28, Math.floor((fontSize * (vw * 0.88)) / measuredW));
    }

    drawFrame(1);

    // Locate the exact pixel center of the diagonal stroke inside letter 'N' (index 4 in ATTENDANCE)
    ctx.font = `900 ${fontSize}px ${FONT_FAMILY}`;
    const fullW = ctx.measureText(TEXT).width;
    const startX = vw / 2 - fullW / 2;
    const nLeft = startX + ctx.measureText('ATTE').width;
    const nRight = startX + ctx.measureText('ATTEN').width;

    cx = (nLeft + nRight) / 2;
    cy = yPos;
    let diagWidthCss = Math.max(12, fontSize * 0.18);

    try {
      const scanX0 = Math.max(0, Math.floor(nLeft * dpr));
      const scanX1 = Math.min(canvas.width - 1, Math.ceil(nRight * dpr));
      const scanY = Math.min(canvas.height - 1, Math.max(0, Math.round(yPos * dpr)));
      const rowData = ctx.getImageData(scanX0, scanY, scanX1 - scanX0 + 1, 1).data;

      const runs = [];
      let curStart = -1;
      for (let i = 0; i <= scanX1 - scanX0; i++) {
        const isHole = rowData[i * 4 + 3] < 128;
        if (isHole && curStart === -1) curStart = i;
        if ((!isHole || i === scanX1 - scanX0) && curStart !== -1) {
          const end = isHole ? i : i - 1;
          runs.push({ start: curStart, end });
          curStart = -1;
        }
      }

      let bestRun = null;
      if (runs.length >= 3) {
        // Middle run on the midpoint row of 'N' is the diagonal stroke
        bestRun = runs[Math.floor(runs.length / 2)];
      } else if (runs.length > 0) {
        const midIdx = (scanX1 - scanX0) / 2;
        bestRun = runs.reduce((best, r) =>
          Math.abs((r.start + r.end) / 2 - midIdx) < Math.abs((best.start + best.end) / 2 - midIdx) ? r : best
        );
      }

      if (bestRun) {
        const sx = (scanX0 + bestRun.start) / dpr;
        const sw = (bestRun.end - bestRun.start + 1) / dpr;
        cx = sx + sw / 2;
        diagWidthCss = Math.max(8, sw);

        const midX = Math.min(canvas.width - 1, Math.max(0, Math.round(cx * dpr)));
        const colData = ctx.getImageData(midX, 0, 1, canvas.height).data;
        let topY = -1, botY = -1, yCur = -1;
        for (let y = 0; y < canvas.height; y++) {
          const isHole = colData[y * 4 + 3] < 128;
          if (isHole && yCur === -1) yCur = y;
          if ((!isHole || y === canvas.height - 1) && yCur !== -1) {
            const endY = isHole ? y : y - 1;
            if (yCur <= scanY && scanY <= endY) {
              topY = yCur;
              botY = endY;
              break;
            }
            yCur = -1;
          }
        }
        if (topY !== -1) {
          cy = ((topY + botY) / 2) / dpr;
        }
      }
    } catch {}

    maxScale = Math.max(130, Math.ceil((Math.max(vw, vh) * 2.4) / diagWidthCss));
  }

  function drawFrame(scale) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, vw, vh);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, vw, vh);

    ctx.globalCompositeOperation = 'destination-out';
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    ctx.translate(-cx, -cy);
    ctx.fillStyle = '#000000';
    ctx.font = `900 ${fontSize}px ${FONT_FAMILY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(TEXT, vw / 2, yPos);
    ctx.restore();
    ctx.globalCompositeOperation = 'source-over';
  }

  let closed = false;
  let rafId = 0;
  let holdTimer = 0;

  const finish = () => {
    if (closed) return;
    closed = true;
    if (rafId) cancelAnimationFrame(rafId);
    if (holdTimer) clearTimeout(holdTimer);
    window.removeEventListener('resize', onResize);
    document.body.classList.remove('portal-lock');
    canvas.remove();
  };

  const onResize = () => {
    if (!closed && !isZooming) setupMetrics();
  };

  canvas.addEventListener('click', finish, { once: true });
  window.addEventListener('resize', onResize);

  setupMetrics();
  canvas.style.background = 'transparent';

  holdTimer = setTimeout(() => {
    if (closed) return;
    isZooming = true;
    canvas.classList.add('zooming');
    const start = performance.now();
    const duration = 1450;

    const tick = now => {
      if (closed) return;
      const t = Math.min(1, (now - start) / duration);
      const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      const scale = Math.pow(maxScale, ease);
      drawFrame(scale);
      if (t > 0.86) {
        canvas.style.opacity = String(Math.max(0, 1 - (t - 0.86) / 0.14));
      }
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        finish();
      }
    };

    rafId = requestAnimationFrame(tick);
  }, 650);
}

// Wait up to 120ms for database fetch before rendering once, so the background behind ATTENDANCE never pops mid-zoom
Promise.race([initApp(), new Promise(r => setTimeout(r, 120))]).then(() => {
  view();
  runPortalIntro();
});
