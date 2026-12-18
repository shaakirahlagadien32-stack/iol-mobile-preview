/**
 * Immersive article layer: shared-element + morph transition.
 *
 *  open   One continuous morph. The reader layer is clipped to the tapped
 *         card's exact rectangle (same image, same crop, same corner radius),
 *         then the clip and the featured image grow together into the full
 *         article. The body pours out from under the picture as it expands;
 *         there is no second screen, slide or flash.
 *  scroll The featured image stays pinned while the article body flows up
 *         into it through a feathered edge; the picture slowly deepens and
 *         the headline dissolves into it (driven by --p, 0..1).
 *  close  The body dissolves back into the picture, then the picture morphs
 *         back into the exact card it came from (page scroll and carousel
 *         positions untouched - the page underneath never re-renders).
 *  switch Article-to-article morphs out of the tapped "Read next" thumbnail.
 *
 * Plain clip-path + Web Animations: works in Mobile Safari and Chrome without
 * the View Transitions API.
 */
import { byId, byCat, articleBody, CATEGORY_LABEL, IMG } from './data.js';
import { ICON } from './icons.js';
import { esc, img, hydrateImages } from './components.js';
import { clock, TZ } from './schedule.js';

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const EASE = 'cubic-bezier(.32,.72,0,1)';
const MORPH = 620;

let layer;
let scrim;
let raf = 0;
let openId = null;
let busy = Promise.resolve();
const sources = new Map(); // article id -> the card element it was opened from

const longDate = new Intl.DateTimeFormat('en-ZA', { timeZone: TZ, weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

export function initReader({ onBack }) {
  layer = document.getElementById('reader');
  layer.addEventListener('click', (e) => {
    if (e.target.closest('[data-reader-back]')) { e.preventDefault(); onBack(); }
    if (e.target.closest('[data-share]')) share();
  });
  layer.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(onScroll); }, { passive: true });
  scrim = document.createElement('div');
  scrim.className = 'reader-scrim';
  document.body.append(scrim);
}

/** Scroll-driven "body flows into the picture" state. */
function onScroll() {
  raf = 0;
  const y = layer.scrollTop;
  const art = layer.querySelector('.art');
  const hero = layer.querySelector('.art__hero');
  const h = hero ? hero.offsetHeight : 400;
  if (art) art.style.setProperty('--p', Math.min(1, Math.max(0, y / (h * 0.8))).toFixed(4));
  layer.classList.toggle('is-scrolled', y > h - 120);
  const max = layer.scrollHeight - layer.clientHeight;
  layer.style.setProperty('--progress', max > 0 ? Math.min(1, y / max) : 0);
}

export const isReaderOpen = () => openId !== null;
export const readerId = () => openId;

