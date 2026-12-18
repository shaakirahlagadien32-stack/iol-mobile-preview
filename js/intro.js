/**
 * IOL: cinematic brand opening (app launch only, weekday AND weekend).
 *
 *   0.00–3.75s  THE 3D SCENE (js/intro3d.js, WebGL). Editorial photo cards
 *               fly around the camera on sweeping, tilted rings at different
 *               depths; the camera travels in among them, then pulls back as
 *               every card arcs onto its slot in a mosaic, revealing that the
 *               formation is the exact red element of the IOL logo. The mosaic
 *               turns red along the diagonal and resolves into the solid shape.
 *   3.75–4.20s  the white I, O and L rise in (SVG, exact logo geometry)
 *   4.20–4.55s  the complete logo holds
 *   4.55–5.00s  the logo flies into the header logo while the black backdrop
 *               wipes away along the logo's diagonal, revealing the homepage
 *
 * The 3D scene ends with its camera framing the red element exactly where the
 * SVG logo sits, so the hand-over is pixel-for-pixel. Without WebGL the logo
 * builds on its own (red element, then lettering); with reduced motion it
 * simply fades in and out.
 *
 * Technology: no library. One requestAnimationFrame clock renders everything
 * as a pure function of time (seekable for testing). Photos come from
 * intro/montage.json (editorial-owned) and are kept in the Cache API, so a
 * picture is downloaded once, not on every launch.
 */

import { createScene, SCENE_END, CELLS } from './intro3d.js';

/* ------------------------- logo geometry (609 x 459) ---------------- */
// Same geometry as the header/footer logo, checked against the supplied
// artwork. Red triangle: legs 83 (top edge) and 184 (left edge).
const LOGO_W = 609, LOGO_H = 459;
const TRI = [[0, 0], [83, 0], [0, 184]];
const I_POLY = [[0, 314], [88, 121], [88, 459], [0, 459]];
const L_POLY = [[445, 0], [528, 0], [528, 376], [609, 376], [609, 459], [445, 459]];
const O_D = 'M266,0 C333,0 387,54 387,121 L387,338 C387,405 333,459 266,459 C199,459 145,405 145,338 L145,121 C145,54 199,0 266,0 Z '
  + 'M266,84 C246,84 230,100 230,120 L230,338 C230,358 246,374 266,374 C286,374 302,358 302,338 L302,120 C302,100 286,84 266,84 Z';
// Normal of the diagonal shared by the red element and the I (edge direction -83, 184).
const NRM = (() => { const l = Math.hypot(184, 83); return [184 / l, 83 / l]; })();

/** Red sampled from the supplied logo artwork. */
export const INTRO_RED = '#EC1B25';

/* ------------------------------ timeline ---------------------------- */
const T = {
  scene: SCENE_END,          // 3D: flying photos assemble into the red element
  l: SCENE_END,              // lettering rises (I, O, L staggered)
  a: SCENE_END + 800,        // into the app
  end: SCENE_END + 1250,
};
const LETTER_STAGGER = 90, LETTER_DUR = 300;

/* ------------------------------- easing ----------------------------- */
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, p) => a + (b - a) * p;
const prog = (t, a, b) => clamp((t - a) / (b - a));
const outCubic = (p) => 1 - (1 - p) ** 3;
const inOutCubic = (p) => (p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2);

/* ------------------------------ geometry ---------------------------- */
/** A logo box: top-left (x, y) in px and width w; k = px per logo unit. */
const box = (x, y, w) => ({ x, y, w, k: w / LOGO_W });
const polyCss = (pts) => `polygon(${pts.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(',')})`;

/** Interpolate two boxes, the width geometrically (a camera zoom feels even). */
function mixBox(a, b, p) {
  const w = a.w * (b.w / a.w) ** p;
  const q = (w - a.w) / ((b.w - a.w) || 1); // the corner follows the scale
  return box(lerp(a.x, b.x, q), lerp(a.y, b.y, q), w);
}

