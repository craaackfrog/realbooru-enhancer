# Realbooru Enhancer

An opinionated and, arguably, rather bloated userscript for browsing Realbooru. It adds a personal feed, a full-size viewer, keyboard navigation, a command palette, infinite scroll, a phone layout and optional encrypted sync between your browsers.

Realbooru is an adult site. This script is for adults only, and it is not affiliated with Realbooru.

<img src="docs/media/grid.webp" alt="Realbooru post list with the script on: dark theme, tag sidebar and a grid of plain color gradients" width="100%">

> [!NOTE]
> **The pictures and clips on this page use placeholders.** The interface is the real script, but every thumbnail, image and video is a plain color gradient standing in for the site's actual content. The tags, counts and posts are made up too.

## Install

1. Install [Tampermonkey](https://www.tampermonkey.net/). In Chrome and other Chromium browsers, also [allow it to run user scripts](https://www.tampermonkey.net/faq.php?q=Q209).
2. Open **[realbooru-enhancer.user.js](https://raw.githubusercontent.com/craaackfrog/realbooru-enhancer/main/dist/realbooru-enhancer.user.js)** and confirm the install.
3. Open or reload Realbooru.

Tampermonkey checks the same address for updates.

## What it does

### Personal feed

The bare home page, `realbooru.com/`, becomes an endless feed made from your starred tags, constellations and favorites. Each post says which of them put it there, and posts you have already seen stay out of the next batch.

The minus on a thumbnail keeps one of its tags out of the feed. In the sidebar you can switch sources off, or add any tag as a new one.

<img src="docs/media/feed.webp" alt="Clip: a tag is ruled out from a thumbnail, a new source is added in the sidebar, and the feed keeps loading while scrolling" width="100%">

In the viewer, <kbd>O</kbd> shows why a post is there and how often you favorite each of its tags.

<img src="docs/media/why.webp" alt="The viewer with the post info open, listing the tags that put the post in the feed" width="100%">

To get the site's own home page back, turn off **Personal feed** in Settings.

### Viewer

Hold the mouse button on a thumbnail for half a second to open it full size, then move through the results without leaving the page. <kbd>O</kbd> opens the post info and <kbd>F</kbd> favorites the post.

<img src="docs/media/viewer.webp" alt="Clip: a thumbnail opens in the viewer, the arrow keys browse, O opens post info and F adds a favorite" width="100%">

Videos get their own player, and everything can be zoomed.

<img src="docs/media/video.webp" alt="The viewer playing a placeholder video, with the seek bar and controls" width="100%">

### Previews

Shake the pointer over a thumbnail for a larger preview. Videos and GIFs also play on hover.

<img src="docs/media/peek.webp" alt="Clip: shaking the pointer over a thumbnail opens a larger preview" width="100%">

### Command palette

<kbd>Shift</kbd> <kbd>Space</kbd> opens one box to search posts and tags, run commands and change settings.

<img src="docs/media/palette.webp" alt="Clip: searching a tag in the palette, previewing results, then listing commands" width="100%">

### Starred tags and the Sky

The star on a tag adds it to your Sky, a map in the palette. Drop one star on another to link them into a constellation. The list beside the map jumps to any of them.

Once you have a few favorites, the Sky also suggests constellations: tags that keep turning up together, drawn dashed, with a made-up name. Accept, rename or dismiss them. It is all worked out in your browser.

Prefer paper? Settings > Sky > Sky style turns it into an antique map, lit by a candle after dark.

<img src="docs/media/sky.webp" alt="Clip: dragging one star onto another in the Sky to link them" width="100%">

### Favorites

The pink heart uses your Realbooru account, so you need to be signed in. An Undo button follows each change. The favorites page gets its own layout, with search by tag.

<img src="docs/media/favorites.webp" alt="The favorites page with a large counter, a search bar and a grid" width="100%">

**Taste**, in the palette, turns your favorites into insights. You can dismiss any of them.

<img src="docs/media/taste.webp" alt="The Taste page listing insights and top tags" width="100%">

### Upload drawer

<kbd>Shift</kbd> <kbd>D</kbd> opens a drawer that keeps tags, source, title and media at hand, and fills in the upload form. It never submits the form for you.

<img src="docs/media/drawer.webp" alt="Clip: loading tags into the drawer and filling in the upload form" width="100%">

### Panic key

<kbd>P</kbd> or <kbd>`</kbd> swaps the page for a plain encyclopedia article, pauses video and renames the tab. Press it again to return.

<img src="docs/media/panic.webp" alt="Clip: the page turns into an article about tidal locking and back" width="100%">

### And also

- Infinite scroll in post lists, the viewer and the palette.
- One dark theme across the site, with your own accent color and fonts.

## Keyboard shortcuts

| Key | Action |
|---|---|
| <kbd>Shift</kbd> <kbd>Space</kbd> | Open or close the command palette |
| <kbd>`</kbd> or <kbd>P</kbd> | Panic key |
| Arrow keys | Move over the grid; left and right browse in the viewer |
| <kbd>Enter</kbd> | Open the selected post in the viewer |
| <kbd>F</kbd> | Favorite |
| <kbd>H</kbd> / <kbd>S</kbd> | Hide or show the header / tag sidebar |
| <kbd>Shift</kbd> <kbd>D</kbd> | Open or close the upload drawer |
| <kbd>Esc</kbd> | Back or close |

In the viewer:

| Key | Action |
|---|---|
| <kbd>O</kbd> | Post info |
| <kbd>+</kbd> <kbd>-</kbd> <kbd>0</kbd> | Zoom in, zoom out, reset |
| <kbd>Space</kbd> or <kbd>K</kbd> | Play or pause |
| <kbd>J</kbd> / <kbd>L</kbd> | Skip 15 seconds back / forward |
| <kbd>M</kbd> | Mute |

In the palette, start with a prefix to narrow it down: `/` for search, `>` for commands, `*` for favorites. <kbd>Ctrl</kbd> <kbd>P</kbd> pins the selected search.

## On a phone

Phones and tablets get a touch layout automatically, in any mobile browser that runs userscripts.

<img src="docs/media/phone.webp" alt="Three phone screens: the post grid, the viewer and the command palette" width="100%">

- Tap a thumbnail to open the viewer. Swipe left or right to browse, and down to close.
- In the feed, tap the label on a thumbnail to rule out a tag.
- The palette opens from the header.
- On the upload form, the drawer also opens from the header.

If the wrong layout loads, add `?rbmobile=1` (touch) or `?rbmobile=0` (desktop) to a Realbooru address once. The choice is remembered.

## Settings and backup

Open the palette and choose **Settings**. Sounds, insult toasts, the panic key, the drawer, the personal feed and the site redesign can each be turned off there.

**Info & backup**, also in the palette, saves your data to a file and loads it back.

## Sync between browsers (optional)

Sync covers settings, starred tags, constellations, pinned searches, dismissed insights, custom fonts and your feed's sources and ruled-out tags. It runs on your own Cloudflare Worker. Your data is encrypted in the browser first, so the Worker only stores text it cannot read.

1. In Cloudflare, create a Worker and replace its code with [`worker/sync-worker.js`](worker/sync-worker.js).
2. Create a KV namespace and [bind it to the Worker](https://developers.cloudflare.com/kv/concepts/kv-bindings/) with the variable name `SYNC`.
3. Deploy, then open the Worker's `workers.dev` address. It should say "Sync is ready."
4. In the palette, open **Info & backup**, paste that address under **Sync** and press **Connect**.
5. Press **Copy sync code**, and paste the code in the same place in each of your other browsers.

Treat the sync code like a password: anyone who has it can read your synced data. Keep a copy, because it cannot be recovered from the Worker.

**Older copies** lets you go back to one of the 12 most recent daily snapshots. Snapshots are kept for 90 days.

## Development

| Path | What it is |
|---|---|
| `src/` | The script, split by area. Files are joined in name order. |
| `dist/` | The built script. Do not edit it by hand. |
| `worker/` | The Cloudflare Worker for sync. |
| `tests/` | Sync, interface and feed tests. |
| `docs/media/` | Pictures and clips for this page. |

You need Python 3 and Node.js. Set up the tests once with `npm install` and `npx playwright install chromium`.

1. Edit a file in `src/`.
2. Bump the version in `src/00-header.js`, both `@version` and `VERSION`. Use a minor bump for new features and a patch bump for everything else.
3. Run `npm test`. It builds the script and then tests it.
4. Commit `src/` and `dist/` together.

Never commit a sync code or a data backup file.

## Credits

Proudly vibecoded by crackfrog, Grok and Claude.
