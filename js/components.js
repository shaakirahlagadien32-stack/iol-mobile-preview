/**
 * Reusable mobile components (HTML string renderers) + their behaviour.
 * Every story link carries data-story so the article layer can run the
 * shared-element image transition from whichever card was tapped.
 */
import { IMG, CATEGORY_LABEL } from './data.js';
import { ICON } from './icons.js';
import { CHANNELS } from './feeds.js';

export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const catLabel = (c) => CATEGORY_LABEL[c] || c;

/** Responsive, lazy image. `w`/`h` set the aspect ratio and the largest size. */
export function img(id, w, h, { sizes = '100vw', eager = false, alt = '' } = {}) {
  const half = [Math.round(w / 2), Math.round(h / 2)];
  return `<img src="${IMG(id, w, h)}" srcset="${IMG(id, ...half)} ${half[0]}w, ${IMG(id, w, h)} ${w}w" sizes="${sizes}"
    width="${w}" height="${h}" alt="${esc(alt)}" decoding="async" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'}>`;
}

export const meta = (s, { cat = true } = {}) =>
  `<p class="meta">${cat ? `<span class="meta__cat">${catLabel(s.cat)}</span>` : ''}<span>${esc(s.time)}</span><span>${s.read} min read</span></p>`;

export function sectionHead(title, { link, kicker, icon, arrows, id } = {}) {
  return `<header class="sh"${id ? ` id="${id}"` : ''}>
    <div class="sh__text">
      ${kicker ? `<span class="sh__kicker">${esc(kicker)}</span>` : ''}
      <h2 class="sh__title">${icon ? `<span class="sh__icon">${ICON[icon]}</span>` : ''}${esc(title)}</h2>
    </div>
    ${arrows ? `<div class="sh__arrows"><button class="arrow" type="button" data-rail-prev aria-label="Previous">${ICON.chevLeft}</button><button class="arrow" type="button" data-rail-next aria-label="Next">${ICON.chevRight}</button></div>` : ''}
    ${link ? `<a class="sh__link" href="${link}">See all ${ICON.arrowRight}</a>` : ''}
  </header>`;
}

/* ---------------------------- story cards --------------------------- */
const media = (s, w, h, cls = '', sizes) =>
  `<div class="ph ${cls}" data-shared="${s.id}">${img(s.img, w, h, { sizes, alt: '' })}</div>`;

/** Compact row: text left, square thumb right. */
export const rowCard = (s, { num } = {}) => `
  <a class="row press" href="#/a/${s.id}" data-story="${s.id}">
    ${num ? `<span class="row__num">${String(num).padStart(2, '0')}</span>` : ''}
    <div class="row__text"><h3 class="row__title">${esc(s.title)}</h3>${meta(s)}</div>
    ${media(s, 240, 240, 'row__media', '96px')}
  </a>`;

/** Large photographic card with headline over the image. */
export const photoCard = (s, { ratio = 'tall', label } = {}) => `
  <a class="photo photo--${ratio} press" href="#/a/${s.id}" data-story="${s.id}">
    ${media(s, 900, ratio === 'tall' ? 1125 : 600, 'photo__media', '100vw')}
    <div class="photo__shade"></div>
    <div class="photo__body">
      <span class="label">${esc(label || catLabel(s.cat))}</span>
      <h3 class="photo__title">${esc(s.title)}</h3>
      <p class="photo__dek">${esc(s.dek)}</p>
    </div>
  </a>`;

/** Image-top card used in carousels. */
export const tileCard = (s, { shape = 'land', num } = {}) => `
  <a class="tile tile--${shape} press" href="#/a/${s.id}" data-story="${s.id}">
    <div class="tile__mediawrap">
      ${media(s, shape === 'port' ? 600 : 640, shape === 'port' ? 800 : 480, 'tile__media', '60vw')}
      ${num ? `<span class="tile__num">${String(num).padStart(2, '0')}</span>` : ''}
    </div>
    <span class="tile__cat">${catLabel(s.cat)}</span>
    <h3 class="tile__title">${esc(s.title)}</h3>
  </a>`;

