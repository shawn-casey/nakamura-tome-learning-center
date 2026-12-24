// Machines added or changed on the Edit machines page.
//
// They are kept on the server (Cloudflare KV) as one document, merged into the built-in
// lineup when the site loads (src/lib/live.ts). This file holds the document's shape and
// the checks. The page runs the checks while you type, and the server runs the same
// checks again before it saves. It imports types only, so the Worker can use it too.
import type { T } from './text';
import type { Axis, Config, FamilyId, Model, ModelOption, Source, Unit } from '../data/types';
import type { Spec } from '../data/specs';

/** A machine as stored: the site's Model, plus its sizes for Find a machine and Compare. */
export interface MachineRecord extends Omit<Model, 'series'> {
  series: string;
  spec?: Spec | null;
}

/** A series added on the Edit page (the built-in ones live in data/series.ts). */
export interface NewSeries {
  id: string;
  name: string;
  family: FamilyId;
  rule: T;
}

export interface LiveDoc {
  version: number;
  updated?: string; // ISO time of the publish
  by?: string;
  note?: string;
  machines: Record<string, MachineRecord>; // added machines, and built-in machines that were edited
  hidden: string[]; // built-in machines taken off the site
  series: NewSeries[];
}

export const EMPTY_DOC: LiveDoc = { version: 0, machines: {}, hidden: [], series: [] };

// The built-in lineup's ids (models.ts / series.ts). A test keeps these lists in step.
export const BUILTIN_MACHINE_IDS = [
  'as-200', 'as-200l', 'sc-100', 'sc-100x2', 'sc-200-2', 'sc-200-2l', 'sc-300-2', 'sc-300-2l', 'sc-450l',
  'wt-100', 'wt-100v', 'wt-150v', 'wt-250-2', 'wt-300', 'wy-100v', 'wy-150v', 'wy-250l', 'nt-flex', 'ntj-100',
  'super-ntj', 'tw-30', 'nty3-100v', 'nty3-150v', 'nty3-250', 'jx-50', 'jx-200', 'jx-250', 'mx-100', 'rx-50',
  'ntrx-300', 'ntrx-300l',
];
export const BUILTIN_SERIES_IDS = ['AS', 'SC', 'WT', 'WY', 'FLEX', 'NTJ', 'TW', 'NTY3', 'JX', 'MX', 'RX', 'NTRX'];

const FAMILIES: FamilyId[] = ['one', 'two', 'three', 'atc'];
const TYPES: Unit['type'][] = ['turret', 'b-turret', 'tool-spindle', 'fixed-turret'];
const CHANNELS = ['CH1', 'CH2', 'CH3'];
const AXES: Axis[] = ['X', 'Y', 'Z'];

export const MAX_DOC_BYTES = 1_000_000;

// ---------------------------------------------------------------------------
// Helpers shared by the page and the import
// ---------------------------------------------------------------------------

/** "WY-200V" → "wy-200v", "NTY³-300" → "nty3-300". */
export function idFromName(name: string): string {
  return plainNameOf(name)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
}

/** ASCII form of a machine name: ² → 2, ³ → 3, Roman II kept as letters. */
export function plainNameOf(name: string): string {
  return name
    .normalize('NFKC')
    .replace(/²/g, '2')
    .replace(/³/g, '3')
    .replace(/[^\x20-\x7e]/g, '')
    .trim();
}

/** The family follows from the first layout: a tool spindle makes it an ATC machine, otherwise count the turrets that move. */
export function familyOf(configs: Config[]): FamilyId {
  const units = configs[0]?.units ?? [];
  if (units.some((u) => u.type === 'tool-spindle')) return 'atc';
  const moving = units.filter((u) => u.type === 'turret' || u.type === 'b-turret').length;
  return moving >= 3 ? 'three' : moving === 2 ? 'two' : 'one';
}

// ---------------------------------------------------------------------------
// Checks
// ---------------------------------------------------------------------------

export interface Problem {
  where: T; // which field, in words
  what: T; // what is wrong, in words
}

