/**
 * Page renderers. Weekend pages follow the Blocksy "Daily News" reference
 * (lead story, breaking list, trending thumbnails) re-composed for a phone:
 * immersive hero -> Breaking/Watch switcher -> Trending carousel -> magazine
 * sections with video rails between them.
 */
import { STORIES, EVENTS, WEEKDAY_NAV, WEEKEND_NAV, SECTION_CATEGORY, byId, byCat, pick } from './data.js';
import { EDITIONS, weekendDates } from './edition.js';
import { clock } from './schedule.js';
import { videosSync } from './feeds.js';
import { ICON } from './icons.js';
import { storeHTML } from './header.js';
import {
  esc, img, meta, sectionHead, rowCard, photoCard, tileCard, posterCard, wideCard, textCard,
  eventCard, rail, videoCard, videoRow, videoSection, catLabel,
} from './components.js';

const YT = () => videosSync('youtube');
/** Events re-dated to the current SAST weekend (representative listings). */
const EVS = () => { const d = weekendDates(clock.now()); return EVENTS.map((e) => ({ ...e, ...d[e.weekday] })); };
const TT = () => videosSync('tiktok');
const block = (name, inner, extra = '') => `<section class="block block--${name}" ${extra}>${inner}</section>`;

/* ===================================================================
   WEEKEND HOME
   =================================================================== */
function hero(s, ed) {
  return `
  <section class="hero" aria-label="${esc(ed.heroLabel)}">
    <a class="hero__link" href="#/a/${s.id}" data-story="${s.id}">
      <div class="hero__media ph" data-shared="${s.id}" data-hero>${img(s.img, 1200, 1500, { eager: true, sizes: '100vw' })}</div>
      <div class="hero__shade"></div>
      <div class="hero__body">
        <span class="label label--hot">${ICON.bolt}${esc(ed.heroLabel)}</span>
        <h1 class="hero__title">${esc(s.title)}</h1>
        <p class="hero__dek">${esc(s.dek)}</p>
        ${meta(s)}
      </div>
    </a>
    <p class="hero__edition"><span></span>${esc(ed.eyebrow)}</p>
  </section>`;
}

function breakingWatch(ids, heroId, { more = '#/w/news', watch = '#/w/watch' } = {}) {
  const stories = pick(...ids).filter((s) => s.id !== heroId).slice(0, 5);
  const vids = [TT()[0], YT()[0], TT()[1], YT()[1], TT()[2]];
  return `
  <section class="bw" aria-label="Breaking news and video">
    <div class="bw__tabs" role="tablist" aria-label="Breaking news or watch">
      <button role="tab" id="bwt-0" aria-controls="bwp-0" aria-selected="true" type="button"><span class="live-dot"></span>Breaking News</button>
      <button role="tab" id="bwt-1" aria-controls="bwp-1" aria-selected="false" tabindex="-1" type="button">${ICON.playSolid}Watch</button>
      <span class="bw__ink" aria-hidden="true"></span>
    </div>
    <div class="bw__panes">
      <div class="bw__pane" role="tabpanel" id="bwp-0" aria-labelledby="bwt-0">
        ${stories.map((s) => `
          <a class="brk press" href="#/a/${s.id}" data-story="${s.id}">
            <span class="brk__media ph" data-shared="${s.id}">${img(s.img, 200, 200, { sizes: '64px' })}</span>
            <span class="brk__text">
              <span class="brk__title">${esc(s.title)}</span>
              <span class="brk__time">${ICON.clock}<time>${esc(s.time)}</time><span class="brk__cat">${catLabel(s.cat)}</span></span>
            </span>
          </a>`).join('')}
        <a class="bw__more" href="${more}">All breaking news ${ICON.arrowRight}</a>
      </div>
      <div class="bw__pane" role="tabpanel" id="bwp-1" aria-labelledby="bwt-1" inert>
        ${vids.map(videoRow).join('')}
        ${watch ? `<a class="bw__more" href="${watch}">Open Watch ${ICON.arrowRight}</a>` : ''}
      </div>
    </div>
  </section>`;
}

function trending(ids) {
  return block('trending', `
    ${sectionHead('Trending now', { icon: 'trend', arrows: true })}
    ${rail(pick(...ids).map((s, i) => tileCard(s, { num: i + 1 })), 'Trending now', 'rail--tiles')}`);
}