/** Portrait card with headline over the image (entertainment, discover). */
export const posterCard = (s, { big = false } = {}) => `
  <a class="poster${big ? ' poster--big' : ''} press" href="#/a/${s.id}" data-story="${s.id}">
    ${media(s, 720, 1000, 'poster__media', big ? '84vw' : '62vw')}
    <div class="photo__shade"></div>
    <div class="poster__body">
      <span class="tile__cat tile__cat--light">${catLabel(s.cat)}</span>
      <h3 class="poster__title">${esc(s.title)}</h3>
      ${big ? `<p class="poster__dek">${esc(s.dek)}</p>` : ''}
    </div>
  </a>`;

/** Wide card: 16:10 image, headline and dek below. */
export const wideCard = (s, { label } = {}) => `
  <a class="wide press" href="#/a/${s.id}" data-story="${s.id}">
    <div class="wide__mediawrap">${media(s, 960, 600, 'wide__media', '100vw')}${label ? `<span class="label wide__label">${esc(label)}</span>` : ''}</div>
    <h3 class="wide__title">${esc(s.title)}</h3>
    <p class="wide__dek">${esc(s.dek)}</p>
    ${meta(s)}
  </a>`;

/** Text-only editorial item (analysis, culture). */
export const textCard = (s, { quote = false } = {}) => `
  <a class="textcard${quote ? ' textcard--quote' : ''} press" href="#/a/${s.id}" data-story="${s.id}">
    ${quote ? '<span class="textcard__mark" aria-hidden="true">“</span>' : ''}
    <span class="tile__cat">${catLabel(s.cat)}</span>
    <h3 class="textcard__title">${esc(s.title)}</h3>
    <p class="textcard__dek">${esc(s.dek)}</p>
  </a>`;

export const eventCard = (e) => `
  <a class="event press" href="#/a/${e.story}" data-story="${e.story}">
    <div class="event__mediawrap">
      <div class="ph event__media" data-shared="${e.story}">${img(e.img, 600, 420, { sizes: '70vw' })}</div>
      <span class="event__date"><b>${e.day}</b>${e.month}</span>
    </div>
    <span class="tile__cat">${esc(e.type)} · ${esc(e.weekday)}</span>
    <h3 class="tile__title">${esc(e.title)}</h3>
    <p class="event__where">${ICON.pin}${esc(e.city)}</p>
  </a>`;

/* ---------------------------- carousels ----------------------------- */
export const rail = (items, label, cls = '') =>
  `<div class="rail ${cls}" role="region" aria-label="${esc(label)}" tabindex="0">${items.join('')}</div>`;

/* ---------------------------- video cards --------------------------- */
const platformBadge = (p) => `<span class="vbadge vbadge--${p}">${ICON[p]}<span>${CHANNELS[p].label}</span></span>`;

/** Vertical (9:16) or landscape (16:9) preview; opens the player sheet. */
export const videoCard = (v, { shape } = {}) => {
  const s = shape || (v.platform === 'tiktok' ? 'vert' : 'land');
  return `
  <button class="vcard vcard--${s} press" type="button" data-video="${v.id}" aria-label="Play video: ${esc(v.title)} (${CHANNELS[v.platform].label}, ${v.duration})">
    <div class="vcard__frame ph">
      ${img(v.thumbId, s === 'vert' ? 540 : 960, s === 'vert' ? 960 : 540, { sizes: s === 'vert' ? '45vw' : '80vw' })}
      <div class="vcard__shade"></div>
      ${platformBadge(v.platform)}
      <span class="vcard__dur">${v.duration}</span>
      <span class="vcard__play" aria-hidden="true">${ICON.playSolid}</span>
      ${s === 'vert' ? `<span class="vcard__title">${esc(v.title)}</span>` : ''}
    </div>
    ${s === 'land' ? `<span class="vcard__caption">${esc(v.title)}</span>` : ''}
  </button>`;
};

/** Compact video row for the WATCH pane. */
export const videoRow = (v) => `
  <button class="brk brk--video press" type="button" data-video="${v.id}" aria-label="Play video: ${esc(v.title)}">
    <span class="brk__media brk__media--${v.platform} ph">${img(v.thumbId, 240, 320, { sizes: '64px' })}<span class="brk__play">${ICON.playSolid}</span></span>
    <span class="brk__text">
      <span class="brk__title">${esc(v.title)}</span>
      <span class="brk__time">${platformBadge(v.platform)}<span>${v.duration}</span></span>
    </span>
  </button>`;

