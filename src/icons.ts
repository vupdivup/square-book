// Phosphor icons, Light weight (MIT, https://phosphoricons.com), copied into src/icons/.
// Vite inlines each SVG into the bundle at build time, so they work offline.
import arrowRight from "./icons/arrow-right-light.svg?raw";
import caretDown from "./icons/caret-down-light.svg?raw";
import checkSquare from "./icons/check-square-light.svg?raw";
import funnelSimple from "./icons/funnel-simple-light.svg?raw";
import microphone from "./icons/microphone-light.svg?raw";
import minusSquare from "./icons/minus-square-light.svg?raw";
import musicNotes from "./icons/music-notes-light.svg?raw";
import path from "./icons/path-light.svg?raw";
import pianoKeys from "./icons/piano-keys-light.svg?raw";
import rows from "./icons/rows-light.svg?raw";
import square from "./icons/square-light.svg?raw";
import stairs from "./icons/stairs-light.svg?raw";
import type { ModeId } from "./settings";

const SVGS = {
  arrowRight, caretDown, checkSquare, funnelSimple, microphone, minusSquare, musicNotes, path, pianoKeys, rows, square, stairs,
};

export type IconName = keyof typeof SVGS;

/** Inline SVG markup for an icon. It is decorative: give its control a text label. */
export function icon(name: IconName): string {
  return SVGS[name].replace("<svg ", '<svg class="icon" aria-hidden="true" focusable="false" ');
}

export const MODE_ICONS: Record<ModeId, IconName> = {
  keys: "pianoKeys",
  scales: "stairs",
  chords: "musicNotes",
  progressions: "path",
  solfege: "microphone",
};
