import {
  fmtKey, fmtNote, fmtNumeral, invert, isChurchMode, keyTonic, modeTonic, PITCH_LABELS,
  solfegePattern, solfegeSyllable, spellChord, type KeyMode, type NoteNames,
} from "./music";
import type { Rng } from "./random";
import type { ModeId, Settings } from "./settings";

export interface Chip {
  text: string;
  /** For solfege: -1 below the octave that starts on the tonic, 1 above. */
  octave?: number;
}

export interface Prompt {
  kind: string;
  /** A "\n" marks where a long title breaks, so it can be lettered larger. */
  title: string;
  subtitle?: string;
  sequence?: Chip[];
}

export interface Option<V> {
  value: V;
  label: string;
}

/**
 * A filter: a named set of options of one array setting (e.g. "Modes" = the five church
 * modes in scaleTypes). It is a check box in the footer, and a heading over its options
 * in the filter sheet. Its state is derived from the setting, so the two always agree.
 */
export interface Filter {
  setting: ArraySetting;
  label: string;
  /** Shown in the footer on phones, where the full label would push the filters onto a second line. */
  shortLabel?: string;
  options: Option<string | number>[];
  /** Only in the filter sheet, not in the footer. */
  sheetOnly?: boolean;
  /** Typed beside its heading in the filter sheet. */
  note?: string;
}

/** The settings that hold a set of chosen options. */
export type ArraySetting = "keys" | "keyModes" | "scaleTypes" | "chordQualities" | "inversions" | "progressions" | "solfegeModes";

export type FilterState = "on" | "off" | "mixed";

export interface Mode {
  id: ModeId;
  label: string;
  /** The mode's own filters; KEYS_FILTER applies to every mode. */
  filters: Filter[];
  /** The count picker sets the notes in one prompt instead of the prompts in a row. */
  countsNotes?: boolean;
  /** Every combination the current settings allow, as string ids. */
  pool(s: Settings): string[];
  render(id: string, s: Settings, rng?: Rng): Prompt;
}

const chips = (items: string[]): Chip[] => items.map((text) => ({ text }));

function product(...lists: (string | number)[][]): string[] {
  return lists.reduce<string[]>(
    (acc, list) => acc.flatMap((prefix) => list.map((v) => (prefix ? `${prefix}|${v}` : String(v)))),
    [""],
  ).filter((id) => id !== "");
}

// ---- Option data ----

/** The keys (or roots) in rotation, shared by every mode. */
export const KEYS_FILTER: Filter = {
  setting: "keys",
  label: "Keys",
  options: PITCH_LABELS.map((label, value) => ({ value, label })),
  note: "In every mode",
};

/** KEYS_FILTER with its labels in the chosen note names, so "B" means the same as in the prompts. */
export const keysFilter = (names: NoteNames): Filter => ({
  ...KEYS_FILTER,
  options: PITCH_LABELS.map((label, value) => ({
    value,
    label: label.split("/").map((n) => fmtNote(n.replace("♯", "#").replace("♭", "b"), names)).join("/"),
  })),
});

/** The settings that hold one value out of a few. */
export type ChoiceSetting = "sixPref" | "noteNames";

/** A single choice that applies in every mode, listed after the keys in the filter sheet. */
export interface Choice<S extends ChoiceSetting = ChoiceSetting> {
  setting: S;
  label: string;
  options: Option<Settings[S]>[];
}

/** How notes are written. To add one, add its setting to ChoiceSetting and an entry here. */
export const NOTATION_CHOICES: Choice[] = [
  {
    setting: "sixPref",
    label: "Spell F♯/G♭ as",
    options: [
      { value: "either", label: "Either" },
      { value: "sharp", label: "F♯, D♯m" },
      { value: "flat", label: "G♭, E♭m" },
    ],
  },
  {
    setting: "noteNames",
    label: "Note names",
    options: [
      { value: "english", label: "English (B)" },
      { value: "german", label: "German (H)" },
    ],
  },
];

interface ScaleType extends Option<string> {
  /** Which keys' conventional spellings the tonic follows. */
  tonic: KeyMode;
  /** What follows the tonic in the prompt. */
  title: string;
  subtitle?: string;
}

const SCALE_TYPES: ScaleType[] = [
  { value: "major", label: "Major", tonic: "major", title: "major" },
  { value: "minor", label: "Minor", tonic: "minor", title: "minor" },
  { value: "harmonic minor", label: "Harmonic", tonic: "minor", title: "harmonic" },
  { value: "melodic minor", label: "Melodic", tonic: "minor", title: "melodic" },
];

