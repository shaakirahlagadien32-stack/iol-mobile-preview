/**
 * Mobile header: weekday <-> weekend navigation transformation.
 *
 * Both tab strips are absolutely overlaid in one 46px nav row, so switching
 * never changes the header's height (no layout jump). The choreography uses
 * the Web Animations API with measured positions (FLIP-style):
 *
 *   to weekend  The weekday topic tabs slide LEFT one after another, compress,
 *               and disappear into the burger, whose three lines draw in as the
 *               tabs arrive. A crimson light follows them along the strip.
 *               The weekend tabs then glide in from the right.
 *   to weekday  The exact reverse: weekend tabs step out, the burger releases
 *               the weekday tabs back to their original places, then retracts.
 *
 * Every weekday topic stays reachable through the burger drawer.
 */
import { WEEKDAY_NAV, WEEKEND_NAV } from './data.js';
import { ICON } from './icons.js';

const $ = (s, r = document) => r.querySelector(s);
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let els;
let current = null;
let running = [];
let seq = 0;

export const SOCIALS = [
  ['facebook', 'Facebook', 'https://www.facebook.com/IOLnews'],
  ['x', 'X', 'https://x.com/IOL'],
  ['instagram', 'Instagram', 'https://www.instagram.com/iolnews'],
  ['tiktok', 'TikTok', 'https://www.tiktok.com/@iolnews'],
  ['youtube', 'YouTube', 'https://www.youtube.com/channel/UCeQFd7S6urAw6mm0kS4xuhg'],
];
export const socialsHTML = () => SOCIALS.map(([k, label, url]) =>
  `<a class="social" href="${url}" target="_blank" rel="noopener" aria-label="IOL on ${label}">${ICON[k]}</a>`).join('');
export const storeHTML = () => `
  <a class="store-btn" href="https://apps.apple.com/za/search?term=IOL" target="_blank" rel="noopener">${ICON.apple}<span><small>Download on the</small>App Store</span></a>
  <a class="store-btn" href="https://play.google.com/store/search?q=IOL&amp;c=apps" target="_blank" rel="noopener">${ICON.play}<span><small>Get it on</small>Google Play</span></a>`;

/* ----------------------------- markup ----------------------------- */
const weekdayTabsHTML = () => WEEKDAY_NAV.map((s) =>
  `<li><a href="#/section/${s.slug}" data-nav="${s.slug}">${s.flag ? ICON.flagZA : ''}<span>${s.label}</span></a></li>`).join('');

const weekendTabsHTML = () => WEEKEND_NAV.map((t) =>
  `<li><a href="#/w/${t.slug}" data-wnav="${t.slug}">${t.label}</a></li>`).join('');

const drawerHTML = () => WEEKDAY_NAV.map((s, i) => `
  <li class="drawer__item" style="--i:${i}">
    <div class="drawer__row">
      <a class="drawer__link" href="#/section/${s.slug}">${s.flag ? ICON.flagZA : ''}${s.label}</a>
      ${s.children.length ? `<button class="drawer__expand" type="button" aria-expanded="false" aria-label="Show ${s.label} sub-sections">${ICON.chevDown}</button>` : ''}
    </div>
    ${s.children.length ? `<ul class="drawer__sub" hidden>${s.children.map(([l, c]) =>
      `<li><a href="#/section/${s.slug}/${c}">${l}</a></li>`).join('')}</ul>` : ''}
  </li>`).join('');

