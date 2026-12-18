/**
 * DEVELOPMENT ONLY — time-override sheet for the mobile prototype.
 *
 * Imported dynamically by app.js only on development hosts (localhost,
 * 127.0.0.1, *.local/*.test, or a bare LAN IP). Never part of production.
 * It shifts the app clock by an offset, so the REAL scheduler runs against a
 * simulated South African time and fires the live transformation itself.
 *
 * Shortcut: add ?at=<preset id> to the URL, e.g. ?at=fri1759
 */
import { sastDate, formatTime, formatShort, nextBoundary } from './schedule.js';
import { ICON } from './icons.js';

const OFFSET_KEY = 'iolm.dev.offset';
const ss = {
  get: (k) => { try { return sessionStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { sessionStorage.setItem(k, v); } catch { /* ignore */ } },
  del: (k) => { try { sessionStorage.removeItem(k); } catch { /* ignore */ } },
};

// Reference weekend: Friday 11 – Monday 14 December 2026 (SAST).
export const PRESETS = [
  { id: 'wed', label: 'Weekday', sub: 'Wed 10:00', at: () => sastDate(2026, 12, 9, 10, 0, 0) },
  { id: 'fri1759', label: 'Fri 17:59', sub: 'flips live in 10s', at: () => sastDate(2026, 12, 11, 17, 59, 50) },
  { id: 'fri1800', label: 'Fri 18:00', sub: 'weekend starts', at: () => sastDate(2026, 12, 11, 18, 0, 0) },
  { id: 'sat', label: 'Saturday', sub: 'Sat 11:00', at: () => sastDate(2026, 12, 12, 11, 0, 0) },
  { id: 'sun', label: 'Sunday', sub: 'Sun 20:00', at: () => sastDate(2026, 12, 13, 20, 0, 0) },
  { id: 'mon0559', label: 'Mon 05:59', sub: 'flips back in 10s', at: () => sastDate(2026, 12, 14, 5, 59, 50) },
  { id: 'mon0600', label: 'Mon 06:00', sub: 'weekday returns', at: () => sastDate(2026, 12, 14, 6, 0, 0) },
];

let activePreset = null;

function setPreset(clock, id) {
  const p = PRESETS.find((x) => x.id === id);
  if (!p) return false;
  const offset = p.at().getTime() - Date.now();
  clock._setOffset(offset);
  ss.set(OFFSET_KEY, String(offset));
  activePreset = id;
  return true;
}

export function restoreClock(clock) {
  const v = Number(ss.get(OFFSET_KEY));
  if (Number.isFinite(v) && v !== 0) clock._setOffset(v);
}

/** ?at=preset jumps straight to a preset (handy on a phone). */
export function applyUrlPreset(clock) {
  const at = new URLSearchParams(location.search).get('at');
  if (!at) return;
  if (at === 'live') { clock._setOffset(0); ss.del(OFFSET_KEY); }
  else setPreset(clock, at);
  const url = new URL(location.href);
  url.searchParams.delete('at');
  history.replaceState(history.state, '', url);
}

export function mountDevtools({ clock, scheduler, getMode, replay, replayIntro }) {
  const el = document.createElement('aside');
  el.className = 'dev';
  el.setAttribute('aria-label', 'Development time override');
  el.dataset.open = 'false';
  el.innerHTML = `
    <button class="dev__pill" type="button" aria-expanded="false" aria-controls="devSheet">
      <span class="dev__dot"></span><span>DEV</span><b data-dv="pill">--:--</b>
    </button>
    <div class="dev__sheet" id="devSheet" role="dialog" aria-label="Time override">
      <div class="dev__grab"></div>
      <div class="dev__top"><h2>DEV · Time override (SAST)</h2><button class="dev__close" type="button" aria-label="Close">${ICON.close}</button></div>
      <p class="dev__warn">Development only. Never shown in production.</p>
      <div class="dev__clock">
        <div><small>Simulated SAST</small><b data-dv="time">--:--:--</b><span data-dv="day"></span></div>
        <span class="dev__mode" data-dv="mode"></span>
      </div>
      <p class="dev__next" data-dv="next"></p>
      <div class="dev__grid">
        ${PRESETS.map((p) => `<button type="button" data-preset="${p.id}"><b>${p.label}</b><small>${p.sub}</small></button>`).join('')}
        <button type="button" data-live><b>Live time</b><small>real SAST clock</small></button>
      </div>
      <button class="dev__replay" type="button" data-replay>Replay header transformation</button>
      <div class="dev__grid dev__grid--intro">
        <button type="button" data-intro><b>Replay intro</b><small>editorial montage</small></button>
        <button type="button" data-intro-demo><b>Intro (demo)</b><small>placeholder photos</small></button>
      </div>
    </div>`;
  document.body.append(el);

  const $ = (k) => el.querySelector(`[data-dv="${k}"]`);
  const pill = el.querySelector('.dev__pill');
  const setOpen = (open) => { el.dataset.open = String(open); pill.setAttribute('aria-expanded', String(open)); };
  const render = () => {
    const now = clock.now();
    const t = formatTime(now);
    $('time').textContent = t;
    $('pill').textContent = `${formatShort(now).split(',')[0]} ${t.slice(0, 5)}`;
    $('day').textContent = formatShort(now) + (clock.offset ? ' (override)' : ' (live)');
    const mode = getMode();
    $('mode').textContent = mode;
    $('mode').dataset.mode = mode;
    const nb = nextBoundary(now);
    if (nb) {
      const s = Math.max(0, Math.round((nb - now) / 1000));
      const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
      $('next').textContent = `Next switch in ${d ? `${d}d ` : ''}${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
    }
    el.querySelectorAll('[data-preset]').forEach((b) => b.classList.toggle('is-active', b.dataset.preset === activePreset));
    el.querySelector('[data-live]').classList.toggle('is-active', !clock.offset);
  };

  pill.addEventListener('click', () => setOpen(el.dataset.open !== 'true'));
  el.querySelector('.dev__close').addEventListener('click', () => setOpen(false));
  el.addEventListener('click', (e) => {
    const p = e.target.closest('[data-preset]');
    if (p) {
      setPreset(clock, p.dataset.preset);
      scheduler.tick();
      render();
      setOpen(false); // close so the transformation is visible
      return;
    }
    if (e.target.closest('[data-live]')) {
      clock._setOffset(0);
      ss.del(OFFSET_KEY);
      activePreset = null;
      scheduler.tick();
      render();
      setOpen(false);
      return;
    }
    if (e.target.closest('[data-replay]')) { setOpen(false); setTimeout(replay, 300); }
    if (e.target.closest('[data-intro]')) { setOpen(false); setTimeout(() => replayIntro?.(false), 300); }
    if (e.target.closest('[data-intro-demo]')) { setOpen(false); setTimeout(() => replayIntro?.(true), 300); }
  });

  setInterval(render, 500);
  render();
}
