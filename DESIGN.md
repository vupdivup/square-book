# Design system: Lead Sheet

The Square Book is styled with **Lead Sheet**, a quiet, vintage system based on the hand-copied jazz fake books of the 1970s. It takes four things from them: a cream cover framed in one heavy black rule, comb binding down the spine, chord changes lettered by a copyist's pen, and typewritten index pages. Everything else is stripped away.

The full reference, with live component previews, is the Lead Sheet design system on claude.ai: https://claude.ai/artifact/SGYdNks6TxKVPhMRbUgmJY. This file covers how The Square Book applies it. The tokens live as CSS custom properties at the top of `src/style.css`, so use those instead of hard-coded values.

## Principles

1. **One figure per screen.** The prompt is hand-lettered, large, in `--ink`, inside the frame. Everything around it is small typed text, mostly in `--ink-muted`.
2. **Paper and ink.** The colors are `--ground`, `--surface`, `--surface-2`, `--ink` and `--ink-muted`. The one accent, `--stamp`, may appear once per screen at most, as a small mark. The app doesn't use it yet.
3. **Ruled, not filled.** Structure comes from rules: the frame, hairlines and underlines. Corners are square. There are no shadows, gradients or blur.
4. **Hand for content, typewriter for everything else.** Petaluma Script sets prompts, note chips and the brand, which is written on the cover like a fake book's title. Everything else is Courier Prime: buttons, labels, subtitles and filters.
5. **Quiet by default.** If something isn't the prompt or the Next button, it should be smaller, muted, or both.
6. **Approachable, not a control panel.** The people using this are musicians at their instrument, not air traffic controllers. A screen should look easy at first glance, so every element has to earn its visual weight. Leave out counts, status lines and explanatory notes that are merely nice to know, even when they're accurate and muted: ten quiet things are still clutter. If a control seems to need a caption, try a clearer label first.

## Color

There are two themes, chosen by `prefers-color-scheme`. **Paper** (light) is the identity. **Night** (dark) is the same book in a dim room. Check every change in both.

| Token | Paper | Night | Use |
| --- | --- | --- | --- |
| `--ground` | `#ebe3d1` | `#171612` | Page background |
| `--surface` | `#f4eee1` | `#211f1b` | The sheet of music, the filter sheet |
| `--surface-2` | `#e0d6c1` | `#2c2924` | Recessed: chips, pressed outline buttons |
| `--rule` | `#cbbfa6` | `#3d3932` | Decorative hairlines. Never the only edge of a control |
| `--control-line` | `#7d725f` | `#857c6c` | Borders of controls (3:1 on every surface) |
| `--ink` | `#1d1b17` | `#ede5d3` | Text, prompts, the frame, selection marks (over 11:1) |
| `--ink-muted` | `#5c5445` | `#a59c8a` | Labels, subtitles, hints (at least 5.1:1) |
| `--fill` / `--on-fill` | ink / `#f4eee1` | ink / `#171612` | The one solid object: the Next board (and Done in the filter sheet) |
| `--stamp` | `#9a3b2e` | `#d77a66` | A single small accent mark |
| `--binder` | `#1d1b17` | `#5c564d` | Comb-binding slots (decoration only) |

Selection is never a solid fill. A chosen tab or count is bold `--ink` with a `--rule-heavy` underline. Filters, in the footer and the filter sheet, where any number can be on, use a ticked box instead (see Filters below), so several on at once never join into one heavy bar.

## Type

| Family | Token | Sets |
| --- | --- | --- |
| Petaluma Script | `--font-hand` | The brand (`.brand`, underlined with one light pen stroke in `--ink-muted`), prompt titles (`.title`), note and chord chips (`.chip`) |
| Courier Prime | `--font-type` | Everything else: regular, **bold** for buttons, titles and the chosen tab, *italic* for subtitles |

