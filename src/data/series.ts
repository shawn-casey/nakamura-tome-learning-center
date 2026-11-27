import type { FamilyId, SeriesId } from './types';

export interface FamilyInfo {
  id: FamilyId;
  name: string;
  short: string;
  rule: string;
  series: SeriesId[];
}

export const FAMILIES: FamilyInfo[] = [
  {
    id: 'one',
    name: 'One turret',
    short: '1 turret',
    rule: 'One upper turret and one main spindle. A sub spindle or tailstock on the right is usually an option.',
    series: ['AS', 'SC'],
  },
  {
    id: 'two',
    name: 'Two turrets',
    short: '2 turrets',
    rule: 'Two turrets and opposed twin spindles. The series letters tell you where the Y-axes are.',
    series: ['WT', 'WY', 'FLEX', 'NTJ', 'TW'],
  },
  {
    id: 'three',
    name: 'Three turrets',
    short: '3 turrets',
    rule: 'Two upper turrets and one lower turret, every one with a Y-axis.',
    series: ['NTY3'],
  },
  {
    id: 'atc',
    name: 'Tool spindle (ATC)',
    short: 'Tool spindle',
    rule: 'A B-axis tool spindle (B1) with an automatic tool changer up top, and zero, one or two lower turrets.',
    series: ['JX', 'MX', 'RX', 'NTRX'],
  },
];

export const FAMILY_BY_ID = Object.fromEntries(FAMILIES.map((f) => [f.id, f])) as Record<FamilyId, FamilyInfo>;

export interface SeriesInfo {
  id: SeriesId;
  name: string;
  family: FamilyId;
  rule: string;
}

export const SERIES: SeriesInfo[] = [
  { id: 'AS', name: 'AS', family: 'one', rule: 'Single turret with Y-axis. AS-200L can add a sub spindle.' },
  { id: 'SC', name: 'SC', family: 'one', rule: 'Single turret, sizes 100 to 450. Y is standard on some, optional on others.' },
  { id: 'WT', name: 'WT', family: 'two', rule: 'Upper + lower turret. Y on the upper turret only (standard or option).' },
  { id: 'WY', name: 'WY', family: 'two', rule: 'Upper + lower turret, Y on both. WY-100V and WY-150V put the upper turret on the right.' },
  { id: 'FLEX', name: 'NT-Flex', family: 'two', rule: 'Compact WT-style layout. NT-Flex+ adds X3 on the R-spindle and lower Y.' },
  { id: 'NTJ', name: 'NTJ', family: 'two', rule: 'The upper turret swivels on B1. The lower turret is a normal turret.' },
  { id: 'TW', name: 'TW', family: 'two', rule: 'Two turrets side by side on top, no Y-axis, heavy duty.' },
  { id: 'NTY3', name: 'NTY³', family: 'three', rule: 'Three turrets, three Y-axes. The lower turret is on the left on the 100V and 150V, on the right on the 250.' },
  { id: 'JX', name: 'JX', family: 'atc', rule: 'Tool spindle + lower turret(s) with Y. Which side the turret is on depends on the model.' },
  { id: 'MX', name: 'MX', family: 'atc', rule: 'Tool spindle + one lower turret on the left, no Y on the turret.' },
  { id: 'RX', name: 'RX', family: 'atc', rule: 'Compact tool spindle, no turret.' },
  { id: 'NTRX', name: 'NTRX', family: 'atc', rule: 'Heavy-duty tool spindle, no turret. R-spindle or tailstock.' },
];

export const SERIES_BY_ID = Object.fromEntries(SERIES.map((s) => [s.id, s])) as Record<SeriesId, SeriesInfo>;

// ---------------------------------------------------------------------------
// Name decoder. Every entry says where it comes from so nobody mistakes a
// memory aid for an official definition.
// ---------------------------------------------------------------------------
export type TokenSource = 'fact' | 'aid';

export interface NameToken {
  token: string;
  where: string;
  meaning: string;
  source: TokenSource;
  detail?: string;
}

