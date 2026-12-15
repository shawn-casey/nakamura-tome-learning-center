// Spec search over the verified machine spec table (private: src/data/private/specTable.json locally, Cloudflare KV on the site).
// No AI, fully deterministic:
//   1. find the machine named in the question;
//   2. route the question to a known spec concept ("bar capacity", "spindle motor", ...) when it names one,
//      in English or Japanese, typos included;
//   3. rank that machine's table rows by keyword match (BM25), concept rows first;
//   4. decide whether the top row is a safe answer. When it is not, say so ("not sure", "no such row")
//      instead of showing an unrelated row as if it were the answer.

export type Verification = 'ej' | 'tx' | '2x' | '2n' | '2l' | 'eye' | 'br' | 'cf' | 'ed'; // ed = edited by staff on the Update data page

export interface SpecRow {
  model: string;
  edition: string;
  lang: 'en' | 'ja';
  group: string;
  item: string;
  option: string;
  value: string;
  unit: string;
  remarks: string;
  doc: string;
  page: string;
  other: string; // "item = value (doc p.page)" in the other language, if found
  ver: Verification;
  conflict: string; // English conflict note
  conflictJa: string; // Japanese conflict note ('cj'), '' when the data has none
  xs: string; // extra column ('xs'), '' when absent
  updated: string; // date of the last staff edit ('upd'), '' when never edited
}

export interface SpecData {
  rows: SpecRow[];
  site: Record<string, string>; // spec-table model name -> Learning Center model id
  built: string;
}

export function decode(raw: { cols: string[]; rows: string[][]; site: Record<string, string>; built: string }): SpecData {
  const ix = (c: string) => raw.cols.indexOf(c);
  const [m, e, l, g, i, o, v, u, r, d, p, x, s, c, cj, xs, upd] = ['m', 'e', 'l', 'g', 'i', 'o', 'v', 'u', 'r', 'd', 'p', 'x', 's', 'c', 'cj', 'xs', 'upd'].map(ix);
  // A column the data does not have (yet) reads as ''.
  const at = (a: string[], k: number) => (k >= 0 ? (a[k] ?? '') : '');
  return {
    site: raw.site,
    built: raw.built,
    rows: raw.rows.map((a) => ({
      model: at(a, m), edition: at(a, e), lang: at(a, l) as 'en' | 'ja', group: at(a, g), item: at(a, i), option: at(a, o), value: at(a, v),
      unit: at(a, u), remarks: at(a, r), doc: at(a, d), page: at(a, p), other: at(a, x), ver: at(a, s) as Verification, conflict: at(a, c),
      conflictJa: at(a, cj), xs: at(a, xs), updated: at(a, upd),
    })),
  };
}

const N = (s: string | undefined) => (s ?? '').normalize('NFKC');

/** What kind of document a doc number is: 4800679JBE (J at position 8) = Japanese manual, E = English, E0002 = catalog. */
export function docKind(doc: string): 'ja' | 'en' | 'catalog' {
  if (/^E\d{4}$/.test(doc)) return 'catalog';
  if (doc[7] === 'J') return 'ja';
  return 'en';
}

// ---- machine detection -----------------------------------------------------------------
export const mkey = (s: string) => N(s).toUpperCase().replace(/Ⅱ/g, 'II').replace(/[^A-Z0-9]/g, '');

export interface Detected {
  name: string; // the name as written in its source
  inTable: boolean; // false: a Learning Center machine with no spec table yet
}

export function makeDetector(tableModels: string[], siteModels: { name: string; table: string | null }[] = []) {
  // siteModels: Learning Center names; `table` is the spec-table machine they mean (TW-30 -> NEW TW-30), or null
  const alias = new Map<string, Detected>();
  const add = (written: string, d: Detected) => {
    for (const k of new Set([mkey(written), mkey(written).replace(/II/g, '2')])) {
      const cur = alias.get(k);
      if (!cur || (d.inTable && !cur.inTable)) alias.set(k, d);
    }
  };
  siteModels.forEach((s) => add(s.name, s.table ? { name: s.table, inTable: true } : { name: s.name, inTable: false }));
  tableModels.forEach((n) => add(n, { name: n, inTable: true }));
  return (q: string): Detected | null => {
    const qk = mkey(q);
    let best: [number, string, Detected] | null = null;
    for (const [k, d] of alias) {
      if (!qk.includes(k)) continue;
      // longest match wins (SC-100X2 over SC-100); same length: the spec table, then name order
      const cand: [number, string, Detected] = [k.length, d.name, d];
      if (!best || cand[0] > best[0] || (cand[0] === best[0] && (Number(d.inTable) > Number(best[2].inTable) || (d.inTable === best[2].inTable && cand[1] > best[1])))) best = cand;
    }
    return best ? best[2] : null;
  };
}

// ---- text ------------------------------------------------------------------------------------
const CJK = '[\\u3000-\\u30ff\\u3400-\\u9fff\\uff00-\\uffef]';
const CJK_SPACE = new RegExp(`\\s+(?=${CJK})|(?<=${CJK})\\s+`, 'g');
/** Text for pattern matching: NFKC, lower case, PDF hyphenation and spaces around Japanese removed. */
export const norm = (s: string) =>
  N(s).toLowerCase().replace(/([a-z])- ([a-z])/g, '$1$2').replace(CJK_SPACE, '').replace(/\s+/g, ' ').trim();

