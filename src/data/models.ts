import type { Axis, Config, Model, ModelOption, Source, Unit } from './types';

// ---------------------------------------------------------------------------
// Sources
// ---------------------------------------------------------------------------
const CAT = (pages: string): Source => ({ label: `General Catalog E0701 (Dec 2024), p.${pages}` });
const GUIDE: Source = { label: 'Options Guide Ver.4.0 (Feb 2024): tailstock, parts catchers, drill breakage and home-mark tables' };
const SITE = (slug: string): Source => ({
  label: 'nakamura-tome.com product page',
  url: `https://www.nakamura-tome.com/products/machines/${slug}/`,
});

// ---------------------------------------------------------------------------
// Builders
// ---------------------------------------------------------------------------
const XYZ: Axis[] = ['X', 'Y', 'Z'];
const XZ: Axis[] = ['X', 'Z'];

type Extra = Partial<Omit<Unit, 'tier' | 'type'>>;

const upper = (ch: Unit['ch'], axes: Axis[], slot: Unit['slot'] = 'left', extra: Extra = {}): Unit => ({
  ch,
  type: 'turret',
  tier: 'upper',
  slot,
  axes,
  ...extra,
});
const lower = (ch: Unit['ch'], axes: Axis[], slot: Unit['slot'] = 'right', extra: Extra = {}): Unit => ({
  ch,
  type: 'turret',
  tier: 'lower',
  slot,
  axes,
  ...extra,
});
const toolSpindle = (): Unit => ({ ch: 'CH1', type: 'tool-spindle', tier: 'upper', slot: 'center', axes: XYZ });
const bTurret = (): Unit => ({ ch: 'CH1', type: 'b-turret', tier: 'upper', slot: 'center', axes: XYZ });

const TS = (type: string, level: 'std' | 'op' = 'op', note?: string): ModelOption => ({ name: `Tailstock: ${type}`, level, note });

/** One upper turret on a single-spindle machine (AS / SC). */
const single = (y: 'std' | 'op'): Unit =>
  upper('CH1', y === 'std' ? XYZ : XZ, 'center', y === 'op' ? { optionalAxes: ['Y'] } : {});

const singleConfigs = (y: 'std' | 'op', opts: { sub?: boolean; tailstock?: 'std' | 'op' }): Config[] => {
  const base: Config = {
    key: 'std',
    label: opts.tailstock === 'std' ? 'Tailstock spec' : 'Standard',
    units: [single(y)],
    right: { spindle: 'none', tailstock: opts.tailstock },
  };
  if (!opts.sub) return [base];
  return [
    base,
    {
      key: 'sub',
      label: 'Sub spindle (op.)',
      optional: true,
      units: [single(y)],
      right: { spindle: 'sub', zLabel: 'B' },
      note: 'The sub spindle travels along Z. The catalog calls this the B-axis.',
    },
  ];
};

const opposed = (extra: Partial<Config['right']> = {}): Config['right'] => ({ spindle: 'opposed', ...extra });