/** Viewport on one side of a line parallel to the logo diagonal. */
function halfPlane(vw, vh, o, keepBelow = true) {
  const poly = [[0, 0], [vw, 0], [vw, vh], [0, vh]];
  const f = ([x, y]) => (x * NRM[0] + y * NRM[1] - o) * (keepBelow ? 1 : -1);
  const out = [];
  for (let i = 0; i < 4; i++) {
    const a = poly[i], b = poly[(i + 1) % 4], fa = f(a), fb = f(b);
    if (fa <= 0) out.push(a);
    if ((fa < 0) !== (fb < 0)) { const s = fa / (fa - fb); out.push([lerp(a[0], b[0], s), lerp(a[1], b[1], s)]); }
  }
  return out.length >= 3 ? out : [[0, 0], [0, 0], [0, 0]];
}

/** Layout for the current viewport (recomputed each frame, so rotation is safe). */
function layout() {
  const vw = window.innerWidth, vh = window.innerHeight;
  const w = Math.round(clamp(Math.min(vw, vh) * 0.46, 140, 280));
  const home = box((vw - w) / 2, (vh - w * LOGO_H / LOGO_W) / 2 - vh * 0.02, w);
  return { vw, vh, home, diag: vw * NRM[0] + vh * NRM[1] };
}

/* --------------------------- media manifest ------------------------- */
const CACHE_PREFIX = 'iol-intro-';
const hasCaches = () => typeof caches !== 'undefined' && window.isSecureContext;

async function fetchManifest(url, ms = 900) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), ms);
  try {
    const res = await fetch(url, { signal: ctl.signal, cache: 'no-cache' });
    if (!res.ok) return null;
    return await res.json();
  } catch { return null; } finally { clearTimeout(timer); }
}

/** Pick a varied subset: pinned/hero items first, then one per category, then the rest. */
export function selectItems(manifest, max) {
  const all = (manifest?.items || []).filter((i) => i && i.src && i.enabled !== false);
  const pinned = all.filter((i) => i.pin || i.hero);
  const rest = all.filter((i) => !i.pin && !i.hero);
  if (manifest?.settings?.order !== 'manifest') {
    for (let i = rest.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [rest[i], rest[j]] = [rest[j], rest[i]]; }
  }
  const seen = new Set(pinned.map((i) => i.category));
  const first = [], second = [];
  for (const i of rest) {
    if (seen.has(i.category)) second.push(i);
    else { seen.add(i.category); first.push(i); }
  }
  return [...pinned, ...first, ...second].slice(0, max);
}

/** A URL for an asset: from the intro cache when present, else fetched (and cached). */
async function cachedUrl(src, cacheName, { network = true } = {}) {
  const abs = new URL(src, document.baseURI).href;
  if (hasCaches()) {
    try {
      const cache = await caches.open(cacheName);
      let res = await cache.match(abs);
      if (!res && network) {
        res = await fetch(abs, { mode: 'cors' });
        if (res.ok) await cache.put(abs, res.clone());
      }
      if (res?.ok) return { url: URL.createObjectURL(await res.blob()), blob: true };
      if (res) return null; // a 404 etc.: missing asset
    } catch { /* fall through to a plain request */ }
  }
  return network ? { url: abs, blob: false } : null;
}

function saveData() {
  const c = navigator.connection;
  return !!(c && (c.saveData || /(^|-)2g$/.test(c.effectiveType || '')));
}

/* ------------------------------- the DOM ---------------------------- */
function buildDom() {
  const root = document.createElement('div');
  root.className = 'intro';
  root.id = 'iolIntro';
  const rise = (id) => `<clipPath id="${id}" clipPathUnits="userSpaceOnUse"><rect x="0" y="${LOGO_H}" width="${LOGO_W}" height="0"/></clipPath>`;
  root.innerHTML = `
    <div class="intro__bg"></div>
    <canvas class="intro__gl" aria-hidden="true"></canvas>
    <svg class="intro__logo" viewBox="0 0 ${LOGO_W} ${LOGO_H}" aria-hidden="true">
      <defs>${rise('introClipI')}${rise('introClipO')}${rise('introClipL')}</defs>
      <polygon class="intro__accent" points="${TRI.join(' ')}"/>
      <polygon class="intro__ink" clip-path="url(#introClipI)" points="${I_POLY.join(' ')}"/>
      <path class="intro__ink" clip-path="url(#introClipO)" fill-rule="evenodd" d="${O_D}"/>
      <polygon class="intro__ink" clip-path="url(#introClipL)" points="${L_POLY.join(' ')}"/>
    </svg>
    <button class="intro__skip" type="button">Skip intro</button>`;
  return root;
}