/** 'ja' when the text has kana or kanji, else 'en'. */
export const textLang = (q: string): 'en' | 'ja' => (/[぀-ヿ㐀-鿿ｦ-ﾟ]/.test(q) ? 'ja' : 'en');

// ---- tokens: English words, Japanese character pairs -------------------------------------
const STOP = new Set('the a an of on for to is what how does do can in with my and or me tell its it this that be has have much many which'.split(' '));
const JP = /[぀-ヿ一-鿿]+/g;
export function toks(s: string): string[] {
  const low = N(s).toLowerCase();
  const out: string[] = [];
  for (const w of low.match(/[a-z]+|\d+/g) ?? []) {
    if (STOP.has(w)) continue;
    out.push(w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w);
  }
  for (const run of low.match(JP) ?? []) {
    if (run.length < 2) out.push(run);
    else for (let i = 0; i < run.length - 1; i++) out.push(run.slice(i, i + 2));
  }
  return out;
}

// General sales / shop-floor words -> words the manuals use
const SYN: Record<string, string> = {
  bar: 'bar 棒材', rpm: 'spindle speed', fast: 'speed', spin: 'speed', max: 'max', maximum: 'max', largest: 'max', biggest: 'max',
  heavy: 'weight mass', weight: 'weight mass', kg: 'weight mass', mass: 'weight mass',
  footprint: 'floor space', floor: 'floor space', space: 'floor space',
  tall: 'height', height: 'height', overall: '',
  kva: 'power supply', power: 'power supply',
  coolant: 'coolant unit tank', tank: 'tank unit',
  stroke: 'travel axis', travel: 'travel axis', far: 'travel',
  rapid: 'rapid traverse feedrate', rapids: 'rapid traverse feedrate',
  station: 'station tool mounting position indexing turret', turret: 'turret',
  live: 'rotary tool milling', milling: 'milling rotary', driven: 'rotary tool',
  motor: 'motor drive', kw: 'motor',
  control: 'nc unit control', cnc: 'nc unit control', controller: 'nc unit control',
  nose: 'nose', bore: 'hole through spindle', through: 'hole through',
  od: 'turning diameter', diameter: 'diameter', part: 'turning', workpiece: 'turning work', long: 'length', length: 'length',
  turn: 'turning', turning: 'turning', chuck: 'chuck', swing: 'swing',
  air: 'air pressure supply 空気圧源', エア: '空気圧源 air', 空圧: '空気圧源 air',
  回転数: '回転速度', ストローク: '移動量', 重さ: '質量 重量', 重量: '質量 重量', 設置面積: '床面積', 設置スペース: '床面積 floor',
  クーラント: '切削油', 工具本数: '取付本数 割出数', 最高: '', 棒材: '棒材', 通せ: '棒材', バー: '棒材',
  モータ: '電動機 motor', モーター: '電動機 motor', 出力: '電動機 motor', 馬力: '電動機 motor',
  ステーション: '取付本数 station', 背面: 'r側 sub', サブ: 'r側 sub', テール: '心押台 テールストック tailstock',
};
// Words the manuals use for something else (a chuck cylinder's "stroke"): replaced, not added to
const REPLACE: [RegExp, string][] = [
  [/ストローク/gi, '移動量'], [/回転数/gi, '回転速度'], [/重さ/gi, '質量 重量'], [/設置面積/gi, '床面積'], [/クーラント/gi, '切削油'],
  [/工具本数/gi, '取付本数 割出数'], [/stroke/gi, 'travel axis'], [/バー径/g, '棒材'],
];
export function expand(q: string): string[] {
  let s = N(q);
  for (const [re, v] of REPLACE) s = s.replace(re, ` ${v} `);
  const base = toks(s);
  const low = N(s).toLowerCase();
  const extra: string[] = [];
  for (const [k, v] of Object.entries(SYN)) if (low.includes(k) || base.includes(k)) extra.push(...toks(v));
  return [...base, ...extra];
}

// ---- concepts: the specs sales asks about ---------------------------------------------------
// q:     the question names this concept (on the normalised question, machine name removed)
// qNot:  ... unless it also says this
// row:   a table row is this concept (on "group › item", normalised)
// rowNot, unit: further row conditions
// prefer: within the concept, rows matching earlier patterns rank higher
// bundle: show the sibling rows of the concept together (all axes, all variants of a length)
export interface Concept {
  id: string;
  en: string;
  ja: string;
  q: RegExp;
  qNot?: RegExp;
  row: RegExp;
  rowNot?: RegExp;
  unit?: RegExp;
  prefer?: RegExp[];
  avoid?: RegExp;
  bundle?: 'axes' | 'all';
  axes?: boolean; // the question's axis letters (X, Z2, ...) choose rows
  cross?: boolean; // answerable across machines
}

