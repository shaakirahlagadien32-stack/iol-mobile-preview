# IOL Weekend — Mobile Website Prototype

A working mobile-web prototype of the IOL Weekend edition. It is plain HTML, CSS and ES modules, with no build step and no dependencies.
It is separate from the desktop prototype (`../weekend-prototype/`), which is untouched.

## Run it

From the `IOL Dark` folder:

```bash
python3 serve_mobile.py 5174
```

- On this Mac: open http://localhost:5174
- On a phone: connect it to the **same Wi-Fi**, then open `http://<this Mac's LAN IP>:5174`. The server prints the LAN URL when it starts. To find the IP yourself:

  ```bash
  ipconfig getifaddr en0
  ```

  If the phone can't connect, allow incoming connections for Python in the macOS firewall prompt. Some office or guest networks block device-to-device traffic.
- In desktop Chrome, use DevTools → device toolbar (iPhone 12/14 = 390 px, SE = 375 px, and so on).

The server sends `Cache-Control: no-store`, so edits show up on reload.
The placeholder images come from picsum.photos, so the device needs internet access.

## Schedule (SAST, Africa/Johannesburg)

| Window | Mode |
|---|---|
| Mon 06:00 → Fri 17:59:59 | Weekday (standard IOL mobile) |
| Fri 18:00 → Mon 05:59:59 | Weekend |

The scheduler checks the SAST clock every second and again when the tab becomes visible. When the time crosses a boundary, the site switches live without a reload. Going into the weekend:
1. The weekday topic tabs slide left and collapse into the burger.
2. The header turns black.
3. The Weekend tabs (Discover, News, Lifestyle, Entertainment, Culture, Sport, Events, Watch) glide into a horizontally scrollable strip.

At Monday 06:00 the same sequence plays in reverse. Every weekday topic and sub-topic remains available in the burger drawer during the weekend.

The homepage edition follows the day: Friday Night, Saturday, then Sunday (which runs until Monday 06:00).

## Time testing (development hosts only)

The **DEV** pill (bottom-left) opens the time panel. It only appears on:
- `localhost`, `127.0.0.1` or `::1`
- `*.localhost`, `*.local` or `*.test`
- a bare IP address (so it works on a phone over the LAN)

On any other hostname, the dev module is never loaded. The presets fake 9–14 Dec 2026:

| Preset | `?at=` | Expected |
|---|---|---|
| Wednesday 10:00 | `wed` | Weekday |
| Friday 17:59:50 | `fri1759` | Weekday, then switches live to Weekend after about 10 s |
| Friday 18:00 | `fri1800` | Weekend (Friday Night edition) |
| Saturday 11:00 | `sat` | Weekend (Saturday edition) |
| Sunday 10:00 | `sun` | Weekend (Sunday edition: recap and week ahead) |
| Monday 05:59:50 | `mon0559` | Weekend, then switches live back to Weekday after about 10 s |
| Monday 06:00 | `mon0600` | Weekday |

Other controls:
- **Live** returns to the real clock.
- **Replay** re-runs the header transition.
- The `?at=` shortcut works too, for example http://localhost:5174/?at=fri1759.

The clock override is kept for the browser tab session only (`sessionStorage`).

## Theme

- The Weekend defaults to dark, and the header toggle switches between light and dark.
- A manual choice persists (`localStorage['iolm.theme']`) across pages and reloads for that weekend.
- The next weekend starts dark again.
- Weekday mode always uses the standard IOL design.

## Opening animation

On launch (weekday and weekend), the sequence plays in four stages (about 5 s):
1. In 3D (WebGL), 21 editorial photo cards run as one train flat across the screen, curve into a 3D coil, then unspool in order into place.
2. The camera pulls back as the cards assemble into the IOL logo's exact red element, which turns solid red.
3. The white lettering completes the logo.
4. The logo lands in the header. The photos are editorial-owned: see [`intro/README.md`](intro/README.md).

- **Code:** `js/intro.js` (timeline, media, logo, landing), `js/intro3d.js` (the WebGL scene) and `css/intro.css`, plus a small pre-paint script in the `index.html` `<head>`.
- **Testing:** `?intro=1` forces it, `?intro=0` turns it off and `?intro=demo` uses placeholder photos (dev only). The DEV panel also has **Replay intro** buttons.

## Files

```
serve_mobile.py          dev server (no-store caching, LAN URL)
.claude/launch.json      + "iol-weekend-mobile" entry (port 5174)
weekend-mobile/
  index.html             shell: header (two rows), drawer, main, footer, reader, player
  css/base.css           tokens, three themes, drawer, footer, dev panel
  css/header.css         header + animated burger/tab strips
  css/weekday.css        weekday (standard IOL) stand-in
  css/weekend.css        weekend homepage, cards, rails, section pages
  css/video.css          video cards and the full-screen vertical player
  css/article.css        article reader, shared-element ghost, toast
  js/app.js              boot, router, mode switching, theme, scheduler
  js/schedule.js         SAST time logic (copied from the desktop prototype)
  js/edition.js          Fri/Sat/Sun edition content plans
  js/header.js           header, drawer, follow popover, transform choreography
  js/views.js            page renderers (weekend home/sections, weekday)
  js/components.js       card types, carousels, switcher, swipe guard
  js/article.js          article reader + shared-element transition
  js/video.js            vertical video player (simulated playback)
  js/data.js, feeds.js   placeholder stories, events, nav, video feeds
  js/icons.js            inline SVG icons
  js/devtools.js         dev-only time controls (dynamically imported)
  js/intro.js            launch brand animation (dynamically imported)
  js/intro3d.js          its 3D scene: photo cards assembling into the red element (WebGL)
  css/intro.css          intro layers + pre-paint black
  intro/montage.json     editorial montage list (see intro/README.md)
  intro/montage.demo.json  DEV-only placeholder montage
  intro/media/           intro photos go here
```

## Connecting real content later

- **Stories:** `js/data.js` exports `STORIES`, `EVENTS` and the nav trees. Replace them with a fetch from the IOL content API that returns the same shape: `{id, title, dek, cat, img, time, read}`.
- **Video:** `js/feeds.js` holds placeholder YouTube and TikTok items behind a single provider shape, ready for a backend proxy. No API keys belong in the browser.
- **Edition curation:** `js/edition.js` lists the hero, breaking, trending and block order for each day. An editor tool could supply these.

## Known limitations

- The real IOL mobile codebase was not available, so the weekday site here is a faithful **stand-in**. Its topic strip is what animates into the burger.
- Video playback is simulated (poster, progress, slow zoom); no real players are embedded.
- The app-store and social links are placeholders (store searches / platform home pages).
- Tested in Chromium mobile emulation; not yet tested on a physical iPhone or Android device.

## Shared behaviour in weekday (regular IOL) mode

The regular IOL stand-in uses the same interaction layer as the Weekend, styled in the standard IOL look (white cards, IOL red):
- **Article morph:** every weekday card (lead, cards, list rows, carousel tiles) opens with the shared-element morph. Inside the article, the body flows up into the pinned featured image as you scroll, and Back morphs it into the original card.
- **Carousels:** the homepage has Trending Now (numbered), IOL Video (opens the vertical player) and Editor's Picks. Section pages have a Trending carousel. All of them use scroll-snap, arrow buttons and the swipe guard.
- **Mini animations:**
  - a tap-press scale on every card;
  - image fade-in and a lead-image drift on hover;
  - a pulsing live dot on Latest News;
  - section-head red bars that draw in on page entry.