/* ------------------------------ public API -------------------------- */
/**
 * Mount and start the intro. Returns a controller; `finished` resolves once
 * the homepage is fully revealed and the overlay is gone.
 *   opts.target()   the header logo <svg> to land on
 *   opts.manifest   URL of the montage manifest
 *   opts.onDone()   called once, after cleanup
 */
export function playIntro(opts = {}) {
  const html = document.documentElement;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lowEnd = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 2;
  document.getElementById('iolIntro')?.remove();
  window.__iolIntroDone = false;
  const root = buildDom();
  document.body.append(root);
  html.classList.add('intro-active');
  html.classList.remove('intro-pending');

  const $ = (s) => root.querySelector(s);
  const bg = $('.intro__bg'), canvas = $('.intro__gl');
  const logo = $('.intro__logo');
  const letterClips = ['#introClipI rect', '#introClipO rect', '#introClipL rect'].map($);
  const accentEl = $('.intro__accent'), inkEls = [...root.querySelectorAll('.intro__ink')];

  /* ---------- the 3D scene (null without WebGL: the logo builds alone) -- */
  let scene = null;
  if (!reduced) {
    try { scene = createScene(canvas, { red: hexRgb(INTRO_RED), maxDpr: lowEnd ? 1.5 : 2 }); } catch (e) { console.warn('[intro] 3D unavailable', e); }
  }
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); scene = null; skip(); });

  /* ---------- media: each photo is drawn into the scene's atlas -------- */
  const ready = [];          // decoded photos, in arrival order (= atlas cell)
  const blobUrls = [];
  let manifestData = null, selected = 0;
  const state = { media: 'loading', framesUsed: [], cards: scene ? scene.cards : 0, renderer: reduced ? 'reduced' : scene ? 'webgl' : 'logo only' };

  const loadMedia = (async () => {
    if (reduced) { state.media = 'skipped (reduced motion)'; return; }
    if (!scene) { state.media = 'skipped (no WebGL)'; return; }
    manifestData = await fetchManifest(opts.manifest || 'intro/montage.json');
    const items = selectItems(manifestData, Math.min(CELLS, manifestData?.settings?.maxFrames || CELLS));
    selected = items.length;
    if (!items.length) { state.media = manifestData ? 'none configured' : 'manifest unavailable'; return; }
    const cacheName = CACHE_PREFIX + (manifestData.version || '1');
    await Promise.all(items.map(async (item) => {
      try {
        // Cards are stills: a video item contributes its poster.
        const src = item.type === 'video' ? item.poster : item.src;
        if (!src) return;
        const r = await cachedUrl(src, cacheName, { network: true });
        if (!r) return;
        if (r.blob) blobUrls.push(r.url);
        const im = new Image();
        im.src = r.url;
        await im.decode();
        // Once the scene has started, a late photo may only fill a cell that
        // still shows a plate (cards never swap one photo for another).
        if (!scene || (started && ready.length >= cellsUsed)) return;
        scene.setImage(ready.length, im, parseFocal(item.focal));
        ready.push({ id: item.id, category: item.category, hero: !!item.hero });
      } catch { /* missing or broken asset: skipped, never fatal */ }
    }));
    state.media = `${ready.length}/${items.length} ready`;
    state.framesUsed = ready.slice(0, cellsUsed || ready.length).map((r) => r.id);
  })();

  // The photo set is frozen when the scene starts moving, so no card changes
  // picture mid-flight. Without photos the cards carry graphic plates.
  // With three or more photos the set is frozen; with fewer, the cards keep
  // a cell per expected photo and late arrivals replace the plates.
  let started = false, cellsUsed = 0;
  function startScene() {
    if (started) return;
    started = true;
    cellsUsed = ready.length >= 3 ? ready.length : Math.max(selected, 5);
    scene?.useCells(cellsUsed);
  }

  /* --------------------------- landing target ----------------------- */
  let target = null, targetInk = null, targetRed = null;
  function measureTarget() {
    const el = opts.target?.();
    if (!el) return;
    const r = el.getBoundingClientRect();
    if (!r.width) return;
    target = box(r.left, r.top, r.width);
    const fill = (q) => { const n = el.querySelector(q); return n ? getComputedStyle(n).fill : null; };
    targetInk = parseRgb(fill('.iol-logo__ink'));
    targetRed = parseRgb(fill('.iol-logo__accent'));
  }

  /* ---------------------------- render ------------------------------ */
  function render(t) {
    const L = layout();
    const { vw, vh, home, diag } = L;

    /* ---------------- the 3D scene ---------------- */
    const inScene = !!scene && t < T.scene;
    canvas.style.visibility = inScene ? 'visible' : 'hidden';
    if (inScene) scene.render(t, L);

    /* ---------------- the logo SVG ---------------- */
    let lb = home, mix = 0;
    if (t >= T.a) {
      if (!target) measureTarget();
      const p = inOutCubic(prog(t, T.a, T.end));
      if (target) { lb = mixBox(home, target, p); mix = p; }
    }
    // With WebGL the red element arrives from the scene; without, it fades in.
    logo.style.visibility = !scene || t >= T.scene ? 'visible' : 'hidden';
    accentEl.style.opacity = scene ? '1' : outCubic(prog(t, T.scene - 700, T.scene)).toFixed(3);
    logo.style.transform = `translate(${lb.x.toFixed(2)}px, ${lb.y.toFixed(2)}px) scale(${(lb.w / LOGO_W).toFixed(5)})`;
    letterClips.forEach((r, i) => {
      const p = inOutCubic(prog(t, T.l + i * LETTER_STAGGER, T.l + LETTER_DUR + i * LETTER_STAGGER));
      r.setAttribute('y', (LOGO_H * (1 - p)).toFixed(2));
      r.setAttribute('height', (LOGO_H * p + 0.5).toFixed(2));
    });
    const ink = targetInk ? mixRgb([255, 255, 255], targetInk, mix) : [255, 255, 255];
    const rc = targetRed ? mixRgb(hexRgb(INTRO_RED), targetRed, mix) : hexRgb(INTRO_RED);
    inkEls.forEach((el) => { el.style.fill = `rgb(${ink.join(',')})`; });
    accentEl.style.fill = `rgb(${rc.join(',')})`;

    /* ---------------- into the app: the backdrop wipes along the diagonal */
    if (t >= T.a) {
      const p = inOutCubic(prog(t, T.a + 40, T.end));
      bg.style.clipPath = polyCss(halfPlane(vw, vh, lerp(-diag * 0.08, diag * 1.04, p), false));
      bg.style.opacity = String(1 - 0.35 * p);
    } else { bg.style.clipPath = 'none'; bg.style.opacity = '1'; }
  }

  /* Reduced motion: no flight, no movement: the logo appears, then dissolves. */
  function renderReduced(tt) {
    const { home } = layout();
    canvas.style.visibility = 'hidden';
    logo.style.visibility = 'visible';
    logo.style.transform = `translate(${home.x}px, ${home.y}px) scale(${home.w / LOGO_W})`;
    accentEl.style.fill = INTRO_RED;
    inkEls.forEach((el) => { el.style.fill = '#fff'; });
    letterClips.forEach((r) => { r.setAttribute('y', 0); r.setAttribute('height', LOGO_H); });
    logo.style.opacity = String(prog(tt, 0, 250) * (1 - prog(tt, 800, 1100)));
    bg.style.opacity = String(1 - prog(tt, 750, 1100));
  }

  /* ---------------------------- the clock --------------------------- */
  // Without WebGL the timeline starts where the logo begins to build.
  const t0 = !reduced && !scene ? T.scene - 700 : 0;
  let t = t0, last = null, raf = 0, done = false, paused = false;
  let resolveDone;
  const finished = new Promise((r) => { resolveDone = r; });
  const endAt = reduced ? 1100 : T.end;
  // Give the photos a moment (black screen) so the cards open on real
  // pictures rather than stand-ins; never longer than this.
  const maxWait = 900;

  function finish() {
    if (done) return;
    done = true;
    cancelAnimationFrame(raf);
    window.__iolIntroDone = true;
    html.classList.remove('intro-active', 'intro-pending');
    try { scene?.destroy(); } catch { /* already lost */ }
    scene = null;
    root.remove();
    window.removeEventListener('keydown', onKey);
    document.removeEventListener('visibilitychange', onVis);
    try { opts.onDone?.(state); } catch (e) { console.error('[intro]', e); }
    resolveDone(state);
    // Warm the cache for the next launch, off the critical path.
    const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 1200));
    idle(() => {
      warmCache(manifestData).catch(() => {});
      setTimeout(() => blobUrls.forEach((u) => URL.revokeObjectURL(u)), 500);
    });
  }

  function frame(now) {
    if (done) return;
    try {
      window.__iolIntroDeadline = Date.now() + 4000;
      const waiting = !!scene && t === t0 && now - wallStart < maxWait
        && state.media.startsWith('loading') && (!selected || ready.length < selected);
      if (!waiting) startScene();
      // Real time, so a slow device never plays in slow motion; a long stall
      // (or a hidden tab, see below) can't skip whole scenes in one jump.
      if (!waiting && last !== null && !paused) t += Math.min(250, now - last);
      last = now;
      // Hard ceiling: if the device is far behind, go straight to the landing.
      if (!paused && !reduced && t < T.a && now - wallStart > maxWait + T.end + 2500) skip();
      if (reduced) renderReduced(t); else render(t);
      if (t >= endAt && !paused) { finish(); return; }
      raf = requestAnimationFrame(frame);
    } catch (err) {
      console.error('[intro]', err);
      finish();
    }
  }

  /* --------------------------- skipping ----------------------------- */
  function skip() {
    if (done) return;
    if (reduced) { t = Math.max(t, 750); return; }
    startScene();
    if (t < T.a) t = T.a; // straight to the formed logo, then land it
  }
  const onKey = (e) => { if (e.key === 'Escape') skip(); };
  const onVis = () => { last = null; }; // resume where it left off when the tab returns
  root.addEventListener('pointerdown', skip);
  $('.intro__skip').addEventListener('click', skip); // keyboard / screen reader
  window.addEventListener('keydown', onKey);
  document.addEventListener('visibilitychange', onVis);

  const wallStart = performance.now();
  if (reduced) renderReduced(0); else render(0);
  window.__iolIntroDeadline = Date.now() + 4000;
  raf = requestAnimationFrame(frame);

  return {
    finished,
    state,
    media: loadMedia,
    skip,
    /** Testing: freeze the timeline at `ms` (resume() continues from there). */
    seek(ms) { paused = true; startScene(); t = ms; if (reduced) renderReduced(t); else render(t); },
    resume() { paused = false; },
    get time() { return t; },
    timeline: { ...T },
  };
}