/* ----------------------------- setup ------------------------------ */
export function initHeader({ onThemeToggle }) {
  els = {
    hdr: $('#hdr'),
    nav: $('#hdrNav'),
    wdWrap: $('#wdWrap'), weWrap: $('#weWrap'),
    wd: $('#wdTabs'), we: $('#weTabs'),
    weBurger: $('#weBurger'), box: $('#weBurger .we-burger__box'),
    lines: [...document.querySelectorAll('#weBurger .we-burger__box i')],
    wdBurger: $('#wdBurger'),
    drawer: $('#drawer'), drawerList: $('#drawerList'),
    pop: $('#followPop'), followBtn: $('#followBtn'), appBtn: $('#appBtn'),
    themeBtn: $('#themeBtn'),
  };
  els.wd.innerHTML = weekdayTabsHTML();
  els.we.innerHTML = weekendTabsHTML();
  els.drawerList.innerHTML = drawerHTML();
  $('.drawer__close').innerHTML = ICON.close;
  $('#drawerSocials').innerHTML = `<div class="socials">${socialsHTML()}</div>`;
  els.followBtn.innerHTML = ICON.follow;
  els.appBtn.innerHTML = ICON.download;
  $('.theme-btn__knob', els.themeBtn).innerHTML = ICON.moon;

  els.sweep = document.createElement('span');
  els.sweep.className = 'hdr__sweep';
  els.sweep.setAttribute('aria-hidden', 'true');
  els.nav.append(els.sweep);

  // Burgers + drawer
  const toggleDrawer = () => (els.drawer.classList.contains('is-open') ? closeDrawer() : openDrawer());
  els.weBurger.addEventListener('click', toggleDrawer);
  els.wdBurger.addEventListener('click', toggleDrawer);
  els.drawer.addEventListener('click', (e) => {
    if (e.target.closest('[data-close-drawer]')) return closeDrawer();
    const exp = e.target.closest('.drawer__expand');
    if (exp) {
      const sub = exp.closest('.drawer__item').querySelector('.drawer__sub');
      const open = exp.getAttribute('aria-expanded') === 'true';
      exp.setAttribute('aria-expanded', String(!open));
      sub.hidden = open;
      return;
    }
    if (e.target.closest('a')) closeDrawer({ restoreFocus: false });
  });

  // Follow / app popover
  els.followBtn.addEventListener('click', () => togglePop('follow'));
  els.appBtn.addEventListener('click', (e) => { e.preventDefault(); togglePop('app'); });
  document.addEventListener('click', (e) => {
    if (!els.pop.hidden && !e.target.closest('#followPop, #followBtn, #appBtn')) closePop();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (els.drawer.classList.contains('is-open')) { e.stopPropagation(); closeDrawer(); }
    else if (!els.pop.hidden) closePop();
  }, true);

  els.themeBtn.addEventListener('click', onThemeToggle);

  // Compact on scroll: the masthead tucks away on scroll down, returns on scroll up.
  let lastY = window.scrollY;
  let ticking = false;
  window.addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const y = window.scrollY;
      const d = y - lastY;
      if (y < 120) els.hdr.classList.remove('is-compact');
      else if (d > 8) { els.hdr.classList.add('is-compact'); closePop(); }
      else if (d < -8) els.hdr.classList.remove('is-compact');
      if (Math.abs(d) > 8 || y < 120) lastY = y;
      ticking = false;
    });
  }, { passive: true });
}

export const showFullHeader = () => els.hdr.classList.remove('is-compact');

/* ----------------------------- drawer ----------------------------- */
let lastFocus = null;
export function openDrawer() {
  closePop();
  lastFocus = document.activeElement;
  els.drawer.classList.add('is-open');
  els.drawer.removeAttribute('inert');
  els.drawer.setAttribute('aria-hidden', 'false');
  $('#drawerEyebrow').textContent = current === 'weekend' ? 'Weekday topics' : 'IOL sections';
  [els.weBurger, els.wdBurger].forEach((b) => b.setAttribute('aria-expanded', 'true'));
  document.documentElement.classList.add('no-scroll');
  setTimeout(() => $('.drawer__close', els.drawer)?.focus({ preventScroll: true }), 80);
}
export function closeDrawer({ restoreFocus = true } = {}) {
  if (!els?.drawer.classList.contains('is-open')) return;
  els.drawer.classList.remove('is-open');
  els.drawer.setAttribute('inert', '');
  els.drawer.setAttribute('aria-hidden', 'true');
  [els.weBurger, els.wdBurger].forEach((b) => b.setAttribute('aria-expanded', 'false'));
  document.documentElement.classList.remove('no-scroll');
  if (restoreFocus) lastFocus?.focus?.({ preventScroll: true });
}

/* ----------------------------- popover ---------------------------- */
let popKind = null;
function togglePop(kind) {
  if (!els.pop.hidden && popKind === kind) return closePop();
  popKind = kind;
  els.pop.innerHTML = kind === 'follow'
    ? `<p>Follow IOL</p><div class="socials">${socialsHTML()}</div>`
    : `<p>Get the IOL app</p><div class="store-row">${storeHTML()}</div><p class="pop-note">Prototype links open a store search, because the live app listings were not supplied.</p>`;
  els.pop.hidden = false;
  els.followBtn.setAttribute('aria-expanded', String(kind === 'follow'));
  els.appBtn.setAttribute('aria-expanded', String(kind === 'app'));
}
export function closePop() {
  if (!els || els.pop.hidden) return;
  els.pop.hidden = true;
  els.followBtn.setAttribute('aria-expanded', 'false');
  els.appBtn.setAttribute('aria-expanded', 'false');
}

