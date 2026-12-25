# Realbooru Enhancer

A userscript for Realbooru, plus the small Cloudflare Worker that syncs its settings between browsers.

## Install

With Tampermonkey installed, open [this link](https://raw.githubusercontent.com/craaackfrog/realbooru-enhancer/main/dist/realbooru-enhancer.user.js) and confirm. Updates come from the same address.

## Layout

| Path | What it is |
|---|---|
| `src/` | The script, split by area. Files are joined in name order. |
| `dist/` | The built script. Do not edit it by hand. |
| `worker/sync-worker.js` | Cloudflare Worker. Needs a KV namespace bound as `SYNC`. |
| `tests/` | Sync and interface tests. |

## Change something

1. Edit a file in `src/`.
2. Bump the version in `src/00-header.js`, both `@version` and `VERSION`.
3. Run `npm test`.
4. Commit `src/` and `dist/` together.

Never commit a sync code or a data backup file.
