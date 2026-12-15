// Display helpers for the spec search page. Presentation only: the spec table data is never changed,
// and no conversion is computed. Every digit in a source value appears in the formatted text.

/** A piece of a formatted value: v = the value as written, u = its unit, alt = the imperial figure in brackets. */
export interface Seg {
  t: string;
  k: 'v' | 'u' | 'alt';
}

const NB = ' ';

/** Undo line-break artefacts from the PDF text: "specifica- tion", "能力・ 容量". */
const CJK = '[\\u3000-\\u30ff\\u3400-\\u9fff\\uff00-\\uffef]';
const CJK_GAP = new RegExp(`(${CJK})\\s+(?=${CJK})`, 'g');
const LATIN_CJK_GAP = new RegExp(`(?<=[A-Za-z0-9])\\s+(?=${CJK})|\\(\\s+(?=${CJK})|(?<=${CJK})\\s+(?=\\))`, 'g');
/** Also "Y1 軸" -> "Y1軸", "( オプション)" -> "(オプション)". */
export const tidy = (s: string) =>
  s.replace(/([a-z])- ([a-z])/g, '$1$2').replace(CJK_GAP, '$1').replace(LATIN_CJK_GAP, (m) => (m.startsWith('(') ? '(' : ''));

/** 'ja' when the question has kana or kanji, else 'en'. */
export const questionLang = (q: string): 'en' | 'ja' => (/[぀-ヿ㐀-鿿ｦ-ﾟ]/.test(q) ? 'ja' : 'en');

// ---- units ---------------------------------------------------------------------------------
/** Tidy a unit for reading: min-1 -> min⁻¹, cm3 -> cm³, "gal." -> "gal", no stray spaces around / and ×. */
export function cleanUnit(u: string): string {
  return u
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/\s*([/×])\s*/g, '$1')
    .replace(/\bmin-1\b/g, 'min⁻¹')
    .replace(/\b(mm|cm|m|Cm)3\b/g, '$1³')
    .replace(/\b(gal|lbs|min)\.(?=$|[\s/)\]])/g, '$1');
}

const IMPERIAL = /^(in|inch|gal|lbs?|in×in|in\/min|in\/rev|gal\/min|ft|psi)$/;

/** "mm [in]", "mm(in)", "L (gal.)", "L(gal) /min" -> metric and imperial parts. */
export function splitUnit(raw: string): { u1: string; u2: string; style: '(' | '[' } | null {
  const u = cleanUnit(raw);
  const m = /^(.*?)\s*([[(])\s*([^\])[(]+?)\s*[\])]\s*(\/\S+)?$/.exec(u);
  if (!m || !m[1]) return null;
  const suffix = m[4] ?? '';
  const u1 = m[1] + suffix;
  const u2 = m[3] + suffix;
  if (!IMPERIAL.test(u2.replace(/\s/g, ''))) return null;
  return { u1, u2, style: m[2] as '(' | '[' };
}

// ---- values --------------------------------------------------------------------------------
const NUM = String.raw`\d+(?:[.,]\d+)*`;
const EXPR = String.raw`[φ∅±]?${NUM}(?:\s*(?:[×x/~～∼\-–+]|to)\s*[φ∅±]?${NUM})*`;
// A figure, not part of a code such as A2-8 or a number already started.
const START = String.raw`(?<![\dA-Za-z])(?<!\d[.,])`;
/** "METRIC [IMPERIAL]", where either side may carry one bracketed figure of the other bracket type:
 *  "±227.5 (455) [±8.9567 (17.9134)]" (mm [in]) and "250 [±125] (9.84[±4.92])" (mm (in)). */
const pairRe = (style: '(' | '[') => {
  const [o, c, o2, c2] = style === '(' ? ['\\(', '\\)', '\\[', '\\]'] : ['\\[', '\\]', '\\(', '\\)'];
  const sub = String.raw`(?:\s*${o2}\s*${EXPR}\s*${c2})?`;
  return new RegExp(`${START}(${EXPR}${sub})\\s*${o}\\s*(${EXPR}${sub})\\s*([A-Za-z.]+)?\\s*${c}`, 'g');
};