const appBanner = () => `
  <section class="appband" id="app" aria-label="Download the IOL app">
    <div class="appband__inner">
      <span class="sh__kicker">The IOL app</span>
      <h2>Take the Weekend with you</h2>
      <p>Breaking alerts, saved stories and video, all in one place.</p>
      <div class="store-row">${storeHTML()}</div>
    </div>
  </section>`;

const WEEK_AHEAD = [
  ['Mon', 'Council meetings resume: how to follow along', 'how-councils-work'],
  ['Tue', 'Month-end check: your payslip, explained', 'understanding-payslip'],
  ['Wed', 'The weather outlook for the week', 'weather-warning-levels'],
  ['Thu', 'New local releases hitting streaming', 'streaming-saturday'],
  ['Fri', 'Next weekend’s markets open for bookings', 'weekend-market-makers'],
];

const BLOCKS = {
  more: (ed) => {
    const [first, ...rest] = pick(...ed.more);
    return block('more', `${sectionHead('More stories', { kicker: 'Keep reading' })}
      ${wideCard(first)}<div class="rows">${rest.map((s) => rowCard(s)).join('')}</div>`);
  },
  preview: () => block('preview', `${sectionHead('Your weekend, sorted', { kicker: 'Weekend preview', link: '#/w/events' })}
    <div class="daychips" aria-hidden="true"><span class="is-on">Tonight</span><span>Saturday</span><span>Sunday</span></div>
    ${rail([...EVS()].sort((a, b) => ['Fri', 'Sat', 'Sun'].indexOf(a.weekday) - ['Fri', 'Sat', 'Sun'].indexOf(b.weekday)).map(eventCard), 'Weekend preview', 'rail--events')}`),
  recap: (ed) => block('recap', `${sectionHead('The week in review', { kicker: 'Sunday recap' })}
    <div class="rows rows--numbered">${pick(...ed.recap).map((s, i) => rowCard(s, { num: i + 1 })).join('')}</div>`),
  analysis: (ed) => block('analysis', `${sectionHead('Analysis & opinion', { kicker: 'Take your time' })}
    ${rail(pick(...ed.analysis).map((s) => textCard(s, { quote: true })), 'Analysis and opinion', 'rail--text')}`),
  ahead: () => block('ahead', `${sectionHead('The week ahead', { kicker: 'Plan your week' })}
    <ol class="timeline">${WEEK_AHEAD.map(([d, t, id]) => `
      <li><a class="timeline__item press" href="#/a/${id}" data-story="${id}"><span class="timeline__day">${d}</span><span class="timeline__text">${esc(t)}</span>${ICON.chevRight}</a></li>`).join('')}</ol>`),
  lifestyle: () => {
    const [lead, ...rest] = byCat('lifestyle');
    return block('lifestyle', `${sectionHead('Lifestyle', { kicker: 'Slow down', link: '#/w/lifestyle' })}
      <div class="pad">${photoCard(lead)}</div>
      ${rail(rest.map((s) => tileCard(s)), 'More lifestyle', 'rail--tiles')}`);
  },
  entertainment: () => block('entertainment', `${sectionHead('Entertainment', { kicker: 'Watch, listen, talk', link: '#/w/entertainment' })}
    ${rail(byCat('entertainment').map((s) => posterCard(s)), 'Entertainment', 'rail--posters')}`),
  events: () => block('events', `${sectionHead('Events', { kicker: 'Where to be', link: '#/w/events' })}
    ${rail(EVS().map(eventCard), 'Events this weekend', 'rail--events')}`),
  sport: () => {
    const [lead, ...rest] = byCat('sport');
    return block('sport', `${sectionHead('Sport', { kicker: 'Matchday & more', link: '#/w/sport' })}
      ${wideCard(lead, { label: 'Sport' })}
      <div class="rows rows--numbered">${rest.slice(0, 3).map((s, i) => rowCard(s, { num: i + 1 })).join('')}</div>`);
  },
  culture: () => {
    const [lead, a, b] = byCat('culture');
    return block('culture', `${sectionHead('Culture', { kicker: 'Art & heritage', link: '#/w/culture' })}
      <div class="pad">${photoCard(lead, { ratio: 'wide' })}</div>
      <div class="pad textpair">${textCard(a)}${textCard(b)}</div>`);
  },
  discover: () => block('discover', `${sectionHead('Discover South Africa', { kicker: 'Get out there', link: '#/w/discover' })}
    ${rail(byCat('discover').map((s) => posterCard(s, { big: true })), 'Discover South Africa', 'rail--discover')}`),
  'video:youtube': () => videoSection('youtube', YT(), { title: 'IOL on YouTube', kicker: 'Watch' }),
  'video:tiktok': () => videoSection('tiktok', TT(), { title: 'IOL on TikTok', kicker: 'Short & sharp' }),
};