const PENTATONICS: ScaleType[] = [
  { value: "major pentatonic", label: "Major", tonic: "major", title: "major\npentatonic" },
  { value: "minor pentatonic", label: "Minor", tonic: "minor", title: "minor\npentatonic" },
  { value: "minor blues", label: "Blues", tonic: "minor", title: "blues" },
];

const SYMMETRIC_SCALES: ScaleType[] = [
  { value: "whole tone", label: "Whole tone", tonic: "major", title: "whole tone" },
  {
    value: "half-whole diminished", label: "Diminished (half-whole)",
    tonic: "major", title: "diminished", subtitle: "Half-whole",
  },
  {
    value: "whole-half diminished", label: "Diminished (whole-half)",
    tonic: "minor", title: "diminished", subtitle: "Whole-half",
  },
];

/** Every scale that isn't a church mode. */
const KEYED_SCALES = [...SCALE_TYPES, ...PENTATONICS, ...SYMMETRIC_SCALES];

const CHURCH_MODE_OPTIONS: Option<string>[] = [
  { value: "dorian", label: "Dorian" },
  { value: "phrygian", label: "Phrygian" },
  { value: "lydian", label: "Lydian" },
  { value: "mixolydian", label: "Mixolydian" },
  { value: "locrian", label: "Locrian" },
];

interface Quality extends Option<string> {
  size: number;
  /** Never inverted, because the inversion reads as another chord (C6/A is Am7). */
  rootOnly?: boolean;
}

const QUALITIES: Quality[] = [
  { value: "M", label: "Major", size: 3 },
  { value: "m", label: "Minor", size: 3 },
  { value: "dim", label: "Diminished", size: 3 },
  { value: "aug", label: "Augmented", size: 3 },
  { value: "maj7", label: "Major 7th", size: 4 },
  { value: "7", label: "Dominant 7th", size: 4 },
  { value: "m7", label: "Minor 7th", size: 4 },
  { value: "m7b5", label: "Half-diminished", size: 4 },
  { value: "dim7", label: "Diminished 7th", size: 4 },
  { value: "mM7", label: "Minor-major 7th", size: 4 },
];

const SUS_AND_SIXTHS: Quality[] = [
  { value: "sus2", label: "Sus2", size: 3, rootOnly: true },
  { value: "sus4", label: "Sus4", size: 3, rootOnly: true },
  { value: "6", label: "Major 6th", size: 4, rootOnly: true },
  { value: "m6", label: "Minor 6th", size: 4, rootOnly: true },
];

const INVERSIONS: Option<number>[] = [
  { value: 0, label: "Root" },
  { value: 1, label: "1st" },
  { value: 2, label: "2nd" },
  { value: 3, label: "3rd (7ths)" },
];

interface Template {
  id: string;
  label: string;
  mode: KeyMode;
  /** Shown under the key, when the progression has a name beyond its numerals. */
  name?: string;
  numerals: string[];
}

const TEMPLATES: Template[] = [
  { id: "I-IV-V-I", label: "I–IV–V–I", mode: "major", numerals: ["I", "IV", "V", "I"] },
  { id: "ii-V-I", label: "ii–V–I (jazz)", mode: "major", name: "Jazz", numerals: ["ii7", "V7", "Imaj7"] },
  { id: "I-V-vi-IV", label: "I–V–vi–IV (pop)", mode: "major", name: "Pop", numerals: ["I", "V", "vi", "IV"] },
  { id: "I-vi-IV-V", label: "I–vi–IV–V (50s)", mode: "major", name: "50s", numerals: ["I", "vi", "IV", "V"] },
  { id: "vi-IV-I-V", label: "vi–IV–I–V", mode: "major", numerals: ["vi", "IV", "I", "V"] },
  {
    id: "blues", label: "12-bar blues", mode: "major", name: "12-bar blues",
    numerals: ["I7", "I7", "I7", "I7", "IV7", "IV7", "I7", "I7", "V7", "IV7", "I7", "V7"],
  },
  { id: "turnaround", label: "I–vi–ii–V (turnaround)", mode: "major", name: "Turnaround", numerals: ["Imaj7", "vi7", "ii7", "V7"] },
  { id: "circle", label: "iii–vi–ii–V–I (circle)", mode: "major", name: "Circle of fifths", numerals: ["iii", "vi", "ii", "V", "I"] },
  {
    id: "canon", label: "Pachelbel’s Canon", mode: "major", name: "Pachelbel’s Canon",
    numerals: ["I", "V", "vi", "iii", "IV", "I", "IV", "V"],
  },
  { id: "I-bVII-IV-I", label: "I–♭VII–IV–I (rock)", mode: "major", name: "Rock", numerals: ["I", "bVII", "IV", "I"] },
  { id: "i-iv-V-i", label: "i–iv–V–i", mode: "minor", numerals: ["i", "iv", "V", "i"] },
  { id: "minor-ii-V-i", label: "Minor ii–V–i", mode: "minor", numerals: ["IIm7b5", "V7", "i"] },
  { id: "i-bVI-bIII-bVII", label: "i–♭VI–♭III–♭VII", mode: "minor", numerals: ["i", "bVI", "bIII", "bVII"] },
  { id: "andalusian", label: "Andalusian i–♭VII–♭VI–V", mode: "minor", name: "Andalusian", numerals: ["i", "bVII", "bVI", "V"] },
  {
    id: "minor-blues", label: "Minor 12-bar blues", mode: "minor", name: "12-bar blues",
    numerals: ["i7", "i7", "i7", "i7", "iv7", "iv7", "i7", "i7", "bVI7", "V7", "i7", "V7"],
  },
];

