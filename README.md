# KeepWatching

Enjoy a cleaner, uninterrupted viewing experience on video sites.

A browser extension built with [WXT](https://wxt.dev) + React + TypeScript +
Tailwind CSS v4 that skips video ads, hides banner/overlay ads and silences the
player while an ad is playing.

## Features

- Skip video ads: clicks the skip button as soon as it appears and fast-forwards
  unskippable pre-roll / mid-roll ads
- Hide banner ads: masthead, sidebar, in-feed and in-player overlay ads
- Mute during ads: silences the player while an ad plays, then restores
- Hide Shorts (opt-in): removes Shorts shelves, cards and tabs across the site
  and opens `/shorts/` links as normal videos on the watch page
- `MutationObserver` + polling for dynamically injected ads (SPA friendly)
- Preventive ad removal: ad data is stripped from the player payloads before
  the player reads them, so no ad slot is ever created (avoids anti-adblock)
- Runs only on sites you add: the content scripts are registered at runtime
  for the site list (`youtube.com` by default), and adding another site asks
  for access to just that domain
- Global on/off switch and per-feature toggles
- Block statistics and toolbar badge
- Works on watch pages, Shorts, home feed, search and channel pages
- Stack: MV3, WXT 0.21, React 19, Vite 8, Tailwind v4

## Requirements

- Node.js 20+
- pnpm

## Development

```sh
pnpm install
pnpm dev
```

The browser opens automatically with the extension loaded and supports HMR.

```sh
pnpm dev:firefox   # Firefox
```

## Build

```sh
pnpm build         # build for Chrome
pnpm build:firefox

pnpm zip           # package for release
```

Output goes to `.output/`; the unpacked extension lives in `.output/chrome-mv3/`
(load it via `chrome://extensions` → enable Developer mode → Load unpacked).

## Project Structure

```plaintext
entrypoints/       # entrypoints (background / content / popup / options)
components/        # React components
hooks/             # React hooks
utils/             # storage and settings
public/icon/       # icons
```

### Site list

Browsers do not let an extension inject scripts into arbitrary sites without
permission, so the content scripts are **not** declared in the manifest. The
site list (`utils/sites.ts`, stored as `local:activeSites`) drives runtime
registration: `entrypoints/background.ts` unregisters and re-registers
`content-scripts/content.js` (and the MAIN-world patch for YouTube) whenever
the list changes, on install and at startup. Sites are stored as bare domains,
so `youtube.com` also covers `www.youtube.com` and `m.youtube.com`. Adding a
site from the options page requests the host permission for that domain only;
removing a site stops the scripts on the next page load.

Ad handling happens in the content script (`entrypoints/content.ts`): a small
style sheet hides ad containers on the page while a timer and a
`MutationObserver` detect `.ad-showing`, click skip buttons and fast-forward
the player. Settings are storage-backed in `utils/settings.ts` and shared by the
popup, options page and background script.

### Anti-adblock

Reacting to ads after they render is what YouTube's anti-adblock system detects.
`entrypoints/youtube-main.content.ts` runs in the page's **MAIN world** at
`document_start` and strips ad and enforcement fields (`adPlacements`,
`playerAds`, `adSlots`, `enforcementMessageViewModel`, ...) from YouTube's own
API payloads *before* the player reads them, by patching `JSON.parse`,
`Response.prototype.json` and the `ytInitialPlayerResponse` / `ytInitialData`
setters. With no ad slot ever created there is nothing to detect. As a safety
net, the isolated content script also removes the enforcement dialog
(`ytd-enforcement-message-view-model`) and its overlay backdrop.

## Notes

This project is for educational/demo purposes. Video sites change their ad
markup regularly; the selectors in `entrypoints/content.ts` cover common cases
and can be extended as needed.

## License

Licensed under the [GNU Affero General Public License v3.0 or later](./LICENSE)
(AGPL-3.0-or-later).

Copyright (C) 2026 Daniel Zhang

This program is free software: you can redistribute it and/or modify it under
the terms of the GNU Affero General Public License as published by the Free
Software Foundation, either version 3 of the License, or (at your option) any
later version. It is distributed in the hope that it will be useful, but WITHOUT
ANY WARRANTY; without even the implied warranty of MERCHANTABILITY or FITNESS
FOR A PARTICULAR PURPOSE.