const LIVE = 'live|rotary|driven|milling|回転工具|ミーリング|tool spindle|工具主軸';
const MOTOR = 'motor|kw|\\bhp\\b|horse ?power|power|出力|モータ|モーター|馬力|電動機|キロワット';
export const CONCEPTS: Concept[] = [
  {
    id: 'b_range', en: 'B-axis range', ja: 'B軸の旋回範囲',
    q: /\bb\d?[- ]?(axis|軸)?\s*(range|tilt|swivel|angle|index|rotation)|(tilt|swivel|milling head angle)|b\d?軸.*(角度|範囲|旋回)|旋回(角度|範囲)/,
    row: /(\bb\d?\b|b\d?-?axis|b\d?軸|turret rotation)/, unit: /°|deg/,
    rowNot: /feed|送り|increment|単位|speed|速度|clamp|クランプ|c-axis|c軸/,
    prefer: [/index angle|移動量|rotational angle|axis travel/],
  },
  {
    id: 'live_motor', en: 'rotary tool motor', ja: '回転工具電動機',
    q: new RegExp(`(${LIVE}).*(${MOTOR})|(${MOTOR}).*(${LIVE})`),
    row: /rotary tool (drive )?motor|回転工具(用)?電動機|milling (spindle )?(drive )?motor|tool spindle (drive )?motor|工具主軸電動機/,
  },
  {
    id: 'live_speed', en: 'rotary tool speed', ja: '回転工具の回転速度',
    q: new RegExp(`(${LIVE})`),
    qNot: /motor|モータ|電動機|出力|torque|トルク|station|ステーション|本数/,
    row: /(rotary tool|milling|回転工具|tool spindle|工具主軸|ミーリング).*(speed|回転速度|回転数)/,
    rowNot: /motor|電動機|torque|トルク|number of/, prefer: [/rotary|回転工具|milling|ミーリング/],
  },
  {
    id: 'spin_motor', en: 'spindle motor', ja: '主軸電動機',
    q: new RegExp(`(spindle|主軸|main).*(${MOTOR})|(${MOTOR}).*(spindle|主軸)|main motor|\\bmotor\\b|モータ|モーター|電動機|\\bkw\\b|\\bhp\\b|horse ?power|馬力|出力`),
    qNot: /kva|電源|power (supply|requirement)|hydraul|油圧|coolant|クーラント|切削油|turret|刃物台|axis|[xyzbc]\d?(\/[xyzbc]?\d)*軸|atc|magazine/,
    row: /spindle (drive )?motor|主軸電動機|主軸モータ|spindle motor/,
    rowNot: /tool spindle|工具主軸|rotary|回転工具|milling|ミーリング/,
  },
  {
    id: 'turn_len', en: 'max. turning length', ja: '最大加工長さ',
    q: /turning length|max(imum)?\.? (part |work(piece)? )?length|最大加工長|加工長|how long|long a (part|workpiece|shaft)|part length|workpiece length|長さ/,
    row: /turning length|最大加工長/, bundle: 'all', cross: true,
  },
  {
    id: 'turn_dia', en: 'max. turning diameter', ja: '最大加工径',
    q: /turning dia|max(imum)?\.? (turning |part |work(piece)? )?dia|\bod\b|最大加工径|加工径|how big a (part|workpiece)|largest (od|part|diameter)|part diameter|diameter/,
    qNot: /bar|棒材|バー|chuck|チャック|hole|bore|穴|swing|振り/,
    row: /turning diameter|最大加工径/, rowNot: /standard|標準/, cross: true,
  },
  {
    id: 'bar', en: 'bar capacity', ja: '棒材作業能力',
    q: /\bbar\b|bar (size|capacity|dia)|棒材|バー(?!ジョン)|通る|通せ|素材径/,
    qNot: /boring|ボーリング|feeder|フィーダ/,
    row: /bar capacity|bar size|max\.? bar|棒材作業能力|棒材/, rowNot: /boring|ボーリング|feeder|フィーダ/, cross: true,
  },
  {
    id: 'tailstock', en: 'tailstock', ja: '心押台',
    q: /tail ?stock|tail\b|心押|テール|芯押/,
    row: /tail ?stock|心押|テールストック|芯押/,
  },
  {
    id: 'thrust', en: 'thrust force', ja: '推力',
    q: /thrust|推力/, row: /thrust|推力/, axes: true,
  },
  {
    id: 'chuck', en: 'chuck size', ja: 'チャックサイズ',
    q: /chuck|チャック/, qNot: /pressure|圧|cylinder|シリンダ|stroke|ストローク|thrust|推力|force|clamp/,
    row: /chuck size|チャックサイズ|チャック径|chuck dia/,
  },
  {
    id: 'spin_nose', en: 'spindle nose', ja: '主軸端形状',
    q: /\bnose\b|主軸端|spindle end|a2-\d|a1-\d/, row: /spindle nose|主軸端形状|主軸端/,
  },
  {
    id: 'spin_hole', en: 'hole through spindle', ja: '主軸貫通穴径',
    q: /spindle (through )?bore|through[- ]?hole|thru[- ]?hole|hole through|貫通|穴径|spindle hole|\bbore\b/, qNot: /boring|ボーリング/,
    row: /hole through|through hole|貫通穴|spindle bore/, prefer: [/hole through spindle|主軸貫通穴/],
  },
  {
    id: 'coolant', en: 'coolant tank', ja: '切削油タンク',
    q: /coolant|クーラント|切削油|cutting (fluid|oil)/, qNot: /motor|pump|電動機|ポンプ|吐出|flow|delivery/,
    row: /coolant|切削油/, rowNot: /motor|電動機|pump|ポンプ|吐出|delivery|discharge|flush|切粉|chip/,
    prefer: [/tank|タンク|容量|capacity|unit/],
  },
  {
    id: 'hydraulic', en: 'hydraulic tank', ja: '油圧タンク',
    q: /hydraul|油圧/, row: /hydraul|油圧/, rowNot: /motor|電動機/, prefer: [/tank|タンク|容量|unit$|ユニット$/],
  },
  {
    id: 'air', en: 'air supply', ja: '空気圧源',
    q: /\bair\b|エア|空気|空圧|pneumatic/, qNot: /oil[- ]?air|オイルエア|air ?blow|エアブロー/,
    row: /air pres|air supply|air source|空気圧源|空気/, rowNot: /oil-?air|オイルエア潤滑油吐出/,
  },
  {
    id: 'rapid', en: 'rapid traverse', ja: '早送り速度',
    q: /rapid|早送り|ラピッド|traverse rate/, row: /rapid|早送り/, rowNot: /tail ?stock|心押|テールストック|index|割出/, bundle: 'axes', axes: true,
  },
  {
    id: 'travel', en: 'axis travel', ja: '軸移動量',
    q: /travel|stroke|ストローク|移動量|how far|動き|(?<![a-z0-9])[xyzb]\d?[- ]?(axis|軸)/,
    qNot: /quill|心押軸/,
    row: /axis travel|slide travel|移動量|travel|axis feed|stroke|ストローク|(^|› )[xyzb]\d?-axis$/,
    rowNot: /rapid|早送り|tail ?stock|心押|テールストック|chuck|チャック|quill|芯押し軸|cylinder|シリンダ|least|最小|feedrate|送り速度/,
    bundle: 'axes', axes: true,
  },
  {
    id: 'spin_speed', en: 'spindle speed', ja: '主軸回転速度',
    q: /rpm|spindle speed|回転数|回転速度|最高回転|主軸回転|max(imum)? speed|how fast|\bspin\b|spinning|min-1|min⁻¹/,
    row: /spindle speed|主軸回転速度|回転速度|speed range/,
    rowNot: /rotary|回転工具|milling|ミーリング|tool spindle|工具主軸|tail ?stock|心押|テール|center|センタ|c-axis|c軸|b1|rapid|早送り|feed|送り|number of|変速/,
  },
  {
    id: 'weight', en: 'machine weight', ja: '機械質量',
    q: /weigh|heavy|\bmass\b|重さ|重量|質量|何キロ|何kg|キロ|\bkg\b|\blbs?\b|\btons?\b/,
    row: /weight|\bmass\b|質量|重量/, rowNot: /workpiece|ワーク|tool|工具|chuck|チャック|load|積載|turret|刃物台|allowable|許容/,
    prefer: [/total|総質量|総重量|gross|正味|net|incl|含む/, /machine|機械/], avoid: /lift|吊り上げ/,
  },
  {
    id: 'floor', en: 'floor space', ja: '床面積',
    q: /footprint|floor|space|設置スペース|設置面積|床面積|大きさ|size of the machine|machine size|dimensions|how big is the machine|占有|寸法|面積|width|depth/,
    row: /floor space|床面積|footprint|installation space|maintenance space|メンテナンス|floor/,
    prefer: [/floor|床面積|footprint/], avoid: /maintenance|メンテナンス/,
  },
  {
    id: 'height', en: 'machine height', ja: '機械の高さ',
    q: /height|\btall\b|高さ/, qNot: /center|centre|spindle|主軸|中心/,
    row: /height|高さ/, rowNot: /spindle|主軸|center|centre|chuck|floor|床|中心|tool|工具/,
  },
  {
    id: 'swing', en: 'swing', ja: '振り', q: /swing|振り/, row: /swing|振り/, rowNot: /tool swing|工具旋回|turret/, prefer: [/over bed|ベッド上/],
  },
  {
    id: 'power', en: 'power supply', ja: '電源', q: /kva|power|electric|電源|所要動力|電力|電気/, qNot: /air|エア|空気/,
    row: /電源|power supply|power require|所要動力源?|所要電力/, rowNot: /空気|air|油圧|hydraul/,
    prefer: [/power supply|電源/],
  },
  {
    id: 'stations', en: 'number of tool stations', ja: '工具取付本数',
    q: /station|ステーション|工具本数|取付本数|取り付け本数|本数|tool positions|how many tools|割出数|number of tools|tool count/,
    row: /tool stations|tool mounting po|mounting positions|indexing positions|取付本数|取り付け本数|割出数|number of tools|ステーション/,
    prefer: [/取付本数|取り付け本数|tool stations|mounting/], avoid: /回転工具|rotary|live|milling/,
  },
  {
    id: 'nc', en: 'NC unit', ja: 'NC装置', q: /\bnc\b|\bcnc\b|control|fanuc|制御装置|nc装置/, row: /nc unit|制御装置|control unit|control device|nc装置|\bcnc\b/,
  },
  {
    id: 'sub', en: 'sub spindle', ja: 'サブ主軸', q: /sub ?spindle|r-?spindle|背面主軸|サブ|又兵衛|mata|第2主軸|second spindle/,
    row: /r-?spindle|r-side spindle|sub spindle|r側主軸|r主軸|rサブ|又兵衛|mata/, prefer: [/spindle speed|回転速度/],
  },
];
export const CONCEPT_BY_ID = Object.fromEntries(CONCEPTS.map((c) => [c.id, c]));
export const CROSS_CONCEPTS = CONCEPTS.filter((c) => c.cross);

