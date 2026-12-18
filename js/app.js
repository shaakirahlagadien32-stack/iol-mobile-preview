/**
 * IOL mobile — app shell: mode, theme, router, scheduler.
 *
 *   WEEKDAY  Monday 06:00 -> Friday 18:00 (SAST)   standard IOL mobile site
 *   WEEKEND  Friday 18:00 -> Monday 06:00 (SAST)   black IOL Weekend
 *
 * The scheduler re-checks every second (and on tab focus), so the switch
 * happens live, without a reload, whether the reader is already on the page
 * at the boundary or arrives later.
 */
import { clock, startScheduler, modeAt, sastParts, formatShort } from './schedule.js';
import { editionKeyAt } from './edition.js';
import { initHeader, setHeaderMode, setActiveNav, closeDrawer, socialsHTML, showFullHeader } from './header.js';
import { weekendHome, weekendSection, weekdayHome, weekdaySection, weekdaySectionInWeekend, notFound } from './views.js';
import { hydrateImages, bindRails, bindSwitcher } from './components.js';
import { initReader, openArticle, switchArticle, closeArticle, isReaderOpen } from './article.js';
import { initPlayer } from './video.js';

const html = document.documentElement;
const main = document.getElementById('main');
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ------------------------- development host ------------------------ */
/** Dev tools load only on local/LAN development hosts — never on iol.co.za. */
function isDevHost() {
  const h = location.hostname;
  return h === 'localhost' || h === '127.0.0.1' || h === '::1' || h === '[::1]'
    || /\.(localhost|local|test)$/.test(h)
    || /^\d{1,3}(\.\d{1,3}){3}$/.test(h) // bare IP: phone on the local network
    || previewOptIn();
}
/** Hosted preview (e.g. GitHub Pages): the time panel is opt-in with ?dev=1
 *  for this browser tab (?dev=0 turns it off again). Never on iol.co.za. */
function previewOptIn() {
  if (/(^|\.)iol\.co\.za$/.test(location.hostname)) return false;
  const q = new URLSearchParams(location.search).get('dev');
  try {
    if (q === '1') sessionStorage.setItem('iolm.dev', '1');
    if (q === '0') sessionStorage.removeItem('iolm.dev');
    return sessionStorage.getItem('iolm.dev') === '1';
  } catch { return q === '1'; }
}
const DEV = isDevHost();
let devtools = null;
if (DEV) {
  devtools = await import('./devtools.js');
  devtools.restoreClock(clock);
}

/* ------------------------------- theme ----------------------------- */
const THEME_KEY = 'iolm.theme';
const store = {
  get() { try { return JSON.parse(localStorage.getItem(THEME_KEY)); } catch { return null; } },
  set(v) { try { localStorage.setItem(THEME_KEY, JSON.stringify(v)); } catch { /* private mode */ } },
};
/** The Friday (YYYY-MM-DD, SAST) that started the weekend containing `date`. */
function weekendKey(date) {
  const p = sastParts(date);
  const back = { 5: 0, 6: 1, 0: 2, 1: 3 }[p.dow] ?? 0;
  return new Date(Date.UTC(p.year, p.month - 1, p.day - back)).toISOString().slice(0, 10);
}
/** Manual choice is kept for the rest of that weekend; each new weekend starts dark. */
function storedTheme() {
  const s = store.get();
  return s && s.weekend === weekendKey(clock.now()) && (s.theme === 'light' || s.theme === 'dark') ? s.theme : 'dark';
}
function recolour() {
  if (reduced()) return;
  html.classList.add('is-recolouring');
  clearTimeout(recolour.t);
  recolour.t = setTimeout(() => html.classList.remove('is-recolouring'), 650);
}
function setTheme(theme, { persist = false, animate = true } = {}) {
  if (animate) recolour();
  html.dataset.theme = theme;
  const btn = document.getElementById('themeBtn');
  const light = theme === 'light';
  btn.setAttribute('aria-pressed', String(light));
  btn.setAttribute('aria-label', light ? 'Switch to dark mode' : 'Switch to light mode');
  btn.querySelector('.theme-btn__knob').innerHTML = light
    ? '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.2" fill="currentColor"/><g stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/></g></svg>'
    : '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M20.3 14.6A8.5 8.5 0 0 1 9.4 3.7a.6.6 0 0 0-.8-.7 9.5 9.5 0 1 0 12.4 12.4.6.6 0 0 0-.7-.8z"/></svg>';
  if (persist) store.set({ theme, weekend: weekendKey(clock.now()) });
  updateThemeColor();
}
function updateThemeColor() {
  if (html.classList.contains('intro-pending') || html.classList.contains('intro-active')) {
    document.getElementById('themeColor').setAttribute('content', '#000000');
    return;
  }
  const c = html.dataset.mode === 'weekend' && html.dataset.theme === 'dark' ? '#080808' : '#FFFFFF';
  document.getElementById('themeColor').setAttribute('content', c);
}

