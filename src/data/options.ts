// Layout-related options from the Options Guide Ver.4.0 (Feb 2024).
// Only the parts that change where things sit in the machine: parts catchers
// and tailstock types. Models newer than the guide either borrow the data of
// the machine they replace (flagged as such) or are left out.

export type CatcherKind = 'PCA' | 'PCG' | 'PCT' | 'TG' | 'TSG' | 'REM';

/** Where the catcher sits in the front view. */
export type CatcherSpot =
  | 'lower-left' // drop-type bucket under the left spindle
  | 'lower-right' // drop-type bucket under the right spindle
  | 'upper-right' // gripper over the right spindle
  | 'turret-left' // mounted on the lower-left turret
  | 'turret-right' // mounted on the lower-right turret
  | 'upper-turret' // on the B-axis turret
  | 'tool-spindle'; // held by the tool spindle

export interface Catcher {
  kind: CatcherKind;
  spot: CatcherSpot;
  note?: string;
  std?: boolean;
}

export interface CatcherSet {
  guideName: string; // name in the Options Guide
  predecessor?: boolean; // data borrowed from the machine this one replaces
  items: Catcher[];
}

export const CATCHER_INFO: Record<CatcherKind, { name: string; short: string; what: string }> = {
  PCA: {
    name: 'Parts catcher A',
    short: 'A',
    what: 'Drop type. The finished part falls into a bucket that swings out of the machine or onto a part receiver. Also takes bar remnants.',
  },
  PCG: {
    name: 'Parts catcher G',
    short: 'G',
    what: 'Gripper type. Grips the finished part and puts it on an in-machine conveyor, so it is not scratched. Works during left-spindle machining.',
  },
  PCT: {
    name: 'Parts catcher T',
    short: 'T',
    what: 'A bucket mounted on a turret station. The turret carries the part out, so it costs a station and limits the tools next to it.',
  },
  TG: {
    name: 'Turret gripper',
    short: 'TG',
    what: 'A gripper on the turret that unloads parts from either spindle.',
  },
  TSG: {
    name: 'Tool spindle gripper',
    short: 'TS',
    what: 'The tool spindle picks up a gripper from the ATC and unloads (or loads) the part itself.',
  },
  REM: {
    name: 'Remnant unloading',
    short: 'R',
    what: 'A turret-mounted unit that takes out bar remnants when a bar feeder is used.',
  },
};

/** Combinations the guide says cannot be fitted together. */
export const INCOMPATIBLE: string[] = [
  'Parts catcher A with parts catcher T',
  'Parts catcher A on the right side with parts catcher G',
  'Parts catcher T on the right side with parts catcher G',
  'Turret gripper with parts catcher G',
  'Tool spindle gripper with parts catcher G',
];

const A_L: Catcher = { kind: 'PCA', spot: 'lower-left' };
const A_R: Catcher = { kind: 'PCA', spot: 'lower-right' };
const G: Catcher = { kind: 'PCG', spot: 'upper-right' };
const T_R: Catcher = { kind: 'PCT', spot: 'turret-right' };
const T_L: Catcher = { kind: 'PCT', spot: 'turret-left' };