/** The first concept the question names, in the order above (most specific first). */
export function detectConcept(q: string): Concept | null {
  const s = norm(q);
  for (const c of CONCEPTS) if (c.q.test(s) && !(c.qNot && c.qNot.test(s))) return c;
  return null;
}

const SIDE_Q = /\b(r|sub|right|second)[- ]?spindle|r側|r主軸|サブ|背面|又兵衛|mata|第2主軸/;
const SIDE_ROW = /r-? ?spindle|r-side|sub|r側|r主軸|rサブ|サブ|又兵衛|mata/;
/** Axis letters a question names: "Z travel" -> ["z"], "B2 axis" -> ["b2"], "rapid X Z" -> ["x", "z"]. */
export function axesOf(q: string): string[] {
  const s = norm(q);
  return [...new Set([...s.matchAll(/(?<![a-z0-9])([xyzbc])([1-3])?(?![a-z0-9])/g)].map((m) => m[1] + (m[2] ?? '')))];
}
/** Axis names a row mentions: "Rapid feedrate (Z1/RZ(Z2)/Z3)" -> Z1, Z2, Z3. */
export function rowAxes(r: SpecRow): string[] {
  const s = N(`${r.group} ${r.item} ${/^col\d$/.test(r.option) ? '' : r.option}`);
  return [...new Set([...s.matchAll(/(?<![A-Za-z])([XYZBC])\s*(\d)?(?![a-z])/g)].map((m) => (m[1] + (m[2] ?? '')).toLowerCase()))];
}
const axisMatch = (want: string[], have: string[]) =>
  want.some((w) => have.some((h) => (w.length === 1 ? h[0] === w : h === w)));