/* -------------------------------- mode ----------------------------- */
let mode = null;
let edition = null;

function applyMode(next, { animate = true, live = false } = {}) {
  if (next === mode) return;
  const first = mode === null;
  mode = next;
  if (!first && animate) recolour();
  html.dataset.mode = next;
  if (next === 'weekend') {
    // A live Friday 18:00 activation always opens in dark mode.
    if (live) { store.set({ theme: 'dark', weekend: weekendKey(clock.now()) }); setTheme('dark', { animate: false }); }
    else setTheme(storedTheme(), { animate: false });
  } else updateThemeColor();
  edition = editionKeyAt(clock.now());
  updateDate();
  setHeaderMode(next, { animate: animate && !first });
  if (first) return;
  closeDrawer({ restoreFocus: false });
  const h = currentPageRoute();
  if (next === 'weekday' && h.startsWith('#/w/')) { history.replaceState(history.state, '', '#/'); baseRoute = '#/'; }
  if (!isReaderOpen()) window.scrollTo({ top: 0, behavior: reduced() ? 'auto' : 'smooth' });
  renderPage(baseRoute, { transition: true, delay: animate ? 260 : 0 });
}

function updateDate() {
  document.getElementById('hdrDate').textContent = formatShort(clock.now()).replace(',', '');
}

/* ------------------------------- router ---------------------------- */
let baseRoute = '#/';          // the page beneath the article layer
let pendingSource = null;      // card the reader tapped, for the image transition
let inAppNavs = 0;
let renderToken = 0;

const currentPageRoute = () => {
  const h = location.hash || '#/';
  return h.startsWith('#/a/') ? baseRoute : h;
};