export const CATCHERS: Record<string, CatcherSet> = {
  'sc-100': { guideName: 'SC-100', items: [A_L] },
  'sc-200-2': { guideName: 'SC-200II', items: [A_L] },
  'sc-200-2l': { guideName: 'SC-200IIL', items: [A_L] },
  'sc-300-2': { guideName: 'SC-300II', items: [A_L] },
  'sc-300-2l': { guideName: 'SC-300IIL', items: [A_L] },
  'sc-450l': { guideName: 'SC-450L', items: [A_L] },

  'wt-100': { guideName: 'WT-100', items: [A_L, G, T_R] },
  'wt-100v': { guideName: 'WT-100', predecessor: true, items: [A_L, G, T_R] },
  'wt-150v': { guideName: 'WT-150II', predecessor: true, items: [A_L, G, T_R] },
  'wt-250-2': { guideName: 'WT-250II', items: [A_L, G] },
  'wt-300': { guideName: 'WT-300', items: [A_L, G] },
  'wy-100v': {
    guideName: 'WY-100V',
    items: [G, { kind: 'REM', spot: 'turret-left', note: 'Uses the lower-left turret' }],
  },
  'wy-150v': { guideName: 'WY-150', predecessor: true, items: [A_R, G, { ...T_L, note: 'Uses the lower-left turret' }] },
  'wy-250l': { guideName: 'WY-250L', items: [A_L, G, { ...T_R, note: 'On the lower-right turret, for unloading' }] },
  'ntj-100': {
    guideName: 'NTJ-100',
    items: [A_L, G, T_R, { kind: 'TG', spot: 'upper-turret', note: 'Unloads from the left or right spindle' }],
  },
  'super-ntj': { guideName: 'Super NTJ', items: [A_L, G] },

  'nty3-100v': { guideName: 'NTY3-100', predecessor: true, items: [A_R, G, { ...T_L, note: 'Uses the lower-left turret' }] },
  'nty3-150v': { guideName: 'NTY3-150', predecessor: true, items: [A_R, G, { ...T_L, note: 'Uses the lower-left turret' }] },
  'nty3-250': { guideName: 'NTY3-250', items: [A_L, G, { ...T_R, note: 'On the lower-right turret, for unloading' }] },

  'jx-200': { guideName: 'JX-200', items: [A_L, { ...G, std: true, note: 'Standard with the Ø65 spindle, option with Ø80' }] },
  'jx-250': {
    guideName: 'JX-250',
    items: [
      { ...A_L, note: 'JX-250S only' },
      G,
      { ...T_R, note: 'On the right lower turret' },
      { kind: 'TSG', spot: 'tool-spindle', note: 'Unloading only' },
      { kind: 'REM', spot: 'turret-right', note: 'S: right turret. W: left turret' },
    ],
  },
  'mx-100': { guideName: 'MX-100', items: [G, { kind: 'REM', spot: 'lower-left', note: 'Left-spindle remnants only' }] },
  'ntrx-300': {
    guideName: 'NTRX-300',
    items: [A_L, { ...G, note: 'Not with the Ø90 spindle' }, { kind: 'TSG', spot: 'tool-spindle', note: 'Loading and unloading' }],
  },
  'ntrx-300l': {
    guideName: 'NTRX-300L',
    items: [A_L, { ...G, note: 'Not with the Ø90 spindle' }, { kind: 'TSG', spot: 'tool-spindle', note: 'Loading and unloading' }],
  },
};

export const catcherKinds = (id: string): CatcherKind[] => CATCHERS[id]?.items.map((c) => c.kind) ?? [];

// ---------------------------------------------------------------------------
// Tailstock types (Options Guide, "Tailstock" pages)
// ---------------------------------------------------------------------------
export const TAILSTOCK_TYPES: { name: string; what: string; models: string }[] = [
  { name: 'Manual', what: 'Unclamp the bolts, slide the tailstock by hand, clamp again.', models: 'AS-200, AS-200L (catalog)' },
  {
    name: 'Knock type',
    what: 'A knock pin couples the tailstock to the turret slide, so the turret Z-axis moves it. Positions are set in the program.',
    models: 'SC-200II, SC-200IIL, SC-300II, SC-300IIL',
  },
  {
    name: 'NC servo-driven',
    what: 'Its own ball screw and servo. The NC commands the position. No quill, so no quill interlock is needed.',
    models: 'SC-100, SC-200II, SC-200IIL (std.), SC-300II, SC-300IIL, SC-450L, WT-150V, NTRX-300, NTRX-300L',
  },
  { name: 'Retractable NC', what: 'NC tailstock that retracts out of the way. Comes with the NT-Flex+ spec.', models: 'NT-Flex+' },
];
