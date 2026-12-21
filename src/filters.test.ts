import { describe, expect, it } from "vitest";
import { filterCount, filterLocked, filterState, filterSummary, KEYS_FILTER, MODES, modeById, toggleFilter } from "./modes";
import { DEFAULT_SETTINGS, type Settings } from "./settings";

const settings = (patch: Partial<Settings> = {}): Settings => ({ ...structuredClone(DEFAULT_SETTINGS), ...patch });
const filter = (modeId: Settings["mode"], label: string) => modeById(modeId).filters.find((f) => f.label === label)!;

describe("filters", () => {
  it("offer every option once", () => {
    for (const f of [...MODES.flatMap((m) => m.filters), KEYS_FILTER]) expect(f.options.length).toBeGreaterThan(0);
    for (const mode of MODES) {
      const offered = mode.filters.flatMap((f) => f.options.map((o) => `${f.setting}:${o.value}`));
      expect(new Set(offered).size).toBe(offered.length);
      for (const setting of new Set(mode.filters.map((f) => f.setting))) {
        for (const v of DEFAULT_SETTINGS[setting]) expect(offered).toContain(`${setting}:${v}`);
      }
    }
  });

  it("derives on, off and mixed from the selected options", () => {
    const modes = filter("scales", "Modes");
    expect(filterState(settings(), modes)).toBe("off"); // church modes are off by default
    expect(filterState(settings({ scaleTypes: ["major", "dorian"] }), modes)).toBe("mixed");
    expect(filterCount(settings({ scaleTypes: ["major", "dorian"] }), modes)).toBe(1);
    expect(filterState(settings({ scaleTypes: ["dorian", "phrygian", "lydian", "mixolydian", "locrian"] }), modes)).toBe("on");
  });

  it("sum up a partial choice as the shorter list", () => {
    const sus = filter("chords", "Sus and 6ths");
    expect(filterSummary(settings({ chordQualities: ["M", "sus4"] }), sus)).toBe("Sus4");
    expect(filterSummary(settings({ chordQualities: ["sus2", "sus4"] }), sus)).toBe("Sus2, Sus4");
    expect(filterSummary(settings({ chordQualities: ["sus4", "6", "m6"] }), sus)).toBe("All but Sus2");
    expect(filterSummary(settings({ chordQualities: [] }), sus)).toBe("");
    expect(filterSummary(settings({ chordQualities: ["sus2", "sus4", "6", "m6"] }), sus)).toBe("");
  });

  it("covers the pentatonics and blues, on by default", () => {
    const pentatonic = filter("scales", "Pentatonic");
    expect(pentatonic.options.map((o) => o.value)).toEqual(["major pentatonic", "minor pentatonic", "minor blues"]);
    expect(filterState(settings(), pentatonic)).toBe("on");
  });

  it("keeps sus chords out of Triads", () => {
    expect(filter("chords", "Triads").options.map((o) => o.value)).toEqual(["M", "m", "dim", "aug"]);
  });

  it("turns all of its options on from off or mixed, and all off from on", () => {
    const minor = filter("scales", "Minor");
    const mixed = settings({ scaleTypes: ["major", "harmonic minor"] });
    const on = toggleFilter(mixed, minor);
    expect(on.scaleTypes).toEqual(["major", "harmonic minor", "minor", "melodic minor"]);
    expect(toggleFilter(on, minor).scaleTypes).toEqual(["major"]);
  });

  it("leaves other settings alone", () => {
    const s = settings();
    const next = toggleFilter(s, filter("chords", "Inversions"));
    expect(next.inversions).toEqual([0]);
    expect(next.chordQualities).toEqual(s.chordQualities);
    expect(s.inversions).toEqual([0, 1, 2, 3]); // not mutated
  });

  it("can't be turned off when that would leave nothing to draw", () => {
    const chords = modeById("chords");
    const triadsOnly = settings({ chordQualities: ["M", "m", "dim", "aug"] });
    expect(filterLocked(triadsOnly, chords, filter("chords", "Triads"))).toBe(true);
    expect(filterLocked(triadsOnly, chords, filter("chords", "7ths"))).toBe(false); // turning on is fine
    expect(filterLocked(settings(), chords, filter("chords", "Triads"))).toBe(false);
    // Inversions off with root position unticked in the filter sheet would empty the pool.
    expect(filterLocked(settings({ inversions: [1, 2, 3] }), chords, filter("chords", "Inversions"))).toBe(true);
    // Already empty (no keys): nothing to protect, so filters stay free.
    expect(filterLocked(settings({ keys: [], chordQualities: ["M"] }), chords, filter("chords", "Triads"))).toBe(false);
  });

  it("split progressions by key", () => {
    const major = filter("progressions", "Major");
    const minor = filter("progressions", "Minor");
    expect([...major.options, ...minor.options].map((o) => o.value).sort()).toEqual([...DEFAULT_SETTINGS.progressions].sort());
  });
});