const hasDigit = (s: string) => /\d/.test(s);
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// ---- the numeric check: an imperial figure must be the metric figure converted -------------------
const FACTORS: [RegExp, RegExp, number][] = [
  [/^φ?mm(\/min|\/rev)?$/, /^in(\/min|\/rev)?$/, 1 / 25.4],
  [/^mm×mm$/, /^in×in$/, 1 / 25.4],
  [/^kg$/, /^lbs?$/, 2.2046],
  [/^L(\/min)?$/, /^gal(\/min)?$/, 0.2642],
  [/^mL\/min$/, /^gal\/min$/, 0.0002642],
  [/^MPa$/, /^psi$/, 145.04],
  [/^kW$/, /^hp$/, 1.341],
];
/** The conversion factor from the metric to the imperial unit, or null when the pair is unknown. */
export function unitFactor(u1: string, u2: string): number | null {
  const a = u1.replace(/\s/g, '');
  const b = u2.replace(/\s/g, '').replace(/\.$/, '');
  const f = FACTORS.find(([m, i]) => m.test(a) && i.test(b));
  // per-minute and per-revolution units must match on both sides
  if (f && /\/(min|rev)$/.test(a) !== /\/(min|rev)$/.test(b)) return null;
  return f ? f[2] : null;
}
const figuresOf = (s: string) => [...s.matchAll(/([×x]\s*)?(\d+(?:[.,]\d+)?)/g)].map((m) => ({ times: !!m[1], text: m[2].replace(',', '.') }));
/** Does each imperial figure equal its metric figure × factor (within 3%, or as rounded to its printed decimals)? */
export function convertsTo(metric: string, imperial: string, factor: number): boolean {
  const a = figuresOf(metric);
  const b = figuresOf(imperial);
  if (!a.length || a.length !== b.length) return false;
  return a.every((m, i) => {
    const x = Number(m.text);
    const y = Number(b[i].text);
    if (m.times && b[i].times && x === y) return true; // "18×2 [4.76×2]": a count, not a size
    const want = x * factor;
    if (Math.abs(y - want) <= 0.03 * Math.abs(want) + 1e-9) return true;
    const decimals = b[i].text.split('.')[1]?.length ?? 0;
    return Math.abs(y - want) <= 0.5 * 10 ** -decimals + 1e-9;
  });
}

/** Text right after an imperial figure in brackets: "(12 in)(L side)" -> "(12 in) (L side)". */
const air = (s: string, afterAlt: boolean) => (afterAlt && /^[^\s,.;:/)\]]/.test(s) ? ' ' + s : s);

/**
 * "METRIC [IMPERIAL]" pairs, each given its unit. The bracket type that holds the imperial figure comes from
 * the unit ("mm [in]": square). 'bad' when a pair does not convert, or bracketed figures cannot be paired.
 */
function pairUp(value: string, u1: string, u2: string, style: '(' | '['): { segs: Seg[]; status: 'ok' | 'bad' | 'none' } {
  const factor = unitFactor(u1, u2);
  const re = pairRe(style);
  const out: Seg[] = [];
  let at = 0;
  let n = 0;
  for (let m = re.exec(value); m; m = re.exec(value)) {
    const inside = m[3];
    // Text inside the bracket other than the imperial unit itself: not a plain conversion.
    if (inside && !u2.toLowerCase().startsWith(inside.replace(/\.$/, '').toLowerCase())) continue;
    if (factor === null || !convertsTo(m[1], m[2], factor)) return { segs: [], status: 'bad' };
    // "800 (31.50)/Min.200 (7.87)": once units sit between, a bare slash needs air.
    if (m.index > at) out.push({ t: air(value.slice(at, m.index).replace(/^\s*\/\s*/, n ? ' / ' : '/'), n > 0), k: 'v' });
    let metric = m[1];
    let unit = u1;
    let alt = u2;
    // "5875 × 5113" + "mm×mm": the figure already says it is two lengths.
    const sq = /^(\S+)×\1$/;
    if (sq.test(unit) && /×/.test(metric)) unit = unit.replace(sq, '$1');
    if (sq.test(alt) && /×/.test(m[2])) alt = alt.replace(sq, '$1');
    if (/^[φ∅]/.test(unit)) {
      if (!/^[φ∅]/.test(metric)) metric = unit[0] + metric;
      unit = unit.slice(1);
    }
    out.push({ t: metric, k: 'v' }, { t: NB + unit, k: 'u' }, { t: ` (${m[2]}${NB}${alt})`, k: 'alt' });
    at = m.index + m[0].length;
    n++;
  }
  const open = style === '(' ? '(' : '[';
  const close = style === '(' ? ')' : ']';
  const rest = value.slice(at);
  // Figures left in the imperial bracket type: they could not be checked, so no unit goes on any figure.
  if (new RegExp(`${escapeRe(open)}[^${escapeRe(close)}]*\\d`).test(n ? rest : value)) return { segs: [], status: 'bad' };
  if (!n) return { segs: [], status: 'none' };
  if (at < value.length) out.push({ t: air(rest, true), k: 'v' });
  return { segs: out, status: 'ok' };
}

/** True when the value prints a metric figure and an imperial one that is not its conversion (a misprint or a nominal size). */
export function imperialMismatch(value: string, unit: string): boolean {
  const v = value.trim();
  const dual = splitUnit(unit);
  if (!dual || !hasDigit(v)) return false;
  const factor = unitFactor(dual.u1, dual.u2);
  if (factor === null) return false;
  const re = pairRe(dual.style);
  for (let m = re.exec(v); m; m = re.exec(v)) {
    if (m[3] && !dual.u2.toLowerCase().startsWith(m[3].replace(/\.$/, '').toLowerCase())) continue;
    // as many figures on both sides, and one of them is not the conversion
    if (figuresOf(m[1]).length === figuresOf(m[2]).length && !convertsTo(m[1], m[2], factor)) return true;
  }
  return false;
}

/**
 * A value with its unit, for reading: "510 [134.74]" + "L [gal]" -> 510 L (134.74 gal),
 * "4500" + "min-1" -> 4500 min⁻¹. When unsure: the value as written, then the unit once.
 */