// ---- typo tolerance (English only) -----------------------------------------------------------
// Corrections go only to the words sales use for specs, never to any word of the table ("sound" must not become "round").
const VOCAB =
  'spindle speed travel stroke weight capacity diameter length turning coolant hydraulic tailstock rapid traverse station stations chuck motor power supply footprint floor space height swing thrust nose through maximum machine machines which rotary milling driven turret heavy pressure control capacity range index angle swivel stations clearance'.split(' ');
/** Optimal string alignment distance, capped at 2. */
function osa(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 1) return 2;
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 0; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  return d[a.length][b.length];
}

// ---- index ------------------------------------------------------------------------------------
export interface Hit {
  key: string; // model|edition|doc|page|group|item
  score: number;
  model: string;
  rows: SpecRow[]; // one table row: all its option columns
  concept: boolean; // the row is the question's concept
}

const lk = (s: string) => N(s).replace(/[\s\-‐]+/g, '').toLowerCase();
export const hitKey = (r: SpecRow) => [r.model, r.edition, r.doc, r.page, r.group, r.item].join('|');
const OTHER = /^(.*) = (.*) \((\S+) p\.(.+)\)$/;

interface Doc {
  key: string;
  model: string;
  tf: Map<string, number>;
  len: number;
  first: SpecRow;
  rows: SpecRow[];
  text: string; // normalised "group › item"
  axes: string[];
  order: number;
}

export type State = 'answer' | 'not-sure' | 'no-row' | 'nothing' | 'no-machine' | 'no-table' | 'cross' | 'cross-unsupported';

export interface Variant {
  edition: string;
  hits: Hit[];
}

export interface CrossEntry {
  model: string;
  edition: string;
  hit: Hit;
  max: number | null; // largest figure in the value (mm), null when it cannot be read reliably
}

export interface Answer {
  state: State;
  machine: Detected | null;
  concept: Concept | null;
  axes: string[];
  lang: 'en' | 'ja'; // the question's language
  hits: Hit[]; // ranked (one language, deduplicated): the answer first, then the other candidates
  main: Hit[]; // the answer: one row, or several sibling rows shown together (all Z axes, both pages of a row)
  variants: Variant[]; // the same spec in the machine's other editions, when the value differs
  sameIn: string[]; // other editions that give the same value
  cross: CrossEntry[];
  crossMin: number | null; // the figure the question asks for ("80 mm bar")
}

export interface AskOptions {
  k?: number;
  pick?: string; // a hit key the user chose: answer with exactly that row
}

export class SpecIndex {
  private docs: Doc[] = [];
  private df = new Map<string, number>();
  private avg = 1;
  private vocab = new Map<string, number>(); // the words typos are corrected to, with their priority
  private known = new Set<string>(); // every English word of the table: never corrected
  readonly models: string[];
  private langsOf = new Map<string, Set<string>>();

