/* ==========================================================================
   SereneMind — Shared Application State, Storage & UI Chrome
   ========================================================================== */

(function () {
  'use strict';

  const KEYS = {
    users: 'serenemind_users',
    currentUser: 'serenemind_current_user',
    user: 'serenemind_user',
    moods: 'serenemind_moods',
    journals: 'serenemind_journals',
    habits: 'serenemind_habits',
    gratitude: 'serenemind_gratitude',
    settings: 'serenemind_settings'
  };

  /* ------------------------------------------------------------------------
     Mood Definitions & Soft SVG Icons
     ------------------------------------------------------------------------ */
  const MOODS = {
    radiant: {
      key: 'radiant',
      label: 'Radiant',
      score: 5,
      color: 'var(--mood-radiant)',
      hex: '#E8B4A0',
      bg: 'var(--mood-radiant-bg)',
      icon: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M8.5 14s1.3 2.5 3.5 2.5 3.5-2.5 3.5-2.5"/><path d="M9 9.5h.01M15 9.5h.01"/></svg>'
    },
    calm: {
      key: 'calm',
      label: 'Calm',
      score: 4,
      color: 'var(--mood-calm)',
      hex: '#6B9080',
      bg: 'var(--mood-calm-bg)',
      icon: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M9 14.5c.8.8 1.8 1.2 3 1.2s2.2-.4 3-1.2"/><path d="M8.5 10c.5-.6 1.5-.6 2 0M13.5 10c.5-.6 1.5-.6 2 0"/></svg>'
    },
    okay: {
      key: 'okay',
      label: 'Okay',
      score: 3,
      color: 'var(--mood-okay)',
      hex: '#9EC1CF',
      bg: 'var(--mood-okay-bg)',
      icon: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M9 14.5h6"/><path d="M9 10h.01M15 10h.01"/></svg>'
    },
    anxious: {
      key: 'anxious',
      label: 'Stressed',
      score: 2,
      color: 'var(--mood-anxious)',
      hex: '#9B8EA9',
      bg: 'var(--mood-anxious-bg)',
      icon: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M8.5 15c.8-1 1.6-1 2.3 0 .8 1 1.6 1 2.4 0 .7-1 1.5-1 2.3 0"/><path d="M9 10h.01M15 10h.01"/></svg>'
    },
    low: {
      key: 'low',
      label: 'Low',
      score: 1,
      color: 'var(--mood-low)',
      hex: '#B88B8E',
      bg: 'var(--mood-low-bg)',
      icon: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M9 15.5c.8-1.1 1.8-1.6 3-1.6s2.2.5 3 1.6"/><path d="M9 10h.01M15 10h.01"/></svg>'
    }
  };

  const MOOD_LIST = Object.values(MOODS);

  const ICONS = {
    brandLogo: `<svg width="36" height="36" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="smLogoGrad" x1="4" y1="4" x2="36" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#6B9080"/>
          <stop offset="100%" stop-color="#9EC1CF"/>
        </linearGradient>
      </defs>
      <circle cx="20" cy="20" r="19" fill="url(#smLogoGrad)"/>
      <circle cx="20" cy="20" r="18.25" stroke="rgba(255,255,255,0.38)" stroke-width="0.8"/>
      <path d="M24.2 10.6a7.4 7.4 0 1 0 5.2 12.6A6.1 6.1 0 0 1 24.2 10.6Z" fill="rgba(255,255,255,0.30)"/>
      <path d="M20 13.5c-2.6 2.6-3.7 5.8-2.9 9.1 1.4 1.6 4.4 1.6 5.8 0 .8-3.3-.3-6.5-2.9-9.1Z" fill="#FFFFFF" fill-opacity="0.96"/>
      <path d="M12.6 18.6c2.6-.2 5 1.1 6.5 3.6-1.4 2.2-4.1 2.9-6.4 1.9-1.1-1.6-1.2-3.7-.1-5.5Z" fill="#FFFFFF" fill-opacity="0.78"/>
      <path d="M27.4 18.6c-2.6-.2-5 1.1-6.5 3.6 1.4 2.2 4.1 2.9 6.4 1.9 1.1-1.6 1.2-3.7.1-5.5Z" fill="#FFFFFF" fill-opacity="0.78"/>
      <path d="M14.5 26.8c3.6 1.4 7.4 1.4 11 0" stroke="#FFFFFF" stroke-width="1.4" stroke-linecap="round" stroke-opacity="0.85"/>
    </svg>`,
    leaf: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/></svg>',
    heart: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>',
    settings: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/></svg>',
    moon: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>',
    sun: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>',
    menu: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
    close: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>',
    check: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5L20 7"/></svg>',
    trash: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6h14Z"/></svg>',
    pen: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z"/></svg>',
    sparkle: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3Z"/></svg>',
    phone: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/></svg>',
    download: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>',
    plus: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    refresh: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-2.64-6.36L21 8"/><path d="M21 3v5h-5"/></svg>',
    droplet: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>',
    arrowRight: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>'
  };

  const DEFAULT_HABITS = [
    { id: 'h-water', text: 'Drink a glass of water', category: 'Body', time: 'Morning', completedDates: [] },
    { id: 'h-walk', text: '10 min gentle walk', category: 'Movement', time: 'Afternoon', completedDates: [] },
    { id: 'h-breathe', text: '2 min calm breathing break', category: 'Mind', time: 'Midday', completedDates: [] },
    { id: 'h-screens', text: 'Step away from screens before bed', category: 'Rest', time: 'Evening', completedDates: [] },
    { id: 'h-gratitude', text: 'Note one small thing I appreciate', category: 'Reflection', time: 'Night', completedDates: [] }
  ];

  const DEFAULT_GRATITUDE = [
    { id: 'g-seed-1', text: 'Warm chai in a quiet moment', tone: 'peach', date: todayStr(-2) },
    { id: 'g-seed-2', text: 'Cool evening breeze by the window', tone: 'sky', date: todayStr(-1) },
    { id: 'g-seed-3', text: 'Taking one gentle minute for myself today', tone: 'sage', date: todayStr(0) }
  ];

  const DEFAULT_SETTINGS = {
    theme: 'light',
    fontSize: 'medium'
  };

  const NAV_PRIMARY = [
    { href: 'dashboard.html', label: 'Dashboard' },
    { href: 'mood-logger.html', label: 'Mood' },
    { href: 'journal.html', label: 'Journal' },
    { href: 'history.html', label: 'History' },
    { href: 'analytics.html', label: 'Analytics' },
    { href: 'breathing.html', label: 'Breathing' },
    { href: 'reminders.html', label: 'Reminders' }
  ];

  const ALL_PAGES = [
    { href: 'index.html', label: 'Welcome', group: 'Core' },
    { href: 'dashboard.html', label: 'Dashboard', group: 'Core' },
    { href: 'mood-logger.html', label: 'Mood Logger', group: 'Core' },
    { href: 'journal.html', label: 'Journal', group: 'Core' },
    { href: 'history.html', label: 'History', group: 'Reflect' },
    { href: 'analytics.html', label: 'Analytics', group: 'Reflect' },
    { href: 'breathing.html', label: 'Breathing', group: 'Care' },
    { href: 'reminders.html', label: 'Reminders', group: 'Care' },
    { href: 'helplines.html', label: 'Helplines', group: 'Support' },
    { href: 'settings.html', label: 'Settings', group: 'Support' }
  ];

  const QUOTES = [
    'Peace begins the moment you give yourself permission to slow down.',
    'Small, gentle steps still carry you forward.',
    'You do not have to carry everything at once.',
    'Notice how you feel without needing to rush past it.',
    'Rest is not something you have to earn.',
    'Even a quiet breath is a fresh start.',
    'Be as kind to your own mind as you are to a dear friend.',
    'You are allowed to grow slowly and softly.',
    'Today only asks for your honest best — nothing heavier.',
    'Calm is a place you can return to, one breath at a time.',
    'Let go of what you cannot control; tend to this small moment.',
    'Every gentle habit is a quiet promise to your future self.'
  ];

  /* ------------------------------------------------------------------------
     Storage Helpers
     ------------------------------------------------------------------------ */
  function readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      return JSON.parse(raw);
    } catch {
      return fallback;
    }
  }

  function writeJSON(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }

  function todayStr(offsetDays = 0) {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function formatDate(dateStr, options = { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }) {
    if (!dateStr) return '';
    const [y, m, d] = dateStr.split('-').map(Number);
    const dt = new Date(y, (m || 1) - 1, d || 1);
    return dt.toLocaleDateString(undefined, options);
  }

  function escapeHTML(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function uid(prefix = 'id') {
    return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  }

  function getUsers() {
    return readJSON(KEYS.users, []);
  }

  function getCurrentUser() {
    return readJSON(KEYS.currentUser, null);
  }

  function getUserKey(baseKey) {
    const curr = getCurrentUser();
    if (curr && curr.email) {
      return `${baseKey}_${String(curr.email).trim().toLowerCase()}`;
    }
    return baseKey;
  }

  function signUp({ name, email, password }) {
    const cleanName = (name || '').trim();
    const cleanEmail = (email || '').trim().toLowerCase();
    const pass = String(password || '');

    if (!cleanName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return { ok: false, error: 'Please enter your name and a valid email address.' };
    }
    if (pass.length < 6) {
      return { ok: false, error: 'Password must be at least 6 characters long.' };
    }

    const users = getUsers();
    if (users.some(u => (u.email || '').toLowerCase() === cleanEmail)) {
      return { ok: false, error: 'An account with this email already exists. Please Log In.' };
    }

    const newUser = { name: cleanName, email: cleanEmail, password: pass };
    users.push(newUser);
    writeJSON(KEYS.users, users);
    writeJSON(KEYS.currentUser, { name: cleanName, email: cleanEmail });
    return { ok: true, user: { name: cleanName, email: cleanEmail } };
  }

  function logIn({ email, password }) {
    const cleanEmail = (email || '').trim().toLowerCase();
    const pass = String(password || '');

    const users = getUsers();
    const found = users.find(u => (u.email || '').toLowerCase() === cleanEmail);
    if (!found) {
      return { ok: false, error: 'No account found for this email. Please Sign Up first.' };
    }
    if (pass.length < 6) {
      return { ok: false, error: 'Password must be at least 6 characters long.' };
    }
    if (found.password !== pass) {
      const len = (found.password || '').length;
      return { ok: false, error: `Incorrect password. Hint: your saved password is ${len} characters long.` };
    }

    const session = { name: found.name, email: found.email };
    writeJSON(KEYS.currentUser, session);
    return { ok: true, user: session };
  }

  function logOut() {
    localStorage.removeItem(KEYS.currentUser);
  }

  /* ------------------------------------------------------------------------
     Domain Getters / Setters (Scoped per user via getUserKey)
     ------------------------------------------------------------------------ */
  function getSettings() {
    return { ...DEFAULT_SETTINGS, ...(readJSON(getUserKey(KEYS.settings), {}) || {}) };
  }

  function saveSettings(next) {
    const merged = { ...getSettings(), ...next };
    writeJSON(getUserKey(KEYS.settings), merged);
    applyPreferences(merged);
    return merged;
  }

  function applyPreferences(settings = getSettings()) {
    document.documentElement.setAttribute('data-theme', settings.theme === 'dark' ? 'dark' : 'light');
    document.documentElement.setAttribute('data-font-size', settings.fontSize || 'medium');
    updateThemeIcon();
  }

  function getUser() {
    return getCurrentUser() || readJSON(KEYS.user, null);
  }

  function getUserName() {
    const u = getCurrentUser() || getUser();
    return u && u.name ? u.name.trim() : 'Friend';
  }

  function saveUser(name, email = '') {
    const curr = getCurrentUser();
    if (curr) {
      const updated = { ...curr, name: name.trim() };
      writeJSON(KEYS.currentUser, updated);
      const users = getUsers();
      const idx = users.findIndex(u => (u.email || '').toLowerCase() === curr.email.toLowerCase());
      if (idx >= 0) {
        users[idx].name = name.trim();
        writeJSON(KEYS.users, users);
      }
      return updated;
    }
    const existing = getUser() || {};
    const user = {
      name: name.trim(),
      email: email.trim() || existing.email || '',
      createdAt: existing.createdAt || new Date().toISOString(),
      lastLogin: new Date().toISOString()
    };
    writeJSON(KEYS.user, user);
    return user;
  }

  function getMoods() {
    return readJSON(getUserKey(KEYS.moods), []).sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
  }

  function addMood({ mood, intensity, tags, note, date }) {
    const key = getUserKey(KEYS.moods);
    const list = readJSON(key, []);
    const entry = {
      id: uid('mood'),
      mood: MOODS[mood] ? mood : 'calm',
      intensity: Math.max(1, Math.min(10, Number(intensity) || 5)),
      tags: Array.isArray(tags) ? tags : [],
      note: (note || '').trim(),
      date: date || todayStr(),
      timestamp: Date.now()
    };
    list.push(entry);
    writeJSON(key, list);
    return entry;
  }

  function deleteMood(id) {
    const key = getUserKey(KEYS.moods);
    const list = readJSON(key, []).filter(item => item.id !== id);
    writeJSON(key, list);
  }

  function getJournals() {
    return readJSON(getUserKey(KEYS.journals), []).sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
  }

  function addJournal({ title, content, mood, date }) {
    const key = getUserKey(KEYS.journals);
    const list = readJSON(key, []);
    const entry = {
      id: uid('jrn'),
      title: (title || '').trim() || 'Untitled reflection',
      content: (content || '').trim(),
      mood: MOODS[mood] ? mood : 'calm',
      date: date || todayStr(),
      timestamp: Date.now()
    };
    list.push(entry);
    writeJSON(key, list);
    return entry;
  }

  function deleteJournal(id) {
    const key = getUserKey(KEYS.journals);
    const raw = readJSON(key, []);
    const removed = raw.find(item => item.id === id) || null;
    writeJSON(key, raw.filter(item => item.id !== id));
    return removed;
  }

  function restoreJournal(entry) {
    if (!entry || !entry.id) return;
    const key = getUserKey(KEYS.journals);
    const list = readJSON(key, []);
    if (!list.some(item => item.id === entry.id)) {
      list.push(entry);
      writeJSON(key, list);
    }
  }

  function getHabits() {
    const key = getUserKey(KEYS.habits);
    const stored = readJSON(key, null);
    if (!stored) {
      writeJSON(key, DEFAULT_HABITS);
      return DEFAULT_HABITS.map(h => ({ ...h, completedDates: [...h.completedDates] }));
    }
    return stored;
  }

  function saveHabits(habits) {
    writeJSON(getUserKey(KEYS.habits), habits);
  }

  function getGratitude() {
    const key = getUserKey(KEYS.gratitude);
    const stored = readJSON(key, null);
    if (!stored) {
      writeJSON(key, DEFAULT_GRATITUDE);
      return DEFAULT_GRATITUDE.map(g => ({ ...g }));
    }
    return stored;
  }

  function addGratitude(text) {
    const clean = (text || '').trim();
    if (!clean) return null;
    const list = getGratitude();
    const tones = ['peach', 'sky', 'sage', 'lavender'];
    const item = {
      id: uid('joy'),
      text: clean,
      tone: tones[list.length % tones.length],
      date: todayStr()
    };
    list.unshift(item);
    writeJSON(getUserKey(KEYS.gratitude), list);
    return item;
  }

  function pickRandomGratitude(excludeId) {
    const list = getGratitude();
    if (!list.length) return null;
    if (list.length === 1) return list[0];
    const pool = list.filter(item => item.id !== excludeId);
    return pool[Math.floor(Math.random() * pool.length)] || list[0];
  }

  /* ------------------------------------------------------------------------
     Streaks & Summaries
     ------------------------------------------------------------------------ */
  function calculateStreak() {
    const activeDates = new Set();
    getMoods().forEach(m => activeDates.add(m.date));
    getJournals().forEach(j => activeDates.add(j.date));
    getHabits().forEach(h => (h.completedDates || []).forEach(d => activeDates.add(d)));

    let streak = 0;
    let offset = 0;
    // Allow streak to continue if today isn't logged yet but yesterday is
    if (!activeDates.has(todayStr(0)) && activeDates.has(todayStr(-1))) {
      offset = -1;
    }
    while (activeDates.has(todayStr(offset))) {
      streak++;
      offset--;
    }
    return streak;
  }

  function getTodayMood() {
    const today = todayStr();
    return getMoods().find(m => m.date === today) || null;
  }

  function getGreeting() {
    const hr = new Date().getHours();
    if (hr < 12) return 'Good morning';
    if (hr < 17) return 'Good afternoon';
    if (hr < 21) return 'Good evening';
    return 'Peaceful night';
  }

  function getDailyQuote() {
    const idx = new Date().getDate() % QUOTES.length;
    return QUOTES[idx];
  }

  function getRandomQuote(current) {
    const pool = QUOTES.filter(q => q !== current);
    return pool[Math.floor(Math.random() * pool.length)] || QUOTES[0];
  }

  /* ------------------------------------------------------------------------
     Seed Sample Data (Optional — triggered by user or empty state CTA)
     ------------------------------------------------------------------------ */
  function seedSampleData() {
    const now = Date.now();
    const dayMs = 86400000;

    const sampleMoods = [
      { id: uid('mood'), mood: 'calm', intensity: 7, tags: ['Calm', 'Rested'], note: 'Slow morning tea before checking messages.', date: todayStr(0), timestamp: now - 3600000 },
      { id: uid('mood'), mood: 'radiant', intensity: 8, tags: ['Grateful', 'Energized'], note: 'Enjoyed a sunlit walk outside after lunch.', date: todayStr(-1), timestamp: now - dayMs },
      { id: uid('mood'), mood: 'anxious', intensity: 6, tags: ['Stressed', 'Busy'], note: 'Tight schedule today, took a breathing pause.', date: todayStr(-2), timestamp: now - 2 * dayMs },
      { id: uid('mood'), mood: 'calm', intensity: 7, tags: ['Peaceful', 'Focused'], note: 'Unplugged evening with a book.', date: todayStr(-3), timestamp: now - 3 * dayMs },
      { id: uid('mood'), mood: 'okay', intensity: 5, tags: ['Tired'], note: 'Quiet day, kept things simple.', date: todayStr(-4), timestamp: now - 4 * dayMs },
      { id: uid('mood'), mood: 'radiant', intensity: 9, tags: ['Grateful', 'Happy'], note: 'Long catch-up call with a close friend.', date: todayStr(-5), timestamp: now - 5 * dayMs },
      { id: uid('mood'), mood: 'low', intensity: 4, tags: ['Tired', 'Overwhelmed'], note: 'Rainy afternoon, went to sleep early.', date: todayStr(-6), timestamp: now - 6 * dayMs },
      { id: uid('mood'), mood: 'calm', intensity: 8, tags: ['Calm', 'Balanced'], note: 'Gentle yoga and clean space.', date: todayStr(-8), timestamp: now - 8 * dayMs }
    ];

    const sampleJournals = [
      {
        id: uid('jrn'),
        title: 'A quiet morning start',
        content: 'Woke up before the alarm and opened the window to let the cool air in. Drinking warm tea without scrolling made the first hour feel noticeably lighter and steadier.',
        mood: 'calm',
        date: todayStr(0),
        timestamp: now - 3000000
      },
      {
        id: uid('jrn'),
        title: 'Sunlight after a busy week',
        content: 'Took a twenty-minute walk around the park without headphones. It surprised me how quickly my shoulders relaxed once I noticed the trees and breeze.',
        mood: 'radiant',
        date: todayStr(-1),
        timestamp: now - dayMs - 200000
      },
      {
        id: uid('jrn'),
        title: 'Pausing through tension',
        content: 'Felt a rush of pressure around midday with too many tabs open. Writing down just the top two priorities helped quiet the noise and reminded me to breathe.',
        mood: 'anxious',
        date: todayStr(-2),
        timestamp: now - 2 * dayMs - 400000
      },
      {
        id: uid('jrn'),
        title: 'Small kindness to myself',
        content: 'Energy felt lower than usual today. Instead of pushing harder, I allowed myself an earlier night and a warm shower. Tomorrow is a fresh page.',
        mood: 'low',
        date: todayStr(-6),
        timestamp: now - 6 * dayMs - 300000
      }
    ];

    writeJSON(getUserKey(KEYS.moods), [...getMoods(), ...sampleMoods]);
    writeJSON(getUserKey(KEYS.journals), [...getJournals(), ...sampleJournals]);

    const habits = getHabits();
    habits.forEach((h, i) => {
      const set = new Set(h.completedDates || []);
      if (i < 3) set.add(todayStr(0));
      set.add(todayStr(-1));
      if (i % 2 === 0) set.add(todayStr(-2));
      h.completedDates = Array.from(set);
    });
    saveHabits(habits);
  }

  /* ------------------------------------------------------------------------
     Export & Clear Data
     ------------------------------------------------------------------------ */
  function exportData(format = 'json') {
    const payload = {
      app: 'SereneMind',
      exportedAt: new Date().toISOString(),
      user: getUser(),
      settings: getSettings(),
      moods: getMoods(),
      journals: getJournals(),
      habits: getHabits()
    };

    let content, mime, filename;
    if (format === 'txt') {
      const lines = [
        'SereneMind — Personal Wellness Export',
        `Exported: ${new Date().toLocaleString()}`,
        `Name: ${getUserName()}`,
        '',
        '=== JOURNAL ENTRIES ==='
      ];
      if (!payload.journals.length) lines.push('(No journal entries yet)');
      payload.journals.forEach(j => {
        lines.push('', `[${j.date}] ${j.title} (Mood: ${MOODS[j.mood]?.label || j.mood})`);
        lines.push(j.content);
      });
      lines.push('', '=== MOOD CHECK-INS ===');
      if (!payload.moods.length) lines.push('(No mood logs yet)');
      payload.moods.forEach(m => {
        lines.push(`[${m.date}] ${MOODS[m.mood]?.label || m.mood} — Intensity ${m.intensity}/10${m.tags.length ? ' — Tags: ' + m.tags.join(', ') : ''}${m.note ? ' — ' + m.note : ''}`);
      });
      content = lines.join('\n');
      mime = 'text/plain;charset=utf-8';
      filename = `serenemind-journal-${todayStr()}.txt`;
    } else {
      content = JSON.stringify(payload, null, 2);
      mime = 'application/json;charset=utf-8';
      filename = `serenemind-backup-${todayStr()}.json`;
    }

    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function clearAllData() {
    [KEYS.moods, KEYS.journals, KEYS.habits, KEYS.gratitude, KEYS.settings].forEach(k => {
      localStorage.removeItem(getUserKey(k));
    });
    applyPreferences(DEFAULT_SETTINGS);
  }

  /* ------------------------------------------------------------------------
     Toast Notification (with optional Undo action)
     ------------------------------------------------------------------------ */
  function showToast(message, tone = 'sage', options = {}) {
    const { actionLabel = null, onAction = null, duration = actionLabel ? 5000 : 3000 } = options || {};
    let wrap = document.querySelector('.toast-container');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.className = 'toast-container';
      wrap.setAttribute('aria-live', 'polite');
      document.body.appendChild(wrap);
    }
    const toast = document.createElement('div');
    toast.className = `toast ${tone}`;
    toast.innerHTML = `${tone === 'sage' ? ICONS.check : ICONS.sparkle}<span>${escapeHTML(message)}</span>`;

    let dismissed = false;
    const dismiss = () => {
      if (dismissed) return;
      dismissed = true;
      toast.classList.add('leaving');
      setTimeout(() => toast.remove(), 260);
    };

    if (actionLabel && typeof onAction === 'function') {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'toast-action';
      btn.textContent = actionLabel;
      btn.addEventListener('click', () => {
        onAction();
        dismiss();
      });
      toast.appendChild(btn);
    }

    wrap.appendChild(toast);
    setTimeout(dismiss, duration);
  }

  /* ------------------------------------------------------------------------
     Global Keyboard Shortcuts (Alt+D, Alt+J, Alt+B, Esc)
     ------------------------------------------------------------------------ */
  function initGlobalShortcuts() {
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        document.querySelectorAll('.modal-backdrop.open').forEach(m => m.classList.remove('open'));
        const mobileNav = document.getElementById('mobile-nav');
        const menuBtn = document.getElementById('mobile-menu-btn');
        if (mobileNav && mobileNav.classList.contains('open')) {
          mobileNav.classList.remove('open');
          if (menuBtn) {
            menuBtn.innerHTML = ICONS.menu;
            menuBtn.setAttribute('aria-expanded', 'false');
          }
        }
        return;
      }

      if (!e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const key = (e.key || '').toLowerCase();
      const map = {
        d: 'dashboard.html',
        j: 'journal.html',
        b: 'breathing.html'
      };
      if (map[key]) {
        e.preventDefault();
        window.location.href = map[key];
      }
    });
  }

  /* ------------------------------------------------------------------------
     Header & Footer Chrome Renderer
     ------------------------------------------------------------------------ */
  function currentPage() {
    const file = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
    return file || 'index.html';
  }

  function updateThemeIcon() {
    const btn = document.getElementById('nav-theme-toggle');
    if (!btn) return;
    const isDark = getSettings().theme === 'dark';
    btn.innerHTML = isDark ? ICONS.sun : ICONS.moon;
    btn.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to calm dark mode');
    btn.setAttribute('title', isDark ? 'Light mode' : 'Calm dark mode');
  }

  function renderChrome() {
    const headerMount = document.getElementById('app-header');
    const footerMount = document.getElementById('app-footer');
    const page = currentPage();
    const initial = getUserName().charAt(0).toUpperCase() || 'S';

    if (headerMount) {
      headerMount.innerHTML = `
        <header class="site-header">
          <div class="container nav-inner">
            <a href="dashboard.html" class="brand" aria-label="SereneMind Dashboard">
              <span class="brand-logo">${ICONS.brandLogo}</span>
              <span>SereneMind</span>
            </a>

            <nav aria-label="Primary navigation">
              <ul class="nav-links">
                ${NAV_PRIMARY.map(item => `
                  <li><a href="${item.href}" class="nav-link ${page === item.href ? 'active' : ''}">${item.label}</a></li>
                `).join('')}
              </ul>
            </nav>

            <div class="nav-actions">
              <a href="helplines.html" class="nav-icon-btn ${page === 'helplines.html' ? 'active' : ''}" title="Helplines & Support" aria-label="Helplines and Support">${ICONS.heart}</a>
              <button type="button" id="nav-theme-toggle" class="nav-icon-btn hide-xs" title="Toggle calm dark mode" aria-label="Toggle calm dark mode"></button>
              <a href="settings.html" class="nav-icon-btn ${page === 'settings.html' ? 'active' : ''}" title="Settings" aria-label="Settings">${ICONS.settings}</a>
              <a href="index.html" class="nav-avatar hide-xs" title="Account: ${escapeHTML(getUserName())}" aria-label="Switch user or welcome screen">${escapeHTML(initial)}</a>
              <button type="button" id="mobile-menu-btn" class="nav-toggle" aria-label="Open navigation menu" aria-expanded="false">${ICONS.menu}</button>
            </div>
          </div>
        </header>

        <div id="mobile-nav" class="mobile-nav" aria-label="Mobile navigation">
          <div class="container">
            ${['Core', 'Reflect', 'Care', 'Support'].map(group => `
              <div class="mobile-nav-group-title">${group}</div>
              ${ALL_PAGES.filter(p => p.group === group).map(p => `
                <a href="${p.href}" class="mobile-nav-link ${page === p.href ? 'active' : ''}">${p.label}</a>
              `).join('')}
            `).join('')}
          </div>
        </div>
      `;

      updateThemeIcon();

      document.getElementById('nav-theme-toggle')?.addEventListener('click', () => {
        const next = getSettings().theme === 'dark' ? 'light' : 'dark';
        saveSettings({ theme: next });
        showToast(next === 'dark' ? 'Calm dark mode enabled' : 'Warm cream theme enabled', 'lavender');
      });

      const menuBtn = document.getElementById('mobile-menu-btn');
      const mobileNav = document.getElementById('mobile-nav');
      const closeMenu = () => {
        mobileNav?.classList.remove('open');
        if (menuBtn) {
          menuBtn.innerHTML = ICONS.menu;
          menuBtn.setAttribute('aria-expanded', 'false');
        }
      };
      menuBtn?.addEventListener('click', () => {
        const isOpen = mobileNav.classList.toggle('open');
        menuBtn.innerHTML = isOpen ? ICONS.close : ICONS.menu;
        menuBtn.setAttribute('aria-expanded', String(isOpen));
      });
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeMenu();
      });
    }

    if (footerMount) {
      footerMount.innerHTML = `
        <footer class="site-footer">
          <div class="container footer-inner">
            <div>
              <div class="footer-brand">SereneMind</div>
              <div class="footer-note">Private by design — stored locally on your device.</div>
            </div>
            <div class="footer-links" aria-label="Footer navigation">
              ${ALL_PAGES.map(p => `<a href="${p.href}">${p.label}</a>`).join('')}
            </div>
          </div>
        </footer>
      `;
    }
  }

  /* ------------------------------------------------------------------------
     Mood Pill HTML Helper
     ------------------------------------------------------------------------ */
  function moodPillHTML(moodKey) {
    const m = MOODS[moodKey] || MOODS.calm;
    return `<span class="mood-pill mood-${m.key}">${m.icon}<span>${m.label}</span></span>`;
  }

  /* ------------------------------------------------------------------------
     Expose Public API & Auto-Init Preferences
     ------------------------------------------------------------------------ */
  applyPreferences();

  document.addEventListener('DOMContentLoaded', () => {
    renderChrome();
    applyPreferences();
    initGlobalShortcuts();
  });

  window.SereneMind = {
    MOODS,
    MOOD_LIST,
    ICONS,
    DEFAULT_HABITS,
    KEYS,
    todayStr,
    formatDate,
    escapeHTML,
    uid,
    getSettings,
    saveSettings,
    applyPreferences,
    getUser,
    getUserName,
    saveUser,
    getUsers,
    getCurrentUser,
    getUserKey,
    signUp,
    logIn,
    logOut,
    getMoods,
    addMood,
    deleteMood,
    getJournals,
    addJournal,
    deleteJournal,
    restoreJournal,
    getHabits,
    saveHabits,
    getGratitude,
    addGratitude,
    pickRandomGratitude,
    calculateStreak,
    getTodayMood,
    getGreeting,
    getDailyQuote,
    getRandomQuote,
    QUOTES,
    seedSampleData,
    exportData,
    clearAllData,
    showToast,
    moodPillHTML,
    renderChrome
  };
})();