const labelOf = <V>(options: Option<V>[], value: V) => options.find((o) => o.value === value)?.label ?? String(value);

/** An inversion as a lead sheet writes it: the chord over its bass note. A long one breaks
    before the slash, so it can be lettered larger. */
const slashChord = (symbol: string, bass: string) =>
  `${symbol}${symbol.length + bass.length + 1 > 6 ? "\n" : ""}/${bass}`;

// ---- Modes ----

const keysMode: Mode = {
  id: "keys",
  label: "Keys",
  filters: [
    { setting: "keyModes", label: "Major", options: [{ value: "major", label: "Major" }] },
    { setting: "keyModes", label: "Minor", options: [{ value: "minor", label: "Minor" }] },
  ],
  pool: (s) => product(s.keys, s.keyModes),
  render(id, s, rng) {
    const [chroma, mode] = id.split("|");
    const tonic = keyTonic(Number(chroma), mode as KeyMode, s.sixPref, rng);
    return { kind: "Key", title: fmtKey(tonic, mode as KeyMode, s.noteNames) };
  },
};

const scalesMode: Mode = {
  id: "scales",
  label: "Scales",
  filters: [
    { setting: "scaleTypes", label: "Major", options: SCALE_TYPES.filter((o) => o.value === "major") },
    {
      setting: "scaleTypes",
      label: "Minor",
      // Under a "Minor" heading, plain minor needs its full name.
      options: SCALE_TYPES.filter((o) => o.value !== "major").map((o) => (o.value === "minor" ? { ...o, label: "Natural" } : o)),
    },
    { setting: "scaleTypes", label: "Pentatonic", shortLabel: "Penta", options: PENTATONICS },
    { setting: "scaleTypes", label: "Modes", options: CHURCH_MODE_OPTIONS },
    { setting: "scaleTypes", label: "Symmetric", options: SYMMETRIC_SCALES, sheetOnly: true },
  ],
  pool: (s) => product(s.keys, s.scaleTypes),
  render(id, s, rng) {
    const [chroma, type] = id.split("|");
    if (isChurchMode(type)) {
      const tonic = modeTonic(Number(chroma), type, s.sixPref, rng);
      return { kind: "Scale", title: `${fmtNote(tonic, s.noteNames)} ${labelOf(CHURCH_MODE_OPTIONS, type)}` };
    }
    const scale = KEYED_SCALES.find((o) => o.value === type)!;
    const tonic = keyTonic(Number(chroma), scale.tonic, s.sixPref, rng);
    return { kind: "Scale", title: `${fmtNote(tonic, s.noteNames)} ${scale.title}`, subtitle: scale.subtitle };
  },
};

const chordsMode: Mode = {
  id: "chords",
  label: "Chords",
  filters: [
    { setting: "chordQualities", label: "Triads", options: QUALITIES.filter((q) => q.size === 3) },
    { setting: "chordQualities", label: "7ths", options: QUALITIES.filter((q) => q.size === 4) },
    { setting: "chordQualities", label: "Sus and 6ths", options: SUS_AND_SIXTHS, sheetOnly: true, note: "Root position only" },
    { setting: "inversions", label: "Root position", options: INVERSIONS.filter((o) => o.value === 0), sheetOnly: true },
    // Off leaves root position: the inversions are the extra work.
    { setting: "inversions", label: "Inversions", options: INVERSIONS.filter((o) => o.value !== 0) },
  ],
  pool: (s) =>
    s.keys.flatMap((chroma) =>
      [...QUALITIES, ...SUS_AND_SIXTHS].filter((q) => s.chordQualities.includes(q.value)).flatMap((q) =>
        s.inversions.filter((inv) => inv < (q.rootOnly ? 1 : q.size)).map((inv) => `${chroma}|${q.value}|${inv}`),
      ),
    ),
  render(id, s, rng) {
    const [chroma, quality, inversion] = id.split("|");
    const inv = Number(inversion);
    const chord = spellChord(Number(chroma), quality, rng, s.noteNames);
    if (inv === 0) return { kind: "Chord", title: chord.symbol };
    const bass = fmtNote(invert(chord.notes, inv)[0], s.noteNames);
    return { kind: "Chord", title: slashChord(chord.symbol, bass) };
  },
};