  constructor(rows: SpecRow[]) {
    // English<->Japanese label pairs learned from rows that have a matching row in the other language
    const gloss = new Map<string, Map<string, number>>();
    for (const r of rows) {
      if (!r.other) continue;
      const o = r.other.split(' = ')[0];
      const k = lk(r.item);
      const c = gloss.get(k) ?? new Map<string, number>();
      c.set(o, (c.get(o) ?? 0) + 1);
      gloss.set(k, c);
    }
    const otherLabel = (r: SpecRow) => {
      if (r.other) return r.other.split(' = ')[0];
      const c = gloss.get(lk(r.item));
      if (!c) return '';
      let best = '', n = 0;
      for (const [label, cnt] of c) if (cnt > n) { best = label; n = cnt; }
      return best;
    };
    const items = new Map<string, SpecRow[]>();
    for (const r of rows) {
      const key = hitKey(r);
      const list = items.get(key);
      if (list) list.push(r); else items.set(key, [r]);
      const ls = this.langsOf.get(r.model) ?? new Set<string>();
      ls.add(r.lang);
      this.langsOf.set(r.model, ls);
    }
    let order = 0;
    for (const [key, list] of items) {
      const r0 = list[0];
      const other = [...new Set(list.map(otherLabel))].join(' ');
      const text = `${r0.item} ${r0.item} ${r0.group} ${r0.unit} ${other}`;
      const tf = new Map<string, number>();
      for (const t of toks(text)) tf.set(t, (tf.get(t) ?? 0) + 1);
      let len = 0;
      for (const v of tf.values()) len += v;
      this.docs.push({ key, model: r0.model, tf, len, first: r0, rows: list, text: norm(`${r0.group} › ${r0.item}`), axes: rowAxes(r0), order: order++ });
      for (const t of tf.keys()) this.df.set(t, (this.df.get(t) ?? 0) + 1);
      for (const w of N(`${r0.group} ${r0.item}`).toLowerCase().match(/[a-z]{5,}/g) ?? []) this.known.add(w);
    }
    VOCAB.forEach((w, i) => this.vocab.set(w, VOCAB.length - i));
    this.avg = this.docs.reduce((a, d) => a + d.len, 0) / Math.max(1, this.docs.length);
    this.models = [...new Set(rows.map((r) => r.model))].sort();
  }

  langs(model: string): Set<string> {
    return this.langsOf.get(model) ?? new Set();
  }

  /** "spindel" -> "spindle": an unknown English word of 5+ letters one edit away from one sales spec word. */
  fixTypos(q: string): string {
    return q.replace(/[A-Za-z]{5,}/g, (w) => {
      const lw = w.toLowerCase();
      if (this.vocab.has(lw) || this.known.has(lw) || this.known.has(lw.replace(/s$/, '')) || STOP.has(lw)) return w;
      let best = '', n = 0;
      for (const [v, cnt] of this.vocab) if (cnt > n && osa(lw, v) === 1) { best = v; n = cnt; }
      return best || w;
    });
  }

  private bm25(qt: string[], d: Doc): number {
    let s = 0;
    const n = this.docs.length;
    for (const t of qt) {
      const tf = d.tf.get(t);
      if (!tf) continue;
      const df = this.df.get(t) ?? 0;
      const idf = Math.log(1 + (n - df + 0.5) / (df + 0.5));
      s += (idf * tf * 2.2) / (tf + 1.2 * (0.25 + (0.75 * d.len) / this.avg));
    }
    return s;
  }

  isConcept(c: Concept, d: Doc): boolean {
    if (!c.row.test(d.text)) return false;
    if (c.rowNot && c.rowNot.test(d.text)) return false;
    if (c.unit && !d.rows.some((r) => c.unit!.test(r.unit) || c.unit!.test(r.value))) return false;
    return true;
  }

  /** Every row of a machine, scored for the question. Concept rows first. */
  score(q: string, model: string, concept: Concept | null, qLang: 'en' | 'ja'): Hit[] {
    const qt = [...new Set(expand(q))];
    const low = norm(q);
    const side = SIDE_Q.test(low);
    const live = new RegExp(LIVE).test(low);
    const tail = /tail|心押|センタ|center|テール/.test(low);
    const howMany = /how many|number|本数|いくつ|何本/.test(low);
    const axes = concept?.axes ? axesOf(q) : [];
    const langs = this.langs(model);
    const out: Hit[] = [];
    for (const d of this.docs) {
      if (d.model !== model) continue;
      let s = this.bm25(qt, d);
      const gi = d.text;
      const isC = concept ? this.isConcept(concept, d) && (!axes.length || axisMatch(axes, d.axes)) : false;
      if (s <= 0 && !isC) continue;
      // main spindle unless the question names the R/sub spindle; live tooling and the tailstock only when asked
      if (!side && SIDE_ROW.test(gi)) s *= 0.6;
      if (!live && /rotary|milling|回転工具|ミーリング|driven/.test(gi)) s *= 0.6;
      if (!tail && /tail|心押/.test(gi)) s *= 0.6;
      if (gi.includes('(op') || gi.includes('option') || gi.includes('オプション')) s *= 0.9;
      if (/(^|› )number of/.test(gi) && !howMany) s *= 0.5;
      if (isC && concept) {
        let bonus = 100;
        concept.prefer?.forEach((p, i) => { if (p.test(gi)) bonus += 6 * ((concept.prefer?.length ?? 0) - i); });
        if (concept.avoid?.test(gi)) bonus -= 8;
        if (side && SIDE_ROW.test(gi)) bonus += 8;
        if (!side && SIDE_ROW.test(gi)) bonus -= 8;
        if (langs.has(qLang) && d.first.lang === qLang) bonus += 3;
        s += bonus;
      }
      out.push({ key: d.key, score: s, model: d.model, rows: d.rows, concept: isC });
    }
    const ord = new Map(this.docs.map((d) => [d.key, d.order]));
    out.sort((a, b) => b.score - a.score || ord.get(a.key)! - ord.get(b.key)!);
    return out;
  }

