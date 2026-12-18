/**
 * PREVIEW ONLY — Weekday / Weekend switch for reviewers.
 *
 * Loaded by app.js on the GitHub Pages preview host (*.github.io) or when
 * the URL has ?preview, never on iol.co.za. Choosing an edition moves the
 * app's clock to a representative moment (Wednesday 10:00 or Saturday 10:00
 * SAST of the current week), so everything that depends on the time, such as
 * the edition, dates and the Saturday line-up, stays consistent. "Live"
 * returns to the real clock.
 *
 * A link can open straight into an edition: ?edition=weekend or ?edition=weekday.
 */
import { sastParts, sastDate } from './schedule.js';

const KEY = 'iolm.preview.edition';
const ss = {
  get() { try { return sessionStorage.getItem(KEY); } catch { return null; } },
  set(v) { try { v ? sessionStorage.setItem(KEY, v) : sessionStorage.removeItem(KEY); } catch { /* private mode */ } },
};

export const isPreviewHost = () =>
  /\.github\.io$/.test(location.hostname) || new URLSearchParams(location.search).has('preview');

/** Wednesday 10:00 (weekday) or Saturday 10:00 (weekend) SAST of the current week. */
function targetFor(ed) {
  const p = sastParts(new Date());
  const dow = new Date(Date.UTC(p.year, p.month - 1, p.day)).getUTCDay(); // 0 Sun .. 6 Sat
  let k;
  if (ed === 'weekend') k = dow === 0 ? -1 : 6 - dow;            // this (or the coming) Saturday
  else k = dow === 0 || dow === 6 ? (3 - dow + 7) % 7 : 3 - dow; // this Wednesday, or the next one at the weekend
  const d = new Date(Date.UTC(p.year, p.month - 1, p.day + k));
  return sastDate(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate(), 10, 0, 0);
}

function setClock(clock, ed) {
  clock._setOffset(ed === 'weekday' || ed === 'weekend' ? targetFor(ed) - Date.now() : 0);
}

/** Before the first paint: honour ?edition= or the choice made earlier this session. */
export function restorePreview(clock) {
  const url = new URL(location.href);
  const q = url.searchParams.get('edition');
  if (q === 'weekday' || q === 'weekend' || q === 'live') {
    ss.set(q === 'live' ? null : q);
    url.searchParams.delete('edition');
    history.replaceState(history.state, '', url);
  }
  setClock(clock, ss.get());
}

/** The floating switch. `onChange(mode)` re-renders the app in that edition. */
export function mountPreviewSwitch({ clock, modeAt, onChange }) {
  const el = document.createElement('div');
  el.className = 'pvw';
  el.setAttribute('role', 'group');
  el.setAttribute('aria-label', 'Preview edition');
  el.innerHTML = `
    <span class="pvw__label">Preview</span>
    <button type="button" data-ed="weekday">Weekday</button>
    <button type="button" data-ed="weekend">Weekend</button>
    <button type="button" data-ed="live" title="Follow the real South African time">Live</button>`;
  const sync = () => {
    const chosen = ss.get() || 'live';
    el.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.ed === chosen)));
  };
  el.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-ed]');
    if (!b) return;
    const ed = b.dataset.ed;
    ss.set(ed === 'live' ? null : ed);
    setClock(clock, ed);
    sync();
    onChange(modeAt(clock.now()));
  });
  sync();
  document.body.appendChild(el);
}