export function weekendHome(edKey) {
  const ed = EDITIONS[edKey];
  const blocks = ed.order.map((k) => BLOCKS[k](ed));
  blocks.splice(4, 0, appBanner());
  return `
  <div class="we-home" data-edition="${ed.key}">
    ${hero(byId[ed.hero], ed)}
    ${breakingWatch(ed.breaking, ed.hero)}
    <div class="edition-intro"><span class="sh__kicker">${esc(ed.name)}</span><p>${esc(ed.intro)}</p></div>
    ${trending(ed.trending)}
    ${blocks.join('')}
  </div>`;
}

/* ===================================================================
   WEEKEND SECTION PAGES
   =================================================================== */
const SECTION_CATS = {
  discover: ['discover'], news: ['news', 'politics', 'business', 'tech', 'motoring'],
  lifestyle: ['lifestyle'], entertainment: ['entertainment'], culture: ['culture', 'opinion'], sport: ['sport'],
};

function pageHead(title, kicker, sub) {
  return `<header class="pagehead"><span class="sh__kicker">${esc(kicker)}</span><h1>${esc(title)}</h1>${sub ? `<p>${esc(sub)}</p>` : ''}</header>`;
}

function storyPage(stories, { title, kicker, sub, platform = 'tiktok' }) {
  const [lead, ...rest] = stories;
  if (!lead) return `${pageHead(title, kicker, sub)}<p class="empty">Stories for this section will appear here.</p>`;
  const vids = platform === 'tiktok' ? TT() : YT();
  return `
    ${pageHead(title, kicker, sub)}
    <div class="pad">${photoCard(lead, { label: 'Top story' })}</div>
    <div class="rows">${rest.slice(0, 3).map((s) => rowCard(s)).join('')}</div>
    ${videoSection(platform, vids, { title: `Watch: ${title}`, kicker: 'Video' })}
    ${rest.length > 3 ? block('more', `${sectionHead('More in ' + title)}${rail(rest.slice(3).map((s) => tileCard(s)), 'More stories', 'rail--tiles')}`) : ''}
    ${rest.length > 6 ? `<div class="rows">${rest.slice(6).map((s) => rowCard(s)).join('')}</div>` : ''}`;
}

export function weekendSection(slug) {
  const nav = WEEKEND_NAV.find((t) => t.slug === slug);
  if (!nav) return null;
  if (slug === 'watch') return watchPage();
  if (slug === 'events') return eventsPage();
  const cats = SECTION_CATS[slug];
  const stories = STORIES.filter((s) => cats.includes(s.cat));
  return `<div class="we-page">${storyPage(stories, { title: nav.label, kicker: 'The Weekend', sub: nav.kicker, platform: slug === 'news' || slug === 'sport' ? 'youtube' : 'tiktok' })}</div>`;
}

function eventsPage() {
  const days = ['Fri', 'Sat', 'Sun'];
  return `<div class="we-page">
    ${pageHead('Events', 'The Weekend', 'Representative listings. Where to be this weekend.')}
    ${days.map((d) => {
      const list = EVS().filter((e) => e.weekday === d);
      return `<section class="block"><h2 class="dayhead">${{ Fri: 'Friday', Sat: 'Saturday', Sun: 'Sunday' }[d]}</h2>
        <div class="evlist">${list.map((e) => `
          <a class="evrow press" href="#/a/${e.story}" data-story="${e.story}">
            <span class="event__date event__date--inline"><b>${e.day}</b>${e.month}</span>
            <span class="evrow__text"><span class="tile__cat">${esc(e.type)}</span><span class="evrow__title">${esc(e.title)}</span><span class="event__where">${ICON.pin}${esc(e.city)}</span></span>
            <span class="ph evrow__media" data-shared="${e.story}">${img(e.img, 240, 240, { sizes: '84px' })}</span>
          </a>`).join('')}</div></section>`;
    }).join('')}
  </div>`;
}

