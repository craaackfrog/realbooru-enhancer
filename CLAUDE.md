# Realbooru Enhancer

- Edit `src/`, never `dist/`. `python3 build.py` joins `src/*.js` in name order. The pieces are one IIFE, so a single file is not valid JavaScript.
- `src/02-enhancer-ui.js` is a copy of the built file of the enhancer-ui repo, the UI that three scripts share. Change it there. The `--rb-*` tokens in `src/20-styles-base.js` are old names for its `--ds-*` tokens; use the `--ds-*` names in new CSS.
- Every delivered build bumps the version (strict SemVer): minor only for new features; patch for fixes, removals and tweaks. Change both `@version` and `VERSION` in `src/00-header.js`.
- Run `npm test` before pushing. For UI changes, test with real mouse clicks and taps, not programmatic focus.
- Deliver the script as `realbooru-enhancer.<version>.user.js`, never as `.txt`.
- Design: dark glass UI, one accent colour, pill controls. The star is only for tags; a post favorite is the pink heart. Keyboard legends only in the palette footer and the viewer counter bar.
- A new setting needs a default in `src/05-settings.js` and a row in `src/77-settings-page.js`; the row makes it searchable and lists it under `>`. A new command goes in `commandRows` in `src/65-palette-data.js`.
- Never commit sync codes or data backup files.
