import "./style.css";
import { icon, MODE_ICONS } from "./icons";
import {
  filterCount, filterLocked, filterState, filterSummary, keysFilter, MODES, modeById, NOTATION_CHOICES, toggleFilter,
  type Chip, type Choice, type Filter, type Prompt,
} from "./modes";
import { ShuffleBag } from "./random";
import {
  COUNT_OPTIONS, loadSettings, saveSettings, type ModeId, type Settings,
} from "./settings";

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

const els = {
  tabs: $<HTMLElement>("tabs"),
  music: document.querySelector<HTMLElement>(".sheet")!,
  card: $<HTMLElement>("card"),
  filters: $<HTMLElement>("filters"),
  next: $<HTMLButtonElement>("next"),
  perRow: $<HTMLElement>("per-row"),
  openSheet: $<HTMLButtonElement>("open-sheet"),
  sheet: $<HTMLDialogElement>("filter-sheet"),
  sheetTitle: $<HTMLElement>("filter-sheet-title"),
  sheetBody: $<HTMLElement>("filter-sheet-body"),
  poolSize: $<HTMLElement>("pool-size"),
  expandAll: $<HTMLButtonElement>("expand-all"),
};

// Static icons in the page shell; their controls keep text labels for screen readers.
const perRowLabel = $<HTMLElement>("per-row-label");
perRowLabel.insertAdjacentHTML("afterbegin", icon("rows"));
els.next.insertAdjacentHTML("beforeend", icon("arrowRight"));
els.openSheet.innerHTML = icon("funnelSimple");

const settings: Settings = loadSettings();
let bag = new ShuffleBag([]);
let poolSignature = "";
/** The row being practised now. */
let current: Prompt[] = [];

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** The count picker's value for the current mode. */
const count = () => settings.counts[settings.mode] ?? 1;
const countOptions = () => COUNT_OPTIONS[settings.mode];
/** Prompts per row: the count, unless the mode spends it on notes within one prompt. */
const rowLength = () => (modeById(settings.mode).countsNotes ? 1 : count());

// ---- Drawing ----

/** Rebuilds the shuffle bag if the set of possible prompts changed. */
function syncPool(): void {
  const mode = modeById(settings.mode);
  const pool = mode.pool(settings);
  const signature = `${mode.id}:${pool.join(",")}`;
  if (signature === poolSignature) return;
  poolSignature = signature;
  bag = new ShuffleBag(pool);
}

/** Draws one row, with no item repeated inside the row when the pool allows it. */
function drawRow(): Prompt[] {
  syncPool();
  const mode = modeById(settings.mode);
  const used = new Set<string>();
  const row: Prompt[] = [];
  for (let i = 0; i < rowLength(); i++) {
    const id = bag.next(used);
    if (id === undefined) break;
    used.add(id);
    row.push(mode.render(id, settings));
  }
  return row;
}

/** Draws a new row. */
function advance(): void {
  current = drawRow();
  render();
}

// ---- Rendering ----

function renderTabs(): void {
  els.tabs.innerHTML = MODES.map(
    (m, i) =>
      `<button type="button" class="tab" data-mode="${m.id}" aria-pressed="${m.id === settings.mode}"
        title="${esc(m.label)} (${i + 1})">${icon(MODE_ICONS[m.id])}<span class="tab-label">${esc(m.label)}</span></button>`,
  ).join("");
}

function renderPerRow(): void {
  const unit = modeById(settings.mode).countsNotes ? "Notes" : "Per row";
  perRowLabel.title = unit;
  perRowLabel.querySelector(".visually-hidden")!.textContent = unit;
  els.perRow.innerHTML = countOptions().map(
    (n) =>
      `<button type="button" data-count="${n}" aria-pressed="${n === count()}"
        aria-label="${n} ${unit.toLowerCase()}">${n}</button>`,
  ).join("");
}

/** A check box: ticked, dashed with a count when only some of its options are on, or empty. */
function checkBox(f: Filter, className: string, attrs: string): string {
  const state = filterState(settings, f);
  const pressed = state === "on" ? "true" : state === "off" ? "false" : "mixed";
  const box = icon(state === "on" ? "checkSquare" : state === "off" ? "square" : "minusSquare");
  const part = state === "mixed"
    ? `<span class="part" aria-hidden="true">${filterCount(settings, f)}/${f.options.length}</span>`
    : "";
  return `<button type="button" class="${className}" aria-pressed="${pressed}" ${attrs}>${box}<span>${esc(f.label)}</span>${part}</button>`;
}