const P = (where: T, en: string, ja: string): Problem => ({ where, what: { en, ja } });
const W = (en: string, ja: string): T => ({ en, ja });

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isStr = (v: unknown, max: number): v is string => typeof v === 'string' && v.trim().length > 0 && v.length <= max;

function checkText(out: Problem[], where: T, v: unknown, max: number, optional = false) {
  if (v === undefined && optional) return;
  if (!isObj(v)) {
    out.push(P(where, 'Fill in both English and Japanese.', '英語と日本語の両方を入力してください。'));
    return;
  }
  if (!isStr(v.en, max)) out.push(P(where, `English is missing or longer than ${max} characters.`, `英語が空か、${max}文字を超えています。`));
  if (!isStr(v.ja, max)) out.push(P(where, `Japanese is missing or longer than ${max} characters.`, `日本語が空か、${max}文字を超えています。`));
}

function checkUnit(out: Problem[], u: unknown, where: T) {
  if (!isObj(u)) {
    out.push(P(where, 'This entry is empty.', 'この項目が空です。'));
    return;
  }
  if (!TYPES.includes(u.type as Unit['type'])) out.push(P(where, 'Choose what kind of unit it is.', '種類を選んでください。'));
  if (u.tier !== 'upper' && u.tier !== 'lower') out.push(P(where, 'Choose upper or lower.', '上か下かを選んでください。'));
  if (u.slot !== 'left' && u.slot !== 'center' && u.slot !== 'right') out.push(P(where, 'Choose left, center or right.', '左・中央・右を選んでください。'));
  const axes = Array.isArray(u.axes) ? u.axes : null;
  const opt = u.optionalAxes === undefined ? [] : Array.isArray(u.optionalAxes) ? u.optionalAxes : null;
  if (!axes || !axes.every((a) => AXES.includes(a as Axis)) || new Set(axes).size !== axes.length) {
    out.push(P(where, 'The axes must be some of X, Y and Z, each once.', '軸はX・Y・Zから選び、それぞれ1回だけにしてください。'));
    return;
  }
  if (!opt || !opt.every((a) => AXES.includes(a as Axis) && !axes.includes(a))) {
    out.push(P(where, 'An optional axis must be one the unit does not already have.', 'オプションの軸は、標準で付いていない軸にしてください。'));
  }
  if (u.type === 'fixed-turret') {
    if (axes.length || (opt && opt.length)) out.push(P(where, 'A fixed turret only indexes, so it has no axes.', '固定タレットは割出しのみのため、軸はありません。'));
    if (u.ch !== undefined) out.push(P(where, 'A fixed turret has no channel of its own.', '固定タレットには専用の系統はありません。'));
  } else {
    if (!CHANNELS.includes(u.ch as string)) out.push(P(where, 'Choose its channel (CH1, CH2 or CH3).', '系統（CH1・CH2・CH3）を選んでください。'));
    // X always; Z almost always (TW-30's second turret moves in X only, the right spindle gives Z)
    if (!axes.includes('X')) out.push(P(where, 'Every turret and tool spindle moves in X.', 'タレットと工具主軸には、必ずX軸があります。'));
    else if (u.type === 'tool-spindle' && !axes.includes('Z')) out.push(P(where, 'A tool spindle has X and Z.', '工具主軸にはX軸とZ軸があります。'));
  }
  if ((u.type === 'tool-spindle' || u.type === 'b-turret') && u.tier !== 'upper') {
    out.push(P(where, 'A tool spindle or swiveling B-axis turret sits on top (upper).', '工具主軸とB軸旋回タレットは上側に付きます。'));
  }
  if (u.note !== undefined) checkText(out, where, u.note, 300);
}

