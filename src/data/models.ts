import { L, type T } from '../i18n';
import type { Axis, Config, Model, ModelOption, Source, Unit } from './types';

// ---------------------------------------------------------------------------
// Sources
// ---------------------------------------------------------------------------
const CAT = (pages: string): Source => ({ label: L(`General Catalog E0701 (Dec 2024), p.${pages}`, `総合カタログ E0701（2024年12月）p.${pages}`) });
const GUIDE: Source = {
  label: L(
    'Options Guide Ver.4.0 (Feb 2024): tailstock, parts catchers, drill breakage and home-mark tables',
    'オプション説明書 Ver.4.0（2024年2月）：テールストック、パーツキャッチャ、ドリル破損検知・原点合いマークの適応機種表',
  ),
};
const SITE = (slug: string): Source => ({
  label: L('nakamura-tome.com product page', 'nakamura-tome.com 製品ページ'),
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

const TS = (type: T, level: 'std' | 'op' = 'op', note?: T): ModelOption => ({
  name: L(`Tailstock: ${type.en}`, `${type.ja}テールストック`),
  level,
  note,
  tailstock: true,
});
const NC = L('NC servo-driven', 'NC');
const KNOCK_OR_NC = L('knock type or NC servo-driven', 'ノック式またはNC');
const KNOCK_BY_Z = L('Knock type is moved by the turret Z-axis', 'ノック式はタレットのZ軸で移動');
const STD = L('Standard', '標準');

/** One upper turret on a single-spindle machine (AS / SC). */
const single = (y: 'std' | 'op'): Unit =>
  upper('CH1', y === 'std' ? XYZ : XZ, 'center', y === 'op' ? { optionalAxes: ['Y'] } : {});

const singleConfigs = (y: 'std' | 'op', opts: { sub?: boolean; tailstock?: 'std' | 'op' }): Config[] => {
  const base: Config = {
    key: 'std',
    label: opts.tailstock === 'std' ? L('Tailstock spec', 'テールストック仕様') : STD,
    units: [single(y)],
    right: { spindle: 'none', tailstock: opts.tailstock },
  };
  if (!opts.sub) return [base];
  return [
    base,
    {
      key: 'sub',
      label: L('Sub spindle (op.)', '又兵衛（op.）'),
      optional: true,
      units: [single(y)],
      right: { spindle: 'sub', zLabel: 'B' },
      note: L('The sub spindle travels along Z. The catalog calls this the B-axis.', '又兵衛（R側主軸）はZ方向に移動します。カタログではこの軸をB軸と表記しています。'),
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
    summary: L('Single-spindle, single-turret lathe with a Y-axis turret for milling.', '1スピンドル・1タレットの複合精密CNC旋盤。タレットにミーリング機能とY軸を標準搭載。'),
    remember: L('AS and SC are the one-turret families. No right spindle unless you add one.', 'ASとSCは1タレット機。R側主軸（又兵衛）は、選ばない限り付きません。'),
    configs: singleConfigs('std', { tailstock: 'op' }),
    options: [TS(L('manual', '手動'))],
    sources: [CAT('14–15'), SITE('as-200')],
  },
  {
    id: 'as-200l',
    name: 'AS-200L',
    plainName: 'AS-200L',
    family: 'one',
    series: 'AS',
    summary: L('Long-bed AS-200. A sub spindle is available as an option.', 'AS-200のロングベッド仕様。又兵衛（R側主軸）仕様を選べば、受け渡しから背面加工まで1台で行える。'),
    taglineJa: 'ここから始まる、複合加工。',
    remember: L('L = long. More room between the chuck and the right side, so a sub spindle fits.', 'L＝ロング。主軸端面間距離が長く、又兵衛（R側主軸）を搭載できる。'),
    configs: singleConfigs('std', { sub: true, tailstock: 'op' }),
    options: [TS(L('manual', '手動'))],
    sources: [CAT('14–15'), SITE('as-200l')],
  },
  {
    id: 'sc-100',
    name: 'SC-100',
    plainName: 'SC-100',
    family: 'one',
    series: 'SC',
    summary: L('Compact single-turret lathe with Y-axis. Sub spindle or NC tailstock as options.', 'Y軸標準のコンパクトなシングルタレット機。オプションで又兵衛（R側主軸）またはNCテールストックを選択可能。'),
    remember: L('Smallest SC. Compare it with SC-100X², which has the sub spindle as standard.', 'SCシリーズの最小機。R側主軸が標準のSC-100X²と比べて覚える。'),
    configs: singleConfigs('std', { sub: true, tailstock: 'op' }),
    options: [TS(NC, 'op', L('400 mm travel, live center MT3', 'ストローク400mm、回転センター MT3'))],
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
      L('One Y-axis turret on top, a fixed lower turret that only indexes (no axis travel), and a sub spindle that moves in X and Z as standard. The sub spindle carries the part to the fixed turret\'s tools.', '上部にY軸付きタレット、下部に割出しのみの固定タレット（軸移動なし）、X・Z軸付きのR側主軸を標準搭載。R側主軸がワークを固定タレットの工具まで運ぶ。'),
    tagline: 'Born to be Fast',
    remember: L('X² → the sub spindle gets its own X (the brochure calls it X2, with Z2). The lower turret is fixed: it indexes but never moves, so the sub spindle comes to it.', 'X²＝R側主軸にX軸（カタログ表記はX2・Z2）。固定タレットは割出しだけで移動しないため、R側主軸のほうが工具に近づく。'),
    configs: [
      {
        key: 'std',
        label: STD,
        units: [single('std'), { type: 'fixed-turret', tier: 'lower', slot: 'left', axes: [] }],
        right: { spindle: 'sub', x3: 'std', xLabel: 'X2', zLabel: 'Z2' },
        note: L('Catalog: upper dodecagonal turret / 24 + lower "flexible special design turret / 9". The lower turret is fixed: it indexes to change tools but has no X, Y or Z travel.', 'カタログ表記：上部は12角タレット（24本）、下部は専用設計タレット（9本）。下タレットは固定式で、工具交換の割出しは行うが、X・Y・Z方向には移動しない。'),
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
    summary: L('Single-turret chucker. Y-axis can be selected with the milling spec.', '8インチクラスのシングルタレット機。Y軸はミーリング仕様で選択可能。'),
    taglineJa: 'ワンランク上の加工へ',
    remember: L('II = second generation. Y is an option here, not standard.', 'II＝第2世代（Mk 2）。この機種のY軸は標準ではなくオプション。'),
    configs: singleConfigs('op', { tailstock: 'op' }),
    options: [TS(KNOCK_OR_NC, 'op', KNOCK_BY_Z)],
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
    summary: L('Long-bed SC-200II. NC tailstock is standard; a sub spindle can replace it.', 'SC-200IIのロングベッド仕様で、長尺ワークに対応。NCテールストックが標準で、代わりに又兵衛（R側主軸）も選択可能。'),
    remember: L('II + L = second-gen, long bed. Tailstock as standard is the twist.', 'II＋L＝第2世代のロングベッド。テールストックが標準なのが特徴。'),
    configs: singleConfigs('op', { sub: true, tailstock: 'std' }),
    options: [TS(NC, 'std', L('Knock type also listed in the Options Guide', 'オプション説明書ではノック式も記載'))],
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
    summary: L('Larger single-turret lathe with Y-axis. Sub spindle or NC tailstock as options.', 'Y軸標準の大型シングルタレット機。オプションで又兵衛（R側主軸）またはNCテールストックを選択可能。'),
    remember: L('Bigger number, bigger chuck (10–12"). Same one-turret layout.', '数字が大きいほどチャックも大きい（10〜12インチ）。構成は同じ1タレット。'),
    configs: singleConfigs('std', { sub: true, tailstock: 'op' }),
    options: [TS(KNOCK_OR_NC, 'op', KNOCK_BY_Z)],
    sources: [CAT('15'), SITE('sc-300-2'), GUIDE],
  },
  {
    id: 'sc-300-2l',
    name: 'SC-300IIL',
    plainName: 'SC-300IIL',
    aliases: ['SC-300-2L', 'SC3002L'],
    family: 'one',
    series: 'SC',
    summary: L('Long-bed SC-300II for long shafts. Sub spindle or tailstock as options.', '長尺シャフト向けのSC-300IIロングベッド仕様。オプションで又兵衛（R側主軸）またはテールストックを選択可能。'),
    remember: L('L = long. Same layout as SC-300II, longer Z.', 'L＝ロング。構成はSC-300IIと同じで、Z方向が長い。'),
    configs: singleConfigs('std', { sub: true, tailstock: 'op' }),
    options: [TS(KNOCK_OR_NC, 'op', KNOCK_BY_Z)],
    sources: [CAT('15'), SITE('sc-300-2l'), GUIDE],
  },
  {
    id: 'sc-450l',
    name: 'SC-450L',
    plainName: 'SC-450L',
    family: 'one',
    series: 'SC',
    summary: L('The largest SC: 12–15" chuck, long bed. Y-axis and milling are options.', 'SCシリーズの最大機。12〜15インチチャック、ロングベッド。Y軸とミーリング機能はオプション。'),
    remember: L('450 is the biggest number in the SC family.', '450はSCシリーズで一番大きい数字。'),
    configs: singleConfigs('op', { sub: true, tailstock: 'op' }),
    options: [TS(NC)],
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
    summary: L('Compact two-turret, two-spindle machine. Y-axis on the upper turret.', 'コンパクトな2スピンドル2タレット機。上タレットにY軸を搭載。'),
    remember: L('WT → Y on the Top turret only.', 'WT → Y軸は上（Top）タレットだけ。'),
    configs: [
      { key: 'std', label: STD, units: [upper('CH1', XYZ), lower('CH2', XZ)], right: opposed() },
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
    isNew: L('Announced Nov 2026', '2026年11月発表'),
    summary: L('V-series successor to the WT-100: same layout, faster, ChronoCut (full version) standard.', 'WT-100の後継となるVシリーズ機。構成はそのままに高速化し、クロノカット（フル版）を標準搭載。'),
    tagline: 'Faster than the fastest',
    taglineJa: '最速の、その先へ。',
    remember: L('V = the speed generation. Layout = WT: Y on top only.', 'V＝速さに特化したVシリーズ。構成はWTと同じで、Y軸は上タレットのみ。'),
    configs: [
      { key: 'std', label: STD, units: [upper('CH1', XYZ), lower('CH2', XZ)], right: opposed() },
    ],
    sources: [SITE('wt-100v'), { label: L('News release, Nov 24 2026', 'ニュースリリース（2026年11月24日）'), url: 'https://www.nakamura-tome.com/corp_news/new-wt100v/' }],
  },
  {
    id: 'wt-150v',
    name: 'WT-150V',
    plainName: 'WT-150V',
    family: 'two',
    series: 'WT',
    isNew: L('Announced Jul 2026', '2026年7月発表'),
    summary:
      L('V-series two-turret machine offered as a turning, milling, or milling + upper Y spec. NC tailstock is an option.', 'Vシリーズの2スピンドル2タレット機。旋削専用仕様、ミーリング仕様、上タレットY軸付きミーリング仕様の3種類。NCテールストックはオプション。'),
    tagline: 'Faster than the fastest',
    taglineJa: '最速の、その先へ。',
    remember: L('Successor to the WT-150II. Pick the spec: Y only comes with "milling + upper Y".', 'WT-150IIの後継。Y軸が付くのは「上タレットY軸付きミーリング仕様」だけ。'),
    configs: [
      {
        key: 'mill',
        label: L('Milling', 'ミーリング仕様'),
        units: [upper('CH1', XZ), lower('CH2', XZ)],
        right: opposed({ tailstock: 'op' }),
      },
      {
        key: 'mill-y',
        label: L('Milling + upper Y', '上タレットY軸付きミーリング仕様'),
        optional: true,
        units: [upper('CH1', XYZ), lower('CH2', XZ)],
        right: opposed({ tailstock: 'op' }),
      },
      {
        key: 'turn',
        label: L('Turning only', '旋削専用仕様'),
        optional: true,
        units: [upper('CH1', XZ), lower('CH2', XZ)],
        right: opposed({ tailstock: 'op' }),
        note: L('Same layout as the milling spec, without driven tools.', 'ミーリング仕様と同じ構成で、ミーリング機能（回転工具）なし。'),
      },
    ],
    options: [TS(NC)],
    sources: [
      SITE('wt-150v'),
      { label: L('News release', 'ニュースリリース'), url: 'https://www.nakamura-tome.com/corp_news/news-wt150v/' },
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
    summary: L('Mid-size two-turret machine. Y-axis on the upper turret is an option.', '中型の2タレット機。上タレットのY軸はオプション。'),
    remember: L('WT with a "II": Y on top is optional here.', '「II」付きのWT。上タレットのY軸はオプション。'),
    configs: [
      {
        key: 'std',
        label: STD,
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
    summary: L('Largest WT, up to a 12" chuck. Y-axis on the upper turret is an option.', 'WTシリーズ最大機。チャックは最大12インチ。上タレットのY軸はオプション。'),
    remember: L('Biggest WT. Y on top is optional.', 'WTの最大機。上タレットのY軸はオプション。'),
    configs: [
      {
        key: 'std',
        label: STD,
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
    summary: L('Compact two-turret machine with Y on both turrets. The upper turret sits on the right, the lower turret on the left.', 'Y軸標準の上下タレットを持つコンパクトな2タレット機。上タレットが右側、下タレットが左側。'),
    remember: L('WY → Y on both turrets. The small WYs flip the WT layout: upper turret right, lower turret left.', 'WY → 両タレットにY軸。小型のWYはWTと左右が逆で、上タレットが右、下タレットが左。'),
    configs: [
      {
        key: 'std',
        label: STD,
        units: [upper('CH1', XYZ, 'right'), lower('CH2', XYZ, 'left')],
        right: opposed(),
        note: L('Options Guide: the lower turret works on the left spindle and the upper turret on the right spindle.', 'オプション説明書より：下タレットはL側主軸、上タレットはR側主軸を加工。'),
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
    summary: L('V-series WY (launched Oct 2024): Y on both turrets, upper turret on the right and lower turret on the left.', 'VシリーズのWY（2024年10月発表）。Y軸標準の上下タレット。上タレットが右側、下タレットが左側。'),
    tagline: 'Faster than the fastest',
    taglineJa: '最速の、その先へ。',
    remember: L('WY + V: Y on both, speed generation. Upper turret right, lower turret left, like the WY-100V.', 'WY＋V：上下タレットともY軸付きのVシリーズ。WY-100Vと同じく上タレットが右、下タレットが左。'),
    configs: [
      { key: 'std', label: STD, units: [upper('CH1', XYZ, 'right'), lower('CH2', XYZ, 'left')], right: opposed() },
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
    summary: L('Largest WY, long bed. Y on both turrets (lower turret Y travel is −50 / +20 mm).', 'WYシリーズの最大機で、ロングベッド。上下タレットともY軸付き（下タレットのY軸ストロークは−50／+20mm）。'),
    remember: L('WY = Y both. The big one keeps the WT sides: upper turret left, lower turret right.', 'WY＝上下タレットともY軸。大型機は左右がWTと同じで、上タレットが左、下タレットが右。'),
    configs: [
      { key: 'std', label: STD, units: [upper('CH1', XYZ), lower('CH2', XYZ)], right: opposed() },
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
      L('Very compact two-turret, two-spindle lathe. The NT-Flex+ spec adds X travel on the right spindle, Y on the lower turret and an optional retractable NC tailstock.', '奥行き1,380mmのコンパクトな2スピンドル2タレット機。NT-Flex+仕様では、R側主軸にX軸、下タレットにY軸が加わり、退避式NCテールストック（オプション）も選べる。'),
    tagline: 'Compact Meets Flexibility',
    remember: L('Flex = WT-style layout. Flex+ = "plus X3, plus lower Y". One of the three X3 machines.', 'Flex＝WT型の構成。Flex+＝「R側主軸のX軸と下タレットのY軸をプラス」。X3を持つ3機種のひとつ。'),
    configs: [
      { key: 'std', label: L('NT-Flex', 'NT-Flex'), units: [upper('CH1', XYZ), lower('CH2', XZ)], right: opposed() },
      {
        key: 'plus',
        label: L('NT-Flex+', 'NT-Flex+'),
        alias: 'NT-Flex+',
        optional: true,
        units: [upper('CH1', XYZ), lower('CH2', XYZ)],
        right: opposed({ x3: 'std', tailstock: 'op' }),
        note: L('Announced Aug 2025. Enables three tools cutting at once.', '2025年8月発表。3本の工具による同時加工が可能。'),
      },
    ],
    options: [TS(L('retractable NC', '退避式NC'), 'op', L('NT-Flex+ spec', 'NT-Flex+仕様'))],
    sources: [
      SITE('nt-flex'),
      CAT('10–11'),
      { label: L('NT-Flex+ announcement (Aug 2025)', 'NT-Flex+発表記事（2025年8月）'), url: 'https://dailycadcam.com/?p=493610' },
    ],
    calls: ['wy-nt'],
  },
  {
    id: 'ntj-100',
    name: 'NTJ-100',
    plainName: 'NTJ-100',
    family: 'two',
    series: 'NTJ',
    summary: L('Two turrets, both with Y. The upper turret swivels on a B1 axis (±91°) for angled work.', '上下タレットともY軸付きの2タレット機。上タレットはB1軸で旋回（±91°）し、角度のついた加工に対応。'),
    remember: L('NTJ = the turret that tilts. B1 lives on the upper turret, not on a tool spindle.', 'NTJ＝傾くタレット。B1軸は工具主軸ではなく上タレットにある。'),
    configs: [
      {
        key: 'std',
        label: STD,
        units: [bTurret(), lower('CH2', XYZ)],
        right: opposed(),
      },
    ],
    sources: [
      CAT('12–13'),
      SITE('ntj-100'),
      GUIDE,
      { label: L('Methods NTJ-100 flier: "B1-axis (swiveling axis for upper turret)"', 'Methods社 NTJ-100チラシ：「B1-axis（上タレットの旋回軸）」'), url: 'https://www.methodsmachine.com/assets/NTJ100_Flier_20160819_x1a.pdf' },
    ],
  },
  {
    id: 'super-ntj',
    name: 'Super NTJ',
    plainName: 'Super NTJ',
    aliases: ['SuperNTJ', 'SNTJ'],
    family: 'two',
    series: 'NTJ',
    summary: L('Swiveling B-axis upper turret (182° range) with Y. The lower turret has no Y.', 'Y軸付きのB軸タレット（上タレット、旋回範囲182°）。下タレットにY軸はない。'),
    tagline: 'Swiveling B-Axis Turret',
    remember: L('Super NTJ vs NTJ-100: only the NTJ-100 has Y on the lower turret.', 'Super NTJとNTJ-100の違い：下タレットにY軸があるのはNTJ-100だけ。'),
    configs: [{ key: 'std', label: STD, units: [bTurret(), lower('CH2', XZ)], right: opposed() }],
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
      L('Heavy-duty machine with two upper turrets side by side and no Y-axis. The right spindle travels in Z (catalog: RZ-axis).', '上部に2台のタレットを左右に並べた重切削向けの2スピンドル機。Y軸はない。R側主軸がZ方向に移動（カタログ表記：RZ軸）。'),
    tagline: 'Perfect for Heavy Duty Machining',
    remember: L('TW = two turrets up top, no Y. Think "Twin, Without Y".', 'TW＝上に2タレット、Y軸なし。「Twin, Without Y」で覚える。'),
    configs: [
      {
        key: 'std',
        label: STD,
        units: [upper('CH1', XZ, 'left'), upper('CH2', ['X'], 'right')],
        right: opposed({ zLabel: 'RZ' }),
        note: L('CH2 moves in X only; Z on the right side comes from the right spindle (RZ).', 'CH2はX方向のみ移動。R側のZ方向はR側主軸（RZ）が受け持つ。'),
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
    summary: L('Three turrets (two upper, one lower), all with Y. The lower turret sits under the left spindle.', 'Y軸標準の3タレット機（上2台・下1台）。下タレットはL側。'),
    remember: L('Y³ = three turrets, three Y-axes. On the 100V and 150V the lower turret is on the left.', 'Y³＝3タレット・3つのY軸。100Vと150Vは下タレットが左側。'),
    configs: [
      {
        key: 'std',
        label: STD,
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
    summary: L('Mid-size three-turret machine, Y on all three turrets, lower turret on the left. Replaces the NTY³-150 in the catalog.', '中型の3タレット機。3台すべてにY軸、下タレットはL側。NTY³-150の後継機。'),
    remember: L('Y³ = three turrets, three Y-axes. V = speed generation. Lower turret on the left, like the 100V.', 'Y³＝3タレット・3つのY軸。V＝速さに特化したVシリーズ。100Vと同じく下タレットは左側。'),
    configs: [
      {
        key: 'std',
        label: STD,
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
    summary: L('The largest three-turret machine: 8" left chuck, Y on all three turrets. The lower turret sits under the right spindle.', '最大の3タレット機。L側は8インチチャック、3台すべてにY軸。下タレットはR側。'),
    remember: L('Biggest NTY³, no V. Its lower turret is on the RIGHT, the opposite of the 100V and 150V.', 'NTY³の最大機で、名前にVは付かない。下タレットは「右」で、100V・150Vとは逆。'),
    configs: [
      {
        key: 'std',
        label: STD,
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
      L('Compact ATC machine: B-axis tool spindle (NT Smart Cube), one lower turret under the left spindle, and a right spindle that moves in X.', 'コンパクトなATC型複合加工機。B軸工具主軸（NT Smart Cube）、L側の下タレット1台、X軸付きのR側主軸。'),
    tagline: 'Compact Space. Complete Capability.',
    taglineJa: 'この小さな空間が、工場になる。',
    remember: L('Lower turret on the LEFT like MX-100, plus X3 on the right spindle.', 'MX-100と同じく下タレットは「左」。さらにR側主軸にX軸（X3）。'),
    configs: [
      {
        key: 'std',
        label: STD,
        units: [toolSpindle(), lower('CH2', XYZ, 'left')],
        right: opposed({ x3: 'std' }),
      },
    ],
    sources: [
      { label: L('JX-50 landing page', 'JX-50 特設ページ'), url: 'https://www.nakamura-tome.com/lp/jx-50/' },
      { label: L('Methods JX-50 spec page (X3 170 mm, Y2 ±32.5 mm)', 'Methods社 JX-50仕様ページ（X3 170mm、Y2 ±32.5mm）'), url: 'https://www.methodsmachine.com/?p=22891' },
    ],
  },
  {
    id: 'jx-200',
    name: 'JX-200',
    plainName: 'JX-200',
    family: 'atc',
    series: 'JX',
    summary: L('B-axis tool spindle plus one Y-axis lower turret under the right spindle (catalog badge TR).', 'B軸工具主軸と、R側のY軸付き下タレット1台（カタログ表記TR）。'),
    remember: L('JX-200 → lower turret on the RIGHT (TR), with Y.', 'JX-200 → 下タレットは「右」（TR）でY軸付き。'),
    configs: [
      {
        key: 'std',
        label: STD,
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
      L('B-axis tool spindle with a Y-axis lower turret on the right. A second lower turret on the left, also with Y, is an option.', 'B軸工具主軸と、R側のY軸付き下タレット。オプションでL側にもY軸付きの下タレットを追加できる（ツインタレット）。'),
    remember: L('S = 1 lower turret, W = 2 lower turrets, both with Y (JX-250S / JX-250W).', 'S＝下タレット1台（シングル）、W＝下タレット2台（ツイン）。どちらもY軸付き（JX-250S／JX-250W）。'),
    configs: [
      {
        key: 'S',
        label: L('JX-250S (1 lower turret)', 'JX-250S（下タレット1台）'),
        alias: 'JX-250S',
        units: [toolSpindle(), lower('CH2', XYZ, 'right')],
        right: opposed(),
      },
      {
        key: 'W',
        label: L('JX-250W (2 lower turrets)', 'JX-250W（下タレット2台）'),
        alias: 'JX-250W',
        optional: true,
        units: [toolSpindle(), lower('CH2', XYZ, 'right'), lower('CH3', XYZ, 'left')],
        right: opposed(),
        note: L('The left lower turret is an option. When fitted, it has Y (Y3 ±40), like the right one.', 'L側の下タレットはオプション。搭載時はR側と同じくY軸付き（Y3 ±40）。'),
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
    summary: L('Compact B-axis tool-spindle machine with one lower turret under the left spindle, no Y on that turret.', 'コンパクトなATC型複合加工機。L側に下タレット1台（Y軸なし）。'),
    remember: L('MX-100 → lower turret on the LEFT (TL), and it has no Y.', 'MX-100 → 下タレットは「左」（TL）で、Y軸なし。'),
    configs: [
      {
        key: 'std',
        label: STD,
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
    isNew: L('Announced Oct 2026', '2026年10月発表'),
    summary: L('B-axis tool spindle (NT Smart Cube) and opposed twin spindles with no turret at all.', '対向2スピンドルとB軸工具主軸（NT Smart Cube）だけの、タレットを持たない構成。'),
    tagline: 'Precision in Every Part.',
    taglineJa: '大切な一個を、確かな一個に。',
    remember: L('No turret. Tool spindle only, like a compact NTRX.', 'タレットなし。工具主軸だけの、小さなNTRXのような機械。'),
    configs: [{ key: 'std', label: STD, units: [toolSpindle()], right: opposed() }],
    sources: [
      SITE('rx-50'),
      { label: L('News release, Oct 26 2026', 'ニュースリリース（2026年10月26日）'), url: 'https://www.nakamura-tome.com/corp_news/news-rx50/' },
    ],
    calls: ['rx-50'],
  },
  {
    id: 'ntrx-300',
    name: 'NTRX-300',
    plainName: 'NTRX-300',
    family: 'atc',
    series: 'NTRX',
    summary: L('Heavy-duty B-axis tool-spindle machine. No lower turret; right spindle or NC tailstock.', '重切削向けのATC型複合加工機。下タレットはなく、R側主軸またはNCテールストック。'),
    remember: L('NTRX = big tool-spindle machine with nothing underneath.', 'NTRX＝下に何もない大型の工具主軸機。'),
    configs: [
      { key: 'r', label: L('R-spindle spec', 'R側主軸仕様'), units: [toolSpindle()], right: opposed() },
      {
        key: 'ts',
        label: L('Tailstock spec', 'テールストック仕様'),
        optional: true,
        units: [toolSpindle()],
        right: { spindle: 'none', tailstock: 'std' },
      },
    ],
    options: [TS(NC, 'op', L('Replaces the R-spindle. 1,100 mm travel', 'R側主軸の代わりに搭載。ストローク1,100mm'))],
    sources: [CAT('5'), SITE('ntrx-300'), GUIDE],
  },
  {
    id: 'ntrx-300l',
    name: 'NTRX-300L',
    plainName: 'NTRX-300L',
    family: 'atc',
    series: 'NTRX',
    summary: L('Long-bed NTRX-300 (1,850 mm between spindles). Right spindle or NC tailstock.', 'NTRX-300のロングベッド仕様（主軸端面間距離1,850mm）。R側主軸またはNCテールストック。'),
    remember: L('L = long. Same layout as NTRX-300.', 'L＝ロング。構成はNTRX-300と同じ。'),
    configs: [
      { key: 'r', label: L('R-spindle spec', 'R側主軸仕様'), units: [toolSpindle()], right: opposed() },
      {
        key: 'ts',
        label: L('Tailstock spec', 'テールストック仕様'),
        optional: true,
        units: [toolSpindle()],
        right: { spindle: 'none', tailstock: 'std' },
      },
    ],
    options: [TS(NC, 'op', L('Replaces the R-spindle. 1,550 mm travel', 'R側主軸の代わりに搭載。ストローク1,550mm')), { name: L('Steady rest', '振れ止め'), level: 'op' }],
    sources: [CAT('5'), SITE('ntrx-300l'), GUIDE],
  },
];

export const MODEL_BY_ID: Record<string, Model> = Object.fromEntries(MODELS.map((m) => [m.id, m]));