function watchPage() {
  const [feature, ...yt] = YT();
  return `<div class="we-page we-watch">
    ${pageHead('Watch', 'IOL video', 'Representative YouTube and TikTok content. Real IOL feeds connect here later.')}
    <div class="pad">${videoCard(feature, { shape: 'land' })}</div>
    ${videoSection('tiktok', TT(), { title: 'TikTok', kicker: 'Vertical' })}
    ${videoSection('youtube', yt, { title: 'YouTube', kicker: 'Explainers & features' })}
    <section class="block">${sectionHead('Shorts', { kicker: 'Quick watch', icon: 'youtube' })}
      ${rail(yt.map((v) => videoCard(v, { shape: 'vert' })), 'YouTube shorts', 'rail--vert')}</section>
  </div>`;
}

/* ===================================================================
   WEEKDAY SECTION (from the burger) — rendered in the current mode
   =================================================================== */
function sectionInfo(slug, sub) {
  const top = WEEKDAY_NAV.find((s) => s.slug === slug);
  if (!top) return null;
  const child = sub ? top.children.find(([, c]) => c === sub) : null;
  const cat = SECTION_CATEGORY[slug] || 'news';
  return { top, child, cat, title: child ? child[0] : top.label };
}

export function weekdaySectionInWeekend(slug, sub) {
  const info = sectionInfo(slug, sub);
  if (!info) return null;
  const stories = byCat(info.cat);
  const fill = stories.length < 4 ? [...stories, ...STORIES.filter((s) => s.cat === 'news')] : stories;
  return `<div class="we-page">
    ${subnav(info)}
    ${storyPage(fill, { title: info.title, kicker: info.child ? info.top.label : 'Weekday section', platform: 'youtube' })}
  </div>`;
}

const subnav = ({ top, child }) => top.children.length ? `<nav class="subnav" aria-label="${esc(top.label)} sections">
  <a href="#/section/${top.slug}" class="${child ? '' : 'is-active'}">All ${esc(top.label)}</a>
  ${top.children.map(([l, c]) => `<a href="#/section/${top.slug}/${c}" class="${child && child[1] === c ? 'is-active' : ''}">${esc(l)}</a>`).join('')}
</nav>` : '';

/* ===================================================================
   WEEKDAY (stand-in for the existing IOL mobile site)
   =================================================================== */
const wdCard = (s) => `
  <a class="wd-card press" href="#/a/${s.id}" data-story="${s.id}">
    <div class="ph wd-card__media" data-shared="${s.id}">${img(s.img, 800, 450, { sizes: '100vw' })}</div>
    <h3>${esc(s.title)}</h3>
    <p class="wd-by">IOL Reporter | Published ${esc(s.time)}</p>
  </a>`;
const wdRow = (s) => `
  <a class="wd-row press" href="#/a/${s.id}" data-story="${s.id}">
    <div class="ph wd-row__media" data-shared="${s.id}">${img(s.img, 320, 220, { sizes: '120px' })}</div>
    <div><h3>${esc(s.title)}</h3><p class="wd-by"><time>${esc(s.time)}</time></p></div>
  </a>`;
const wdHead = (t, link, { arrows, live } = {}) => `<div class="wd-h"><h2><i></i>${esc(t)}${live ? '<span class="live-dot" aria-hidden="true"></span>' : ''}</h2>${
  arrows ? `<div class="sh__arrows"><button class="arrow" type="button" data-rail-prev aria-label="Previous">${ICON.chevLeft}</button><button class="arrow" type="button" data-rail-next aria-label="Next">${ICON.chevRight}</button></div>` : ''}${
  link ? `<a href="${link}">More ${ICON.chevRight}</a>` : ''}</div>`;

/** Weekday carousel block: same rail behaviour (snap, arrows, swipe guard, morph) as the Weekend. */
const wdRail = (title, cards, cls, opts = {}) =>
  `<section class="block wd-block" aria-label="${esc(title)}">${wdHead(title, null, { arrows: true, ...opts })}${rail(cards, title, `${cls} wd-rail`)}</section>`;
const wdTrending = (exclude = []) => wdRail('Trending Now',
  pick('amapiano-global', 'matchday-guide', 'water-wise-homes', 'sim-swap-guide', 'coalition-agreements', 'streaming-saturday', 'parkrun-first-timer')
    .filter((s) => s && !exclude.includes(s.id)).map((s, i) => tileCard(s, { num: i + 1 })), 'rail--tiles');