function checkConfig(out: Problem[], c: unknown, i: number, keys: Set<string>) {
  const n = i + 1;
  const where = W(`Layout ${n}`, `構成${n}`);
  if (!isObj(c)) {
    out.push(P(where, 'This layout is empty.', 'この構成が空です。'));
    return;
  }
  if (typeof c.key !== 'string' || !/^[A-Za-z0-9-]{1,20}$/.test(c.key)) out.push(P(where, 'Internal key missing (letters, numbers, dashes).', '内部キーがありません（英数字・ハイフン）。'));
  else if (keys.has(c.key)) out.push(P(where, 'Two layouts have the same internal key.', '2つの構成の内部キーが同じです。'));
  else keys.add(c.key);
  checkText(out, W(`Layout ${n}: name`, `構成${n}：名前`), c.label, 60);
  if (c.alias !== undefined && !isStr(c.alias, 40)) out.push(P(where, 'The model name for this layout is too long.', 'この構成の機種名が長すぎます。'));
  if (c.optional !== undefined && typeof c.optional !== 'boolean') out.push(P(where, '"Option" must be yes or no.', '「オプション」は「はい」か「いいえ」で指定してください。'));
  if (c.note !== undefined) checkText(out, W(`Layout ${n}: note`, `構成${n}：注記`), c.note, 300);

  const units = Array.isArray(c.units) ? c.units : null;
  if (!units || units.length === 0 || units.length > 4) {
    out.push(P(where, 'Add between 1 and 4 turrets or tool spindles.', 'タレットまたは工具主軸を1〜4個追加してください。'));
  } else {
    units.forEach((u, j) => checkUnit(out, u, W(`Layout ${n}, unit ${j + 1}`, `構成${n}・ユニット${j + 1}`)));
    const ok = units.filter(isObj) as unknown as Unit[];
    const chs = ok.map((u) => u.ch).filter(Boolean);
    if (new Set(chs).size !== chs.length) out.push(P(where, 'Two units use the same channel.', '2つのユニットが同じ系統を使っています。'));
    for (const tier of ['upper', 'lower'] as const) {
      const row = ok.filter((u) => u.tier === tier);
      const slots = row.map((u) => u.slot);
      const label = tier === 'upper' ? W('upper', '上') : W('lower', '下');
      if (new Set(slots).size !== slots.length) out.push(P(where, `Two ${label.en} units are in the same place.`, `${label.ja}側の2つのユニットが同じ位置にあります。`));
      else if (slots.includes('center') && slots.length > 1) out.push(P(where, `A ${label.en} unit in the center leaves no room for another ${label.en} unit.`, `${label.ja}側の中央にユニットがあると、${label.ja}側にほかのユニットは置けません。`));
    }
    if (ok.filter((u) => u.type === 'tool-spindle').length > 1) out.push(P(where, 'Only one tool spindle per layout.', '工具主軸は1つの構成に1台までです。'));
  }

  const r = c.right;
  const rw = W(`Layout ${n}: right side`, `構成${n}：右側`);
  if (!isObj(r)) {
    out.push(P(rw, 'Choose what is on the right: a spindle, or nothing.', '右側（主軸の有無）を選んでください。'));
    return;
  }
  if (r.spindle !== 'opposed' && r.spindle !== 'sub' && r.spindle !== 'none') out.push(P(rw, 'Choose the right spindle: second spindle, sub spindle or none.', 'R側主軸（対向主軸・又兵衛・なし）を選んでください。'));
  for (const k of ['x3', 'tailstock'] as const) {
    if (r[k] !== undefined && r[k] !== 'std' && r[k] !== 'op') out.push(P(rw, `${k === 'x3' ? 'X3' : 'Tailstock'} must be standard, option or none.`, `${k === 'x3' ? 'X3' : 'テールストック'}は標準・オプション・なしから選んでください。`));
  }
  if (r.x3 !== undefined && r.spindle === 'none') out.push(P(rw, 'X3 moves the right spindle, so it needs a right spindle.', 'X3はR側主軸の移動軸のため、R側主軸が必要です。'));
  for (const k of ['zLabel', 'xLabel'] as const) {
    if (r[k] !== undefined && !(typeof r[k] === 'string' && /^[A-Z]{1,2}[0-9]?$/.test(r[k] as string))) out.push(P(rw, 'An axis name is one or two capital letters, maybe with a number (B2, X3, RZ).', '軸名は大文字1〜2文字＋数字1桁までです（B2、X3、RZなど）。'));
  }
}

