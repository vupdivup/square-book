# The Square Book

Randomized music practice prompts: keys, scales, chords, progressions and solfege. Open it on a phone or tablet on your music stand, tap for a prompt, and play it.

**[Open the app](https://vupdivup.github.io/square-book/)**

## Why random?

There's rarely time to practice something in all twelve keys in one sitting. Random sampling gets around that: play a handful of prompts a day, and over weeks and months the practice comes out close to even.

## What's in it

- **Keys:** major and minor
- **Scales:** major, minor, pentatonic, blues, modes and symmetric scales
- **Chords:** triads, 7ths, sus and 6ths, with inversions
- **Progressions:** common major and minor ones, such as ii–V–I and 12-bar blues
- **Solfege:** random patterns to sing or play

Each mode has filters, so you can narrow it to what you're working on. It installs as a PWA and works offline.

## Development

It's a Vite + TypeScript app with no UI framework. You'll need Node 24.

```sh
npm ci
npm run dev        # dev server
npm test           # unit tests
npm run typecheck  # type check only
npm run build      # production build to dist/
```

Pushes to `main` deploy to GitHub Pages. The design system is described in [DESIGN.md](DESIGN.md), and [AGENTS.md](AGENTS.md) covers the workflow and design guidelines.

## License

The code is [MIT](LICENSE). The fonts and icons keep their own licenses:

- [Courier Prime](src/fonts/OFL-CourierPrime.txt) and [Petaluma Script](src/fonts/OFL-Petaluma.txt): SIL Open Font License 1.1
- [Phosphor Icons](src/icons/LICENSE.txt): MIT
