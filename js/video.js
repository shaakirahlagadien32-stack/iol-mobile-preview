/**
 * Video player sheet: a full-screen, vertically swipeable feed (one video per
 * screen) opened from any video card. TikTok plays 9:16, YouTube 16:9.
 *
 * PROTOTYPE: no IOL account is connected, so playback is SIMULATED over the
 * representative thumbnail (progress, play/pause, mute). When a live adapter
 * supplies `embedUrl` (see feeds.js), mount the platform player in
 * `.pl__frame` instead of the poster.
 */
import { videosSync, videoById, CHANNELS } from './feeds.js';
import { ICON } from './icons.js';
import { esc, img, hydrateImages } from './components.js';

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let el;
let io;
let active = null;     // { slide, raf, start, elapsed, dur, playing }
let muted = true;
let isOpen = false;
let opener = null;

const secs = (d) => d.split(':').reduce((a, n) => a * 60 + Number(n), 0);

export function initPlayer() {
  el = document.getElementById('player');
  document.addEventListener('click', (e) => {
    const card = e.target.closest('[data-video]');
    if (card && !e.defaultPrevented) { e.preventDefault(); openPlayer(card.dataset.video, card); }
  });
  el.addEventListener('click', (e) => {
    if (e.target.closest('[data-pl-close]')) return history.back();
    if (e.target.closest('[data-pl-mute]')) return toggleMute();
    const frame = e.target.closest('.pl__frame, [data-pl-toggle]');
    if (frame) togglePlay(frame.closest('.pl__slide'));
  });
  document.addEventListener('keydown', (e) => {
    if (!isOpen) return;
    if (e.key === 'Escape') { e.preventDefault(); history.back(); }
    if (e.key === ' ' && active) { e.preventDefault(); togglePlay(active.slide); }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const feed = el.querySelector('.pl__feed');
      feed.scrollBy({ top: (e.key === 'ArrowDown' ? 1 : -1) * feed.clientHeight, behavior: 'smooth' });
    }
  });
  window.addEventListener('popstate', () => { if (isOpen && !history.state?.player) closePlayer(); });
}

function slideHTML(v) {
  const vert = v.platform === 'tiktok';
  return `
  <section class="pl__slide" data-id="${v.id}" data-dur="${secs(v.duration)}" aria-label="${esc(v.title)}">
    <div class="pl__frame pl__frame--${vert ? 'vert' : 'land'}" role="button" tabindex="0" aria-label="Play or pause">
      <div class="ph pl__poster">${img(v.thumbId, vert ? 540 : 960, vert ? 960 : 540, { sizes: '100vw' })}</div>
      <span class="pl__state" aria-hidden="true">${ICON.playSolid}</span>
    </div>
    <div class="pl__info">
      <span class="vbadge vbadge--${v.platform}">${ICON[v.platform]}<span>${CHANNELS[v.platform].label}</span></span>
      <h2 class="pl__title">${esc(v.title)}</h2>
      <p class="pl__meta">Representative preview · ${v.duration} · <a href="${CHANNELS[v.platform].url}" target="_blank" rel="noopener">IOL on ${CHANNELS[v.platform].label} ${ICON.external}</a></p>
      <div class="pl__bar"><span class="pl__fill"></span></div>
      <div class="pl__controls">
        <button type="button" class="pl__ctl" data-pl-toggle aria-label="Play">${ICON.playSolid}</button>
        <span class="pl__time"><span data-t>0:00</span> / ${v.duration}</span>
        <button type="button" class="pl__ctl" data-pl-mute aria-label="Unmute">${ICON.mute}</button>
      </div>
    </div>
  </section>`;
}