function checkSpec(out: Problem[], s: unknown) {
  if (s === undefined || s === null) return;
  const where = W('Sizes', 'サイズ');
  if (!isObj(s)) {
    out.push(P(where, 'Sizes are not in the right form.', 'サイズの形式が正しくありません。'));
    return;
  }
  const num = (v: unknown, opt: boolean) => (v === null || (opt && v === undefined) ? true : typeof v === 'number' && Number.isFinite(v) && v > 0 && v <= 3000);
  if (!num(s.maxDia, false) || !num(s.maxLen, false) || !num(s.bar, false) || !num(s.barOp, true)) {
    out.push(P(where, 'Sizes must be numbers in mm (or left empty).', 'サイズはmm単位の数値で入力してください（空欄も可）。'));
  }
  if (s.chuck !== undefined && !(typeof s.chuck === 'string' && s.chuck.length <= 30)) out.push(P(where, 'The chuck size is too long.', 'チャックサイズが長すぎます。'));
  if (s.src !== 'cat' && s.src !== 'web') out.push(P(where, 'Say where the sizes come from.', 'サイズの出典を選んでください。'));
}

/** Checks one machine. `seriesIds`: every series the machine may use. */
export function checkMachine(m: unknown, seriesIds: string[]): Problem[] {
  const out: Problem[] = [];
  if (!isObj(m)) return [P(W('Machine', '機種'), 'Nothing to save.', '保存する内容がありません。')];
  const name = W('Name', '機種名');
  if (!isStr(m.name, 40)) out.push(P(name, 'Enter the machine name.', '機種名を入力してください。'));
  if (typeof m.id !== 'string' || !/^[a-z0-9][a-z0-9-]{1,39}$/.test(m.id)) out.push(P(name, 'The name needs at least two letters or numbers.', '機種名には英数字が2文字以上必要です。'));
  if (!isStr(m.plainName, 40) || !/^[\x20-\x7e]+$/.test(m.plainName)) out.push(P(name, 'The name needs a plain-letter form (e.g. NTY3-300).', '半角英数字の機種名（例：NTY3-300）が必要です。'));
  if (m.aliases !== undefined && !(Array.isArray(m.aliases) && m.aliases.every((a) => isStr(a, 40)))) out.push(P(name, 'Other names must be short text.', '別名は短い文字列にしてください。'));
  if (!FAMILIES.includes(m.family as FamilyId)) out.push(P(W('Family', '機種群'), 'Unknown family.', '機種群が不明です。'));
  if (typeof m.series !== 'string' || !seriesIds.includes(m.series)) out.push(P(W('Series', 'シリーズ'), 'Choose a series.', 'シリーズを選んでください。'));
  checkText(out, W('Description', '説明'), m.summary, 400);
  checkText(out, W('Memory hook', '覚え方'), m.remember, 300);
  if (m.isNew !== undefined) checkText(out, W('New model note', '新機種の注記'), m.isNew, 80);
  if (m.tagline !== undefined && !isStr(m.tagline, 120)) out.push(P(W('Tagline (English)', 'キャッチコピー（英語）'), 'Too long.', '長すぎます。'));
  if (m.taglineJa !== undefined && !isStr(m.taglineJa, 120)) out.push(P(W('Tagline (Japanese)', 'キャッチコピー（日本語）'), 'Too long.', '長すぎます。'));

  const configs = Array.isArray(m.configs) ? m.configs : null;
  if (!configs || configs.length === 0 || configs.length > 6) out.push(P(W('Layouts', '構成'), 'Add between 1 and 6 layouts.', '構成を1〜6個追加してください。'));
  else {
    const keys = new Set<string>();
    configs.forEach((c, i) => checkConfig(out, c, i, keys));
  }

  if (m.options !== undefined) {
    if (!Array.isArray(m.options) || m.options.length > 16) out.push(P(W('Options', 'オプション'), 'Up to 16 options.', 'オプションは16個までです。'));
    else
      (m.options as unknown[]).forEach((o, i) => {
        const where = W(`Option ${i + 1}`, `オプション${i + 1}`);
        if (!isObj(o)) return void out.push(P(where, 'This option is empty.', 'このオプションが空です。'));
        checkText(out, where, o.name, 80);
        if (o.level !== 'std' && o.level !== 'op') out.push(P(where, 'Choose standard or option.', '標準かオプションかを選んでください。'));
        if (o.note !== undefined) checkText(out, where, o.note, 200);
      });
  }

  const sources = Array.isArray(m.sources) ? m.sources : null;
  if (!sources || sources.length === 0 || sources.length > 8) out.push(P(W('Sources', '出典'), 'Name at least one source (e.g. General Catalog E0701 p.12).', '出典を1つ以上入力してください（例：総合カタログ E0701 p.12）。'));
  else
    sources.forEach((s, i) => {
      const where = W(`Source ${i + 1}`, `出典${i + 1}`);
      if (!isObj(s)) return void out.push(P(where, 'This source is empty.', 'この出典が空です。'));
      checkText(out, where, s.label, 160);
      if (s.url !== undefined && !(typeof s.url === 'string' && /^https:\/\/[^\s]{3,300}$/.test(s.url))) out.push(P(where, 'A link must start with https://', 'リンクは https:// で始めてください。'));
    });

  if (m.calls !== undefined && !(Array.isArray(m.calls) && m.calls.every((c) => typeof c === 'string'))) out.push(P(W('Notes', '注記'), 'Not in the right form.', '形式が正しくありません。'));
  checkSpec(out, m.spec);
  return out;
}

