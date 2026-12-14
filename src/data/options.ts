// Layout-related options from the Options Guide Ver.4.0 (Feb 2024).
// Only the parts that change where things sit in the machine: parts catchers
// and tailstock types. Models newer than the guide either borrow the data of
// the machine they replace (flagged as such) or are left out.

import { L, type T } from '../i18n';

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
  note?: T;
  std?: boolean;
}

export interface CatcherSet {
  guideName: string; // name in the Options Guide
  predecessor?: boolean; // data borrowed from the machine this one replaces
  items: Catcher[];
}

export const CATCHER_INFO: Record<CatcherKind, { name: T; short: string; what: T }> = {
  PCA: {
    name: L('Parts catcher A', 'パーツキャッチャA'),
    short: 'A',
    what: L('Drop type. The finished part falls into a bucket that swings out of the machine or onto a part receiver. Also takes bar remnants.', '自然落下式。完成品をバケットで受け、機外またはワーク受け台へ排出する。バーフィーダ使用時の残材排出にも使える。'),
  },
  PCG: {
    name: L('Parts catcher G', 'パーツキャッチャG'),
    short: 'G',
    what: L('Gripper type. Grips the finished part and puts it on an in-machine conveyor, so it is not scratched. Works during left-spindle machining.', 'ハンドタイプ。完成品をハンドで把持し、機内コンベアで機外へ排出するため傷が付きにくい。L側の加工中でも排出できる。'),
  },
  PCT: {
    name: L('Parts catcher T', 'パーツキャッチャT'),
    short: 'T',
    what: L('A bucket mounted on a turret station. The turret carries the part out, so it costs a station and limits the tools next to it.', 'タレットに取り付けたバケットで完成品を排出する。1ステーションを使うほか、隣接ステーションに取り付けられるホルダにも制限がある。'),
  },
  TG: {
    name: L('Turret gripper', 'タレットハンド'),
    short: 'TG',
    what: L('A gripper on the turret that unloads parts from either spindle.', 'タレットに取り付けたハンドで、L側・R側どちらの主軸からもワークを排出する。'),
  },
  TSG: {
    name: L('Tool spindle gripper', '工具主軸ハンド'),
    short: 'TS',
    what: L('The tool spindle picks up a gripper from the ATC and unloads (or loads) the part itself.', '工具主軸がATCからハンドを取り出し、自らワークをアンローディング（またはローディング）する。'),
  },
  REM: {
    name: L('Remnant unloading', '残材排出'),
    short: 'R',
    what: L('A turret-mounted unit that takes out bar remnants when a bar feeder is used.', 'バーフィーダ使用時の残材を、タレットに付けたユニットで排出する。'),
  },
};

