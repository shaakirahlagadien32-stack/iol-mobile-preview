/**
 * Weekday / Weekend scheduling in South African Standard Time.
 *
 *   WEEKDAY  Monday 06:00  -> Friday 18:00
 *   WEEKEND  Friday 18:00  -> Monday 06:00
 *
 * Wall-clock parts are always derived with Intl in the Africa/Johannesburg
 * zone, so the result is correct regardless of the visitor's own time zone.
 */
export const TZ = 'Africa/Johannesburg';

const partsFmt = new Intl.DateTimeFormat('en-US', {
  timeZone: TZ, weekday: 'short', year: 'numeric', month: 'numeric', day: 'numeric',
  hour: 'numeric', minute: 'numeric', second: 'numeric', hourCycle: 'h23',
});
const DOW = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

export function sastParts(date) {
  const p = Object.fromEntries(partsFmt.formatToParts(date).map((x) => [x.type, x.value]));
  return {
    year: +p.year, month: +p.month, day: +p.day, dow: DOW[p.weekday],
    hour: +p.hour, minute: +p.minute, second: +p.second,
    minutes: +p.hour * 60 + +p.minute,
  };
}

export function isWeekendAt(date) {
  const { dow, minutes } = sastParts(date);
  if (dow === 5) return minutes >= 18 * 60; // Friday from 18:00
  if (dow === 6 || dow === 0) return true;  // Saturday, Sunday
  if (dow === 1) return minutes < 6 * 60;   // Monday before 06:00
  return false;
}

export const modeAt = (date) => (isWeekendAt(date) ? 'weekend' : 'weekday');

/** Convert a SAST wall-clock time to a Date (offset resolved via Intl, not hard-coded). */
export function sastDate(y, m, d, h = 0, mi = 0, s = 0) {
  const guess = Date.UTC(y, m - 1, d, h, mi, s);
  const p = sastParts(new Date(guess));
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return new Date(guess - (asUtc - guess));
}

/** Next Friday-18:00 or Monday-06:00 boundary after `date`. */
export function nextBoundary(date) {
  const p = sastParts(date);
  let best = null;
  for (let k = 0; k <= 7; k++) {
    const base = new Date(Date.UTC(p.year, p.month - 1, p.day + k));
    const dow = base.getUTCDay();
    const [y, m, d] = [base.getUTCFullYear(), base.getUTCMonth() + 1, base.getUTCDate()];
    const cand = dow === 5 ? sastDate(y, m, d, 18) : dow === 1 ? sastDate(y, m, d, 6) : null;
    if (cand && cand > date && (!best || cand < best)) best = cand;
  }
  return best;
}

const dateFmt = new Intl.DateTimeFormat('en-ZA', { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const timeFmt = new Intl.DateTimeFormat('en-ZA', { timeZone: TZ, hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
const dowFmt = new Intl.DateTimeFormat('en-ZA', { timeZone: TZ, weekday: 'short', day: 'numeric', month: 'short' });

export const formatLongDate = (d) => dateFmt.format(d);
export const formatTime = (d) => timeFmt.format(d);
export const formatShort = (d) => dowFmt.format(d);

/* ------------------------------------------------------------------ */
/* Clock — real time plus an optional development-only offset          */
/* ------------------------------------------------------------------ */
let offsetMs = 0;
export const clock = {
  now: () => new Date(Date.now() + offsetMs),
  get offset() { return offsetMs; },
  /** Only called by js/devtools.js, which is never loaded in production. */
  _setOffset(ms) { offsetMs = ms; },
};

/**
 * Polls once a second (cheap) so transitions fire on time even after sleep,
 * tab throttling or a dev clock jump. Calls onChange(mode) on boundary crossings.
 */
export function startScheduler(onChange, onTick) {
  let last = modeAt(clock.now());
  const tick = () => {
    const now = clock.now();
    const mode = modeAt(now);
    if (mode !== last) { last = mode; onChange(mode); }
    onTick?.(now, mode);
  };
  const id = setInterval(tick, 1000);
  document.addEventListener('visibilitychange', tick);
  return { tick, stop: () => clearInterval(id), get mode() { return last; }, set mode(m) { last = m; } };
}