const progressionsMode: Mode = {
  id: "progressions",
  label: "Progressions",
  filters: (["major", "minor"] as const).map((key) => ({
    setting: "progressions",
    label: key === "major" ? "Major" : "Minor",
    options: TEMPLATES.filter((t) => t.mode === key).map((t) => ({ value: t.id, label: t.label })),
  })),
  pool: (s) => product(s.keys, TEMPLATES.filter((t) => s.progressions.includes(t.id)).map((t) => t.id)),
  render(id, s, rng) {
    const [chroma, templateId] = id.split("|");
    const template = TEMPLATES.find((t) => t.id === templateId)!;
    const tonic = keyTonic(Number(chroma), template.mode, s.sixPref, rng);
    return {
      kind: "Progression",
      title: fmtKey(tonic, template.mode, s.noteNames),
      subtitle: template.name,
      sequence: chips(template.numerals.map(fmtNumeral)),
    };
  },
};

const solfegeMode: Mode = {
  id: "solfege",
  label: "Solfege",
  filters: [
    { setting: "solfegeModes", label: "Major", options: [{ value: "major", label: "Major" }] },
    { setting: "solfegeModes", label: "Minor", options: [{ value: "minor", label: "Minor" }] },
  ],
  countsNotes: true,
  pool: (s) => product(s.keys, s.solfegeModes),
  render(id, s, rng) {
    const [chroma, key] = id.split("|");
    const mode = key as KeyMode;
    const tonic = keyTonic(Number(chroma), mode, s.sixPref, rng);
    const positions = solfegePattern(s.counts.solfege, rng);
    return {
      kind: "Solfege",
      title: fmtKey(tonic, mode, s.noteNames),
      subtitle: `${mode === "major" ? "Do" : "La"} = ${fmtNote(tonic, s.noteNames)}`,
      sequence: positions.map((p) => {
        const { syllable, octave } = solfegeSyllable(p, mode);
        return { text: syllable, octave };
      }),
    };
  },
};

export const MODES: Mode[] = [keysMode, scalesMode, chordsMode, progressionsMode, solfegeMode];

export const modeById = (id: ModeId): Mode => MODES.find((m) => m.id === id) ?? MODES[0];

// ---- Filters ----

const selectedValues = (s: Settings, f: Filter) => s[f.setting] as (string | number)[];

const valuesOf = (f: Filter) => f.options.map((o) => o.value);

/** How many of a filter's options are selected. */
export function filterCount(s: Settings, f: Filter): number {
  const selected = selectedValues(s, f);
  return valuesOf(f).filter((v) => selected.includes(v)).length;
}

export function filterState(s: Settings, f: Filter): FilterState {
  const n = filterCount(s, f);
  return n === 0 ? "off" : n === f.options.length ? "on" : "mixed";
}

/** What a filter has chosen when only some of it is, as the shorter list: "Sus4", or "All but Sus2". */
export function filterSummary(s: Settings, f: Filter): string {
  if (filterState(s, f) !== "mixed") return "";
  const selected = selectedValues(s, f);
  const on = f.options.filter((o) => selected.includes(o.value)).map((o) => o.label);
  const off = f.options.filter((o) => !selected.includes(o.value)).map((o) => o.label);
  return on.length <= off.length ? on.join(", ") : `All but ${off.join(", ")}`;
}

/** The settings after tapping a filter: "on" clears its options, "off" or "mixed" selects them all. */
export function toggleFilter(s: Settings, f: Filter): Settings {
  const selected = selectedValues(s, f);
  const next = filterState(s, f) === "on"
    ? selected.filter((v) => !valuesOf(f).includes(v))
    : [...selected, ...valuesOf(f).filter((v) => !selected.includes(v))];
  return { ...s, [f.setting]: next };
}

/** True when tapping the filter would leave a mode that can draw prompts with nothing to draw. */
export function filterLocked(s: Settings, mode: Mode, f: Filter): boolean {
  return mode.pool(s).length > 0 && mode.pool(toggleFilter(s, f)).length === 0;
}