  /** The concept's rows for every machine (cross-machine questions). */
  conceptRows(c: Concept): Hit[] {
    return this.docs.filter((d) => this.isConcept(c, d)).map((d) => ({ key: d.key, score: 0, model: d.model, rows: d.rows, concept: true }));
  }

  doc(key: string): Doc | undefined {
    return this.docs.find((d) => d.key === key);
  }

  docOrder(key: string): number {
    return this.doc(key)?.order ?? 0;
  }

  /** Backwards-compatible plain ranking (no concept routing). */
  search(q: string, model: string | null, k = 5): Hit[] {
    const models = model ? [model] : this.models;
    return models.flatMap((m) => this.score(q, m, null, textLang(q))).sort((a, b) => b.score - a.score).slice(0, k);
  }
}

/** Remove the machine name (however it was typed) so its letters don't match spec labels: "SC-100X2" vs "X1/X2". */
export function stripModel(q: string, name: string): string {
  const k = mkey(name);
  const parts: string[] = [];
  for (let i = 0; i < k.length; i++) {
    if (k[i] === 'I' && k[i + 1] === 'I') {
      parts.push('(?:I[\\s\\-－‐]*I|2)'); // WT-150II, WT150-2
      i++;
    } else parts.push(k[i].replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  }
  const re = new RegExp(parts.join('[\\s\\-－‐]*'), 'gi');
  return N(q).toUpperCase().replace(/Ⅱ/g, 'II').replace(re, ' ').toLowerCase();
}

/** The same table row in both manuals shows up twice; keep the one in the question's language. */
export function dedupe(hits: Hit[], lang: 'en' | 'ja'): Hit[] {
  const out: Hit[] = [];
  const seen = new Map<string, number>();
  for (const h of hits) {
    const r = h.rows[0];
    const o = OTHER.exec(r.other);
    const own = `${r.doc}|${r.page}|${r.item}`;
    const key = o ? [own, `${o[3]}|${o[4]}|${o[1]}`].sort().join('#') : own;
    const at = seen.get(key);
    if (at === undefined) {
      seen.set(key, out.length);
      out.push(h);
    } else if (out[at].rows[0].lang !== lang && r.lang === lang && h.concept === out[at].concept) {
      // the twin in the question's language, unless it is not the concept row the first one was
      out[at] = { ...h, score: Math.max(h.score, out[at].score) };
    }
  }
  return out;
}

/** The figures of a hit, ignoring bracketed conversions: to compare editions. */
const sig = (hs: Hit[]) => hs.map((h) => h.rows.map((r) => r.value.replace(/[[(][^\])]*[\])]/g, '').replace(/\s+/g, '')).join(';')).join('#');

// Cross-machine: "which machines take 80 mm bar?" / "80mmのバーが通る機種は？"
const CROSS_Q = /\b(which|what|any|all|list)\s+(machines?|models?|lathes?)\b|\bmachines?\s+(that|with|which|can)\b|機種|どの機|どれ|モデル/;
/** The largest figure in a value, in mm, or null when it cannot be read reliably. */
export function maxFigure(value: string, c: Concept): number | null {
  const v = N(value).replace(/\[[^\]]*\]/g, ' ').replace(/\((\d+(?:\.\d+)?)\)/g, ' ').replace(/\(op\.?\)/gi, ' ');
  const nums = (v.match(/\d+(?:\.\d+)?/g) ?? []).map(Number);
  if (!nums.length) return null;
  const max = Math.max(...nums);
  const range: Record<string, [number, number]> = { bar: [10, 150], turn_dia: [40, 1200], turn_len: [40, 3000] };
  const [lo, hi] = range[c.id] ?? [0, Infinity];
  return max >= lo && max <= hi ? max : null;
}

