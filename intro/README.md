# IOL opening animation: editorial photos

The app opens with the IOL brand animation (about 5 s):
1. **0–3.75 s, in 3D:** 21 large photo cards, cut from the pictures listed here, run nose to tail along one track: flat across the screen, then curving into a tight 3D coil, each card bending to follow the curve. The coil then unspools in order, each card gliding onto its tile as a clean mosaic while the camera pulls back. The formation turns out to be the red element of the IOL logo; it turns red and becomes the solid shape.
2. **3.75–4.55 s:** the white I, O and L rise in and the complete logo holds.
3. **4.55–5.0 s:** the logo lands in the header and the homepage is revealed.

The editorial team supplies and updates the pictures **without touching code or rebuilding anything**.

## Updating the footage

1. Put the files in `intro/media/` (or use full URLs on the IOL image CDN).
2. Edit `intro/montage.json`: fill in `src` for each item you want to use.
3. **Bump `version`** (for example `"1"` → `"2"`). Every device then fetches the new set once and drops the old one.

Items with an empty `src` or `"enabled": false` are ignored.

```json
{
  "version": "2",
  "settings": { "maxFrames": 24, "order": "shuffle" },
  "items": [
    { "id": "rugby-01", "category": "rugby", "type": "image",
      "src": "intro/media/rugby-01.jpg", "focal": "50% 35%", "credit": "Photographer / IOL" },
    { "id": "music-01", "category": "music", "type": "video",
      "src": "intro/media/music-01.mp4", "poster": "intro/media/music-01.jpg" }
  ]
}
```

| Field | Meaning |
|---|---|
| `id` | Unique name (used in logs). |
| `category` | `breaking-news`, `sa-news`, `football`, `rugby`, `cricket`, `other-sport`, `entertainment`, `movies-tv`, `music`, `motoring`, `tech`, `gaming`, `lifestyle`, `food-fashion`, `travel-culture`. When there are more items than `maxFrames`, each launch picks one per category first, so the mix stays varied. |
| `type` | `image` (default) or `video`. The cards are stills, so a video item shows its `poster`. |
| `src` | The file path (relative to the app) or a full URL. A URL on another domain must allow CORS. |
| `poster` | Video only: the still the cards use. **Required** for a video item. |
| `focal` | The part of the picture to keep when it is cropped to a card (3:2), for example `"50% 35%"` (x y). |
| `hero`, `pin` | `true` puts the item in every launch (for a big story of the day). |
| `enabled` | `false` takes the item out without deleting it. |
| `settings.maxFrames` | How many pictures to use per launch (up to 24). There are 21 cards, so with fewer pictures some repeat (never side by side). |
| `settings.order` | `shuffle` (default; a different mix each launch) or `manifest` (file order). |

## Asset guidelines

- **Images:** landscape 3:2, **at least 1024×683**, JPEG or WebP, **≤ 200 KB**. Each card shows a 3:2 crop around `focal`. Cards are small and fast, so pick bold, colourful pictures with one clear subject; dark or busy pictures read as noise. Pictures with headlines, logos or text burnt in do not work.
- Aim for **21 pictures** (one per card) across the categories. With fewer than 3 available, the cards fill in with crimson and black plates.
- **Video:** only the `poster` is used.
- Use only IOL-owned or properly licensed editorial material. Add the credit in `credit`.
- Avoid pictures dominated by bright white, so the black scene does not flash.

## How loading works

- On launch, the list is fetched with a 0.9 s timeout. The scene waits on black for up to 0.9 s for the pictures, then starts with whatever has decoded. Anything late, missing or broken is skipped; if no pictures are ready, the cards carry crimson and black plates. **The homepage is never held up.**
- Files are stored in the browser's Cache Storage (`iol-intro-<version>`), so they download **once**, not on every launch. After the intro, the remaining items are fetched in idle time for next time.

## When it plays

- Once per app launch (browser session), in **both weekday and weekend** modes.
- Not when navigating, opening articles or reloading in the same session.
- Not when the app is opened straight onto an article link (`#/a/...`).
- Reduced-motion users get a short, still fade of the logo (no flight, no movement).
- Devices without WebGL skip the 3D scene: the red element fades in, then the lettering and landing play as normal.
- Tap anywhere (or press Esc) to skip to the logo landing.

Testing overrides: `?intro=1` forces it, `?intro=0` turns it off. On dev hosts, `?intro=demo` (or **DEV → Intro (demo)**) runs it with the prototype's placeholder photos from `montage.demo.json`. Those are **not** IOL footage and must never ship.