- Prompt titles fit their tile (`--chars`, see `.title`). The ceiling is 96px (6rem) on phones and grows with the screen's short side (`15vmin`) on tablets and desktops, so the prompt reads from the music stand. Subtitles and progression chips scale the same way.
- A long title carries its own line break (a `\n` in `Prompt.title`), and is sized by its longest line: "C♯ minor / pentatonic" stays large instead of shrinking to fit one line. Slash chords over six characters break before the slash.
- Labels (`.kind`, `.per-row-label`) are typed capitals at 13px with `0.06em` tracking, set by CSS from sentence-case text.
- On portrait tablets (700–960px wide, where the footer stacks, and at least 960px tall) the typed controls step up, because the stand is further from the eye than a phone in the hand: mode tabs to 17px, filters and Per row to 19px. Everything else keeps the phone sizes: landscape and squarer windows are short, and on wider screens Per row and the filters share one line, with no room for more. Tabs and footer change together, so the tabs never outgrow the filters.
- Buttons and tabs are sentence case: "Next", "Per row".
- Courier Prime has no ♯ or ♭, so `--font-type` falls back to Petaluma for those two glyphs. Always write real ♯ ♭ characters. `font-synthesis: none` stops browsers faking a bold Petaluma, which smears them.
- The fonts are self-hosted in `src/fonts/` (SIL Open Font License, licenses alongside) and precached by the service worker, so the app works offline. Don't load fonts from a CDN.

## Icons

Icons replace words only where they cut clutter and the meaning is plain.