export function makeAsk(index: SpecIndex, detect: (q: string) => Detected | null) {
  return (q: string, opts: AskOptions | number = {}): Answer => {
    const o: AskOptions = typeof opts === 'number' ? { k: opts } : opts;
    const k = o.k ?? 5;
    const qLang = textLang(q);
    const machine = detect(q);
    const base: Answer = { state: 'nothing', machine, concept: null, axes: [], lang: qLang, hits: [], main: [], variants: [], sameIn: [], cross: [], crossMin: null };
    if (machine && !machine.inTable) return { ...base, state: 'no-table' };
    const rest = index.fixTypos(machine ? stripModel(q, machine.name) : N(q));
    const concept = detectConcept(rest);
    const axes = concept?.axes ? axesOf(rest) : [];
    base.concept = concept;
    base.axes = axes;

    if (!machine) {
      const asksList = CROSS_Q.test(norm(rest)) || (concept?.cross && /\d/.test(rest));
      if (!asksList) return { ...base, state: 'no-machine' };
      if (!concept?.cross) return { ...base, state: 'cross-unsupported' };
      const num = /(\d+(?:\.\d+)?)\s*(mm|ミリ|φ|ø)?/i.exec(N(rest).replace(/[φø∅]\s*(\d)/gi, '$1'));
      const min = num ? Number(num[1]) : null;
      const per = new Map<string, Hit[]>();
      for (const h of index.conceptRows(concept)) {
        const list = per.get(h.model) ?? [];
        list.push(h);
        per.set(h.model, list);
      }
      const cross: CrossEntry[] = [];
      for (const [model, hs] of per) {
        // one language per machine: the question's when the machine has it
        const lang = hs.some((h) => h.rows[0].lang === qLang) ? qLang : hs[0].rows[0].lang;
        const own = hs.filter((h) => h.rows[0].lang === lang);
        const seenEd = new Set<string>();
        for (const h of own) {
          const ed = h.rows[0].edition;
          if (seenEd.has(ed)) continue; // the first concept row of each edition (the table's main one)
          seenEd.add(ed);
          const max = h.rows.reduce<number | null>((m, r) => {
            const f = maxFigure(r.value, concept);
            return f === null ? m : Math.max(m ?? 0, f);
          }, null);
          cross.push({ model, edition: ed, hit: h, max });
        }
      }
      cross.sort((a, b) => (b.max ?? -1) - (a.max ?? -1) || (a.model < b.model ? -1 : 1));
      return { ...base, state: 'cross', cross, crossMin: min };
    }

    const scored = index.score(rest, machine.name, concept, qLang);
    let ranked = dedupe(scored, qLang);

    // The user picked a row from the "not sure" list or a cross-machine list.
    if (o.pick) {
      const picked = scored.find((h) => h.key === o.pick);
      if (picked) ranked = [picked, ...ranked.filter((h) => h.key !== o.pick)];
    }
    if (ranked.length) {
      // one language per answer: the other candidates come from the same manual as the top one
      const l = ranked[0].rows[0].lang;
      ranked = [ranked[0], ...ranked.slice(1).filter((h) => h.rows[0].lang === l)];
    }
    const hits = ranked.slice(0, k);
    const res: Answer = { ...base, hits };

    if (!o.pick) {
      if (concept && !scored.some((h) => h.concept)) return { ...res, state: 'no-row' };
      if (!ranked.length) return { ...res, state: 'nothing' };
      if (!concept || !ranked[0].concept) {
        // No concept: trust the keyword match only when it is clear.
        const [a, b] = [ranked[0].score, ranked[1]?.score ?? 0];
        const sure = a >= 4.5 && b <= a * 0.75;
        if (!sure) return { ...res, state: 'not-sure' };
      }
    }

    // The answer, with its sibling rows
    const top = ranked[0];
    const t0 = top.rows[0];
    const sameDoc = (h: Hit) => h.rows[0].doc === t0.doc && h.rows[0].edition === t0.edition && h.rows[0].lang === t0.lang;
    const main: Hit[] = [top];
    for (const h of scored) {
      if (h.key === top.key || !sameDoc(h)) continue;
      const r = h.rows[0];
      const continued = r.group === t0.group && r.item === t0.item; // the same row split over two pages
      const sibling = !o.pick && top.concept && h.concept && concept?.bundle;
      if (continued || sibling) main.push(h);
    }
    main.sort((a, b) => index.docOrder(a.key) - index.docOrder(b.key));
    if (main.length > 8) main.splice(8);

    // The same spec in the machine's other editions
    const variants: Variant[] = [];
    const sameIn: string[] = [];
    const eds = [...new Set(scored.filter((h) => h.rows[0].lang === t0.lang).map((h) => h.rows[0].edition))].filter((e) => e !== t0.edition);
    for (const ed of eds) {
      const inEd = scored.filter((h) => h.rows[0].edition === ed && h.rows[0].lang === t0.lang);
      const same = inEd.find((h) => lk(h.rows[0].item) === lk(t0.item) && lk(h.rows[0].group) === lk(t0.group)) ?? inEd.find((h) => lk(h.rows[0].item) === lk(t0.item));
      const pickEd = same ?? (top.concept ? inEd.find((h) => h.concept) : undefined);
      if (!pickEd) continue;
      const p0 = pickEd.rows[0];
      const vs: Hit[] = [pickEd];
      for (const h of inEd) {
        if (h.key === pickEd.key || h.rows[0].doc !== p0.doc) continue;
        const continued = h.rows[0].group === p0.group && h.rows[0].item === p0.item;
        const sibling = !o.pick && top.concept && h.concept && concept?.bundle;
        if (continued || sibling) vs.push(h);
      }
      vs.sort((a, b) => index.docOrder(a.key) - index.docOrder(b.key));
      if (sig(vs) === sig(main)) sameIn.push(ed);
      else variants.push({ edition: ed, hits: vs.slice(0, 8) });
    }
    const shown = new Set([...main, ...variants.flatMap((v) => v.hits)].map((h) => h.key));
    return { ...res, state: 'answer', main, variants, sameIn, hits: [top, ...ranked.filter((h) => !shown.has(h.key))].slice(0, k) };
  };
}