/* ------------------------------ markup ------------------------------ */
function articleHTML(s) {
  const body = articleBody(s);
  const related = byCat(s.cat).filter((x) => x.id !== s.id).slice(0, 3);
  const inlineImg = (s.img + 7) % 1084;
  return `
  <div class="reader__progress" aria-hidden="true"></div>
  <div class="reader__bar">
    <a class="reader__btn" href="#/" data-reader-back aria-label="Back">${ICON.chevLeft}</a>
    <svg class="iol-logo reader__logo" viewBox="0 0 609 459" aria-hidden="true"><polygon class="iol-logo__accent" points="0,0 83,0 0,184"/><polygon class="reader__ink" points="0,314 88,121 88,459 0,459"/><path class="reader__ink" fill-rule="evenodd" d="M266 0c67 0 121 54 121 121v217c0 67-54 121-121 121s-121-54-121-121V121C145 54 199 0 266 0zm0 84c-20 0-36 16-36 36v218c0 20 16 36 36 36s36-16 36-36V120c0-20-16-36-36-36z"/><polygon class="reader__ink" points="445,0 528,0 528,376 609,376 609,459 445,459"/></svg>
    <button class="reader__btn" type="button" data-share aria-label="Share this story">${ICON.share}</button>
  </div>
  <article class="art" data-id="${s.id}">
    <figure class="art__hero">
      <div class="art__media ph"><img alt="" decoding="async"></div>
      <div class="art__shade"></div>
      <div class="art__veil"></div>
      <div class="art__head">
        <span class="label">${CATEGORY_LABEL[s.cat]}</span>
        <h1 class="art__title">${esc(s.title)}</h1>
      </div>
    </figure>
    <div class="art__body-wrap">
    <div class="art__main">
      <p class="art__dek">${esc(s.dek)}</p>
      <div class="art__byline">
        <span class="art__avatar" aria-hidden="true">IOL</span>
        <div><b>IOL Reporter</b><small>Published ${longDate.format(clock.now())} · ${esc(s.time)} · ${s.read} min read</small></div>
      </div>
      <div class="art__body">
        <p>${esc(body.paragraphs[0])}</p>
        <p>${esc(body.paragraphs[1])}</p>
        <figure class="art__figure">
          <div class="ph">${img(inlineImg, 960, 640, { sizes: '100vw' })}</div>
          <figcaption>Representative placeholder photograph. Captions and credits come from the IOL CMS.</figcaption>
        </figure>
        <p>${esc(body.paragraphs[2])}</p>
        <blockquote class="art__pull">${esc(s.dek)}</blockquote>
        <p>${esc(body.paragraphs[3])}</p>
        <aside class="art__note">${esc(body.takeaway)}</aside>
        ${body.closing.map((p) => `<p>${esc(p)}</p>`).join('')}
      </div>
      ${related.length ? `<section class="art__related" aria-label="Read next">
        <h2>Read next</h2>
        ${related.map((r) => `
          <a class="row press" href="#/a/${r.id}" data-story="${r.id}">
            <div class="row__text"><h3 class="row__title">${esc(r.title)}</h3><p class="meta"><span>${esc(r.time)}</span><span>${r.read} min read</span></p></div>
            <div class="ph row__media" data-shared="${r.id}">${img(r.img, 240, 240, { sizes: '96px' })}</div>
          </a>`).join('')}
      </section>` : ''}
      <a class="art__home" href="#/" data-reader-back>${ICON.arrowLeft} Back to the homepage</a>
    </div>
    </div>
  </article>`;
}

/** Fill the hero image: start from what the card already showed (cached), upgrade to full size. */
function setHeroImage(s, startSrc) {
  const im = layer.querySelector('.art__media img');
  const full = IMG(s.img, 1200, 1500);
  im.src = startSrc || full;
  im.classList.add('is-loaded');
  if (startSrc && startSrc !== full) {
    const hi = new Image();
    hi.decoding = 'async';
    hi.src = full;
    hi.onload = () => { if (layer.querySelector('.art')?.dataset.id === s.id) im.src = full; };
  }
}

function show() {
  layer.removeAttribute('inert');
  layer.setAttribute('aria-hidden', 'false');
  layer.classList.add('is-open');
  document.documentElement.classList.add('is-reading');
  document.getElementById('main').setAttribute('inert', '');
  document.getElementById('hdr').setAttribute('inert', '');
}
function hide() {
  layer.classList.remove('is-open', 'is-scrolled');
  layer.setAttribute('inert', '');
  layer.setAttribute('aria-hidden', 'true');
  document.documentElement.classList.remove('is-reading');
  document.getElementById('main').removeAttribute('inert');
  document.getElementById('hdr').removeAttribute('inert');
}

const inView = (r) => r.width > 0 && r.bottom > 0 && r.top < window.innerHeight;

const radiusOf = (el) => getComputedStyle(el).borderTopLeftRadius || '0px';
const clipAt = (r, radius) => `inset(${r.top}px ${layer.clientWidth - r.right}px ${window.innerHeight - r.bottom}px ${r.left}px round ${radius})`;
const CLIP_FULL = 'inset(0px 0px 0px 0px round 0px)';

/**
 * The morph itself. The layer's clip and the featured image's box travel
 * between the card rect r0 and their final place together, so the visible
 * region is always exactly the picture until the article opens out of it.
 * object-fit: cover is recomputed every frame, so the crop flows too.
 */