/** The mode's high-level filters, under the prompt, beside the button that opens them all. */
function renderFilters(): void {
  const mode = modeById(settings.mode);
  els.filters.innerHTML = mode.filters
    .map((f, i) => {
      if (f.sheetOnly) return "";
      const locked = filterLocked(settings, mode, f) ? `aria-disabled="true" title="At least one must stay on"` : "";
      const name = f.shortLabel ? `aria-label="${esc(f.label)}" data-short="${esc(f.shortLabel)}"` : "";
      return checkBox(f, "filter", `data-filter="${i}" ${name} ${locked}`);
    })
    .join("");
  fitFilters();
}

/** Puts the filters two by two when one line can't hold them. Measured with every count
    showing (phones hide them), the widest the row gets, so tapping a filter never changes
    the layout. */
function fitFilters(): void {
  const { filters } = modeById(settings.mode);
  const buttons = [...els.filters.querySelectorAll<HTMLElement>("[data-filter]")];
  const counts = buttons.flatMap((button) => {
    const total = filters[Number(button.dataset.filter)].options.length;
    if (total < 2 || button.querySelector(".part")) return [];
    const part = document.createElement("span");
    part.className = "part";
    part.textContent = `${total}/${total}`;
    button.append(part);
    return [part];
  });
  els.filters.classList.remove("stacked");
  // Centered filters overflow on both sides, so measure the buttons, not their box.
  const footer = els.filters.closest(".controls")!.getBoundingClientRect();
  const overflows = buttons.some((button) => {
    const { left, right } = button.getBoundingClientRect();
    return left < footer.left - 0.5 || right > footer.right + 0.5;
  });
  for (const part of counts) part.remove();
  els.filters.classList.toggle("stacked", overflows);
}

function chipList(chips: Chip[], className: string): string {
  const grid = chips.length === 12 ? " bars" : ""; // 12-bar blues reads best as 3 rows of 4
  return `<ol class="${className}${grid}">${chips
    .map((c) => {
      const octave = c.octave ? ` data-octave="${c.octave}"` : "";
      const label = c.octave ? ` aria-label="${esc(c.text)} (${c.octave < 0 ? "low" : "high"})"` : "";
      return `<li class="chip"${octave}${label}>${esc(c.text)}</li>`;
    })
    .join("")}</ol>`;
}

function tile(p: Prompt): string {
  // --chars and --lines let the title scale to fit its tile (see .title in CSS).
  const lines = p.title.split("\n");
  // A slash counts double: "Am7/G" is wide for its length, and would break after the slash.
  const longestLine = Math.max(...lines.map((line) => line.length + (line.includes("/") ? 1 : 0)));
  return `
    <article class="tile" style="--chars:${Math.max(longestLine, 5)};--lines:${lines.length}">
      <p class="title">${esc(p.title)}</p>
      ${p.subtitle ? `<p class="subtitle">${esc(p.subtitle)}</p>` : ""}
      ${p.sequence ? chipList(p.sequence, "chips sequence") : ""}
    </article>`;
}

function row(prompts: Prompt[]): string {
  const n = prompts.length;
  const multi = n > 1 ? " multi" : "";
  // Key and scale names are long, so they stack sooner. Set by mode, not by what was
  // drawn, so the layout holds still from one prompt to the next.
  const names = settings.mode === "keys" || settings.mode === "scales" ? " names" : "";
  return `<div class="row${multi}${names}" data-n="${n}" style="--n:${n}">${prompts.map(tile).join("")}</div>`;
}

function render(): void {
  if (!current.length) {
    els.card.innerHTML = `
      <p class="kind">Nothing to draw</p>
      <p class="empty">Your filters leave no options for ${esc(modeById(settings.mode).label.toLowerCase())}.
        <button type="button" class="link" data-action="filters">Turn some back on</button>.</p>`;
    return;
  }

  els.card.innerHTML = `
    <p class="kind">${esc(current[0].kind)}</p>
    ${row(current)}`;
  fitRow();
}

/** Portrait tablets stack the prompts (see .row in CSS), which suits a tall screen. On a squarer one the stacked rows can push the page past the screen: then the
    row goes back across, as in landscape, so the practice screen never scrolls for it. */
function fitRow(): void {
  const r = els.card.querySelector<HTMLElement>(".row");
  if (!r) return;
  r.classList.remove("across");
  const root = document.documentElement;
  if (root.scrollHeight > root.clientHeight) r.classList.add("across");
}