/** Combinations the guide says cannot be fitted together. */
export const INCOMPATIBLE: T[] = [
  L('Parts catcher A with parts catcher T', 'パーツキャッチャAとパーツキャッチャT'),
  L('Parts catcher A on the right side with parts catcher G', 'パーツキャッチャA（R側）とパーツキャッチャG'),
  L('Parts catcher T on the right side with parts catcher G', 'パーツキャッチャT（R側）とパーツキャッチャG'),
  L('Turret gripper with parts catcher G', 'タレットハンドとパーツキャッチャG'),
  L('Tool spindle gripper with parts catcher G', '工具主軸ハンドとパーツキャッチャG'),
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
    items: [G, { kind: 'REM', spot: 'turret-left', note: L('Uses the lower-left turret', 'L側の下タレットを使用') }],
  },
  'wy-150v': { guideName: 'WY-150', predecessor: true, items: [A_R, G, { ...T_L, note: L('Uses the lower-left turret', 'L側の下タレットを使用') }] },
  'wy-250l': { guideName: 'WY-250L', items: [A_L, G, { ...T_R, note: L('On the lower-right turret, for unloading', 'R側の下タレットに取付け（排出用）') }] },
  'ntj-100': {
    guideName: 'NTJ-100',
    items: [A_L, G, T_R, { kind: 'TG', spot: 'upper-turret', note: L('Unloads from the left or right spindle', 'L側・R側どちらの主軸からも排出') }],
  },
  'super-ntj': { guideName: 'Super NTJ', items: [A_L, G] },

  'nty3-100v': { guideName: 'NTY3-100', predecessor: true, items: [A_R, G, { ...T_L, note: L('Uses the lower-left turret', 'L側の下タレットを使用') }] },
  'nty3-150v': { guideName: 'NTY3-150', predecessor: true, items: [A_R, G, { ...T_L, note: L('Uses the lower-left turret', 'L側の下タレットを使用') }] },
  'nty3-250': { guideName: 'NTY3-250', items: [A_L, G, { ...T_R, note: L('On the lower-right turret, for unloading', 'R側の下タレットに取付け（排出用）') }] },

  'jx-200': { guideName: 'JX-200', items: [A_L, { ...G, std: true, note: L('Standard with the Ø65 spindle, option with Ø80', 'φ65主軸では標準、φ80ではオプション') }] },
  'jx-250': {
    guideName: 'JX-250',
    items: [
      { ...A_L, note: L('JX-250S only', 'JX-250Sのみ') },
      G,
      { ...T_R, note: L('On the right lower turret', 'R側の下タレットに取付け') },
      { kind: 'TSG', spot: 'tool-spindle', note: L('Unloading only', 'アンローディングのみ') },
      { kind: 'REM', spot: 'turret-right', note: L('S: right turret. W: left turret', 'SはRタレット、WはLタレット') },
    ],
  },
  'mx-100': { guideName: 'MX-100', items: [G, { kind: 'REM', spot: 'lower-left', note: L('Left-spindle remnants only', 'L側の残材排出専用') }] },
  'ntrx-300': {
    guideName: 'NTRX-300',
    items: [A_L, { ...G, note: L('Not with the Ø90 spindle', 'φ90主軸は不可') }, { kind: 'TSG', spot: 'tool-spindle', note: L('Loading and unloading', 'ローディング・アンローディング') }],
  },
  'ntrx-300l': {
    guideName: 'NTRX-300L',
    items: [A_L, { ...G, note: L('Not with the Ø90 spindle', 'φ90主軸は不可') }, { kind: 'TSG', spot: 'tool-spindle', note: L('Loading and unloading', 'ローディング・アンローディング') }],
  },
};

export const catcherKinds = (id: string): CatcherKind[] => CATCHERS[id]?.items.map((c) => c.kind) ?? [];

// ---------------------------------------------------------------------------
// Tailstock types (Options Guide, "Tailstock" pages)
// ---------------------------------------------------------------------------
export const TAILSTOCK_TYPES: { name: T; what: T; models: T | string }[] = [
  { name: L('Manual', '手動テールストック'), what: L('Unclamp the bolts, slide the tailstock by hand, clamp again.', '締め付けボルトを緩め、テールストックを手で移動し、再び締め付ける。'), models: L('AS-200, AS-200L (catalog)', 'AS-200、AS-200L（カタログ）') },
  {
    name: L('Knock type', 'ノック式テールストック'),
    what: L('A knock pin couples the tailstock to the turret slide, so the turret Z-axis moves it. Positions are set in the program.', 'テールストックとタレットをノックピンでつなぎ、タレットのZ軸で位置決めする。待機位置はプログラムで指定できる。'),
    models: 'SC-200II, SC-200IIL, SC-300II, SC-300IIL',
  },
  {
    name: L('NC servo-driven', 'NCテールストック'),
    what: L('Its own ball screw and servo. The NC commands the position. No quill, so no quill interlock is needed.', '専用のボールねじとサーボモータで移動し、位置はNCで指令する。クイルがないため、クイルインターロックは不要。'),
    models: L('SC-100, SC-200II, SC-200IIL (std.), SC-300II, SC-300IIL, SC-450L, WT-150V, NTRX-300, NTRX-300L', 'SC-100、SC-200II、SC-200IIL（標準）、SC-300II、SC-300IIL、SC-450L、WT-150V、NTRX-300、NTRX-300L'),
  },
  { name: L('Retractable NC', '退避式NCテールストック'), what: L('NC tailstock that retracts out of the way. Comes with the NT-Flex+ spec.', '通常はR側主軸の後方に退避しているNCテールストック。R側主軸をX方向に動かして使う。NT-Flex+仕様で選択できる。'), models: 'NT-Flex+' },
];
