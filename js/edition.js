/**
 * Weekend editions: the layout stays the same all weekend, but which stories
 * lead and the order of sections follow the day (SAST).
 *
 * Representative placeholder content only.
 */
import { sastParts } from './schedule.js';

/** fri | sat | sun. Monday before 06:00 is the tail of the Sunday edition. */
export function editionKeyAt(date) {
  const { dow } = sastParts(date);
  if (dow === 5) return 'fri';
  if (dow === 6) return 'sat';
  return 'sun';
}

export const EDITIONS = {
  fri: {
    key: 'fri',
    name: 'Friday Night',
    eyebrow: 'Friday night edition',
    intro: 'The biggest developing stories, what’s trending, and your weekend preview.',
    hero: 'road-trip-checklist',
    heroLabel: 'Top story',
    breaking: ['road-trip-checklist', 'how-councils-work', 'council-first-100-days', 'weather-warning-levels', 'switching-banks', 'water-wise-homes'],
    trending: ['amapiano-global', 'streaming-saturday', 'matchday-guide', 'drakensberg-weekend', 'summer-wardrobe', 'sim-swap-guide'],
    more: ['coalition-agreements', 'water-wise-homes', 'park-volunteers', 'weekend-market-makers', 'pre-holiday-car-check'],
    order: ['more', 'preview', 'video:youtube', 'entertainment', 'events', 'video:tiktok', 'sport', 'lifestyle', 'culture', 'discover'],
  },
  sat: {
    key: 'sat',
    name: 'Saturday',
    eyebrow: 'Saturday edition',
    intro: 'Slow mornings, big matches, good food and where to be today.',
    hero: 'drakensberg-weekend',
    heroLabel: 'Hot now',
    breaking: ['weather-warning-levels', 'road-trip-checklist', 'park-volunteers', 'council-first-100-days', 'water-wise-homes', 'how-councils-work'],
    trending: ['slow-sunday-lunch', 'parkrun-first-timer', 'vinyl-revival', 'gallery-hopping', 'joburg-coffee-roasters', 'first-self-drive-safari'],
    more: ['weekend-market-makers', 'cycling-clubs', 'small-space-living', 'classic-car-clubs', 'esports-audiences'],
    order: ['lifestyle', 'video:tiktok', 'entertainment', 'events', 'video:youtube', 'sport', 'culture', 'discover', 'more'],
  },
  sun: {
    key: 'sun',
    name: 'Sunday',
    eyebrow: 'Sunday edition',
    intro: 'The week in review, the analysis worth your time, and what’s coming next.',
    hero: 'how-a-bill-becomes-law',
    heroLabel: 'Top story',
    breaking: ['weather-warning-levels', 'how-councils-work', 'road-trip-checklist', 'coalition-agreements', 'park-volunteers', 'water-wise-homes'],
    trending: ['wellness-reset', 'book-club-picks', 'slow-sunday-lunch', 'amapiano-global', 'wine-regions-guide', 'ev-buyer-questions'],
    recap: ['council-first-100-days', 'coalition-agreements', 'switching-banks', 'amapiano-global', 'matchday-guide'],
    analysis: ['unhurried-saturday', 'local-news-weekend', 'reading-a-manifesto'],
    more: ['understanding-payslip', 'whatsapp-small-business', 'photo-backup', 'heritage-recipes', 'mpumalanga-waterfalls'],
    order: ['recap', 'analysis', 'video:youtube', 'entertainment', 'sport', 'video:tiktok', 'ahead', 'discover', 'lifestyle', 'culture', 'more'],
  },
};

/** Day/month labels for this (or the coming) weekend's Fri, Sat and Sun, in SAST. */
export function weekendDates(date) {
  const p = sastParts(date);
  // Days back to Friday: Fri 0, Sat 1, Sun 2, Mon 3; on weekdays, look ahead to the coming Friday.
  const back = { 5: 0, 6: 1, 0: 2, 1: 3 }[p.dow] ?? -(5 - p.dow);
  const fri = Date.UTC(p.year, p.month - 1, p.day - back);
  const fmt = (offset) => {
    const d = new Date(fri + offset * 86400000);
    return { day: String(d.getUTCDate()).padStart(2, '0'), month: d.toLocaleString('en-ZA', { month: 'short', timeZone: 'UTC' }) };
  };
  return { Fri: fmt(0), Sat: fmt(1), Sun: fmt(2) };
}