/** After the intro: cache everything in the manifest for the next launch, and drop old versions. */
async function warmCache(manifest) {
  if (!manifest || !hasCaches() || saveData()) return;
  const name = CACHE_PREFIX + (manifest.version || '1');
  const keys = await caches.keys();
  await Promise.all(keys.filter((k) => k.startsWith(CACHE_PREFIX) && k !== name).map((k) => caches.delete(k)));
  const cache = await caches.open(name);
  const urls = new Set();
  for (const i of manifest.items || []) {
    if (!i?.src || i.enabled === false) continue;
    urls.add(new URL(i.src, document.baseURI).href);
    if (i.poster) urls.add(new URL(i.poster, document.baseURI).href);
  }
  for (const u of urls) {
    if (await cache.match(u)) continue;
    try { const r = await fetch(u, { mode: 'cors' }); if (r.ok) await cache.put(u, r); } catch { /* next launch */ }
  }
}

/* ------------------------------ helpers ----------------------------- */
function parseFocal(s) {
  const m = String(s || '').match(/(-?[\d.]+)%\s+(-?[\d.]+)%/);
  return m ? [clamp(+m[1] / 100), clamp(+m[2] / 100)] : [0.5, 0.5];
}
function parseRgb(s) {
  const m = s && s.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/);
  return m ? [+m[1], +m[2], +m[3]] : null;
}
const hexRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mixRgb = (a, b, p) => a.map((v, i) => Math.round(lerp(v, b[i], p)));