function morph(r0, radius, dir) {
  const art = layer.querySelector('.art');
  const hero = layer.querySelector('.art__hero');
  const media = layer.querySelector('.art__media');
  const hr = hero.getBoundingClientRect();
  const card = { left: `${r0.left - hr.left}px`, top: `${r0.top - hr.top}px`, width: `${r0.width}px`, height: `${r0.height}px`, borderRadius: radius };
  const full = { left: '0px', top: '0px', width: `${hr.width}px`, height: `${hr.height}px`, borderRadius: '0px' };
  const k = dir === 'in' ? [card, full] : [full, card];
  const c = dir === 'in' ? [clipAt(r0, radius), CLIP_FULL] : [CLIP_FULL, clipAt(r0, radius)];
  const opts = { duration: dir === 'in' ? MORPH : MORPH - 60, easing: EASE, fill: 'both' };
  art.classList.add('is-morphing');
  const a = media.animate(k, opts);
  const b = layer.animate([{ clipPath: c[0] }, { clipPath: c[1] }], opts);
  return Promise.allSettled([a.finished, b.finished]).then(() => {
    art.classList.remove('is-morphing');
    return [a, b];
  });
}

/* ------------------------------ open ------------------------------- */
export function openArticle(id, { source } = {}) {
  busy = busy.then(() => doOpen(id, source)).catch(() => {});
  return busy;
}

function sharedOf(source) {
  return source?.querySelector?.('[data-shared]') || (source?.matches?.('[data-shared]') ? source : null);
}

function render(s, startSrc) {
  layer.innerHTML = articleHTML(s);
  layer.scrollTop = 0;
  layer.style.setProperty('--progress', 0);
  layer.classList.remove('is-scrolled');
  setHeroImage(s, startSrc);
  hydrateImages(layer);
}

/** Everything that is not the picture comes out of it as it opens. */
function revealContent(delay = 0) {
  const o = (el, kf, d, dur) => el?.animate(kf, { duration: dur, delay: delay + d, easing: EASE, fill: 'backwards' });
  o(layer.querySelector('.art__main'), [{ opacity: 0, transform: 'translateY(-36px)' }, { opacity: 1, transform: 'none' }], 120, 640);
  o(layer.querySelector('.art__shade'), [{ opacity: 0 }, { opacity: 1 }], 60, 520);
  o(layer.querySelector('.reader__bar'), [{ opacity: 0 }, { opacity: 1 }], 300, 380);
  layer.querySelectorAll('.art__head > *').forEach((el, i) =>
    o(el, [{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }], 260 + i * 80, 520));
}