let fitPending = false;
function refit(): void {
  if (fitPending) return;
  fitPending = true;
  requestAnimationFrame(() => {
    fitPending = false;
    fitFilters(); // first: it changes the height left for the row
    fitRow();
  });
}
window.addEventListener("resize", refit);
// Text is measured in the web fonts: check again once they have loaded. All are loaded now,
// since a font otherwise waits for its first use (the italic, for the first subtitle) and
// would change the layout then. WebKit doesn't reliably report those late loads.
void Promise.allSettled([...document.fonts].map((font) => font.load())).then(refit);

// ---- Filter sheet ----

/** Everything the sheet can filter in the current mode; data-filter counts through it. */
const sheetFilters = (): Filter[] => [...modeById(settings.mode).filters, keysFilter(settings.noteNames)];

const longestLabel = (filters: Filter[]) => Math.max(...filters.flatMap((f) => f.options.map((o) => o.label.length)));

/** Labels longer than this get wider columns than the other groups (see .options.wide). */
const WIDE_LABEL = 16;

/**
 * The groups opened in the filter sheet, which start folded. Kept for the session, so the
 * sheet opens as it was left. The keys are shared by every mode, so they open once for all.
 */
const expanded = new Set<string>();
const groupId = (f: Filter) => (f.setting === "keys" ? "keys" : `${settings.mode}:${f.label}`);
/** Filters with options of their own to fold away under their heading. */
const folds = (f: Filter) => f.options.length > 1;

/** A filter as a heading, over a check box for each of its options if it has several. */
function filterGroup(f: Filter, i: number): string {
  const note = f.note ? `<p class="note">${esc(f.note)}</p>` : "";
  if (!folds(f)) {
    return `
    <div class="group ${f.setting}" role="group" aria-label="${esc(f.label)}">
      <div class="group-head">${checkBox(f, "filter", `data-filter="${i}"`)}</div>${note}
    </div>`;
  }
  const open = expanded.has(groupId(f));
  const chars = longestLabel([f]);
  const id = `options-${i}`;
  const summary = open ? "" : filterSummary(settings, f);
  return `
    <div class="group ${f.setting}" role="group" aria-label="${esc(f.label)}">
      <div class="group-head">${checkBox(f, "filter", `data-filter="${i}"`)}<button type="button" class="fold"
        data-expand="${i}" aria-expanded="${open}" aria-controls="${id}" aria-label="${esc(f.label)} options">${icon("caretDown")}</button></div>${note}${
        summary ? `<p class="summary">${esc(summary)}</p>` : ""}
      <div class="options${chars > WIDE_LABEL ? " wide" : ""}" id="${id}" style="--chars:${chars}"${open ? "" : " hidden"}>${f.options
        .map((o, j) => checkBox({ ...f, label: o.label, options: [o] }, "filter", `data-filter="${i}" data-option="${j}"`))
        .join("")}</div>
    </div>`;
}

/** Opens or folds every group of the sheet at once. */
function setAllExpanded(open: boolean): void {
  for (const f of sheetFilters().filter(folds)) {
    if (open) expanded.add(groupId(f));
    else expanded.delete(groupId(f));
  }
}

/** A filter with no options of its own to list: in the sheet, it shares a group with its neighbors. */
const standsAlone = (f: Filter) => f.options.length === 1 && !f.note;

/** Filters that are only a check box each, side by side in one group, in the columns of the options. */
function filterRow(filters: [Filter, number][], label: string): string {
  const chars = longestLabel(filters.map(([f]) => f));
  return `
    <div class="group row" role="group" aria-label="${esc(label)}">
      <div class="options" style="--chars:${chars}">${filters
        .map(([f, i]) => checkBox(f, "filter", `data-filter="${i}"`))
        .join("")}</div>
    </div>`;
}

/** The mode's own filters: each its own group, but runs of lone check boxes share one. */
function modeGroups(filters: Filter[], label: string): string {
  const html: string[] = [];
  let run: [Filter, number][] = [];
  const flush = () => {
    if (run.length > 1) html.push(filterRow(run, label));
    else if (run.length === 1) html.push(filterGroup(...run[0]));
    run = [];
  };
  filters.forEach((f, i) => {
    if (standsAlone(f)) {
      run.push([f, i]);
    } else {
      flush();
      html.push(filterGroup(f, i));
    }
  });
  flush();
  return html.join("");
}