/** Highlight the active tab and keep it in view inside its strip. */
export function setActiveNav(route) {
  els.we.querySelectorAll('a').forEach((a) => {
    const on = route === `#/w/${a.dataset.wnav}` || route.startsWith(`#/w/${a.dataset.wnav}/`);
    a.classList.toggle('is-active', on);
    if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    if (on && current === 'weekend') scrollTabIntoView(els.weWrap, a);
  });
  els.wd.querySelectorAll('a').forEach((a) => {
    const on = route.startsWith(`#/section/${a.dataset.nav}`);
    a.classList.toggle('is-active', on);
    if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    if (on && current === 'weekday') scrollTabIntoView(els.wdWrap, a);
  });
}
function scrollTabIntoView(wrap, a) {
  const w = wrap.getBoundingClientRect();
  const r = a.getBoundingClientRect();
  if (r.left < w.left + 8 || r.right > w.right - 30) {
    wrap.scrollTo({ left: wrap.scrollLeft + (r.left - w.left) - 24, behavior: reduced() ? 'auto' : 'smooth' });
  }
}

/* --------------------------- static states ------------------------ */
function setVisible(el, on) {
  el.dataset.state = on ? 'visible' : 'hidden';
  el.toggleAttribute('inert', !on);
  el.setAttribute('aria-hidden', String(!on));
}
function applyStatic(mode) {
  const weekend = mode === 'weekend';
  setVisible(els.wdWrap, !weekend);
  setVisible(els.weWrap, weekend);
  setVisible(els.weBurger, weekend);
  setVisible(els.wdBurger, !weekend);
  els.nav.dataset.mode = mode;
}
function cancelRunning() {
  seq++;
  running.forEach((a) => a.cancel());
  running = [];
}
const anim = (el, frames, opts) => {
  const a = el.animate(frames, { fill: 'both', ...opts });
  running.push(a);
  return a;
};

/* --------------------------- choreography ------------------------- */
const STAGGER = 74;
const TRAVEL = 760;
const LEAD = 200;               // header has begun recolouring before tabs move
const EASE_IN_OUT = 'cubic-bezier(.66,0,.34,1)';
const EASE_OUT = 'cubic-bezier(.16,1,.3,1)';

/** Weekday tabs visible in the strip, with the distance to the burger. */
function measureWeekday() {
  const b = els.box.getBoundingClientRect();
  const bx = b.left + b.width / 2;
  const vw = window.innerWidth;
  const out = { visible: [], offscreen: [] };
  [...els.wd.children].forEach((li) => {
    const r = li.getBoundingClientRect();
    const item = { li, dx: bx - (r.left + r.width / 2) };
    (r.right > 0 && r.left < vw ? out.visible : out.offscreen).push(item);
  });
  return out;
}