const wdVideo = () => `<section class="block wd-block" aria-label="IOL Video">${wdHead('IOL Video', null, { arrows: true })}${
  rail(YT().map((v) => videoCard(v)), 'IOL Video', 'rail--land wd-rail')}</section>`;
/** TikTok shorts: vertical rail, opens the same full-screen swipe player as the Weekend. */
const wdShorts = () => wdRail('IOL on TikTok', TT().map((v) => videoCard(v)), 'rail--vert');
const wdOpinion = () => wdRail('Opinion & Analysis', [...byCat('opinion'), ...byCat('politics')].slice(0, 5).map((s) => textCard(s, { quote: true })), 'rail--text');
const wdTravel = () => wdRail('Discover South Africa', byCat('discover').map((s) => posterCard(s, { big: true })), 'rail--discover');
const wdPicks = () => wdRail("Editor's Picks",
  [...byCat('lifestyle'), ...byCat('entertainment')].slice(0, 6).map((s) => tileCard(s, { shape: 'port' })), 'rail--tiles rail--port');

export function weekdayHome() {
  const lead = byId['council-first-100-days'];
  const top = pick('switching-banks', 'how-councils-work', 'matchday-guide', 'amapiano-global');
  const latest = pick('road-trip-checklist', 'weather-warning-levels', 'water-wise-homes', 'coalition-agreements', 'sim-swap-guide', 'pre-holiday-car-check');
  const sections = [['News', 'news', 'news'], ['Politics', 'politics', 'politics'], ['Business', 'business', 'business'], ['Sport', 'sport', 'sport'], ['Entertainment', 'entertainment', 'entertainment'], ['Lifestyle', 'lifestyle', 'lifestyle']];
  return `
  <div class="wd">
    <div class="wd-ad" aria-hidden="true"><small>Advertisement</small><span>Ad placement</span></div>
    ${wdHead('Top Stories')}
    <a class="wd-lead press" href="#/a/${lead.id}" data-story="${lead.id}">
      <div class="ph wd-lead__media" data-shared="${lead.id}">${img(lead.img, 900, 900, { eager: true, sizes: '100vw' })}</div>
      <div class="wd-lead__cap"><span class="wd-lead__by">IOL Reporter | Published ${esc(lead.time)}</span><h1><span>${esc(lead.title)}</span></h1></div>
    </a>
    <div class="wd-list">${top.map(wdCard).join('')}</div>
    ${wdTrending()}
    ${wdHead('Latest News', null, { live: true })}
    <div class="wd-bw">${breakingWatch(latest.map((s) => s.id), lead.id, { more: '#/section/news', watch: null })}</div>
    ${sections.map(([label, slug, cat], i) => {
      const [a, ...rest] = byCat(cat);
      const sec = `<section class="wd-sec">${wdHead(label, `#/section/${slug}`)}${wdCard(a)}<div class="wd-panel">${rest.slice(0, 3).map(wdRow).join('')}</div></section>`;
      return sec + ([wdOpinion, null, wdVideo, wdShorts, wdPicks, wdTravel][i]?.() || '');
    }).join('')}
  </div>`;
}

export function weekdaySection(slug, sub) {
  const info = sectionInfo(slug, sub);
  if (!info) return null;
  const stories = byCat(info.cat);
  const fill = stories.length < 4 ? [...stories, ...byCat('news')] : stories;
  const [a, ...rest] = fill;
  return `
  <div class="wd">
    <p class="wd-crumbs"><a href="#/">Home</a> / <a href="#/section/${info.top.slug}">${esc(info.top.label)}</a>${info.child ? ` / ${esc(info.child[0])}` : ''}</p>
    ${wdHead(info.title)}
    ${subnav(info)}
    ${wdCard(a)}
    <div class="wd-panel">${rest.slice(0, 4).map(wdRow).join('')}</div>
    ${slug === 'news' || slug === 'sport' || slug === 'politics' || slug === 'business' ? wdVideo() : wdShorts()}
    ${rest.length > 4 ? `<div class="wd-panel">${rest.slice(4).map(wdRow).join('')}</div>` : ''}
    ${wdTrending(fill.map((x) => x.id))}
  </div>`;
}

export const notFound = () => `<div class="we-page">${pageHead('Page not found', 'IOL', 'This prototype page does not exist.')}<p class="pad"><a class="btn" href="#/">Back to the homepage</a></p></div>`;