/** A single choice: its name, then its options in the Per row style. */
function choiceGroup(c: Choice, i: number): string {
  return `
    <div class="group choice" role="group" aria-label="${esc(c.label)}">
      <span class="choice-label">${esc(c.label)}</span>
      <div class="segmented">${c.options.map(
        (o, j) => `<button type="button" data-choice="${i}" data-option="${j}" aria-pressed="${o.value === settings[c.setting]}">${esc(o.label)}</button>`,
      ).join("")}</div>
    </div>`;
}

function renderSheet(): void {
  const mode = modeById(settings.mode);
  const filters = sheetFilters();
  const last = filters.length - 1;
  const n = mode.pool(settings).length;
  // Redrawing replaces the buttons: keep the keyboard's place.
  const focused = document.activeElement as HTMLElement | null;
  const { filter, option, choice, expand } = (els.sheetBody.contains(focused) && focused?.dataset) || {};

  els.sheetTitle.textContent = mode.label;
  els.poolSize.textContent = n === 0 ? "Nothing to draw" : n === 1 ? "1 prompt" : `${n} prompts`;
  // Only worth a button when there is more than one group to open.
  const foldable = filters.filter(folds);
  const allOpen = foldable.every((f) => expanded.has(groupId(f)));
  els.expandAll.hidden = foldable.length < 2;
  els.expandAll.textContent = allOpen ? "Collapse all" : "Expand all";
  els.expandAll.setAttribute("aria-expanded", String(allOpen));
  // The columns line up across the groups, apart from any with long labels.
  const sectionChars = Math.max(0, ...mode.filters.map((f) => longestLabel([f])).filter((n) => n <= WIDE_LABEL));
  const own = modeGroups(filters.slice(0, last), mode.label);
  els.sheetBody.innerHTML = `
    <section style="--section-chars:${sectionChars}">${own}</section>
    <section>
      ${filterGroup(filters[last], last)}
      ${NOTATION_CHOICES.map(choiceGroup).join("")}
    </section>`;

  const again = choice
    ? `[data-choice="${choice}"][data-option="${option}"]`
    : expand
    ? `[data-expand="${expand}"]`
    : filter && `[data-filter="${filter}"]${option ? `[data-option="${option}"]` : ":not([data-option])"}`;
  if (again) els.sheetBody.querySelector<HTMLElement>(again)?.focus({ preventScroll: true });
}

// ---- Events ----

function setMode(id: ModeId): void {
  if (settings.mode === id) return;
  settings.mode = id;
  saveSettings(settings);
  renderTabs();
  renderPerRow();
  renderFilters();
  advance();
}

/** Changes the count (row length, or solfege notes), and redraws so the change shows at once. */
function setCount(n: number): void {
  if (!countOptions().includes(n) || n === count()) return;
  settings.counts[settings.mode] = n;
  saveSettings(settings);
  renderPerRow();
  advance();
}

function stepCount(direction: 1 | -1): void {
  const options = countOptions();
  const i = options.indexOf(count());
  const next = options[Math.min(Math.max(i + direction, 0), options.length - 1)];
  if (next !== undefined) setCount(next);
}

/** Saves changed filters and redraws the row at once, so the change shows where the player is looking. */
function onFiltersChanged(): void {
  saveSettings(settings);
  renderFilters();
  advance();
}

function onFilterTapped(index: number): void {
  const mode = modeById(settings.mode);
  const filter = mode.filters[index];
  if (!filter || filterLocked(settings, mode, filter)) return;
  Object.assign(settings, toggleFilter(settings, filter));
  onFiltersChanged();
}

els.tabs.addEventListener("click", (e) => {
  const tab = (e.target as HTMLElement).closest<HTMLButtonElement>("[data-mode]");
  if (tab) setMode(tab.dataset.mode as ModeId);
});

els.next.addEventListener("click", advance);

els.perRow.addEventListener("click", (e) => {
  const button = (e.target as HTMLElement).closest<HTMLButtonElement>("[data-count]");
  if (button) setCount(Number(button.dataset.count));
});

els.filters.addEventListener("click", (e) => {
  const button = (e.target as HTMLElement).closest<HTMLButtonElement>("[data-filter]");
  if (button) onFilterTapped(Number(button.dataset.filter));
});

// The whole sheet of music is a shortcut for Next: the biggest target there is, for a hand
// that leaves the keys without looking.
/** A press that moves further than this (px) is a drag or a swipe, not a tap. */
const TAP_SLOP = 10;
let pressedAt: { x: number; y: number } | null = null;

els.music.addEventListener("pointerdown", (e) => {
  pressedAt = { x: e.clientX, y: e.clientY };
});