/** Section of the homepage: an editorial video rail. */
export const videoSection = (platform, videos, { title, kicker } = {}) => `
  <section class="block block--video" aria-label="${esc(title)}">
    ${sectionHead(title, { kicker, icon: platform, link: '#/w/watch' })}
    ${rail(videos.map((v) => videoCard(v)), title, `rail--${platform === 'tiktok' ? 'vert' : 'land'}`)}
    <p class="note">${ICON[platform]} Representative ${CHANNELS[platform].label} content. Real IOL ${CHANNELS[platform].label} videos connect here later.</p>
  </section>`;

/* ---------------------------- behaviour ----------------------------- */
/** Fade images in as they load (also for ones already cached). */
export function hydrateImages(root) {
  root.querySelectorAll('.ph img').forEach((im) => {
    if (im.complete && im.naturalWidth) im.classList.add('is-loaded');
  });
}
document.addEventListener('load', (e) => {
  if (e.target.tagName === 'IMG') e.target.classList.add('is-loaded');
}, true);
document.addEventListener('error', (e) => {
  if (e.target.tagName === 'IMG') e.target.classList.add('is-loaded', 'is-broken');
}, true);

/** Arrow buttons scroll the rail that follows their section head. */
export function bindRails(root) {
  root.querySelectorAll('[data-rail-prev],[data-rail-next]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const railEl = btn.closest('.block')?.querySelector('.rail');
      if (!railEl) return;
      const dir = btn.hasAttribute('data-rail-next') ? 1 : -1;
      railEl.scrollBy({ left: dir * railEl.clientWidth * 0.8, behavior: 'smooth' });
    });
  });
}

/** BREAKING NEWS / WATCH switcher: tabs and swipe stay in sync. */
export function bindSwitcher(root) {
  root.querySelectorAll('.bw').forEach((bw) => {
    const panes = bw.querySelector('.bw__panes');
    const tabs = [...bw.querySelectorAll('[role="tab"]')];
    const ink = bw.querySelector('.bw__ink');
    const select = (i, focus = false) => {
      tabs.forEach((t, k) => {
        t.setAttribute('aria-selected', String(k === i));
        t.tabIndex = k === i ? 0 : -1;
      });
      const t = tabs[i];
      ink.style.transform = `translateX(${t.offsetLeft}px)`;
      ink.style.width = `${t.offsetWidth}px`;
      bw.querySelectorAll('[role="tabpanel"]').forEach((p, k) => p.toggleAttribute('inert', k !== i));
      if (focus) t.focus();
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => {
        panes.scrollTo({ left: i * panes.clientWidth, behavior: 'smooth' });
        select(i);
      });
      t.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        const n = (i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
        panes.scrollTo({ left: n * panes.clientWidth, behavior: 'smooth' });
        select(n, true);
      });
    });
    let raf = 0;
    panes.addEventListener('scroll', () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => select(Math.round(panes.scrollLeft / panes.clientWidth)));
    }, { passive: true });
    requestAnimationFrame(() => select(0));
    window.addEventListener('resize', () => select(Math.round(panes.scrollLeft / panes.clientWidth)));
  });
}

/**
 * Swipe guard: a horizontal drag inside a carousel must never open a story.
 * Browsers usually cancel the click after a pan, but not reliably on every
 * device or with mouse drags, so suppress clicks that follow movement.
 */
let down = null;
let moved = false;
document.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; moved = false; }, { passive: true, capture: true });
document.addEventListener('pointermove', (e) => {
  if (down && (Math.abs(e.clientX - down.x) > 10 || Math.abs(e.clientY - down.y) > 10)) moved = true;
}, { passive: true, capture: true });
document.addEventListener('click', (e) => {
  if (moved && e.target.closest('.rail, .bw__panes')) { e.preventDefault(); e.stopPropagation(); }
  moved = false; down = null;
}, true);