function viewFor(h) {
  const weekend = mode === 'weekend';
  if (h === '#/' || h === '' || h === '#') return weekend ? weekendHome(edition) : weekdayHome();
  let m = h.match(/^#\/w\/([\w-]+)$/);
  if (m) return weekend ? weekendSection(m[1]) : null;
  m = h.match(/^#\/section\/([\w-]+)(?:\/([\w/-]+))?$/);
  if (m) return weekend ? weekdaySectionInWeekend(m[1], m[2]) : weekdaySection(m[1], m[2]);
  return null;
}

function renderPage(h, { transition = false, delay = 0 } = {}) {
  const token = ++renderToken;
  let markup = viewFor(h);
  if (markup === null && mode === 'weekday' && h.startsWith('#/w/')) {
    history.replaceState(history.state, '', '#/');
    baseRoute = '#/';
    markup = weekdayHome();
  }
  const paint = () => {
    if (token !== renderToken) return;
    main.innerHTML = markup ?? notFound();
    hydrateImages(main);
    bindRails(main);
    bindSwitcher(main);
    setActiveNav(h);
    main.classList.remove('is-leaving');
    if (transition && !reduced()) {
      main.classList.remove('is-entering');
      void main.offsetWidth;
      main.classList.add('is-entering');
    }
  };
  if (transition && !reduced()) {
    main.classList.add('is-leaving');
    setTimeout(paint, Math.max(220, delay));
  } else paint();
}

async function onRoute() {
  const h = location.hash || '#/';
  if (h === '#app') return;
  inAppNavs++;
  const art = h.match(/^#\/a\/([\w-]+)$/);
  if (art) {
    const source = pendingSource;
    pendingSource = null;
    if (isReaderOpen()) switchArticle(art[1], { source });
    else openArticle(art[1], { source });
    return;
  }
  if (isReaderOpen()) {
    await closeArticle();
    if (h === baseRoute) return; // back to the page underneath: untouched
  }
  closeDrawer({ restoreFocus: false });
  baseRoute = h;
  showFullHeader();
  window.scrollTo({ top: 0 });
  renderPage(h, { transition: true });
}

/** Back from an article: real history when possible, otherwise the page beneath. */
function readerBack() {
  if (inAppNavs > 0 && history.length > 1) history.back();
  else location.hash = baseRoute;
}

document.addEventListener('click', (e) => {
  const card = e.target.closest('[data-story]');
  if (card) pendingSource = card;
});

/* -------------------------------- boot ----------------------------- */
initHeader({
  onThemeToggle: () => setTheme(html.dataset.theme === 'light' ? 'dark' : 'light', { persist: true }),
});
initReader({ onBack: readerBack });
initPlayer();

for (const id of ['footSocials']) {
  const el = document.getElementById(id);
  el.classList.add('socials');
  el.innerHTML = socialsHTML();
}

if (DEV) devtools.applyUrlPreset?.(clock);
// Review preview (GitHub Pages, or ?preview): a Weekday / Weekend switch. Never on iol.co.za.
const PREVIEW = (/\.github\.io$/.test(location.hostname) || new URLSearchParams(location.search).has('preview'));
const preview = PREVIEW ? await import('./preview.js').catch(() => null) : null;
preview?.restorePreview(clock);
applyMode(modeAt(clock.now()), { animate: false });

// Initial page: an article deep link renders the homepage beneath it.
const startHash = location.hash || '#/';
if (startHash.startsWith('#/a/')) {
  baseRoute = '#/';
  renderPage('#/');
  openArticle(startHash.slice(4));
} else {
  baseRoute = startHash;
  renderPage(startHash);
}
window.addEventListener('hashchange', onRoute);
requestAnimationFrame(() => document.body.classList.remove('is-booting'));

/* ------------------------- brand opening --------------------------- */
// Plays on app launch in BOTH weekday and weekend modes (decided before first
// paint in index.html). The homepage above is already rendered underneath,
// so the intro never delays it; the logo lands on the header logo.
let intro = null;
async function startIntro({ demo = false } = {}) {
  try { sessionStorage.setItem('iolm.intro', '1'); } catch { /* private mode */ }
  try {
    // Loaded on demand: a problem in the intro can never stop the app booting.
    const { playIntro } = await import('./intro.js');
    intro = playIntro({
      manifest: demo && DEV ? 'intro/montage.demo.json' : 'intro/montage.json',
      target: () => document.querySelector('.hdr__brand .iol-logo'),
      onDone: () => updateThemeColor(),
    });
  } catch (err) {
    console.error('[intro]', err);
    html.classList.remove('intro-pending', 'intro-active');
    window.__iolIntroDone = true;
    updateThemeColor();
  }
  return intro;
}
window.addEventListener('iol-intro-end', () => updateThemeColor()); // failsafe path
if (window.__iolIntroPlan?.play) startIntro({ demo: window.__iolIntroPlan.demo });

const scheduler = startScheduler(
  (m) => applyMode(m, { animate: true, live: true }),
  (now) => {
    updateDate();
    const ed = editionKeyAt(now);
    if (mode === 'weekend' && ed !== edition) {
      edition = ed;
      if (baseRoute === '#/') renderPage('#/', { transition: true });
    }
  },
);

preview?.mountPreviewSwitch({
  clock, modeAt,
  onChange: (m) => { scheduler.mode = m; applyMode(m, { animate: true }); },
});

if (DEV) {
  devtools.mountDevtools({
    clock, scheduler,
    getMode: () => mode,
    replayIntro: (demo) => { window.scrollTo({ top: 0 }); startIntro({ demo }); },
    replay: () => {
      const m = mode;
      applyMode(m === 'weekend' ? 'weekday' : 'weekend', { animate: false });
      setTimeout(() => applyMode(m, { animate: true, live: m === 'weekend' }), 500);
    },
  });
}

// Expose minimal state for automated testing in development only.
if (DEV) window.__iol = { get mode() { return mode; }, get edition() { return edition; }, get intro() { return intro; }, startIntro, clock, scheduler };