els.music.addEventListener("click", (e) => {
  const action = (e.target as HTMLElement).closest<HTMLElement>("[data-action]")?.dataset.action;
  if (action === "filters") {
    openSheet();
    return;
  }
  const moved = pressedAt ? Math.hypot(e.clientX - pressedAt.x, e.clientY - pressedAt.y) : 0;
  if (current.length && moved <= TAP_SLOP) advance();
});

function openSheet(): void {
  renderSheet();
  els.sheetBody.scrollTop = 0;
  els.sheet.showModal();
  fitRow(); // Beside the sheet, the prompt has less width.
}
els.openSheet.addEventListener("click", openSheet);
els.sheet.addEventListener("close", fitRow);

els.expandAll.addEventListener("click", () => {
  setAllExpanded(els.expandAll.getAttribute("aria-expanded") !== "true");
  renderSheet();
});

/** Slides the sheet away (.closing in CSS), then closes it. Under reduced motion, or where
    the animation doesn't run, it closes at once. */
function closeSheet(): void {
  const sheet = els.sheet;
  if (!sheet.open || sheet.classList.contains("closing")) return;
  sheet.classList.add("closing");
  fitRow(); // In landscape the sheet of music takes its width back at once.
  const done = () => {
    sheet.classList.remove("closing");
    sheet.close();
  };
  const leaving = sheet.getAnimations().map((a) => a.finished);
  if (!leaving.length) return done();
  void Promise.allSettled(leaving).then(done);
}

// Done, Escape, the back gesture and a click on the backdrop all slide the sheet away.
els.sheet.querySelector("form")!.addEventListener("submit", (e) => {
  e.preventDefault();
  closeSheet();
});
els.sheet.addEventListener("cancel", (e) => {
  // The browser may not let a page hold up a cancel; then the sheet simply closes.
  if (!e.cancelable) return;
  e.preventDefault();
  closeSheet();
});
els.sheet.addEventListener("click", (e) => {
  if (e.target === els.sheet) closeSheet();
});

// Unlike the footer's filters, these can all be turned off, on the way to picking a few.
els.sheetBody.addEventListener("click", (e) => {
  const button = (e.target as HTMLElement).closest<HTMLButtonElement>("button");
  if (!button) return;
  const { filter, option, choice, expand } = button.dataset;
  if (expand) {
    const id = groupId(sheetFilters()[Number(expand)]);
    if (!expanded.delete(id)) expanded.add(id);
    renderSheet();
    return;
  }
  if (choice) {
    const c = NOTATION_CHOICES[Number(choice)];
    Object.assign(settings, { [c.setting]: c.options[Number(option)].value });
  } else {
    const f = sheetFilters()[Number(filter)];
    const target = option ? { ...f, options: [f.options[Number(option)]] } : f;
    Object.assign(settings, toggleFilter(settings, target));
  }
  onFiltersChanged();
  renderSheet();
});

document.addEventListener("keydown", (e) => {
  if (els.sheet.open || e.metaKey || e.ctrlKey || e.altKey) return;
  const target = e.target as HTMLElement;
  const onControl = target.matches("button, input, select, textarea");
  if ((e.key === " " || e.key === "Enter") && !onControl) {
    e.preventDefault();
    advance();
  } else if (e.key === "ArrowRight") {
    advance();
  } else if (e.key === "+" || e.key === "=") {
    stepCount(1);
  } else if (e.key === "-" || e.key === "_") {
    stepCount(-1);
  } else if (/^[1-9]$/.test(e.key) && MODES[Number(e.key) - 1]) {
    setMode(MODES[Number(e.key) - 1].id);
  }
});

// ---- Screen wake lock (keeps the screen on while practising) ----

// Always on: the app is read at the piano, hands busy, so the screen must not sleep.

let wakeLock: WakeLockSentinel | null = null;

async function acquireWake(): Promise<void> {
  if (wakeLock || document.visibilityState !== "visible") return;
  try {
    wakeLock = await navigator.wakeLock.request("screen");
    wakeLock.addEventListener("release", () => {
      wakeLock = null;
    });
  } catch {
    // Not allowed yet (some browsers want a user gesture); retried on the next tap.
  }
}

if ("wakeLock" in navigator) {
  void acquireWake();
  // The browser drops the lock when the tab is hidden; take it back on return.
  document.addEventListener("visibilitychange", () => void acquireWake());
  // Fallback for browsers that only grant the lock after a user gesture.
  document.addEventListener("pointerdown", () => void acquireWake());
  document.addEventListener("keydown", () => void acquireWake());
}

// ---- Start ----

renderTabs();
renderPerRow();
renderFilters();
advance();