export function openPlayer(id, from) {
  const v = videoById(id);
  if (!v) return;
  opener = from || null;
  const list = videosSync(v.platform);
  const start = Math.max(0, list.findIndex((x) => x.id === id));
  el.innerHTML = `
    <div class="pl__top">
      <span class="pl__brand"><span class="pl__dot"></span>IOL Watch</span>
      <span class="pl__chip">Prototype · simulated playback</span>
      <button type="button" class="pl__close" data-pl-close aria-label="Close video">${ICON.close}</button>
    </div>
    <div class="pl__feed">${list.map(slideHTML).join('')}</div>
    <p class="pl__hint" aria-hidden="true">Swipe up for the next video</p>`;
  hydrateImages(el);
  el.removeAttribute('inert');
  el.setAttribute('aria-hidden', 'false');
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-label', 'IOL video player');
  el.classList.add('is-open');
  document.documentElement.classList.add('is-playing');
  isOpen = true;
  history.pushState({ ...(history.state || {}), player: true }, '');

  const feed = el.querySelector('.pl__feed');
  feed.scrollTop = start * feed.clientHeight;
  requestAnimationFrame(() => { feed.scrollTop = start * feed.clientHeight; });

  io?.disconnect();
  io = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) activate(en.target); });
  }, { root: feed, threshold: 0.65 });
  feed.querySelectorAll('.pl__slide').forEach((s) => io.observe(s));
  setTimeout(() => el.querySelector('.pl__close')?.focus({ preventScroll: true }), 60);
}

export function closePlayer() {
  if (!isOpen) return;
  isOpen = false;
  stop();
  io?.disconnect();
  el.classList.remove('is-open');
  el.setAttribute('inert', '');
  el.setAttribute('aria-hidden', 'true');
  document.documentElement.classList.remove('is-playing');
  setTimeout(() => { if (!isOpen) el.innerHTML = ''; }, 400);
  opener?.focus?.({ preventScroll: true });
}

/* ----------------------- simulated playback ------------------------ */
function activate(slide) {
  if (active?.slide === slide) return;
  stop();
  el.querySelectorAll('.pl__slide').forEach((s) => s.classList.toggle('is-active', s === slide));
  active = { slide, elapsed: 0, dur: Number(slide.dataset.dur) || 30, playing: false, raf: 0, start: 0 };
  play();
}
function play() {
  if (!active || active.playing) return;
  active.playing = true;
  active.start = performance.now() - active.elapsed * 1000;
  active.slide.classList.add('is-playing');
  setCtl(active.slide, true);
  const tick = (t) => {
    if (!active?.playing) return;
    active.elapsed = (t - active.start) / 1000;
    if (active.elapsed >= active.dur) { active.elapsed = 0; active.start = t; }
    render();
    active.raf = requestAnimationFrame(tick);
  };
  active.raf = requestAnimationFrame(tick);
}
function pause() {
  if (!active) return;
  active.playing = false;
  cancelAnimationFrame(active.raf);
  active.slide.classList.remove('is-playing');
  setCtl(active.slide, false);
}
function stop() {
  if (!active) return;
  pause();
  active.slide.querySelector('.pl__fill').style.transform = 'scaleX(0)';
  active = null;
}
function togglePlay(slide) {
  if (!slide) return;
  if (active?.slide !== slide) return activate(slide);
  active.playing ? pause() : play();
  const st = slide.querySelector('.pl__state');
  st.innerHTML = active.playing ? ICON.playSolid : ICON.pause;
  if (!reduced()) st.animate([{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'scale(1)', offset: 0.4 }, { opacity: 0, transform: 'scale(1.25)' }], { duration: 600, easing: 'ease-out' });
}
function setCtl(slide, playing) {
  const b = slide.querySelector('[data-pl-toggle]');
  b.innerHTML = playing ? ICON.pause : ICON.playSolid;
  b.setAttribute('aria-label', playing ? 'Pause' : 'Play');
}
function render() {
  const p = Math.min(1, active.elapsed / active.dur);
  active.slide.querySelector('.pl__fill').style.transform = `scaleX(${p})`;
  const s = Math.floor(active.elapsed);
  active.slide.querySelector('[data-t]').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
function toggleMute() {
  muted = !muted;
  el.querySelectorAll('[data-pl-mute]').forEach((b) => {
    b.innerHTML = muted ? ICON.mute : ICON.volume;
    b.setAttribute('aria-label', muted ? 'Unmute' : 'Mute');
  });
}