export function formatValue(value: string, unit: string): Seg[] {
  const v = value.trim();
  const u = cleanUnit(unit);
  // A unit means nothing without a figure ("Not equipped", "Stepless", "なし").
  if (!u || !hasDigit(v)) return [{ t: v, k: 'v' }];
  const dual = splitUnit(unit);
  const head = dual ? dual.u1 : u;
  // The value already names its unit ("165 mm (6″), 210 mm (8″)").
  if (new RegExp(`\\d\\s*${escapeRe(head.replace(/^[φ∅]/, ''))}(?![A-Za-z])`).test(v)) return [{ t: v, k: 'v' }];
  if (dual) {
    const p = pairUp(v, dual.u1, dual.u2, dual.style);
    if (p.status === 'ok') return p.segs;
    // A pair that does not convert, or figures in brackets that cannot be paired: as printed, the full unit once.
    if (p.status === 'bad') return [{ t: v, k: 'v' }, { t: NB + u, k: 'u' }];
  }
  // A label that happens to hold a number ("ATC 40 spec."): a unit after it would misread.
  if (/^[A-Za-z]/.test(v) && /[A-Za-z]{2,}\.?$/.test(v) && !/\b(less|more|max|min|below|above|over|under)\.?$/i.test(v)) return [{ t: v, k: 'v' }];
  // "0.003以内" + "mm" reads "0.003 mm以内": the unit goes with the figure, the qualifier after it.
  const ja = /^(.*\d)\s*(以内|以下|以上|未満)$/.exec(v);
  if (ja) return [{ t: ja[1], k: 'v' }, { t: NB + head, k: 'u' }, { t: ja[2], k: 'v' }];
  if (!dual) return [{ t: v, k: 'v' }, { t: NB + u, k: 'u' }];
  // Figures in brackets of the other type: keep the full unit so nothing is misread.
  if (/[[(][^\])]*\d/.test(v)) return [{ t: v, k: 'v' }, { t: NB + u, k: 'u' }];
  return [{ t: v, k: 'v' }, { t: NB + dual.u1, k: 'u' }];
}

export const formatText = (value: string, unit: string) => formatValue(value, unit).map((s) => s.t).join('');

// ---- labels and notes ---------------------------------------------------------------------
const KEEP = new Set('ATC OP NC CNC UPR PA ISO JIS LED PCA PCG PCT MT ST MATA BEI RPM USB LAN BT HSK VDI BMT TYPE'.split(' '));

/** ALL-CAPS English labels in sentence case: "MAX. BAR SIZE (ROUND BAR)" -> "Max. bar size (round bar)". */
export function labelCase(s: string): string {
  if (/[a-z]/.test(s) || /[぀-ヿ㐀-鿿]/.test(s)) return s;
  if (s.replace(/[^A-Z]/g, '').length < 6) return s;
  let first = true;
  return s.replace(/[A-Z]+/g, (w, at: number, all: string) => {
    const keep = w.length === 1 || KEEP.has(w) || /\d/.test(all[at - 1] ?? '') || /\d/.test(all[at + w.length] ?? '');
    const out = keep ? w : first ? w[0] + w.slice(1).toLowerCase() : w.toLowerCase();
    first = false;
    return out;
  });
}

const balanced = (s: string) => (s.match(/\(/g)?.length ?? 0) === (s.match(/\)/g)?.length ?? 0);

/** Table notes without bare footnote markers: "9)" -> "", "23) Total weight…" -> "Total weight…". */
export function cleanRemarks(s: string): string {
  let r = s.trim();
  if (/^(\d{1,2}\)\s*)+$/.test(r)) return '';
  r = r.replace(/^(\d{1,2}\)\s*)+/, '');
  const m = /(\s+\d{1,2}\))+\s*$/.exec(r);
  if (m && balanced(r.slice(0, m.index))) r = r.slice(0, m.index);
  // "又兵衛無し仕様7)": a marker glued to Japanese text
  r = r.replace(/(?<=[\u3040-\u30ff\u3400-\u9fff])\d{1,2}\)\s*$/, '');
  return r.trim();
}

/** The figures in a value, ignoring bracketed conversions: to tell whether two manuals give the same number. */
export const figures = (v: string) => (v.replace(/[[(][^\])]*[\])]/g, '').match(/\d+/g) ?? []).join(' ');

/**
 * Do two manuals give the same figures, whatever the format? Frequencies are labels, not figures, and a
 * value given per frequency may list them in either order: "60Hz: 12(3.2) 50Hz: 10(2.6)" = "12/10 (60Hz/50Hz)".
 */
export function sameFigures(a: string, b: string): boolean {
  if (figures(a) === figures(b)) return true;
  const hz = /\d+(?:\.\d+)?\s*hz/gi;
  if (!/hz/i.test(a) && !/hz/i.test(b)) return false;
  const nums = (v: string) => (v.replace(/[[(][^\])]*[\])]/g, ' ').replace(hz, ' ').match(/\d+(?:\.\d+)?/g) ?? []).map(Number).sort((x, y) => x - y).join(' ');
  return nums(a) !== '' && nums(a) === nums(b);
}
