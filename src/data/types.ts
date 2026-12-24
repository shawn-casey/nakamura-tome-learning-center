// Core data model for machine layouts.
// A "unit" is anything that holds tools: a turret, a swiveling B-axis turret,
// an ATC tool spindle, or a fixed turret (indexes, no axis travel). Units are numbered by control
// channel (CH1, CH2, CH3).
import type { T } from '../lib/text';

export type Axis = 'X' | 'Y' | 'Z';
export type Tier = 'upper' | 'lower';
export type Slot = 'left' | 'center' | 'right';
export type UnitType = 'turret' | 'b-turret' | 'tool-spindle' | 'fixed-turret';
export type Channel = 'CH1' | 'CH2' | 'CH3';

export interface Unit {
  ch?: Channel; // a fixed turret has no axes, so no channel of its own
  type: UnitType;
  tier: Tier;
  slot: Slot;
  axes: Axis[]; // standard axes
  optionalAxes?: Axis[]; // axes available as an option, e.g. Y (op.)
  note?: T;
}

export type RightSpindle = 'opposed' | 'sub' | 'none';

export interface RightSide {
  spindle: RightSpindle; // opposed = twin-spindle machine, sub = sub spindle on a single-turret machine
  x3?: 'std' | 'op'; // right spindle travels in X
  tailstock?: 'std' | 'op';
  zLabel?: string; // how the catalog names the right-spindle Z travel (default B2)
  xLabel?: string; // how the catalog names the right-spindle X travel (default X3; SC-100X² prints X2)
}

export interface Config {
  key: string;
  label: T;
  alias?: string; // when the spec has its own machine name, e.g. NT-Flex+, JX-250W
  optional?: boolean; // the whole spec is an option / alternate spec
  units: Unit[];
  right: RightSide;
  note?: T;
}

export type FamilyId = 'one' | 'two' | 'three' | 'atc';
export type SeriesId =
  | 'AS'
  | 'SC'
  | 'WT'
  | 'WY'
  | 'FLEX'
  | 'NTJ'
  | 'TW'
  | 'NTY3'
  | 'JX'
  | 'MX'
  | 'RX'
  | 'NTRX';

export interface Source {
  label: T;
  url?: string;
}

export interface ModelOption {
  name: T;
  level: 'std' | 'op';
  note?: T;
  tailstock?: boolean; // a tailstock row (so the generic tailstock row isn't added twice)
}

export interface Model {
  id: string;
  name: string; // display name, may contain ² / ³
  plainName: string; // ASCII form
  aliases?: string[];
  family: FamilyId;
  series: SeriesId;
  isNew?: T; // short note when launched 2025–2026, e.g. "Announced Nov 2026"
  summary: T;
  tagline?: string; // short official English tagline, quoted as published on nakamura-tome.com
  taglineJa?: string; // the official Japanese catch copy from nakamura-tome.co.jp, when it differs
  remember: T; // memory hook
  configs: Config[];
  options?: ModelOption[]; // layout-related options beyond what the configs show (tailstock type, parts catcher…)
  sources: Source[];
  calls?: string[]; // ids of judgment calls that affect this model
}

// A concrete layout with every option decided (used for quizzes and filters).
export interface ConcreteUnit {
  ch?: Channel;
  type: UnitType;
  tier: Tier;
  slot: Slot;
  axes: Axis[];
}

export interface ConcreteRight {
  spindle: RightSpindle;
  x3: boolean;
  tailstock: boolean;
}

export interface Variant {
  modelId: string;
  configKey: string;
  configLabel: T;
  isOption: boolean;
  optionNotes: T[];
  units: ConcreteUnit[];
  right: ConcreteRight;
}