// ---------------------------------------------------------------------------
// The lineup: 31 machines on nakamura-tome.com (Nov 2026)
// ---------------------------------------------------------------------------
export const MODELS: Model[] = [
  // ======================= ONE TURRET ======================================
  {
    id: 'as-200',
    name: 'AS-200',
    plainName: 'AS-200',
    family: 'one',
    series: 'AS',
    summary: 'Single-spindle, single-turret lathe with a Y-axis turret for milling.',
    remember: 'AS and SC are the one-turret families. No right spindle unless you add one.',
    configs: singleConfigs('std', { tailstock: 'op' }),
    options: [TS('manual')],
    sources: [CAT('14–15'), SITE('as-200')],
  },
  {
    id: 'as-200l',
    name: 'AS-200L',
    plainName: 'AS-200L',
    family: 'one',
    series: 'AS',
    summary: 'Long-bed AS-200. A sub spindle is available as an option.',
    remember: 'L = long. More room between the chuck and the right side, so a sub spindle fits.',
    configs: singleConfigs('std', { sub: true, tailstock: 'op' }),
    options: [TS('manual')],
    sources: [CAT('14–15'), SITE('as-200l')],
  },
  {
    id: 'sc-100',
    name: 'SC-100',
    plainName: 'SC-100',
    family: 'one',
    series: 'SC',
    summary: 'Compact single-turret lathe with Y-axis. Sub spindle or NC tailstock as options.',
    remember: 'Smallest SC. Compare it with SC-100X², which has the sub spindle as standard.',
    configs: singleConfigs('std', { sub: true, tailstock: 'op' }),
    options: [TS('NC servo-driven', 'op', '400 mm travel, live center MT3')],
    sources: [CAT('14–15'), SITE('sc-100'), GUIDE],
  },
  {
    id: 'sc-100x2',
    name: 'SC-100X²',
    plainName: 'SC-100X2',
    aliases: ['SC100X^2', 'SC-100X'],
    family: 'one',
    series: 'SC',
    summary:
      'One Y-axis turret on top, a fixed lower turret that only indexes (no axis travel), and a sub spindle that moves in X and Z as standard. The sub spindle carries the part to the fixed turret\'s tools.',
    tagline: 'Born to be Fast',
    remember: 'X² → the sub spindle gets its own X (X3). The lower turret is fixed: it indexes but never moves, so the sub spindle comes to it.',
    configs: [
      {
        key: 'std',
        label: 'Standard',
        units: [single('std'), { type: 'fixed-turret', tier: 'lower', slot: 'left', axes: [] }],
        right: { spindle: 'sub', x3: 'std' },
        note: 'Catalog: upper dodecagonal turret / 24 + lower "flexible special design turret / 9". The lower turret is fixed: it indexes to change tools but has no X, Y or Z travel.',
      },
    ],
    sources: [CAT('14'), SITE('sc-100x2')],
    calls: ['sc100x2'],
  },
  {
    id: 'sc-200-2',
    name: 'SC-200II',
    plainName: 'SC-200II',
    aliases: ['SC-200-2', 'SC2002'],
    family: 'one',
    series: 'SC',
    summary: 'Single-turret chucker. Y-axis can be selected with the milling spec.',
    remember: 'II = second generation. Y is an option here, not standard.',
    configs: singleConfigs('op', { tailstock: 'op' }),
    options: [TS('knock type or NC servo-driven', 'op', 'Knock type is moved by the turret Z-axis')],
    sources: [CAT('14'), SITE('sc-200-2'), GUIDE],
    calls: ['single-y'],
  },
  {
    id: 'sc-200-2l',
    name: 'SC-200IIL',
    plainName: 'SC-200IIL',
    aliases: ['SC-200-2L', 'SC2002L'],
    family: 'one',
    series: 'SC',
    summary: 'Long-bed SC-200II. NC tailstock is standard; a sub spindle can replace it.',
    remember: 'II + L = second-gen, long bed. Tailstock as standard is the twist.',
    configs: singleConfigs('op', { sub: true, tailstock: 'std' }),
    options: [TS('NC servo-driven', 'std', 'Knock type also listed in the Options Guide')],
    sources: [CAT('14'), SITE('sc-200-2l'), GUIDE],
    calls: ['single-y'],
  },
  {
    id: 'sc-300-2',
    name: 'SC-300II',
    plainName: 'SC-300II',
    aliases: ['SC-300-2', 'SC3002'],
    family: 'one',
    series: 'SC',
    summary: 'Larger single-turret lathe with Y-axis. Sub spindle or NC tailstock as options.',
    remember: 'Bigger number, bigger chuck (10–12"). Same one-turret layout.',
    configs: singleConfigs('std', { sub: true, tailstock: 'op' }),
    options: [TS('knock type or NC servo-driven', 'op', 'Knock type is moved by the turret Z-axis')],
    sources: [CAT('15'), SITE('sc-300-2'), GUIDE],
  },
  {
    id: 'sc-300-2l',
    name: 'SC-300IIL',
    plainName: 'SC-300IIL',
    aliases: ['SC-300-2L', 'SC3002L'],
    family: 'one',
    series: 'SC',
    summary: 'Long-bed SC-300II for long shafts. Sub spindle or tailstock as options.',
    remember: 'L = long. Same layout as SC-300II, longer Z.',
    configs: singleConfigs('std', { sub: true, tailstock: 'op' }),
    options: [TS('knock type or NC servo-driven', 'op', 'Knock type is moved by the turret Z-axis')],
    sources: [CAT('15'), SITE('sc-300-2l'), GUIDE],
  },
  {
    id: 'sc-450l',
    name: 'SC-450L',
    plainName: 'SC-450L',
    family: 'one',
    series: 'SC',
    summary: 'The largest SC: 12–15" chuck, long bed. Y-axis and milling are options.',
    remember: '450 is the biggest number in the SC family.',
    configs: singleConfigs('op', { sub: true, tailstock: 'op' }),
    options: [TS('NC servo-driven')],
    sources: [CAT('15'), SITE('sc-450l'), GUIDE],
    calls: ['sc-450l'],
  },

  // ======================= TWO TURRETS =====================================
  {
    id: 'wt-100',
    name: 'WT-100',
    plainName: 'WT-100',
    family: 'two',
    series: 'WT',
    summary: 'Compact two-turret, two-spindle machine. Y-axis on the upper turret.',
    remember: 'WT → Y on the Top turret only.',
    configs: [
      { key: 'std', label: 'Standard', units: [upper('CH1', XYZ), lower('CH2', XZ)], right: opposed() },
    ],
    sources: [CAT('10–11'), SITE('wt-100'), GUIDE],
    calls: ['site-extra'],
  },
  {
    id: 'wt-100v',
    name: 'WT-100V',
    plainName: 'WT-100V',
    family: 'two',
    series: 'WT',
    isNew: 'Announced Nov 2026',
    summary: 'V-series successor to the WT-100: same layout, faster, ChronoCut (full version) standard.',
    tagline: 'Faster than the fastest',
    remember: 'V = the speed generation. Layout = WT: Y on top only.',
    configs: [
      { key: 'std', label: 'Standard', units: [upper('CH1', XYZ), lower('CH2', XZ)], right: opposed() },
    ],
    sources: [SITE('wt-100v'), { label: 'News release, Nov 24 2026', url: 'https://www.nakamura-tome.com/corp_news/new-wt100v/' }],
  },
  {
    id: 'wt-150v',
    name: 'WT-150V',
    plainName: 'WT-150V',
    family: 'two',
    series: 'WT',
    isNew: 'Announced Jul 2026',
    summary:
      'V-series two-turret machine offered as a turning, milling, or milling + upper Y spec. NC tailstock is an option.',
    tagline: 'Faster than the fastest',
    remember: 'Successor to the WT-150II. Pick the spec: Y only comes with "milling + upper Y".',
    configs: [
      {
        key: 'mill',
        label: 'Milling',
        units: [upper('CH1', XZ), lower('CH2', XZ)],
        right: opposed({ tailstock: 'op' }),
      },
      {
        key: 'mill-y',
        label: 'Milling + upper Y',
        optional: true,
        units: [upper('CH1', XYZ), lower('CH2', XZ)],
        right: opposed({ tailstock: 'op' }),
      },
      {
        key: 'turn',
        label: 'Turning only',
        optional: true,
        units: [upper('CH1', XZ), lower('CH2', XZ)],
        right: opposed({ tailstock: 'op' }),
        note: 'Same layout as the milling spec, without driven tools.',
      },
    ],
    options: [TS('NC servo-driven')],
    sources: [
      SITE('wt-150v'),
      { label: 'News release', url: 'https://www.nakamura-tome.com/corp_news/news-wt150v/' },
    ],
    calls: ['wt-150v'],
  },
  {
    id: 'wt-250-2',
    name: 'WT-250II',
    plainName: 'WT-250II',
    aliases: ['WT-250-2', 'WT2502'],
    family: 'two',
    series: 'WT',
    summary: 'Mid-size two-turret machine. Y-axis on the upper turret is an option.',
    remember: 'WT with a "II": Y on top is optional here.',
    configs: [
      {
        key: 'std',
        label: 'Standard',
        units: [upper('CH1', XZ, 'left', { optionalAxes: ['Y'] }), lower('CH2', XZ)],
        right: opposed(),
      },
    ],
    sources: [CAT('10–11'), SITE('wt-250-2'), GUIDE],
  },
  {
    id: 'wt-300',
    name: 'WT-300',
    plainName: 'WT-300',
    family: 'two',
    series: 'WT',
    summary: 'Largest WT, up to a 12" chuck. Y-axis on the upper turret is an option.',
    remember: 'Biggest WT. Y on top is optional.',
    configs: [
      {
        key: 'std',
        label: 'Standard',
        units: [upper('CH1', XZ, 'left', { optionalAxes: ['Y'] }), lower('CH2', XZ)],
        right: opposed(),
      },
    ],
    sources: [CAT('10–11'), SITE('wt-300'), GUIDE],
  },
  {
    id: 'wy-100v',
    name: 'WY-100V',
    plainName: 'WY-100V',
    family: 'two',
    series: 'WY',
    summary: 'Compact two-turret machine with Y on both turrets. The upper turret sits on the right, the lower turret on the left.',
    remember: 'WY → Y on both turrets. The small WYs flip the WT layout: upper turret right, lower turret left.',
    configs: [
      {
        key: 'std',
        label: 'Standard',
        units: [upper('CH1', XYZ, 'right'), lower('CH2', XYZ, 'left')],
        right: opposed(),
        note: 'Options Guide: the lower turret works on the left spindle and the upper turret on the right spindle.',
      },
    ],
    sources: [CAT('8–9'), SITE('wy-100v'), GUIDE],
    calls: ['wy-sides'],
  },
  {
    id: 'wy-150v',
    name: 'WY-150V',
    plainName: 'WY-150V',
    family: 'two',
    series: 'WY',
    summary: 'V-series WY (launched Oct 2024): Y on both turrets, upper turret on the right and lower turret on the left.',
    tagline: 'Faster than the fastest',
    remember: 'WY + V: Y on both, speed generation. Upper turret right, lower turret left, like the WY-100V.',
    configs: [
      { key: 'std', label: 'Standard', units: [upper('CH1', XYZ, 'right'), lower('CH2', XYZ, 'left')], right: opposed() },
    ],
    sources: [CAT('8–9'), SITE('wy-150v'), GUIDE],
    calls: ['wy-sides'],
  },
  {
    id: 'wy-250l',
    name: 'WY-250L',
    plainName: 'WY-250L',
    family: 'two',
    series: 'WY',
    summary: 'Largest WY, long bed. Y on both turrets (lower turret Y travel is −50 / +20 mm).',
    remember: 'WY = Y both. The big one keeps the WT sides: upper turret left, lower turret right.',
    configs: [
      { key: 'std', label: 'Standard', units: [upper('CH1', XYZ), lower('CH2', XYZ)], right: opposed() },
    ],
    sources: [CAT('9'), SITE('wy-250l'), GUIDE],
    calls: ['wy-250', 'wy-sides'],
  },
  {
    id: 'nt-flex',
    name: 'NT-Flex',
    plainName: 'NT-Flex',
    aliases: ['NT-Flex+', 'NTFlexPlus', 'Flex', 'Flex+'],
    family: 'two',
    series: 'FLEX',
    summary:
      'Very compact two-turret, two-spindle lathe. The NT-Flex+ spec adds X travel on the right spindle, Y on the lower turret and an optional retractable NC tailstock.',
    tagline: 'Compact Meets Flexibility',
    remember: 'Flex = WT-style layout. Flex+ = "plus X3, plus lower Y". One of the three X3 machines.',
    configs: [
      { key: 'std', label: 'NT-Flex', units: [upper('CH1', XYZ), lower('CH2', XZ)], right: opposed() },
      {
        key: 'plus',
        label: 'NT-Flex+',
        alias: 'NT-Flex+',
        optional: true,
        units: [upper('CH1', XYZ), lower('CH2', XYZ)],
        right: opposed({ x3: 'std', tailstock: 'op' }),
        note: 'Announced Aug 2025. Enables three tools cutting at once.',
      },
    ],
    options: [TS('retractable NC', 'op', 'NT-Flex+ spec')],
    sources: [
      SITE('nt-flex'),
      CAT('10–11'),
      { label: 'NT-Flex+ announcement (Aug 2025)', url: 'https://dailycadcam.com/?p=493610' },
    ],
    calls: ['wy-nt'],
  },
  {
    id: 'ntj-100',
    name: 'NTJ-100',
    plainName: 'NTJ-100',
    family: 'two',
    series: 'NTJ',
    summary: 'Two turrets, both with Y. The upper turret swivels on a B1 axis (±91°) for angled work.',
    remember: 'NTJ = the turret that tilts. B1 lives on the upper turret, not on a tool spindle.',
    configs: [
      {
        key: 'std',
        label: 'Standard',
        units: [bTurret(), lower('CH2', XYZ)],
        right: opposed(),
      },
    ],
    sources: [
      CAT('12–13'),
      SITE('ntj-100'),
      GUIDE,
      { label: 'Methods NTJ-100 flier: "B1-axis (swiveling axis for upper turret)"', url: 'https://www.methodsmachine.com/assets/NTJ100_Flier_20160819_x1a.pdf' },
    ],
  },
  {
    id: 'super-ntj',
    name: 'Super NTJ',
    plainName: 'Super NTJ',
    aliases: ['SuperNTJ', 'SNTJ'],
    family: 'two',
    series: 'NTJ',
    summary: 'Swiveling B-axis upper turret (182° range) with Y. The lower turret has no Y.',
    tagline: 'Swiveling B-Axis Turret',
    remember: 'Super NTJ vs NTJ-100: only the NTJ-100 has Y on the lower turret.',
    configs: [{ key: 'std', label: 'Standard', units: [bTurret(), lower('CH2', XZ)], right: opposed() }],
    sources: [CAT('12–13'), SITE('super-ntj'), GUIDE],
    calls: ['site-extra'],
  },
  {
    id: 'tw-30',
    name: 'TW-30',
    plainName: 'TW-30',
    aliases: ['NEW TW-30', 'TW30'],
    family: 'two',
    series: 'TW',
    summary:
      'Heavy-duty machine with two upper turrets side by side and no Y-axis. The right spindle travels in Z (catalog: RZ-axis).',
    tagline: 'Perfect for Heavy Duty Machining',
    remember: 'TW = two turrets up top, no Y. Think "Twin, Without Y".',
    configs: [
      {
        key: 'std',
        label: 'Standard',
        units: [upper('CH1', XZ, 'left'), upper('CH2', ['X'], 'right')],
        right: opposed({ zLabel: 'RZ' }),
        note: 'CH2 moves in X only; Z on the right side comes from the right spindle (RZ).',
      },
    ],
    sources: [CAT('12–13'), SITE('tw-30')],
    calls: ['tw-30', 'tw-8'],
  },

  // ======================= THREE TURRETS ===================================
  {
    id: 'nty3-100v',
    name: 'NTY³-100V',
    plainName: 'NTY3-100V',
    family: 'three',
    series: 'NTY3',
    summary: 'Three turrets (two upper, one lower), all with Y. The lower turret sits under the left spindle.',
    remember: 'Y³ = three turrets, three Y-axes. On the 100V and 150V the lower turret is on the left.',
    configs: [
      {
        key: 'std',
        label: 'Standard',
        units: [upper('CH1', XYZ, 'left'), upper('CH2', XYZ, 'right'), lower('CH3', XYZ, 'left')],
        right: opposed(),
      },
    ],
    sources: [CAT('6–7'), SITE('nty3-100v'), GUIDE],
    calls: ['nty3-sides'],
  },
  {
    id: 'nty3-150v',
    name: 'NTY³-150V',
    plainName: 'NTY3-150V',
    family: 'three',
    series: 'NTY3',
    summary: 'Mid-size three-turret machine, Y on all three turrets, lower turret on the left. Replaces the NTY³-150 in the catalog.',
    remember: 'Y³ = three turrets, three Y-axes. V = speed generation. Lower turret on the left, like the 100V.',
    configs: [
      {
        key: 'std',
        label: 'Standard',
        units: [upper('CH1', XYZ, 'left'), upper('CH2', XYZ, 'right'), lower('CH3', XYZ, 'left')],
        right: opposed(),
      },
    ],
    sources: [SITE('nty3-150v'), CAT('6–7 (NTY³-150)'), GUIDE],
    calls: ['catalog-replaced', 'nty3-sides'],
  },
  {
    id: 'nty3-250',
    name: 'NTY³-250',
    plainName: 'NTY3-250',
    family: 'three',
    series: 'NTY3',
    summary: 'The largest three-turret machine: 8" left chuck, Y on all three turrets. The lower turret sits under the right spindle.',
    remember: 'Biggest NTY³, no V. Its lower turret is on the RIGHT, the opposite of the 100V and 150V.',
    configs: [
      {
        key: 'std',
        label: 'Standard',
        units: [upper('CH1', XYZ, 'left'), upper('CH2', XYZ, 'right'), lower('CH3', XYZ, 'right')],
        right: opposed(),
      },
    ],
    sources: [CAT('6–7'), SITE('nty3-250'), GUIDE],
    calls: ['nty3-sides'],
  },

  // ======================= TOOL SPINDLE (ATC) ==============================
  {
    id: 'jx-50',
    name: 'JX-50',
    plainName: 'JX-50',
    family: 'atc',
    series: 'JX',
    summary:
      'Compact ATC machine: B-axis tool spindle (NT Smart Cube), one lower turret under the left spindle, and a right spindle that moves in X.',
    tagline: 'Compact Space. Complete Capability.',
    remember: 'Lower turret on the LEFT like MX-100, plus X3 on the right spindle.',
    configs: [
      {
        key: 'std',
        label: 'Standard',
        units: [toolSpindle(), lower('CH2', XYZ, 'left')],
        right: opposed({ x3: 'std' }),
      },
    ],
    sources: [
      { label: 'JX-50 landing page', url: 'https://www.nakamura-tome.com/lp/jx-50/' },
      { label: 'Methods JX-50 spec page (X3 170 mm, Y2 ±32.5 mm)', url: 'https://www.methodsmachine.com/?p=22891' },
    ],
  },
  {
    id: 'jx-200',
    name: 'JX-200',
    plainName: 'JX-200',
    family: 'atc',
    series: 'JX',
    summary: 'B-axis tool spindle plus one Y-axis lower turret under the right spindle (catalog badge TR).',
    remember: 'JX-200 → lower turret on the RIGHT (TR), with Y.',
    configs: [
      {
        key: 'std',
        label: 'Standard',
        units: [toolSpindle(), lower('CH2', XYZ, 'right')],
        right: opposed(),
      },
    ],
    sources: [CAT('4'), SITE('jx-200'), GUIDE],
  },
  {
    id: 'jx-250',
    name: 'JX-250',
    plainName: 'JX-250',
    aliases: ['JX-250S', 'JX-250W', 'JX250S', 'JX250W'],
    family: 'atc',
    series: 'JX',
    summary:
      'B-axis tool spindle with a Y-axis lower turret on the right. A second lower turret on the left is an option.',
    remember: 'S = 1 lower turret, W = 2 lower turrets (JX-250S / JX-250W).',
    configs: [
      {
        key: 'S',
        label: 'JX-250S (1 lower turret)',
        alias: 'JX-250S',
        units: [toolSpindle(), lower('CH2', XYZ, 'right')],
        right: opposed(),
      },
      {
        key: 'W',
        label: 'JX-250W (2 lower turrets)',
        alias: 'JX-250W',
        optional: true,
        units: [toolSpindle(), lower('CH2', XYZ, 'right'), lower('CH3', XZ, 'left', { optionalAxes: ['Y'] })],
        right: opposed(),
        note: 'Catalog: L-lower turret (op.) with Y3 ±40 (op.).',
      },
    ],
    sources: [CAT('4–5'), SITE('jx-250'), GUIDE],
    calls: ['jx-250'],
  },
  {
    id: 'mx-100',
    name: 'MX-100',
    plainName: 'MX-100',
    family: 'atc',
    series: 'MX',
    summary: 'Compact B-axis tool-spindle machine with one lower turret under the left spindle, no Y on that turret.',
    remember: 'MX-100 → lower turret on the LEFT (TL), and it has no Y.',
    configs: [
      {
        key: 'std',
        label: 'Standard',
        units: [toolSpindle(), lower('CH2', XZ, 'left')],
        right: opposed(),
      },
    ],
    sources: [CAT('5'), SITE('mx-100'), GUIDE],
    calls: ['mx-100-side'],
  },
  {
    id: 'rx-50',
    name: 'RX-50',
    plainName: 'RX-50',
    aliases: ['NTRX-50', 'NTRX50'],
    family: 'atc',
    series: 'RX',
    isNew: 'Announced Oct 2026',
    summary: 'B-axis tool spindle (NT Smart Cube) and opposed twin spindles with no turret at all.',
    tagline: 'Precision in Every Part.',
    remember: 'No turret. Tool spindle only, like a compact NTRX.',
    configs: [{ key: 'std', label: 'Standard', units: [toolSpindle()], right: opposed() }],
    sources: [
      SITE('rx-50'),
      { label: 'News release, Oct 26 2026', url: 'https://www.nakamura-tome.com/corp_news/news-rx50/' },
    ],
    calls: ['rx-50'],
  },
  {
    id: 'ntrx-300',
    name: 'NTRX-300',
    plainName: 'NTRX-300',
    family: 'atc',
    series: 'NTRX',
    summary: 'Heavy-duty B-axis tool-spindle machine. No lower turret; right spindle or NC tailstock.',
    remember: 'NTRX = big tool-spindle machine with nothing underneath.',
    configs: [
      { key: 'r', label: 'R-spindle spec', units: [toolSpindle()], right: opposed() },
      {
        key: 'ts',
        label: 'Tailstock spec',
        optional: true,
        units: [toolSpindle()],
        right: { spindle: 'none', tailstock: 'std' },
      },
    ],
    options: [TS('NC servo-driven', 'op', 'Replaces the R-spindle. 1,100 mm travel')],
    sources: [CAT('5'), SITE('ntrx-300'), GUIDE],
  },
  {
    id: 'ntrx-300l',
    name: 'NTRX-300L',
    plainName: 'NTRX-300L',
    family: 'atc',
    series: 'NTRX',
    summary: 'Long-bed NTRX-300 (1,850 mm between spindles). Right spindle or NC tailstock.',
    remember: 'L = long. Same layout as NTRX-300.',
    configs: [
      { key: 'r', label: 'R-spindle spec', units: [toolSpindle()], right: opposed() },
      {
        key: 'ts',
        label: 'Tailstock spec',
        optional: true,
        units: [toolSpindle()],
        right: { spindle: 'none', tailstock: 'std' },
      },
    ],
    options: [TS('NC servo-driven', 'op', 'Replaces the R-spindle. 1,550 mm travel'), { name: 'Steady rest', level: 'op' }],
    sources: [CAT('5'), SITE('ntrx-300l'), GUIDE],
  },
];

export const MODEL_BY_ID: Record<string, Model> = Object.fromEntries(MODELS.map((m) => [m.id, m]));