export const NAME_TOKENS: NameToken[] = [
  {
    token: 'W',
    where: 'WT, WY, JX-250W',
    meaning: 'Two turrets.',
    source: 'fact',
    detail: 'WT and WY are the two-turret series. JX-250W is the JX-250 with two lower turrets.',
  },
  {
    token: 'S',
    where: 'JX-250S',
    meaning: 'Single lower turret.',
    source: 'fact',
    detail: 'JX-250S has one lower turret; JX-250W adds the optional second one.',
  },
  {
    token: 'WT',
    where: 'WT-100, WT-150V, WT-250II, WT-300',
    meaning: 'Two turrets, Y on the Top turret only.',
    source: 'aid',
    detail: 'Fact from the catalog: the WT page is headed "2 Turrets, 1 Y-axis". "T for Top" is only a memory aid.',
  },
  {
    token: 'WY',
    where: 'WY-100V, WY-150V, WY-250L',
    meaning: 'Two turrets, Y on both.',
    source: 'fact',
    detail: 'The catalog WY page is headed "2 Turrets, 2 Y-axes". On the WY-100V and WY-150V the upper turret sits on the right and the lower one on the left.',
  },
  {
    token: 'Y³',
    where: 'NTY³-100V, NTY³-150V, NTY³-250',
    meaning: 'Three turrets, three Y-axes.',
    source: 'fact',
    detail: 'The catalog NTY³ page is headed "3 Turrets, 3 Y-axes".',
  },
  {
    token: 'J',
    where: 'NTJ-100, Super NTJ',
    meaning: 'Swiveling B-axis turret (B1 on the upper turret).',
    source: 'aid',
    detail: 'The catalog calls the NTJ a "B-axis turret Multitasking Machine". What the letter J stands for isn\'t published; think "J for joint": the turret bends.',
  },
  {
    token: '…X',
    where: 'JX, MX, RX, NTRX',
    meaning: 'Series letters ending in X → B-axis tool spindle with ATC.',
    source: 'aid',
    detail: 'True for the whole current lineup. Exception: SC-100X² is a one-turret machine. Its X² comes after the number.',
  },
  {
    token: 'TW',
    where: 'TW-30',
    meaning: 'Two turrets side by side up top, no Y.',
    source: 'aid',
    detail: 'Two turrets, no Y-axis. Remember it as "Twin, Without Y".',
  },
  {
    token: 'V',
    where: 'WT-100V, WT-150V, WY-100V, WY-150V, NTY³-100V, NTY³-150V',
    meaning: 'The speed generation ("Faster than the fastest"), with ChronoCut.',
    source: 'fact',
    detail: 'V machines have ChronoCut. The website lists ChronoCut (full version) as standard on WT-100V and WT-150V.',
  },
  {
    token: 'L',
    where: 'AS-200L, SC-200IIL, SC-300IIL, SC-450L, WY-250L, NTRX-300L',
    meaning: 'Long bed: more distance between spindles or centers.',
    source: 'fact',
    detail: 'Example from the catalog: SC-200II 510 mm vs SC-200IIL 715 mm between centers; NTRX-300 1,350 mm vs NTRX-300L 1,850 mm between spindles.',
  },
  {
    token: 'II',
    where: 'SC-200II, SC-300II, WT-250II',
    meaning: 'Mk 2: the second generation of that model.',
    source: 'fact',
    detail: 'Written "-2" in the website addresses (sc-200-2). "SC-200-2" is accepted when you type answers.',
  },
  {
    token: 'X²',
    where: 'SC-100X²',
    meaning: 'The sub spindle gets its own X (X3) and Z.',
    source: 'aid',
    detail: 'The website says X and Z are standard on the R-spindle, and that the SC-100X² is 41% faster than the SC-100. It doesn\'t define the X².',
  },
  {
    token: '+',
    where: 'NT-Flex+',
    meaning: 'Adds X travel on the R-spindle, Y on the lower turret and an optional NC tailstock.',
    source: 'fact',
    detail: 'From the Aug 2025 NT-Flex+ announcement.',
  },
  {
    token: '100–450',
    where: 'every series',
    meaning: 'A rough size class inside a series. Bigger number, bigger machine.',
    source: 'aid',
    detail: 'Not a dimension. Compare within one series only.',
  },
  {
    token: 'NT',
    where: 'NTJ, NTY³, NTRX, NT-Flex',
    meaning: 'Nakamura-Tome.',
    source: 'aid',
    detail: 'Used the same way as in NT SmartX and NT Thermo Navigator.',
  },
];

export const SOURCE_LABEL: Record<TokenSource, string> = {
  fact: '',
  aid: 'Memory aid',
};
