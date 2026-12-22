# AGENTS.md

The Square Book gives randomized music practice prompts: keys, scales, chords, progressions and solfege. It is a Vite + TypeScript app, installable as a PWA, with no UI framework.

## Commands

- `npm run dev`: dev server
- `npm test`: unit tests (Vitest)
- `npm run typecheck`: type check only
- `npm run build`: type check, then production build to `dist/`
- `npm run icons`: regenerate PWA icons from `public/icon.svg`

Run `npm test` and `npm run typecheck` before you call a change done.

## Git workflow

`main` is protected: work on a branch and open a PR, which is squash-merged. GitHub deletes the PR's branch on merge, so there's no remote branch to clean up afterwards.

## README

`README.md` is for developers who land on the repo. Lead with what the app does and why, then how to run it. Keep it casual and brief: plain words, short sentences, no jokes or sales talk. Leave the details to `DESIGN.md` and this file. Only claim what the app does today, and update the README when a change makes it wrong.

## Licenses

The code is MIT (`LICENSE`). Bundled fonts and icons keep their own licenses, stored beside them and copied into `dist/licenses/` by `vite.config.ts`. When you add a font or icon set, add its license file there and to the README.

## Design guidelines

The app is used while playing, on a phone or tablet propped on the music stand. Phones and tablets are both primary targets. Its visual language is the Lead Sheet design system: read `DESIGN.md` before changing any UI.

1. **Phone, tablet and PWA first.** Design for phones and tablets together: neither is a scaled version of the other, so check every UI change at both sizes. Desktop comes second; it should work, but doesn't drive the layout. Respect safe areas, work offline, and never depend on hover.
2. **Primary controls in reach, in as few taps as possible.** The main action (next prompt) must be one tap, large, and easy to hit without looking. Keep common actions on screen; put rarely changed options in the filter sheet, not in the way of practice.
3. **Readable like sheet music.** The current prompt is read from a distance mid-performance: large type, high contrast, and a clear hierarchy so the eye finds it at a glance. Keep the screen uncluttered, and make secondary information (filters, labels) visibly quieter than the prompt.
4. **Light and dark both work.** Check new UI in both color schemes, and use the CSS custom properties in `style.css` instead of hard-coded colors.
5. **Portrait and landscape.** A tablet on a music stand is often in landscape; layouts must hold up in both orientations. Landscape tablets are short (an iPad mini is 744px tall), so check the practice screen doesn't scroll there, and use the extra width rather than stretching phone layouts across it.
