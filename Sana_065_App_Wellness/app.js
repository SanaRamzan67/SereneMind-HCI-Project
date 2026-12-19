(function () {
  'use strict';

  const STORAGE_KEY = 'serenemind_state_v1';
  const CURRENT_USER_KEY = 'serenemind_current_user';
  const USERS_LIST_KEY = 'serenemind_users';

  function getCurrentUser() {
    try {
      const raw = localStorage.getItem(CURRENT_USER_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && parsed.name && parsed.email ? parsed : null;
    } catch (_err) {
      return null;
    }
  }

  function getUsersList() {
    try {
      const rawList = localStorage.getItem(USERS_LIST_KEY);
      const users = rawList ? JSON.parse(rawList) : [];
      return Array.isArray(users) ? users : [];
    } catch (_err) {
      return [];
    }
  }

  function findUserByEmail(email) {
    const normalized = String(email || '').trim().toLowerCase();
    if (!normalized) return null;
    return getUsersList().find((u) => u && u.email && u.email.toLowerCase() === normalized) || null;
  }

  function saveCurrentUser(user) {
    try {
      const normalizedEmail = String(user.email || '').trim().toLowerCase();
      const list = getUsersList();
      const idx = list.findIndex((u) => u && u.email && u.email.toLowerCase() === normalizedEmail);
      const existing = idx >= 0 ? list[idx] : null;
      const record = {
        name: user.name,
        email: normalizedEmail,
        password: typeof user.password === 'string' ? user.password : (existing ? existing.password : ''),
        lastLoginAt: new Date().toISOString()
      };
      if (idx >= 0) {
        list[idx] = { ...existing, ...record };
      } else {
        list.push(record);
      }
      localStorage.setItem(USERS_LIST_KEY, JSON.stringify(list));
      localStorage.setItem(CURRENT_USER_KEY, JSON.stringify({ name: record.name, email: record.email }));
    } catch (_err) {
      // Storage unavailable
    }
  }

  function clearCurrentUser() {
    try {
      localStorage.removeItem(CURRENT_USER_KEY);
    } catch (_err) {
      // Ignore
    }
  }

  function getUserKey(baseKey) {
    const user = getCurrentUser();
    const email = user && user.email ? String(user.email).trim().toLowerCase() : '';
    return email ? `${baseKey}_${email}` : null;
  }

  const MOOD_META = {
    Radiant: { color: '#E7A98B', text: '#A85B32', bgClass: 'mood-radiant', chipClass: 'chip-peach' },
    Calm: { color: '#4F7F75', text: '#356358', bgClass: 'mood-calm', chipClass: 'chip-sage' },
    Okay: { color: '#7B94B8', text: '#415F82', bgClass: 'mood-okay', chipClass: 'chip-sky' },
    Stressed: { color: '#9B8CB5', text: '#5E4F78', bgClass: 'mood-stressed', chipClass: 'chip-lavender' },
    Low: { color: '#94A3B8', text: '#475569', bgClass: 'mood-low', chipClass: 'chip-sky' }
  };

  const MOOD_ORDER = ['Radiant', 'Calm', 'Okay', 'Stressed', 'Low'];

  const AFFIRMATIONS = [
    'Rest helps you stay whole.',
    'Small calm steps matter daily.',
    'You are doing just fine.',
    'Peace begins with one pause.'
  ];

  const JOURNAL_PROMPTS = [
    'What felt light or comforting today, even for a moment?',
    'What is one worry I can gently set down for the next hour?',
    'How does my body feel right now, from head to shoulders?',
    'What would I say to a close friend feeling the way I do today?',
    'Name three small details around you that bring a sense of safety.'
  ];

  const DEFAULT_GRATITUDE = [
    { id: 'g-seed-1', text: 'Warm sunlight resting on the floor this morning.', createdAt: new Date().toISOString() },
    { id: 'g-seed-2', text: 'Taking one slow breath before answering the next thing.', createdAt: new Date().toISOString() },
    { id: 'g-seed-3', text: 'A cozy mug of tea or water within arm’s reach.', createdAt: new Date().toISOString() }
  ];

  const DEFAULT_HABITS = [
    { id: 'h-water', label: 'Drink a glass of water slowly', custom: false },
    { id: 'h-stretch', label: 'Gentle 3-minute stretch', custom: false },
    { id: 'h-outside', label: 'Step outside or look at the sky', custom: false },
    { id: 'h-screen', label: '15 minutes screen-free pause', custom: false },
    { id: 'h-sleep', label: 'Soft wind-down before bed', custom: false }
  ];

  const BREATH_RHYTHMS = {
    box: {
      label: 'Box 4-4-4-4',
      phases: [
        { name: 'Inhale', seconds: 4, expand: true, caption: 'Breathe in softly through your nose.' },
        { name: 'Hold', seconds: 4, expand: true, caption: 'Rest gently at the top of your breath.' },
        { name: 'Exhale', seconds: 4, expand: false, caption: 'Release slowly, softening your jaw.' },
        { name: 'Hold', seconds: 4, expand: false, caption: 'Pause in the quiet stillness.' }
      ]
    },
    relax: {
      label: 'Relax 4-7-8',
      phases: [
        { name: 'Inhale', seconds: 4, expand: true, caption: 'Fill your lungs slowly and evenly.' },
        { name: 'Hold', seconds: 7, expand: true, caption: 'Let your shoulders drop as you hold.' },
        { name: 'Exhale', seconds: 8, expand: false, caption: 'Exhale gently like a soft sigh.' }
      ]
    },
    steady: {
      label: 'Steady 5-5',
      phases: [
        { name: 'Inhale', seconds: 5, expand: true, caption: 'Draw in a calm, steady breath.' },
        { name: 'Exhale', seconds: 5, expand: false, caption: 'Let it flow out smoothly.' }
      ]
    }
  };

  /* ---------------------------------------------------------
     Helpers
  --------------------------------------------------------- */
  function uid(prefix) {
    return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  }

  function dateKey(dateObj = new Date()) {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, '0');
    const d = String(dateObj.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function formatDisplayDate(isoOrKey) {
    const d = isoOrKey.length === 10
      ? new Date(`${isoOrKey}T12:00:00`)
      : new Date(isoOrKey);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  }

  function formatTime(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function getMoodSvg(mood, size = 22) {
    switch (mood) {
      case 'Radiant':
        return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2" fill="currentColor" fill-opacity="0.22"/><path d="M12 2.5v2.2M12 19.3v2.2M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6"/></svg>`;
      case 'Calm':
        return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15.5 4.2A7.8 7.8 0 1 0 19.8 15 6.2 6.2 0 1 1 15.5 4.2Z" fill="currentColor" fill-opacity="0.2"/><path d="M16.5 6.5c2.2 0 3.8 1.5 3.8 3.6-2 0-3.8-1.3-3.8-3.6Z" fill="currentColor" fill-opacity="0.45"/></svg>`;
      case 'Okay':
        return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="7.5" fill="currentColor" fill-opacity="0.14"/><path d="M4.5 13h15"/><path d="M8.5 16.5h7" opacity="0.65"/></svg>`;
      case 'Stressed':
        return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 9.5c2.2-2.6 4.4-2.6 6.6 0s4.4 2.6 6.6 0c1-.9 1.9-1.4 2.8-1.4"/><path d="M4 14.5c2.2-2.6 4.4-2.6 6.6 0s4.4 2.6 6.6 0c1-.9 1.9-1.4 2.8-1.4" opacity="0.72"/></svg>`;
      default:
        return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M18.2 14.5A3.8 3.8 0 0 0 16.2 7.5h-1.3A5.8 5.8 0 1 0 5.5 13.3" fill="currentColor" fill-opacity="0.16"/><path d="M9.5 16.5l-1 3M14.5 16.5l-1 3"/></svg>`;
    }
  }

  /* ---------------------------------------------------------
     State Management (localStorage)
  --------------------------------------------------------- */
  function createDefaultState() {
    return {
      userName: '',
      onboarded: false,
      theme: 'light',
      fontSize: 'medium',
      affirmationIndex: 0,
      gratitudeNotes: DEFAULT_GRATITUDE.map((n) => ({ ...n })),
      moods: [],
      journals: [],
      habits: DEFAULT_HABITS.map((h) => ({ ...h })),
      habitCompletions: {}, // { 'YYYY-MM-DD': ['h-water', ...] }
      reminders: { morning: true, midday: false, evening: true }
    };
  }

  function loadState() {
    try {
      const userKey = getUserKey(STORAGE_KEY);
      if (!userKey) return createDefaultState();
      const raw = localStorage.getItem(userKey);
      if (!raw) return createDefaultState();
      const parsed = JSON.parse(raw);
      const base = createDefaultState();
      return {
        ...base,
        ...parsed,
        gratitudeNotes: Array.isArray(parsed.gratitudeNotes) && parsed.gratitudeNotes.length > 0
          ? parsed.gratitudeNotes
          : base.gratitudeNotes,
        moods: Array.isArray(parsed.moods) ? parsed.moods : [],
        journals: Array.isArray(parsed.journals) ? parsed.journals : [],
        habits: Array.isArray(parsed.habits) && parsed.habits.length > 0 ? parsed.habits : base.habits,
        habitCompletions: parsed.habitCompletions && typeof parsed.habitCompletions === 'object' ? parsed.habitCompletions : {},
        reminders: { ...base.reminders, ...(parsed.reminders || {}) }
      };
    } catch (_err) {
      return createDefaultState();
    }
  }

  let state = createDefaultState();

  function saveState() {
    try {
      const userKey = getUserKey(STORAGE_KEY);
      if (!userKey) return;
      localStorage.setItem(userKey, JSON.stringify(state));
    } catch (_err) {
      // Storage quota or privacy mode fallback
    }
  }

  function resetTransientUiState() {
    selectedMood = 'Calm';
    selectedTags.clear();
    journalMood = 'Calm';
    historyTab = 'journal';
    historyMoodFilter = 'All';
    historyDateFilter = null;
    lastGratitudeId = null;
    pendingUndo = null;
    if (toastTimer) clearTimeout(toastTimer);
    if (toastEl) toastEl.hidden = true;

    const jarDisplay = document.getElementById('jarNoteDisplay');
    if (jarDisplay) {
      jarDisplay.innerHTML = '<p class="jar-note-placeholder">Tap “Pick Note” for a gentle reminder.</p>';
    }
    const gratForm = document.getElementById('gratitudeForm');
    if (gratForm) gratForm.hidden = true;
    const gratInput = document.getElementById('gratitudeInput');
    if (gratInput) gratInput.value = '';

    const jEditId = document.getElementById('journalEditId');
    if (jEditId) jEditId.value = '';
    const jTitle = document.getElementById('journalTitleInput');
    if (jTitle) jTitle.value = '';
    const jBody = document.getElementById('journalBodyInput');
    if (jBody) jBody.value = '';
    const jScreenTitle = document.getElementById('journalScreenTitle');
    if (jScreenTitle) jScreenTitle.textContent = 'Write Journal';
    const jSaveBtn = document.getElementById('saveJournalBtn');
    if (jSaveBtn) jSaveBtn.textContent = 'Save Entry';
    const jWordCount = document.getElementById('journalWordCount');
    if (jWordCount) jWordCount.textContent = '0 words';

    const mNote = document.getElementById('moodNoteInput');
    if (mNote) mNote.value = '';
    document.querySelectorAll('#emotionTagCloud .tag-chip').forEach((c) => c.classList.remove('is-selected'));
    document.querySelectorAll('.mood-option').forEach((btn) => {
      const isCalm = btn.dataset.mood === 'Calm';
      btn.classList.toggle('is-selected', isCalm);
      btn.setAttribute('aria-checked', String(isCalm));
    });
    const mSlider = document.getElementById('moodIntensitySlider');
    const mVal = document.getElementById('moodIntensityValue');
    if (mSlider) mSlider.value = '6';
    if (mVal) mVal.textContent = '6 / 10';
    document.querySelectorAll('#journalMoodChips .mini-mood-chip').forEach((c) => {
      c.classList.toggle('is-selected', c.dataset.mood === 'Calm');
    });

    const hList = document.getElementById('historyEntriesList');
    if (hList) hList.innerHTML = '';
    const habitsEl = document.getElementById('habitsList');
    if (habitsEl) habitsEl.innerHTML = '';
    const newHabitEl = document.getElementById('newHabitInput');
    if (newHabitEl) newHabitEl.value = '';
  }

  function hydrateActiveUserSession(userName) {
    state = loadState();
    state.userName = userName;
    state.onboarded = true;
    saveState();
    resetTransientUiState();
    applyPreferences();
    renderHome();
    renderHistory();
    renderAnalytics();
    renderSelfCare();
  }

  function clearActiveUserSession() {
    clearCurrentUser();
    state = createDefaultState();
    resetTransientUiState();
    if (typeof resetBreath === 'function') resetBreath();
    if (typeof stopRainAudio === 'function' && rainOn) {
      rainOn = false;
      stopRainAudio();
      if (ambientRainToggle) {
        ambientRainToggle.classList.remove('is-on');
        ambientRainToggle.setAttribute('aria-pressed', 'false');
        ambientRainToggle.textContent = 'Ambient Rain: Off';
      }
    }
    applyPreferences();
  }

  /* ---------------------------------------------------------
     Transient UI State (Always start on Welcome / Login first)
  --------------------------------------------------------- */
  let currentScreen = 'welcome';
  let selectedMood = 'Calm';
  let selectedTags = new Set();
  let journalMood = 'Calm';
  let historyTab = 'journal';
  let historyMoodFilter = 'All';
  let historyDateFilter = null;
  let calYear = new Date().getFullYear();
  let calMonth = new Date().getMonth();

  let toastTimer = null;
  let pendingUndo = null;
  let lastGratitudeId = null;
  let promptCursor = 0;

  /* ---------------------------------------------------------
     DOM References
  --------------------------------------------------------- */
  const htmlEl = document.documentElement;
  const screenViewport = document.getElementById('screenViewport');
  const bottomNav = document.getElementById('bottomNav');
  const moreNavBtn = document.getElementById('moreNavBtn');
  const moreBackdrop = document.getElementById('moreBackdrop');
  const moreSheet = document.getElementById('moreSheet');
  const toastEl = document.getElementById('toast');
  const toastMessage = document.getElementById('toastMessage');
  const toastUndoBtn = document.getElementById('toastUndoBtn');

  /* ---------------------------------------------------------
     Status Bar Clock
  --------------------------------------------------------- */
  function updateClock() {
    const el = document.getElementById('statusClock');
    if (!el) return;
    const now = new Date();
    const h = now.getHours() % 12 || 12;
    const m = String(now.getMinutes()).padStart(2, '0');
    el.textContent = `${h}:${m}`;
  }
  updateClock();
  setInterval(updateClock, 30000);

  /* ---------------------------------------------------------
     Theme & Typography Preferences
  --------------------------------------------------------- */
  function applyPreferences() {
    htmlEl.setAttribute('data-theme', state.theme === 'dark' ? 'dark' : 'light');
    htmlEl.setAttribute('data-font-size', ['small', 'medium', 'large'].includes(state.fontSize) ? state.fontSize : 'medium');

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', state.theme === 'dark' ? '#171D1E' : '#FBF9F6');

    const darkToggle = document.getElementById('darkModeToggle');
    if (darkToggle) darkToggle.checked = state.theme === 'dark';

    document.querySelectorAll('.font-size-btn').forEach((btn) => {
      const active = btn.dataset.size === state.fontSize;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-checked', String(active));
    });

    const settingsName = document.getElementById('settingsNameInput');
    if (settingsName && document.activeElement !== settingsName) {
      settingsName.value = state.userName || '';
    }

    const settingsEmail = document.getElementById('settingsProfileEmail');
    if (settingsEmail) {
      const currentUser = getCurrentUser();
      settingsEmail.textContent = currentUser
        ? `${currentUser.name} · ${currentUser.email}`
        : (state.userName ? `${state.userName}` : 'Not signed in');
    }
  }

  /* ---------------------------------------------------------
     Toast (including 5-second Undo)
  --------------------------------------------------------- */
  function showToast(message, options = {}) {
    clearTimeout(toastTimer);
    pendingUndo = options.onUndo || null;
    toastMessage.textContent = message;
    if (pendingUndo) {
      toastUndoBtn.hidden = false;
    } else {
      toastUndoBtn.hidden = true;
    }
    toastEl.hidden = false;
    const duration = options.duration || 2800;
    toastTimer = setTimeout(() => {
      toastEl.hidden = true;
      pendingUndo = null;
    }, duration);
  }

  toastUndoBtn.addEventListener('click', () => {
    if (typeof pendingUndo === 'function') {
      const fn = pendingUndo;
      pendingUndo = null;
      clearTimeout(toastTimer);
      toastEl.hidden = true;
      fn();
    }
  });

  /* ---------------------------------------------------------
     Navigation & More Sheet
  --------------------------------------------------------- */
  function closeMoreSheet() {
    moreSheet.hidden = true;
    moreBackdrop.hidden = true;
    moreNavBtn.setAttribute('aria-expanded', 'false');
  }

  function openMoreSheet() {
    moreBackdrop.hidden = false;
    moreSheet.hidden = false;
    moreNavBtn.setAttribute('aria-expanded', 'true');
  }

  function navigateTo(screenName) {
    closeMoreSheet();
    currentScreen = screenName;

    document.querySelectorAll('.screen').forEach((sec) => {
      sec.hidden = sec.dataset.screen !== screenName;
    });

    const showNav = screenName !== 'welcome' && screenName !== 'signup' && screenName !== 'login';
    bottomNav.hidden = !showNav;
    screenViewport.classList.toggle('no-nav', !showNav);

    const moreScreens = new Set(['history', 'analytics', 'selfcare', 'support', 'settings']);
    document.querySelectorAll('.bottom-nav .nav-tab').forEach((tab) => {
      const target = tab.dataset.nav;
      const isActive = target === screenName || (tab.id === 'moreNavBtn' && moreScreens.has(screenName));
      tab.classList.toggle('is-active', isActive);
      if (isActive) {
        tab.setAttribute('aria-current', 'page');
      } else {
        tab.removeAttribute('aria-current');
      }
    });

    screenViewport.scrollTop = 0;

    // Render target screen dynamically
    if (screenName === 'home') renderHome();
    if (screenName === 'history') renderHistory();
    if (screenName === 'analytics') renderAnalytics();
    if (screenName === 'selfcare') renderSelfCare();
    if (screenName === 'settings') applyPreferences();
  }

  document.addEventListener('click', (e) => {
    const navTrigger = e.target.closest('[data-nav]');
    if (navTrigger) {
      e.preventDefault();
      navigateTo(navTrigger.dataset.nav);
    }
  });

  moreNavBtn.addEventListener('click', () => {
    if (moreSheet.hidden) openMoreSheet();
    else closeMoreSheet();
  });

  moreBackdrop.addEventListener('click', closeMoreSheet);
  document.getElementById('closeMoreSheetBtn').addEventListener('click', closeMoreSheet);

  /* ---------------------------------------------------------
     SCREEN 1, 1B & 1C: SPLASH -> SIGN UP / LOG IN FLOW
  --------------------------------------------------------- */
  const openSignUpBtn = document.getElementById('openSignUpBtn');
  const openLoginBtn = document.getElementById('openLoginBtn');

  const signupForm = document.getElementById('signupForm');
  const signupNameInput = document.getElementById('signupNameInput');
  const signupEmailInput = document.getElementById('signupEmailInput');
  const signupPasswordInput = document.getElementById('signupPasswordInput');
  const toggleSignupPasswordBtn = document.getElementById('toggleSignupPasswordBtn');
  const signupNameEmailError = document.getElementById('signupNameEmailError');
  const signupPasswordError = document.getElementById('signupPasswordError');

  const loginForm = document.getElementById('loginForm');
  const loginEmailInput = document.getElementById('loginEmailInput');
  const loginPasswordInput = document.getElementById('loginPasswordInput');
  const togglePasswordBtn = document.getElementById('togglePasswordBtn');
  const loginEmailError = document.getElementById('loginEmailError');
  const loginPasswordError = document.getElementById('loginPasswordError');

  function bindPasswordToggle(btn, input) {
    btn.addEventListener('click', () => {
      const showing = input.type === 'text';
      input.type = showing ? 'password' : 'text';
      btn.setAttribute('aria-pressed', String(!showing));
      btn.setAttribute('aria-label', showing ? 'Show password' : 'Hide password');
      const eyeShow = btn.querySelector('.eye-show');
      const eyeHide = btn.querySelector('.eye-hide');
      if (eyeShow) eyeShow.hidden = !showing;
      if (eyeHide) eyeHide.hidden = showing;
    });
  }

  bindPasswordToggle(toggleSignupPasswordBtn, signupPasswordInput);
  bindPasswordToggle(togglePasswordBtn, loginPasswordInput);

  function resetPasswordToggleVisual(btn, input) {
    input.type = 'password';
    btn.setAttribute('aria-pressed', 'false');
    btn.setAttribute('aria-label', 'Show password');
    const eyeShow = btn.querySelector('.eye-show');
    const eyeHide = btn.querySelector('.eye-hide');
    if (eyeShow) eyeShow.hidden = false;
    if (eyeHide) eyeHide.hidden = true;
  }

  function clearSignupForm() {
    signupNameInput.value = '';
    signupEmailInput.value = '';
    signupPasswordInput.value = '';
    signupNameEmailError.hidden = true;
    signupNameEmailError.textContent = '';
    signupPasswordError.hidden = true;
    signupPasswordError.textContent = '';
    resetPasswordToggleVisual(toggleSignupPasswordBtn, signupPasswordInput);
  }

  function clearLoginForm() {
    loginEmailInput.value = '';
    loginPasswordInput.value = '';
    loginEmailError.hidden = true;
    loginEmailError.textContent = '';
    loginPasswordError.hidden = true;
    loginPasswordError.textContent = '';
    resetPasswordToggleVisual(togglePasswordBtn, loginPasswordInput);
  }

  function openSignupScreen() {
    clearSignupForm();
    navigateTo('signup');
    setTimeout(() => signupNameInput.focus(), 80);
  }

  function openLoginScreen() {
    clearLoginForm();
    navigateTo('login');
    setTimeout(() => loginEmailInput.focus(), 80);
  }

  openSignUpBtn.addEventListener('click', openSignupScreen);
  openLoginBtn.addEventListener('click', openLoginScreen);
  document.getElementById('goToLoginFromSignupBtn').addEventListener('click', openLoginScreen);
  document.getElementById('goToSignupFromLoginBtn').addEventListener('click', openSignupScreen);

  // Sign Up Submit (3 fields)
  signupForm.addEventListener('submit', (e) => {
    e.preventDefault();
    signupNameEmailError.hidden = true;
    signupNameEmailError.textContent = '';
    signupPasswordError.hidden = true;
    signupPasswordError.textContent = '';

    const name = signupNameInput.value.trim();
    const email = signupEmailInput.value.trim().toLowerCase();
    const password = signupPasswordInput.value;
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

    if (!name || !email || !emailOk) {
      signupNameEmailError.textContent = 'Please enter your name and a valid email address.';
      signupNameEmailError.hidden = false;
      if (!name) signupNameInput.focus();
      else signupEmailInput.focus();
      return;
    }

    if (password.length < 6) {
      signupPasswordError.textContent = 'Password must be at least 6 characters long.';
      signupPasswordError.hidden = false;
      signupPasswordInput.focus();
      return;
    }

    if (findUserByEmail(email)) {
      signupNameEmailError.textContent = 'An account with this email already exists. Please Log In.';
      signupNameEmailError.hidden = false;
      signupEmailInput.focus();
      return;
    }

    saveCurrentUser({ name, email, password });
    clearSignupForm();
    hydrateActiveUserSession(name);
    navigateTo('home');
    showToast(`Welcome, ${name}`);
  });

  // Log In Submit (2 fields)
  loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    loginEmailError.hidden = true;
    loginEmailError.textContent = '';
    loginPasswordError.hidden = true;
    loginPasswordError.textContent = '';

    const email = loginEmailInput.value.trim().toLowerCase();
    const password = loginPasswordInput.value;
    const existingUser = findUserByEmail(email);

    if (!existingUser) {
      loginEmailError.textContent = 'No account found for this email. Please Sign Up first.';
      loginEmailError.hidden = false;
      loginEmailInput.focus();
      return;
    }

    if (password.length < 6) {
      loginPasswordError.textContent = 'Password must be at least 6 characters long.';
      loginPasswordError.hidden = false;
      loginPasswordInput.focus();
      return;
    }

    const savedPassword = existingUser.password || '';
    if (savedPassword && password !== savedPassword) {
      loginPasswordError.textContent = `Incorrect password. Hint: your saved password is ${savedPassword.length} characters long.`;
      loginPasswordError.hidden = false;
      loginPasswordInput.focus();
      return;
    }

    saveCurrentUser({ name: existingUser.name, email: existingUser.email, password: savedPassword || password });
    clearLoginForm();
    hydrateActiveUserSession(existingUser.name);
    navigateTo('home');
    showToast(`Welcome back, ${existingUser.name}`);
  });

  /* ---------------------------------------------------------
     SCREEN 2: HOME DASHBOARD
  --------------------------------------------------------- */
  function getTimeGreeting() {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  }

  function renderHome() {
    const name = state.userName ? `, ${state.userName}` : '';
    document.getElementById('homeGreeting').textContent = `${getTimeGreeting()}${name}`;
    document.getElementById('homeDateLabel').textContent = new Date().toLocaleDateString(undefined, {
      weekday: 'long',
      month: 'long',
      day: 'numeric'
    });
    document.getElementById('avatarInitial').textContent = (state.userName || 'S').charAt(0).toUpperCase();
    document.getElementById('affirmationText').textContent = AFFIRMATIONS[state.affirmationIndex % AFFIRMATIONS.length];

    // Today's mood summary + mood-matched pastel tint
    const today = dateKey();
    const todaysMoods = state.moods.filter((m) => m.dateKey === today);
    const homeMoodCard = document.getElementById('homeMoodCard');
    const moodBody = document.getElementById('homeMoodSummary');
    const moodCta = document.getElementById('homeMoodCta');

    homeMoodCard.classList.remove('mood-tint-radiant', 'mood-tint-calm', 'mood-tint-okay', 'mood-tint-stressed', 'mood-tint-low');

    if (todaysMoods.length > 0) {
      const latest = todaysMoods[0];
      const meta = MOOD_META[latest.mood] || MOOD_META.Calm;
      const tintClass = `mood-tint-${latest.mood.toLowerCase()}`;
      const intensityPct = Math.max(10, Math.min(100, (Number(latest.intensity) || 5) * 10));
      homeMoodCard.classList.add(tintClass);
      moodBody.innerHTML = `
        <span class="home-mood-badge ${meta.bgClass}" aria-hidden="true">${getMoodSvg(latest.mood, 22)}</span>
        <span class="home-mood-name">${escapeHtml(latest.mood)}</span>
        <div class="mood-intensity-preview" aria-label="Intensity ${latest.intensity} out of 10">
          <div class="intensity-mini-track">
            <div class="intensity-mini-fill" style="width:${intensityPct}%; background:${meta.color};"></div>
          </div>
          <span class="intensity-mini-label">${latest.intensity}/10</span>
        </div>
      `;
      moodCta.innerHTML = 'Update &rarr;';
    } else {
      homeMoodCard.classList.add('mood-tint-okay');
      moodBody.innerHTML = `
        <span class="home-mood-badge mood-okay" aria-hidden="true">${getMoodSvg('Okay', 22)}</span>
        <span class="home-mood-name">Check in</span>
        <span class="home-mood-sub">Tap to log mood</span>
      `;
      moodCta.innerHTML = 'Log &rarr;';
    }

    // Self-Care compact gradient progress ring (r=30 -> C=188.5)
    const doneIds = state.habitCompletions[today] || [];
    const totalHabits = state.habits.length || 1;
    const validDone = state.habits.filter((h) => doneIds.includes(h.id)).length;
    const pct = Math.round((validDone / totalHabits) * 100);
    const circumference = 188.5;
    document.getElementById('homeRingFill').style.strokeDashoffset = String(circumference - (circumference * pct) / 100);
    document.getElementById('homeRingValue').textContent = `${pct}%`;

    const statusPill = document.getElementById('homeSelfCareCount');
    if (pct === 100 && state.habits.length > 0) {
      statusPill.innerHTML = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" style="margin-right:4px" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>All done';
      statusPill.classList.add('is-complete');
    } else {
      statusPill.textContent = `${validDone} / ${state.habits.length} done`;
      statusPill.classList.remove('is-complete');
    }

    // Weekly Mood Pulse Strip (last 7 days)
    const pulseEl = document.getElementById('weeklyMoodPulse');
    if (pulseEl) {
      const moodByDate = {};
      state.moods.forEach((m) => {
        if (!moodByDate[m.dateKey]) moodByDate[m.dateKey] = m.mood;
      });
      const dayLetters = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      const now = new Date();
      let pulseHtml = '';
      for (let i = 6; i >= 0; i -= 1) {
        const d = new Date(now);
        d.setDate(now.getDate() - i);
        const key = dateKey(d);
        const mood = moodByDate[key];
        const color = mood && MOOD_META[mood] ? MOOD_META[mood].color : '';
        const isToday = i === 0;
        pulseHtml += `
          <div class="pulse-day${isToday ? ' is-today' : ''}" title="${formatDisplayDate(key)}${mood ? ' · ' + mood : ' · No check-in'}">
            <span class="pulse-day-label">${dayLetters[d.getDay()]}</span>
            <span class="pulse-dot${mood ? ' has-mood' : ''}"${color ? ` style="background:${color}"` : ''}></span>
          </div>
        `;
      }
      pulseEl.innerHTML = pulseHtml;
    }

    // Gratitude count
    const gCount = state.gratitudeNotes.length;
    document.getElementById('gratitudeCountLabel').textContent =
      `${gCount} gentle ${gCount === 1 ? 'note' : 'notes'} tucked inside`;
  }

  document.getElementById('homeSettingsBtn').addEventListener('click', () => navigateTo('settings'));
  document.getElementById('homeMoodCard').addEventListener('click', () => navigateTo('mood'));
  document.getElementById('homeSelfCareCard').addEventListener('click', () => navigateTo('selfcare'));

  document.getElementById('newQuoteBtn').addEventListener('click', () => {
    const quoteEl = document.getElementById('affirmationText');
    quoteEl.style.opacity = '0';
    setTimeout(() => {
      state.affirmationIndex = (state.affirmationIndex + 1) % AFFIRMATIONS.length;
      quoteEl.textContent = AFFIRMATIONS[state.affirmationIndex];
      quoteEl.style.opacity = '1';
      saveState();
    }, 180);
  });

  // Gratitude Jar interactions
  const jarNoteDisplay = document.getElementById('jarNoteDisplay');
  const gratitudeForm = document.getElementById('gratitudeForm');
  const toggleAddGratitudeBtn = document.getElementById('toggleAddGratitudeBtn');
  const gratitudeInput = document.getElementById('gratitudeInput');

  document.getElementById('pickGratitudeBtn').addEventListener('click', () => {
    if (state.gratitudeNotes.length === 0) return;
    let pool = state.gratitudeNotes;
    if (pool.length > 1 && lastGratitudeId) {
      pool = pool.filter((n) => n.id !== lastGratitudeId);
    }
    const picked = pool[Math.floor(Math.random() * pool.length)];
    lastGratitudeId = picked.id;
    jarNoteDisplay.classList.remove('is-pop');
    void jarNoteDisplay.offsetWidth;
    jarNoteDisplay.innerHTML = `<p class="jar-note-text">“${escapeHtml(picked.text)}”</p>`;
    jarNoteDisplay.classList.add('is-pop');
  });

  toggleAddGratitudeBtn.addEventListener('click', () => {
    const willOpen = gratitudeForm.hidden;
    gratitudeForm.hidden = !willOpen;
    toggleAddGratitudeBtn.setAttribute('aria-expanded', String(willOpen));
    if (willOpen) gratitudeInput.focus();
  });

  document.getElementById('cancelGratitudeBtn').addEventListener('click', () => {
    gratitudeForm.hidden = true;
    toggleAddGratitudeBtn.setAttribute('aria-expanded', 'false');
    gratitudeInput.value = '';
  });

  gratitudeForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = gratitudeInput.value.trim();
    if (!text) return;
    const note = { id: uid('g'), text, createdAt: new Date().toISOString() };
    state.gratitudeNotes.unshift(note);
    saveState();
    gratitudeInput.value = '';
    gratitudeForm.hidden = true;
    toggleAddGratitudeBtn.setAttribute('aria-expanded', 'false');
    lastGratitudeId = note.id;
    jarNoteDisplay.innerHTML = `<p class="jar-note-text">“${escapeHtml(note.text)}”</p>`;
    renderHome();
    showToast('Added to your Gratitude Jar');
  });

  /* ---------------------------------------------------------
     SCREEN 3: MOOD LOGGER
  --------------------------------------------------------- */
  const intensitySlider = document.getElementById('moodIntensitySlider');
  const intensityValue = document.getElementById('moodIntensityValue');

  document.querySelectorAll('.mood-option').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedMood = btn.dataset.mood;
      document.querySelectorAll('.mood-option').forEach((el) => {
        const active = el === btn;
        el.classList.toggle('is-selected', active);
        el.setAttribute('aria-checked', String(active));
      });
    });
  });

  intensitySlider.addEventListener('input', () => {
    intensityValue.textContent = `${intensitySlider.value} / 10`;
  });

  document.querySelectorAll('#emotionTagCloud .tag-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      const tag = chip.dataset.tag;
      if (selectedTags.has(tag)) {
        selectedTags.delete(tag);
        chip.classList.remove('is-selected');
      } else {
        selectedTags.add(tag);
        chip.classList.add('is-selected');
      }
    });
  });

  document.getElementById('moodLoggerForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const now = new Date();
    const noteInput = document.getElementById('moodNoteInput');
    const entry = {
      id: uid('m'),
      mood: selectedMood,
      intensity: Number(intensitySlider.value),
      tags: Array.from(selectedTags),
      note: noteInput.value.trim(),
      dateKey: dateKey(now),
      createdAt: now.toISOString()
    };
    state.moods.unshift(entry);
    saveState();

    // Reset gentle defaults
    noteInput.value = '';
    selectedTags.clear();
    document.querySelectorAll('#emotionTagCloud .tag-chip').forEach((c) => c.classList.remove('is-selected'));

    showToast(`Saved ${entry.mood} check-in (${entry.intensity}/10)`);
    navigateTo('home');
  });

  /* ---------------------------------------------------------
     SCREEN 4: WRITE JOURNAL
  --------------------------------------------------------- */
  const journalEditId = document.getElementById('journalEditId');
  const journalTitleInput = document.getElementById('journalTitleInput');
  const journalBodyInput = document.getElementById('journalBodyInput');
  const journalWordCount = document.getElementById('journalWordCount');

  function updateWordCount() {
    const text = journalBodyInput.value.trim();
    const count = text ? text.split(/\s+/).length : 0;
    journalWordCount.textContent = `${count} ${count === 1 ? 'word' : 'words'}`;
  }

  journalBodyInput.addEventListener('input', updateWordCount);

  document.querySelectorAll('#journalMoodChips .mini-mood-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      journalMood = chip.dataset.mood;
      document.querySelectorAll('#journalMoodChips .mini-mood-chip').forEach((c) => {
        c.classList.toggle('is-selected', c === chip);
      });
    });
  });

  document.getElementById('journalPromptBtn').addEventListener('click', () => {
    const prompt = JOURNAL_PROMPTS[promptCursor % JOURNAL_PROMPTS.length];
    promptCursor += 1;
    if (!journalBodyInput.value.trim()) {
      journalBodyInput.value = `${prompt}\n\n`;
    } else {
      journalBodyInput.value += `\n\n${prompt}\n`;
    }
    updateWordCount();
    journalBodyInput.focus();
  });

  document.getElementById('journalForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const body = journalBodyInput.value.trim();
    if (!body) {
      journalBodyInput.focus();
      showToast('Write a few words before saving');
      return;
    }

    const title = journalTitleInput.value.trim() || 'Untitled reflection';
    const existingId = journalEditId.value;
    const now = new Date();

    if (existingId) {
      const idx = state.journals.findIndex((j) => j.id === existingId);
      if (idx !== -1) {
        state.journals[idx] = { ...state.journals[idx], title, body, mood: journalMood, updatedAt: now.toISOString() };
      }
      showToast('Journal entry updated');
    } else {
      state.journals.unshift({
        id: uid('j'),
        title,
        body,
        mood: journalMood,
        dateKey: dateKey(now),
        createdAt: now.toISOString()
      });
      showToast('Journal entry saved');
    }

    saveState();
    journalEditId.value = '';
    journalTitleInput.value = '';
    journalBodyInput.value = '';
    document.getElementById('journalScreenTitle').textContent = 'Write Journal';
    document.getElementById('saveJournalBtn').textContent = 'Save Entry';
    updateWordCount();
    historyTab = 'journal';
    navigateTo('history');
  });

  /* ---------------------------------------------------------
     SCREEN 5: HISTORY & CALENDAR (+ 5s UNDO DELETE)
  --------------------------------------------------------- */
  function renderCalendar() {
    const monthLabel = document.getElementById('calMonthLabel');
    const grid = document.getElementById('calendarGrid');
    const firstDay = new Date(calYear, calMonth, 1);
    const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
    const startWeekday = firstDay.getDay();

    monthLabel.textContent = firstDay.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });

    const moodByDate = {};
    state.moods.forEach((m) => {
      if (!moodByDate[m.dateKey]) moodByDate[m.dateKey] = m.mood;
    });
    state.journals.forEach((j) => {
      if (!moodByDate[j.dateKey]) moodByDate[j.dateKey] = j.mood;
    });

    const todayStr = dateKey();
    let html = '';
    for (let i = 0; i < startWeekday; i += 1) {
      html += '<span class="cal-day is-empty" aria-hidden="true"></span>';
    }
    for (let d = 1; d <= daysInMonth; d += 1) {
      const key = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const isToday = key === todayStr;
      const isSelected = key === historyDateFilter;
      const moodForDay = moodByDate[key];
      const dotColor = moodForDay && MOOD_META[moodForDay] ? MOOD_META[moodForDay].color : '';
      html += `
        <button type="button" class="cal-day${isToday ? ' is-today' : ''}${isSelected ? ' is-selected' : ''}" data-date="${key}" aria-label="${formatDisplayDate(key)}${moodForDay ? ', ' + moodForDay : ''}">
          <span>${d}</span>
          ${dotColor ? `<span class="cal-dot" style="background:${dotColor}"></span>` : ''}
        </button>
      `;
    }
    grid.innerHTML = html;

    grid.querySelectorAll('.cal-day[data-date]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.date;
        historyDateFilter = historyDateFilter === key ? null : key;
        renderHistory();
      });
    });
  }

  function renderHistory() {
    renderCalendar();
    document.getElementById('clearDayFilterBtn').hidden = !historyDateFilter;

    document.querySelectorAll('[data-history-tab]').forEach((tab) => {
      const active = tab.dataset.historyTab === historyTab;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
    });

    document.querySelectorAll('#historyFilterChips .filter-chip').forEach((chip) => {
      chip.classList.toggle('is-active', chip.dataset.filter === historyMoodFilter);
    });

    const listEl = document.getElementById('historyEntriesList');
    const source = historyTab === 'journal' ? state.journals : state.moods;
    const filtered = source.filter((item) => {
      const moodOk = historyMoodFilter === 'All' || item.mood === historyMoodFilter;
      const dateOk = !historyDateFilter || item.dateKey === historyDateFilter;
      return moodOk && dateOk;
    });

    if (filtered.length === 0) {
      listEl.innerHTML = `
        <div class="card empty-state">
          <svg width="46" height="46" viewBox="0 0 48 48" fill="none" style="margin:0 auto 10px;display:block;opacity:0.75" aria-hidden="true">
            <circle cx="24" cy="24" r="20" fill="var(--sage-soft)"/>
            <path d="M24 14c-4 5-5.5 9.5-5.5 13.5a5.5 5.5 0 0 0 11 0C29.5 23.5 28 19 24 14z" fill="var(--sage)" opacity="0.55"/>
            <path d="M30 16a6 6 0 1 0 2.5 8.5 4.6 4.6 0 1 1-2.5-8.5z" fill="var(--peach)" opacity="0.8"/>
          </svg>
          <p style="margin:0 0 12px;">No ${historyTab === 'journal' ? 'reflections' : 'check-ins'} here yet.</p>
          <button type="button" class="btn btn-soft" data-nav="${historyTab === 'journal' ? 'journal' : 'mood'}">
            ${historyTab === 'journal' ? 'Write Entry' : 'Log Mood'}
          </button>
        </div>
      `;
      return;
    }

    listEl.innerHTML = filtered.map((item) => {
      const meta = MOOD_META[item.mood] || MOOD_META.Calm;
      if (historyTab === 'journal') {
        return `
          <article class="card entry-card">
            <div class="entry-top">
              <div class="entry-meta">
                <span class="chip ${meta.chipClass}">${escapeHtml(item.mood)}</span>
                <span>${formatDisplayDate(item.dateKey)} · ${formatTime(item.createdAt)}</span>
              </div>
              <div class="entry-actions">
                <button type="button" class="entry-icon-btn edit-journal-btn" data-id="${escapeHtml(item.id)}" aria-label="Edit entry">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
                </button>
                <button type="button" class="entry-icon-btn delete delete-entry-btn" data-type="journal" data-id="${escapeHtml(item.id)}" aria-label="Delete entry">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/></svg>
                </button>
              </div>
            </div>
            <h3 class="entry-title">${escapeHtml(item.title)}</h3>
            <p class="entry-body">${escapeHtml(item.body)}</p>
          </article>
        `;
      }

      const tagsHtml = Array.isArray(item.tags) && item.tags.length
        ? `<div class="entry-tags">${item.tags.map((t) => `<span class="entry-tag">${escapeHtml(t)}</span>`).join('')}</div>`
        : '';

      return `
        <article class="card entry-card">
          <div class="entry-top">
            <div class="entry-meta">
              <span class="chip ${meta.chipClass}">${escapeHtml(item.mood)}</span>
              <span>Intensity ${item.intensity}/10 · ${formatDisplayDate(item.dateKey)}</span>
            </div>
            <div class="entry-actions">
              <button type="button" class="entry-icon-btn delete delete-entry-btn" data-type="mood" data-id="${escapeHtml(item.id)}" aria-label="Delete mood log">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/></svg>
              </button>
            </div>
          </div>
          ${item.note ? `<p class="entry-body">${escapeHtml(item.note)}</p>` : `<p class="entry-body">Logged at ${formatTime(item.createdAt)}</p>`}
          ${tagsHtml}
        </article>
      `;
    }).join('');

    listEl.querySelectorAll('.edit-journal-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const entry = state.journals.find((j) => j.id === btn.dataset.id);
        if (!entry) return;
        journalEditId.value = entry.id;
        journalTitleInput.value = entry.title;
        journalBodyInput.value = entry.body;
        journalMood = entry.mood;
        document.querySelectorAll('#journalMoodChips .mini-mood-chip').forEach((c) => {
          c.classList.toggle('is-selected', c.dataset.mood === entry.mood);
        });
        document.getElementById('journalScreenTitle').textContent = 'Edit Entry';
        document.getElementById('saveJournalBtn').textContent = 'Update Entry';
        updateWordCount();
        navigateTo('journal');
      });
    });

    listEl.querySelectorAll('.delete-entry-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const type = btn.dataset.type;
        const id = btn.dataset.id;
        const arr = type === 'journal' ? state.journals : state.moods;
        const index = arr.findIndex((x) => x.id === id);
        if (index === -1) return;

        const [removed] = arr.splice(index, 1);
        saveState();
        renderHistory();
        if (currentScreen === 'home') renderHome();

        showToast('Entry deleted — Undo', {
          duration: 5000,
          onUndo: () => {
            const targetArr = type === 'journal' ? state.journals : state.moods;
            targetArr.splice(Math.min(index, targetArr.length), 0, removed);
            saveState();
            renderHistory();
            if (currentScreen === 'home') renderHome();
            showToast('Entry restored');
          }
        });
      });
    });
  }

  document.getElementById('calPrevBtn').addEventListener('click', () => {
    calMonth -= 1;
    if (calMonth < 0) {
      calMonth = 11;
      calYear -= 1;
    }
    renderCalendar();
  });

  document.getElementById('calNextBtn').addEventListener('click', () => {
    calMonth += 1;
    if (calMonth > 11) {
      calMonth = 0;
      calYear += 1;
    }
    renderCalendar();
  });

  document.getElementById('clearDayFilterBtn').addEventListener('click', () => {
    historyDateFilter = null;
    renderHistory();
  });

  document.querySelectorAll('[data-history-tab]').forEach((tab) => {
    tab.addEventListener('click', () => {
      historyTab = tab.dataset.historyTab;
      renderHistory();
    });
  });

  document.querySelectorAll('#historyFilterChips .filter-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      historyMoodFilter = chip.dataset.filter;
      renderHistory();
    });
  });

  /* ---------------------------------------------------------
     SCREEN 6: MOOD ANALYTICS
  --------------------------------------------------------- */
  function renderAnalytics() {
    const total = state.moods.length;
    document.getElementById('analyticsTotalCount').textContent = `${total} ${total === 1 ? 'check-in' : 'check-ins'}`;
    document.getElementById('statJournalCount').textContent = String(state.journals.length);

    const counts = {};
    MOOD_ORDER.forEach((m) => { counts[m] = 0; });
    let sumIntensity = 0;

    state.moods.forEach((m) => {
      counts[m.mood] = (counts[m.mood] || 0) + 1;
      sumIntensity += Number(m.intensity) || 0;
    });

    if (total === 0) {
      document.getElementById('insightHeadline').textContent = 'Log a mood or load sample data in Settings to see gentle insights.';
      document.getElementById('statMostFrequent').textContent = '—';
      document.getElementById('statAvgIntensity').textContent = '—';
    } else {
      const topMood = MOOD_ORDER.reduce((best, mood) => (counts[mood] > counts[best] ? mood : best), MOOD_ORDER[0]);
      const avg = (sumIntensity / total).toFixed(1);
      document.getElementById('statMostFrequent').textContent = topMood;
      document.getElementById('statAvgIntensity').textContent = `${avg}/10`;
      document.getElementById('insightHeadline').textContent =
        `Your most frequent mood is ${topMood}, with an average intensity of ${avg} out of 10.`;
    }

    const distEl = document.getElementById('moodDistributionChart');
    distEl.innerHTML = MOOD_ORDER.map((mood) => {
      const pct = total ? Math.round((counts[mood] / total) * 100) : 0;
      return `
        <div class="dist-row">
          <span class="dist-label">${mood}</span>
          <div class="dist-track">
            <div class="dist-fill" style="width:${pct}%; background:${MOOD_META[mood].color}"></div>
          </div>
          <span class="dist-pct">${pct}%</span>
        </div>
      `;
    }).join('');

    const barEl = document.getElementById('recentIntensityChart');
    const recent = state.moods.slice(0, 7).reverse();
    if (recent.length === 0) {
      barEl.innerHTML = `<div style="grid-column:1 / -1; text-align:center; color:var(--text-muted); font-size:0.82rem; align-self:center;">No recent check-ins yet.</div>`;
    } else {
      const padded = [...recent];
      barEl.innerHTML = padded.map((entry) => {
        const hPct = Math.max(10, Math.round((Number(entry.intensity) / 10) * 100));
        const dayLabel = formatDisplayDate(entry.dateKey).replace(/\s/g, '');
        return `
          <div class="bar-col" title="${entry.mood} — ${entry.intensity}/10">
            <div class="bar-pillar-wrap">
              <div class="bar-pillar" style="height:${hPct}%; background:${MOOD_META[entry.mood].color}"></div>
            </div>
            <span class="bar-day">${dayLabel}</span>
          </div>
        `;
      }).join('');
    }
  }

  /* ---------------------------------------------------------
     SCREEN 7: GUIDED BREATHING + WEB AUDIO RAIN
  --------------------------------------------------------- */
  let breathRhythmKey = 'box';
  let breathRunning = false;
  let breathInterval = null;
  let breathPhaseIdx = 0;
  let breathSecLeft = 0;
  let breathTotalSeconds = 0;

  const breathStage = document.querySelector('.breath-stage');
  const breathCircle = document.getElementById('breathCircle');
  const breathGlowOuter = document.getElementById('breathGlowOuter');
  const breathPhaseLabel = document.getElementById('breathPhaseLabel');
  const breathCountdown = document.getElementById('breathCountdown');
  const breathCaption = document.getElementById('breathCaption');
  const breathStartPauseBtn = document.getElementById('breathStartPauseBtn');
  const breathSessionTimer = document.getElementById('breathSessionTimer');

  function formatTimer(sec) {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  }

  function applyBreathPhase(phase) {
    breathPhaseLabel.textContent = phase.name;
    breathCountdown.textContent = String(phase.seconds);
    breathCaption.textContent = phase.caption;
    const dur = `${phase.seconds}s`;
    breathCircle.style.transitionDuration = dur;
    breathGlowOuter.style.transitionDuration = dur;
    breathStage.classList.toggle('is-expanded', phase.expand);
  }

  function tickBreath() {
    breathTotalSeconds += 1;
    breathSessionTimer.textContent = formatTimer(breathTotalSeconds);
    breathSecLeft -= 1;

    if (breathSecLeft <= 0) {
      const phases = BREATH_RHYTHMS[breathRhythmKey].phases;
      breathPhaseIdx = (breathPhaseIdx + 1) % phases.length;
      const nextPhase = phases[breathPhaseIdx];
      breathSecLeft = nextPhase.seconds;
      applyBreathPhase(nextPhase);
    } else {
      breathCountdown.textContent = String(breathSecLeft);
    }
  }

  function startBreath() {
    if (breathRunning) return;
    breathRunning = true;
    breathStartPauseBtn.textContent = 'Pause';
    const phases = BREATH_RHYTHMS[breathRhythmKey].phases;
    if (breathSecLeft <= 0) {
      const p = phases[breathPhaseIdx];
      breathSecLeft = p.seconds;
      applyBreathPhase(p);
    }
    breathInterval = setInterval(tickBreath, 1000);
  }

  function pauseBreath() {
    breathRunning = false;
    clearInterval(breathInterval);
    breathInterval = null;
    breathStartPauseBtn.textContent = 'Resume';
  }

  function resetBreath() {
    breathRunning = false;
    clearInterval(breathInterval);
    breathInterval = null;
    breathPhaseIdx = 0;
    breathSecLeft = 0;
    breathTotalSeconds = 0;
    breathStartPauseBtn.textContent = 'Start';
    breathSessionTimer.textContent = '00:00';
    breathPhaseLabel.textContent = 'Ready';
    breathCountdown.textContent = '—';
    breathCaption.textContent = 'Find a comfortable posture and relax your shoulders.';
    breathCircle.style.transitionDuration = '0.8s';
    breathGlowOuter.style.transitionDuration = '0.8s';
    breathStage.classList.remove('is-expanded');
  }

  breathStartPauseBtn.addEventListener('click', () => {
    if (breathRunning) pauseBreath();
    else startBreath();
  });

  document.getElementById('breathResetBtn').addEventListener('click', resetBreath);

  document.querySelectorAll('.rhythm-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      breathRhythmKey = chip.dataset.rhythm;
      document.querySelectorAll('.rhythm-chip').forEach((c) => {
        const active = c === chip;
        c.classList.toggle('is-active', active);
        c.setAttribute('aria-checked', String(active));
      });
      resetBreath();
    });
  });

  // Web Audio API Ambient Rain (Filtered Brown Noise)
  let audioCtx = null;
  let rainSource = null;
  let rainGain = null;
  let rainOn = false;
  const ambientRainToggle = document.getElementById('ambientRainToggle');

  function startRainAudio() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) {
      showToast('Audio is not supported in this browser');
      return false;
    }

    if (!audioCtx) {
      audioCtx = new AudioContextClass();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }

    // Create 3 seconds of smooth brown noise buffer
    const bufferSize = audioCtx.sampleRate * 3;
    const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0.0;
    for (let i = 0; i < bufferSize; i += 1) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = data[i];
      data[i] *= 2.8;
    }

    rainSource = audioCtx.createBufferSource();
    rainSource.buffer = buffer;
    rainSource.loop = true;

    const lowpass = audioCtx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 520;

    const highpass = audioCtx.createBiquadFilter();
    highpass.type = 'highpass';
    highpass.frequency.value = 90;

    rainGain = audioCtx.createGain();
    rainGain.gain.setValueAtTime(0.001, audioCtx.currentTime);
    rainGain.gain.exponentialRampToValueAtTime(0.22, audioCtx.currentTime + 0.8);

    rainSource.connect(lowpass);
    lowpass.connect(highpass);
    highpass.connect(rainGain);
    rainGain.connect(audioCtx.destination);
    rainSource.start();
    return true;
  }

  function stopRainAudio() {
    if (!audioCtx || !rainGain || !rainSource) return;
    const now = audioCtx.currentTime;
    const sourceToStop = rainSource;
    const gainNode = rainGain;
    rainSource = null;
    rainGain = null;
    gainNode.gain.setValueAtTime(Math.max(0.001, gainNode.gain.value), now);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    setTimeout(() => {
      try {
        sourceToStop.stop();
        sourceToStop.disconnect();
      } catch (_err) {
        // Already stopped
      }
    }, 380);
  }

  ambientRainToggle.addEventListener('click', () => {
    if (!rainOn) {
      if (startRainAudio()) {
        rainOn = true;
        ambientRainToggle.classList.add('is-on');
        ambientRainToggle.setAttribute('aria-pressed', 'true');
        ambientRainToggle.textContent = 'Ambient Rain: On';
      }
    } else {
      rainOn = false;
      stopRainAudio();
      ambientRainToggle.classList.remove('is-on');
      ambientRainToggle.setAttribute('aria-pressed', 'false');
      ambientRainToggle.textContent = 'Ambient Rain: Off';
    }
  });

  /* ---------------------------------------------------------
     SCREEN 8: SELF-CARE CHECKLIST & REMINDERS
  --------------------------------------------------------- */
  function renderSelfCare() {
    const today = dateKey();
    const doneIds = state.habitCompletions[today] || [];
    const total = state.habits.length;
    const doneCount = state.habits.filter((h) => doneIds.includes(h.id)).length;
    const pct = total ? Math.round((doneCount / total) * 100) : 0;

    document.getElementById('selfCarePercentLabel').textContent = `${pct}%`;
    document.getElementById('selfCareProgressFill').style.width = `${pct}%`;
    document.getElementById('selfCareProgressBar').setAttribute('aria-valuenow', String(pct));
    document.getElementById('selfCareSummaryText').textContent =
      pct === 100 ? 'Beautifully cared for today.' : `${doneCount} of ${total} gentle habits completed.`;

    const listEl = document.getElementById('habitsList');
    listEl.innerHTML = state.habits.map((h) => {
      const done = doneIds.includes(h.id);
      return `
        <li class="habit-item${done ? ' is-done' : ''}">
          <button type="button" class="habit-check-btn" data-habit-id="${escapeHtml(h.id)}" aria-pressed="${done}">
            <span class="check-circle" aria-hidden="true">
              ${done ? '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M20 6 9 17l-5-5"/></svg>' : ''}
            </span>
            <span class="habit-label">${escapeHtml(h.label)}</span>
          </button>
          ${h.custom ? `<button type="button" class="entry-icon-btn delete remove-habit-btn" data-habit-id="${escapeHtml(h.id)}" aria-label="Remove custom habit">&times;</button>` : ''}
        </li>
      `;
    }).join('');

    listEl.querySelectorAll('.habit-check-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.habitId;
        const current = new Set(state.habitCompletions[today] || []);
        if (current.has(id)) current.delete(id);
        else current.add(id);
        state.habitCompletions[today] = Array.from(current);
        saveState();
        renderSelfCare();
      });
    });

    listEl.querySelectorAll('.remove-habit-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.habitId;
        state.habits = state.habits.filter((h) => h.id !== id);
        if (state.habitCompletions[today]) {
          state.habitCompletions[today] = state.habitCompletions[today].filter((x) => x !== id);
        }
        saveState();
        renderSelfCare();
      });
    });

    // Sync gentle reminder toggles
    document.getElementById('reminderMorning').checked = Boolean(state.reminders.morning);
    document.getElementById('reminderMidday').checked = Boolean(state.reminders.midday);
    document.getElementById('reminderEvening').checked = Boolean(state.reminders.evening);
  }

  document.getElementById('addHabitForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = document.getElementById('newHabitInput');
    const label = input.value.trim();
    if (!label) return;
    state.habits.push({ id: uid('h'), label, custom: true });
    input.value = '';
    saveState();
    renderSelfCare();
    showToast('Custom habit added');
  });

  ['Morning', 'Midday', 'Evening'].forEach((period) => {
    const el = document.getElementById(`reminder${period}`);
    el.addEventListener('change', () => {
      state.reminders[period.toLowerCase()] = el.checked;
      saveState();
      showToast(`${period} reminder ${el.checked ? 'on' : 'off'}`);
    });
  });

  /* ---------------------------------------------------------
     SCREEN 9: SUPPORT & HELPLINES
  --------------------------------------------------------- */
  document.querySelectorAll('.copy-num-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const value = btn.dataset.copy;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(value).then(() => {
          showToast(`Copied ${value}`);
        }).catch(() => {
          showToast(`Number: ${value}`);
        });
      } else {
        showToast(`Number: ${value}`);
      }
    });
  });

  document.querySelectorAll('.grounding-item').forEach((btn) => {
    btn.addEventListener('click', () => {
      btn.classList.toggle('is-done');
    });
  });

  /* ---------------------------------------------------------
     SCREEN 10: SETTINGS & THEME
  --------------------------------------------------------- */
  document.getElementById('darkModeToggle').addEventListener('change', (e) => {
    state.theme = e.target.checked ? 'dark' : 'light';
    saveState();
    applyPreferences();
  });

  document.querySelectorAll('.font-size-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.fontSize = btn.dataset.size;
      saveState();
      applyPreferences();
      showToast(`Text size: ${btn.textContent}`);
    });
  });

  document.getElementById('updateNameForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = document.getElementById('settingsNameInput');
    const name = input.value.trim();
    state.userName = name || 'Friend';
    const currentUser = getCurrentUser();
    if (currentUser) {
      saveCurrentUser({ name: state.userName, email: currentUser.email });
    }
    saveState();
    applyPreferences();
    showToast('Name updated');
  });

  document.getElementById('logoutBtn').addEventListener('click', () => {
    clearActiveUserSession();
    clearSignupForm();
    clearLoginForm();
    navigateTo('welcome');
    showToast('Logged out');
  });

  document.getElementById('switchAccountBtn').addEventListener('click', () => {
    clearActiveUserSession();
    clearSignupForm();
    clearLoginForm();
    navigateTo('welcome');
  });

  document.getElementById('loadSampleDataBtn').addEventListener('click', () => {
    const now = new Date();
    const daysAgo = (n) => {
      const d = new Date(now);
      d.setDate(d.getDate() - n);
      return d;
    };

    const sampleMoods = [
      { mood: 'Calm', intensity: 7, tags: ['Rested', 'Quiet'], note: 'Slow morning coffee with no rush.', d: 0 },
      { mood: 'Radiant', intensity: 8, tags: ['Grateful', 'Connected'], note: 'Laughed with a friend on a walk.', d: 1 },
      { mood: 'Okay', intensity: 5, tags: ['Tired'], note: 'Steady day, kept my expectations soft.', d: 2 },
      { mood: 'Stressed', intensity: 6, tags: ['Overwhelmed'], note: 'Busy inbox, helped to do Box breathing.', d: 3 },
      { mood: 'Calm', intensity: 8, tags: ['Hopeful', 'Focused'], note: 'Finished reading a chapter before bed.', d: 4 },
      { mood: 'Low', intensity: 4, tags: ['Tired', 'Quiet'], note: 'Rainy afternoon, took an early rest.', d: 5 },
      { mood: 'Radiant', intensity: 9, tags: ['Proud', 'Grateful'], note: 'Small win completed with ease.', d: 6 }
    ].map((item, i) => {
      const d = daysAgo(item.d);
      return {
        id: `sample-m-${i}-${Date.now()}`,
        mood: item.mood,
        intensity: item.intensity,
        tags: item.tags,
        note: item.note,
        dateKey: dateKey(d),
        createdAt: d.toISOString()
      };
    });

    const sampleJournals = [
      {
        title: 'Soft morning light',
        body: 'I gave myself five quiet minutes before opening any notifications. My chest felt noticeably lighter.',
        mood: 'Calm',
        d: 0
      },
      {
        title: 'Walk beneath the trees',
        body: 'Noticing the cool air and distant birds reminded me that not everything needs to be urgent.',
        mood: 'Radiant',
        d: 1
      },
      {
        title: 'Resetting after a full day',
        body: 'Work felt scattered today, so I wrote down just one priority for tomorrow and closed my laptop.',
        mood: 'Stressed',
        d: 3
      }
    ].map((item, i) => {
      const d = daysAgo(item.d);
      return {
        id: `sample-j-${i}-${Date.now()}`,
        title: item.title,
        body: item.body,
        mood: item.mood,
        dateKey: dateKey(d),
        createdAt: d.toISOString()
      };
    });

    state.moods = sampleMoods;
    state.journals = sampleJournals;
    const today = dateKey();
    state.habitCompletions[today] = ['h-water', 'h-stretch', 'h-outside'];
    saveState();
    showToast('Sample data loaded');
  });

  // Clear All Data Modal
  const confirmModalBackdrop = document.getElementById('confirmModalBackdrop');
  document.getElementById('clearAllDataBtn').addEventListener('click', () => {
    confirmModalBackdrop.hidden = false;
  });
  document.getElementById('confirmCancelBtn').addEventListener('click', () => {
    confirmModalBackdrop.hidden = true;
  });
  document.getElementById('confirmCloseXBtn').addEventListener('click', () => {
    confirmModalBackdrop.hidden = true;
  });
  document.getElementById('confirmOkBtn').addEventListener('click', () => {
    confirmModalBackdrop.hidden = true;
    const userKey = getUserKey(STORAGE_KEY);
    if (userKey) {
      localStorage.removeItem(userKey);
    }
    clearActiveUserSession();
    clearSignupForm();
    clearLoginForm();
    navigateTo('welcome');
    showToast('Your account data was cleared');
  });

  // Close overlays with Escape key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!confirmModalBackdrop.hidden) confirmModalBackdrop.hidden = true;
      else if (!moreSheet.hidden) closeMoreSheet();
    }
  });

  /* ---------------------------------------------------------
     Initial Boot (Always open on Splash screen first, isolated state)
  --------------------------------------------------------- */
  state = createDefaultState();
  applyPreferences();
  navigateTo('welcome');
})();