/** Checks the whole stored document, as the server does before saving. Returns the first problems found. */
export function checkDoc(doc: unknown): Problem[] {
  const out: Problem[] = [];
  const top = W('Saved data', '保存データ');
  if (!isObj(doc)) return [P(top, 'Nothing to save.', '保存する内容がありません。')];
  if (!isObj(doc.machines) || !Array.isArray(doc.hidden) || !Array.isArray(doc.series)) return [P(top, 'Not in the right form.', '形式が正しくありません。')];

  const series = doc.series as unknown[];
  const seriesIds = [...BUILTIN_SERIES_IDS];
  series.forEach((s, i) => {
    const where = W(`New series ${i + 1}`, `新しいシリーズ${i + 1}`);
    if (!isObj(s) || typeof s.id !== 'string' || !/^[A-Z0-9]{1,10}$/.test(s.id)) return void out.push(P(where, 'The series needs a short code in capital letters (e.g. ZX).', 'シリーズには大文字の短いコードが必要です（例：ZX）。'));
    if (seriesIds.includes(s.id)) out.push(P(where, `Series ${s.id} already exists.`, `シリーズ${s.id}はすでにあります。`));
    if (!isStr(s.name, 20)) out.push(P(where, 'Enter the series name.', 'シリーズ名を入力してください。'));
    if (!FAMILIES.includes(s.family as FamilyId)) out.push(P(where, 'Unknown family.', '機種群が不明です。'));
    checkText(out, where, s.rule, 300);
    seriesIds.push(s.id);
  });

  const hidden = doc.hidden as unknown[];
  if (!hidden.every((h) => typeof h === 'string' && BUILTIN_MACHINE_IDS.includes(h))) out.push(P(top, 'Only built-in machines can be hidden.', '非表示にできるのは初期データの機種だけです。'));

  for (const [id, m] of Object.entries(doc.machines)) {
    const name = isObj(m) && typeof m.name === 'string' ? m.name : id;
    const ps = checkMachine(m, seriesIds);
    if (isObj(m) && m.id !== id) ps.push(P(W('Name', '機種名'), 'The stored key and the machine id differ.', '保存キーと機種IDが一致しません。'));
    for (const p of ps) out.push({ where: W(`${name}: ${p.where.en}`, `${name}：${p.where.ja}`), what: p.what });
  }
  return out.slice(0, 50);
}

/** Built-in model to a stored record (used when someone edits a built-in machine). */
export function recordOf(m: Model, spec: Spec | undefined): MachineRecord {
  const copy = JSON.parse(JSON.stringify(m)) as MachineRecord;
  copy.spec = spec ? { ...spec } : null;
  return copy;
}

export type { Config, ModelOption, Source, Unit };
