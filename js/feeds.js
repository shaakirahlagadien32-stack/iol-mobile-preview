/**
 * Video feed adapters.
 *
 * The UI only ever talks to `getVideos(platform)`, which resolves to a list of
 * normalised video objects:
 *   { id, platform: 'youtube' | 'tiktok', title, duration, thumb, url, embedUrl, placeholder }
 *
 * PROTOTYPE: the adapters below return clearly-labelled representative
 * placeholders. No IOL account is connected and no API is called.
 * To go live, replace `placeholderAdapter` with an adapter that reads a
 * server-side cache of the YouTube Data API (channel uploads playlist) and the
 * TikTok Display/oEmbed API, so API keys never reach the browser.
 */
import { IMG } from './data.js';

export const CHANNELS = {
  youtube: { label: 'YouTube', url: 'https://www.youtube.com/channel/UCeQFd7S6urAw6mm0kS4xuhg' },
  tiktok: { label: 'TikTok', url: 'https://www.tiktok.com/@iolnews' },
};

const V = (platform, id, title, duration, img, story) => ({
  id, platform, title, duration, story, thumbId: img,
  thumb: platform === 'tiktok' ? IMG(img, 540, 960) : IMG(img, 960, 540),
  url: CHANNELS[platform].url,
  embedUrl: null, // set by a live adapter
  placeholder: true,
});

const PLACEHOLDERS = {
  youtube: [
    V('youtube', 'yt-councils', 'Weekend explainer: how municipal councils work', '4:12', 1081, 'how-councils-work'),
    V('youtube', 'yt-roastery', 'Inside a Joburg coffee roastery', '6:05', 1060, 'joburg-coffee-roasters'),
    V('youtube', 'yt-berg', 'The Drakensberg in sixty seconds', '1:00', 1018, 'drakensberg-weekend'),
    V('youtube', 'yt-braai', 'Matchday: building the perfect braai', '8:30', 35, 'sports-braai-watch-party'),
    V('youtube', 'yt-studio', 'Studio session: the anatomy of an amapiano track', '9:48', 39, 'amapiano-global'),
    V('youtube', 'yt-carcheck', 'Road-trip car check, step by step', '5:21', 88, 'pre-holiday-car-check'),
    V('youtube', 'yt-karoo', 'Karoo nights: a stargazing primer', '7:02', 46, 'karoo-stargazing'),
    V('youtube', 'yt-makers', 'Makers’ market: meet the small-business owners', '5:44', 42, 'weekend-market-makers'),
  ],
  tiktok: [
    V('tiktok', 'tt-lunch', 'Three Sunday lunch ideas in 30 seconds', '0:30', 1080, 'slow-sunday-lunch'),
    V('tiktok', 'tt-berg-pack', 'What to pack for a Berg hike', '0:45', 1018, 'drakensberg-weekend'),
    V('tiktok', 'tt-coffee', 'Pour-over, explained fast', '0:38', 1060, 'joburg-coffee-roasters'),
    V('tiktok', 'tt-fit', 'One shirt, three weekend looks', '0:27', 21, 'summer-wardrobe'),
    V('tiktok', 'tt-vinyl', 'Crate-digging rules', '0:41', 39, 'vinyl-revival'),
    V('tiktok', 'tt-parkrun', 'Your first parkrun in 40 seconds', '0:40', 17, 'parkrun-first-timer'),
    V('tiktok', 'tt-safari', 'Game-drive etiquette', '0:52', 1074, 'first-self-drive-safari'),
    V('tiktok', 'tt-sim', 'Lock down your SIM in four steps', '0:35', 1, 'sim-swap-guide'),
  ],
};

const placeholderAdapter = {
  async getVideos(platform) {
    return PLACEHOLDERS[platform] || [];
  },
};

let adapter = placeholderAdapter;
export const setVideoAdapter = (a) => { adapter = a; };

/** Synchronous access for first paint; live adapters should hydrate via getVideos. */
export const videosSync = (platform) => PLACEHOLDERS[platform] || [];
export const videoById = (id) => [...PLACEHOLDERS.youtube, ...PLACEHOLDERS.tiktok].find((v) => v.id === id);
export const getVideos = (platform) => adapter.getVideos(platform);