- The set is **Phosphor, Light weight** (MIT), self-hosted in `src/icons/` with its license alongside. Only the icons the app uses are there, because the `@phosphor-icons/core` package holds about 9,000 files and slows every install. Its thin line matches Lead Sheet's 1.5px pen line. Don't mix in other sets or weights.
- `src/icons.ts` imports each icon the app uses as raw SVG, so Vite bundles it and it works offline. To add an icon, copy its Light SVG from [phosphoricons.com](https://phosphoricons.com) into `src/icons/`, import it in `src/icons.ts`, then render it with `icon(name)`.
- Icons are drawn in `currentColor`, so they follow `--ink`, `--ink-muted` and `--on-fill` in both themes. They are 24px by default (`.icon`), 22px in the tabs and 26px on Next; on portrait tablets the tab icons are 26px and the Per row and filter icons grow with their text.
- Icons are decorative (`aria-hidden`). The control must still have a name: a visible label, `aria-label`, or visually hidden text (`.visually-hidden`). An icon-only control also gets a `title`.
- Where an icon appears today: the mode tabs (above the label, hidden on screens shorter than 500px), Per row (a rows icon in place of the label), the filter sheet button (a funnel), the filter checkboxes (`square`, `check-square`, `minus-square`, 20px, 18px at 480px and below), the caret that opens a group in the filter sheet (`caret-down`, 20px, turned up when open) and Next (arrow after the word). The mode tabs keep their labels, because an icon alone can't say "Solfege".
- The app icon (`public/icon.svg`) is a bound page, full bleed with no frame: three comb slots along the left, and Phosphor's `music-note` filling the page. It is the one place the Fill weight is used, because a Light line is under half a pixel at 16px. The SVG is Paper, and a `prefers-color-scheme` media query inside it switches it to Night, so the browser tab follows the theme. It is the source of the tab icons only (`favicon.ico`, `pwa-64x64.png`), and matches the home-screen icons so the app looks the same everywhere.
- The home-screen icons (`pwa-192x192.png`, `pwa-512x512.png`, the maskable icon and the apple-touch icon) come from `public/icon-launcher.svg`, the same page with smaller marks. Launchers cut icons into their own rounded shapes, so a frame would clash and get clipped, and the marks must clear the crop. The page is full bleed in `--surface` cream, with the slots and note kept inside the maskable safe zone (Android shows only the middle two thirds). It is Paper only. After changing either SVG, run `npm run icons`, which generates from both.

## Space, rules, radius

- Spacing: `--space-1` 4 · `--space-2` 8 · `--space-3` 12 · `--space-4` 16 · `--space-6` 24 · `--space-8` 32 · `--space-12` 48 · `--space-18` 72.
- Rules: `--rule-heavy` 3px (the frame, selection underlines), `--rule-light` 1px (inner rule, control borders, hairlines).
- Radius: `--radius-0` everywhere, `--radius-1` (2px) on chips only, `--radius-round` for octave dots.
- Full-height layout uses `100%`, never `dvh` or `vh`: those can differ from the height the page scrolls in, and the practice screen then scrolls with nothing more to show.
- Touch targets are at least `--space-12`. Next is at least `--space-18` tall on phones, and 56px from 700px wide, where the screen sits on a stand rather than in the hand.

## The parts, and where they live

| Part | Classes | Notes |
| --- | --- | --- |
| Bound sheet | `.sheet`, `.spine` | The comb binding down the left edge of the practice area. The spine hides below 360px. Use it on the main sheet only. A tap anywhere on it draws the next prompt, as Next does; drags and swipes don't count. |
| Frame | `.card`, `.card::before` | A heavy ink rule, with a light inner rule `--space-2` inside it (dropped below 400px). The kind (`.card > .kind:first-child`) sits on the top rule. One frame per screen, never nested. |
| Prompt | `.title`, `.subtitle` | Hand-lettered title. The subtitle is typed italic in `--ink-muted`, and only there when it adds something the prompt doesn't already say. Inversions are slash chords (D7/A) and root position goes unmarked; a progression's subtitle is its name ("Pop", "12-bar blues"), never its numerals again. |
| Multi-item row | `.row.multi .tile` | Ruled bars, like a chart: the row fills the frame up to its inner rule, divided by `--rule-light` ink lines, never by filled tiles. Each bar is numbered with a typed numeral at the top left, and its title fits the bar's height as well as its width. Columns always divide the count, so no bar is empty. Landscape: 2 and 4 sit two across, 3 and 6 three across, 8 four across; three keys or scales (`.names`) stack where the height allows. Narrow (640px and below) or portrait screens: 2 and 3 stack in one column, as do 4 keys or scales (unless the phone is 600px tall or less); everything else is two across. The layout depends on the mode and count, not on what was drawn, so it holds still from one prompt to the next. Progressions keep their natural height for the chips; above 640px, if stacking would make the page scroll, `fitRow` in `main.ts` adds `.across` and the row goes back to four across. |
| Chips | `.chips`, `.chip` | Hand-lettered on `--surface-2`, with octave dots for solfege, counted from the tonic (do in major, la in minor). On landscape tablets a lone 12-bar blues in the frame sits beside its key. |
| Mode tabs | `.tabs`, `.tab` | Typed index tabs on a `--rule` hairline, each with its icon above the label. The chosen one is bold with a heavy underline. |
| Filters | `.filter-bar`, `.filters .filter` | The mode's high-level filters (Triads, 7ths, Modes…) in the footer, beside the button that opens the filter sheet: one typed checkbox per filter, since any number can be on: a Phosphor box before the word, ticked when on, a dash when mixed, empty when off. On and mixed are `--ink`, off is `--ink-muted`; all stay regular weight with no underline, a tier quieter than Per row. Each stands for several options in the filter sheet: on when all of them are chosen, off when none are, and mixed (the dash plus a typed count such as "2/3") in between. Tapping one redraws the row. At 480px and below they keep to one line: the counts are dropped, since the dash already says "partly on" and the filter sheet shows which, and a long label gives way to its `shortLabel` ("Penta"), with the full word kept for screen readers. When one line still can't hold a mode's filters with every count showing, they sit two by two (`.stacked`, set by `fitFilters` in `main.ts`), so the layout never changes as filters are tapped. A filter that would leave nothing to draw can't be turned off here. Controls stay in the footer: the sheet of music holds only the prompt. |
| Per row | `.per-row-label`, `.segmented` | A rows icon in place of the label, then the same treatment as the mode tabs. |
| Next | `.next` | A `--fill` board with a `--rule-light` inner rule inset `--space-2`, echoing the frame. The word, then an arrow. It spans the page at the bottom, nearest the thumb. Keyboard shortcuts (Space or → for next, +/− for Per row, 1–5 for the mode) have no on-screen hint. |
| Footer | `.controls` | Up to 960px wide, Filters, then Per row, stack over Next. Wider, landscape tablets included, Per row and Filters share one line over Next: Per row on the left, Filters on the right. |
| Filter sheet button | `.ghost.sheet-button` | A funnel in a `--control-line` box, `--space-12` square. The frame marks it as a button: the Per row icon is only a label, so it has none. Above 960px wide it ends the line of filters, flush with Next's right edge, where it can't be mistaken for another check box; from 481 to 960px it sits at their head. At 480px and below the filters need the whole width, so it sits at the end of the Per row line. |
| Filter sheet | `.filter-sheet`, `.group`, `.options`, `.choice` | Every filter of the mode, titled with the mode's name. It holds headings and options only: no prompt count, and no notes or summaries under the headings. It uses the footer's checkboxes: each filter is a bold heading with its options beneath (some, such as Symmetric, are only here), so a "2/3" in the footer explains itself. A heading with several options folds them away, and every group starts folded, so the sheet opens as a short list of headings. The heading's box and word still turn the whole group on or off; the rest of the row, out to a caret at its end, opens it (`.fold`), so the two never share a target. A folded group that is partly on shows only the dash and count in its heading; opening it shows which. The sheet remembers what was opened for the session, and "Expand all" / "Collapse all" in its head, typed and underlined, opens or folds every group when a mode has more than one. Headings and options share one left edge: bold alone marks a heading, and a `--rule` hairline parts the groups. Options sit in two even columns (four on portrait tablets), fewer where labels are long. What every mode shares comes last, as ordinary groups: the keys, folded like the others and opened once for every mode (four to a row, six on portrait tablets), then the single choices about notation, how to spell F♯/G♭ and whether note names are English or German (B is H, B♭ is B, in the prompts and the key labels alike), each its own group (`.choice`, listed in `NOTATION_CHOICES` in `modes.ts`): a bold heading on its own line at every size, so the two never differ, with its options beneath in the Per row style, at the sheet's type size. Each bar has its own track hairline, as wide as its options, so no separator parts the two; the one above the first parts them from the keys. Changes redraw the row at once, and everything can be turned off on the way to picking a few. In portrait it rises from the bottom edge, with Done nearest the thumb. In landscape (640px and wider) it is a panel down the right edge with no backdrop tint, and the sheet of music narrows so the prompt stays in view. There is no separate settings screen: what the app draws is set here. |

## Motion

Lead Sheet barely moves, and when it does, it moves like paper: a sheet slides in from its edge and settles, and leaves a little faster than it came. Paper doesn't fade, scale, blur or bounce, so neither does anything here.

- **Only what you summon moves.** The filter sheet slides; practice content never does. A new prompt cuts in, with no fade, because it is read mid-performance and must be there at once.
- **The prompt never moves on its own.** In landscape the sheet of music narrows for the filter panel in one step, on the tap, and the panel slides into the gap (and the reverse on the way out). Animating the narrowing would make the prompt shrink frame by frame, since its size follows the sheet's width.
- **Short, and no overshoot.** Coming in takes `--motion-in` (200ms) with `--ease-settle`, a strong slow-down as the paper lands. Leaving takes `--motion-out` (150ms) with `--ease-lift`, which speeds up as it goes. Use these tokens instead of new durations or curves.
- **The portrait backdrop dims and undims** with the sheet. It is the one fade, like a lamp being turned down.
- **Reduced motion means none.** Under `prefers-reduced-motion` the sheet cuts in and out, and `closeSheet` in `main.ts` closes it at once.
- Every way out of the sheet (Done, Escape, the back gesture, a tap on the backdrop) goes through `closeSheet`, which plays `.closing` out and then closes the dialog. Where the browser won't let a page hold up a cancel, the sheet just closes.

Next and Done press down 1px; under `prefers-reduced-motion`, even that is removed. Outline buttons recess to `--surface-2` while pressed.

The browser's own tap highlight (the blue or grey flash on mobile) is turned off app-wide with `-webkit-tap-highlight-color: transparent` on `:root`. Press feedback comes from the controls themselves, in Lead Sheet's own terms. Keyboard focus still shows the `:focus-visible` ink outline.