function toWeekend() {
  // Everything laid out (visibility only), so positions are measurable.
  setVisible(els.wdWrap, true);
  setVisible(els.weWrap, true);
  setVisible(els.weBurger, true);
  els.wdWrap.setAttribute('inert', '');
  els.nav.dataset.mode = 'weekend';

  const { visible, offscreen } = measureWeekday();
  const n = Math.max(1, visible.length);
  offscreen.forEach(({ li }) => anim(li, [{ opacity: 0 }, { opacity: 0 }], { duration: 1 }));

  // 1. The burger wipes open at the left of the strip, lines not yet drawn.
  anim(els.weBurger, [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }],
    { duration: 260, delay: LEAD, easing: EASE_OUT });
  els.lines.forEach((l) => anim(l, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(0)' }], { duration: 1 }));

  // 2. Weekday tabs travel LEFT, compress and are absorbed into the burger.
  visible.forEach(({ li, dx }, i) => {
    anim(li, [
      { transform: 'translateX(0) scale(1)', opacity: 1, filter: 'blur(0px)' },
      { transform: `translateX(${dx * 0.55}px) scale(.94)`, opacity: 1, filter: 'blur(0px)', offset: 0.5 },
      { transform: `translateX(${dx}px) scale(.16, .35)`, opacity: 0, filter: 'blur(1.5px)' },
    ], { duration: TRAVEL, delay: LEAD + i * STAGGER, easing: EASE_IN_OUT });
  });
  const arrival = (i) => LEAD + i * STAGGER + TRAVEL;
  const lastArrival = arrival(n - 1);

  // 3. Burger lines draw in as the tabs arrive, then an "absorb" pulse.
  els.lines.forEach((line, k) => {
    const idx = Math.min(n - 1, Math.round(((k + 1) * n) / 3) - 1);
    anim(line, [
      { transform: 'scaleX(0)' },
      { transform: 'scaleX(1.15)', offset: 0.7 },
      { transform: 'scaleX(1)' },
    ], { duration: 320, delay: arrival(idx) - 240, easing: EASE_OUT });
  });
  anim(els.box, [{ transform: 'scale(1)' }, { transform: 'scale(1.22)' }, { transform: 'scale(1)' }],
    { duration: 360, delay: lastArrival - 140, easing: 'ease-out', fill: 'none' });

  // 4. A crimson light follows the tabs from the right edge to the burger.
  const w = els.nav.clientWidth;
  anim(els.sweep, [
    { transform: `translateX(${w}px)`, opacity: 0 },
    { opacity: 1, offset: 0.15 },
    { opacity: 1, offset: 0.8 },
    { transform: 'translateX(-40px)', opacity: 0 },
  ], { duration: lastArrival, easing: 'cubic-bezier(.45,0,.25,1)', fill: 'none' });

  // 5. Weekend tabs glide into the strip from the right.
  const weStart = Math.round(lastArrival * 0.6);
  [...els.we.children].forEach((li, j) => {
    anim(li, [
      { transform: 'translateX(42px)', opacity: 0 },
      { transform: 'translateX(0)', opacity: 1 },
    ], { duration: 560, delay: weStart + j * 55, easing: EASE_OUT });
  });

  return finish('weekend');
}

function toWeekday() {
  closeDrawer({ restoreFocus: false });
  els.wdWrap.scrollLeft = 0;
  setVisible(els.wdWrap, true);
  setVisible(els.weWrap, true);
  setVisible(els.weBurger, true);
  els.weWrap.setAttribute('inert', '');
  els.nav.dataset.mode = 'weekday';

  // 1. Weekend tabs step out to the right.
  const we = [...els.we.children];
  we.forEach((li, j) => anim(li, [
    { transform: 'translateX(0)', opacity: 1 },
    { transform: 'translateX(30px)', opacity: 0 },
  ], { duration: 300, delay: (we.length - 1 - j) * 28, easing: 'cubic-bezier(.4,0,1,1)' }));

  // 2. The burger releases the weekday tabs back to their original places.
  const { visible, offscreen } = measureWeekday();
  const n = Math.max(1, visible.length);
  const start = 300;
  visible.forEach(({ li, dx }, i) => {
    anim(li, [
      { transform: `translateX(${dx}px) scale(.16, .35)`, opacity: 0, filter: 'blur(1.5px)' },
      { transform: `translateX(${dx * 0.4}px) scale(.94)`, opacity: 1, filter: 'blur(0px)', offset: 0.45 },
      { transform: 'translateX(0) scale(1)', opacity: 1, filter: 'blur(0px)' },
    ], { duration: TRAVEL, delay: start + i * STAGGER, easing: EASE_IN_OUT });
  });
  const lastOut = start + (n - 1) * STAGGER + TRAVEL;
  offscreen.forEach(({ li }) => anim(li, [{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: lastOut - 300 }));

  // 3. Lines retract as the tabs leave the burger, then the burger wipes away.
  els.lines.slice().reverse().forEach((line, k) => {
    const idx = Math.min(n - 1, Math.round(((k + 1) * n) / 3) - 1);
    anim(line, [{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }],
      { duration: 260, delay: start + idx * STAGGER + 60, easing: 'cubic-bezier(.5,0,.75,0)' });
  });
  anim(els.weBurger, [{ clipPath: 'inset(0 0 0 0)' }, { clipPath: 'inset(0 100% 0 0)' }],
    { duration: 240, delay: start + (n - 1) * STAGGER + 200, easing: 'ease-in' });

  // 4. Light travels outwards with the released tabs.
  const w = els.nav.clientWidth;
  anim(els.sweep, [
    { transform: 'translateX(-40px)', opacity: 0 },
    { opacity: 1, offset: 0.2 },
    { opacity: 1, offset: 0.85 },
    { transform: `translateX(${w}px)`, opacity: 0 },
  ], { duration: lastOut, easing: 'cubic-bezier(.45,0,.25,1)', fill: 'none' });

  return finish('weekday');
}

/** Settle to the static end state once every animation has played out. */
function finish(mode) {
  const token = seq;
  return Promise.allSettled(running.map((a) => a.finished)).then(() => {
    if (token !== seq) return; // superseded by a newer transition
    cancelRunning();
    applyStatic(mode);
    els.hdr.classList.remove('is-transforming');
  });
}

/** Switch header mode. Resolves when the animation has finished. */
export function setHeaderMode(mode, { animate = true } = {}) {
  if (mode === current) return Promise.resolve();
  const prev = current;
  current = mode;
  cancelRunning();
  closePop();
  if (!animate || prev === null || reduced()) {
    applyStatic(mode);
    if (mode === 'weekday') closeDrawer({ restoreFocus: false });
    return Promise.resolve();
  }
  showFullHeader();
  applyStatic(prev); // start from the clean previous state
  els.hdr.classList.add('is-transforming');
  return mode === 'weekend' ? toWeekend() : toWeekday();
}

export const headerMode = () => current;