async function doOpen(id, source) {
  const s = byId[id];
  if (!s) return;
  const media = sharedOf(source);
  const srcImg = media?.querySelector('img');
  const startSrc = srcImg?.currentSrc || srcImg?.src || '';
  sources.set(id, source || null);

  render(s, startSrc);
  const r0 = media?.getBoundingClientRect();
  const animated = !reduced() && media && r0 && inView(r0);
  if (animated) layer.style.clipPath = clipAt(r0, radiusOf(media)); // first painted frame = the card
  show();
  openId = id;

  if (!animated) {
    if (!reduced()) {
      scrim.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 360, fill: 'forwards' });
      layer.animate([{ opacity: 0, transform: 'scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: EASE });
    }
    focusReader();
    return;
  }

  const radius = radiusOf(media);
  media.style.visibility = 'hidden';
  scrim.animate([{ opacity: 0 }, { opacity: 1 }], { duration: MORPH, easing: 'ease-out', fill: 'forwards' });
  revealContent();
  const anims = await morph(r0, radius, 'in');
  layer.style.clipPath = '';
  anims.forEach((a) => a.cancel());
  media.style.visibility = '';
  focusReader();
}

function focusReader() {
  layer.querySelector('.art__title')?.setAttribute('tabindex', '-1');
  layer.querySelector('.art__title')?.focus({ preventScroll: true });
}

/** Ease the scroll-driven state (--p) back to 0 so the picture is whole again. */
function settle(art, dur) {
  const from = parseFloat(art.style.getPropertyValue('--p')) || 0;
  const body = art.querySelector('.art__main');
  const fade = body.animate([{ opacity: 1 }, { opacity: 0 }], { duration: dur, easing: 'ease-in', fill: 'forwards' });
  if (from <= 0) return fade.finished;
  return Promise.all([fade.finished, new Promise((done) => {
    const t0 = performance.now();
    const step = (t) => {
      const k = Math.min(1, (t - t0) / dur);
      art.style.setProperty('--p', (from * (1 - k * (2 - k))).toFixed(4));
      if (k < 1) requestAnimationFrame(step); else done();
    };
    requestAnimationFrame(step);
  })]);
}

/* ------------------------------ switch ------------------------------ */
export function switchArticle(id, { source } = {}) {
  busy = busy.then(async () => {
    const s = byId[id];
    if (!s) return;
    if (source) sources.set(id, source); else if (!sources.has(id)) sources.set(id, null);
    const media = sharedOf(source);
    const r0 = media?.getBoundingClientRect();
    const animated = !reduced() && media && r0 && inView(r0);
    const srcImg = media?.querySelector('img');

    // Freeze the article being left as a still underlay, so nothing ever cuts to blank.
    const under = layer.cloneNode(true);
    under.removeAttribute('id');
    under.classList.add('reader--under');
    under.style.zIndex = animated ? '99' : '101';
    under.setAttribute('aria-hidden', 'true');
    document.body.append(under);
    under.scrollTop = layer.scrollTop;

    render(s, srcImg?.currentSrc || srcImg?.src);
    openId = id;
    if (animated) {
      const radius = radiusOf(media);
      layer.style.clipPath = clipAt(r0, radius);
      revealContent();
      const anims = await morph(r0, radius, 'in');
      layer.style.clipPath = '';
      anims.forEach((a) => a.cancel());
    } else if (!reduced()) {
      await under.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 340, easing: 'ease-out', fill: 'forwards' }).finished;
    }
    under.remove();
    focusReader();
  }).catch(() => {});
  return busy;
}

/* ------------------------------ close ------------------------------- */
export function closeArticle() {
  busy = busy.then(doClose).catch(() => {});
  return busy;
}

function finishClose(source) {
  hide();
  layer.getAnimations().forEach((a) => a.cancel());
  scrim.getAnimations().forEach((a) => a.cancel());
  layer.style.clipPath = '';
  layer.innerHTML = '';
  source?.focus?.({ preventScroll: true });
}

async function doClose() {
  if (openId === null) return;
  const id = openId;
  openId = null;
  const source = sources.get(id);
  const media = source?.isConnected ? sharedOf(source) : null;
  const art = layer.querySelector('.art');
  const r0 = media?.getBoundingClientRect();

  if (reduced() || !art || !media || !r0 || !inView(r0)) {
    if (!reduced()) {
      scrim.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' });
      await layer.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.97)' }], { duration: 300, easing: 'ease-in', fill: 'forwards' }).finished;
    }
    finishClose(source);
    return;
  }

  // 1. The body dissolves back into the (pinned) picture.
  const scrolled = layer.scrollTop > 4;
  const settling = settle(art, scrolled ? 220 : 160);
  if (scrolled) await settling;
  layer.querySelectorAll('.art__head, .art__shade, .reader__bar, .reader__progress').forEach((el) =>
    el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, easing: 'ease-out', fill: 'forwards' }));

  // 2. The picture morphs back into its card.
  const radius = radiusOf(media);
  media.style.visibility = 'hidden';
  scrim.animate([{ opacity: 1 }, { opacity: 0 }], { duration: MORPH - 60, easing: 'ease-in', fill: 'forwards' });
  await morph(r0, radius, 'out');
  media.style.visibility = '';
  finishClose(source);
}

/* ------------------------------ share ------------------------------- */
async function share() {
  const s = byId[openId];
  if (!s) return;
  const data = { title: s.title, text: s.dek, url: location.href };
  try {
    if (navigator.share) await navigator.share(data);
    else { await navigator.clipboard.writeText(location.href); toast('Link copied'); }
  } catch { /* user cancelled */ }
}
export function toast(msg) {
  const t = document.createElement('div');
  t.className = 'toast';
  t.setAttribute('role', 'status');
  t.textContent = msg;
  document.body.append(t);
  setTimeout(() => t.remove(), 2200);
}
