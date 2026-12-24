// "Import from Claude or Copilot": the prompt staff paste into the AI with the catalog pages,
// and the reader that turns the AI's answer into a draft machine for the form.
import { MODEL_BY_ID } from '../../data/models';
import { SPECS } from '../../data/specs';
import type { Axis, Config, Unit } from '../../data/types';
import type { T } from '../../lib/text';
import { BUILTIN_SERIES_IDS, familyOf, idFromName, plainNameOf, recordOf, type MachineRecord } from '../../lib/machineCheck';

/** The AS-200L in the import shape: a real machine, so the example is always a valid one. */
function example(): string {
  const r = recordOf(MODEL_BY_ID['as-200l'], SPECS['as-200l']);
  const shape = {
    name: r.name,
    series: r.series,
    summary: r.summary,
    remember: r.remember,
    configs: r.configs.map((c) => ({
      key: c.key,
      label: c.label,
      optional: Boolean(c.optional),
      units: c.units.map((u) => ({ ch: u.ch ?? null, type: u.type, tier: u.tier, slot: u.slot, axes: u.axes, optionalAxes: u.optionalAxes ?? [] })),
      right: { spindle: c.right.spindle, x3: c.right.x3 ?? null, tailstock: c.right.tailstock ?? null },
    })),
    spec: r.spec ? { maxDia: r.spec.maxDia, maxLen: r.spec.maxLen, bar: r.spec.bar, barOp: r.spec.barOp ?? null, chuck: r.spec.chuck ?? null } : null,
    sources: [{ label: { en: 'General Catalog E0701 (Dec 2024), p.2–3', ja: '総合カタログ E0701（2024年12月）p.2–3' } }],
  };
  return JSON.stringify(shape, null, 2);
}

const SERIES_LIST = BUILTIN_SERIES_IDS.join(', ');

export function importPrompt(lang: 'en' | 'ja'): string {
  if (lang === 'ja') {
    return `添付したカタログまたは取扱説明書のページから、中村留ラーニングセンター用の機種データを作成してください。

回答は、次の例とまったく同じ形のJSONオブジェクト1つだけを、コードブロックで返してください（例はAS-200Lです。すべての値を添付の機種のものに置き換えてください）。キー名は英語のまま変えないでください。

${example()}

記入のルール：
- 添付ページに書かれていることだけを使ってください。書かれていないものは null にしてください。推測はしないでください。
- "series"：${SERIES_LIST} のいずれか。当てはまらない場合は新しいシリーズの英字を書いてください。
- "configs"：ページに載っている構成ごとに1つ（標準機、又兵衛付き、テールストック仕様など）。構成全体がオプションの場合は "optional": true。
- "units"：タレットと工具主軸をすべて、機械の正面から見た位置で書いてください（左＝L側主軸側）。
  - "type"："turret"（タレット）、"b-turret"（B軸で旋回する上タレット）、"tool-spindle"（ATC付きB軸工具主軸）、"fixed-turret"（割出しのみで軸移動のない固定タレット）。
  - "tier"："upper"（上）または "lower"（下）。"slot"："left"・"center"・"right"。上タレットが1台だけの機種や工具主軸は "center"。
  - "ch"：系統 "CH1"・"CH2"・"CH3"（固定タレットは null）。
  - "axes"：標準の軸（"X"・"Y"・"Z" から）。"optionalAxes"：オプションの軸（例：["Y"]）。なければ []。
- "right"："spindle" は "opposed"（対向する2つ目の主軸）、"sub"（1タレット機の又兵衛）、"none" のいずれか。"x3"：R側主軸がX方向にも動く場合 "std"（標準）か "op"（オプション）、動かない場合 null。"tailstock"："std"・"op"・null。
- "spec"（単位mm）："maxDia" 最大加工径、"maxLen" 最大加工長、"bar" 標準の棒材径、"barOp" オプションの最大棒材径（なければ null）、"chuck" チャックサイズ（表記どおり、例："8\\""）。
- "summary"：構成の説明を1文。"remember"：短い覚え方。どちらも英語（"en"）と日本語（"ja"）で。日本語は短く簡潔に、中村留の用語（L側主軸、R側主軸、又兵衛、上タレット、下タレット）を使ってください。
- "sources"：使った資料名とページを英語と日本語で。例：{"en": "General Catalog E0701 p.12", "ja": "総合カタログ E0701 p.12"}`;
  }
  return `Fill in a machine for the Nakamura-Tome Learning Center from the attached catalog or manual pages.

Answer with ONLY one JSON object, in a code block, in exactly the same shape as this example (the example is the AS-200L; replace every value with the attached machine's). Keep the key names in English.

${example()}

How to fill it in:
- Use only what the attached pages show. If something is not shown, write null. Never guess.
- "series": one of ${SERIES_LIST}. If none fits, write the new series letters.
- "configs": one entry for each layout the pages show (the standard machine, a sub spindle or tailstock version, and so on). "optional": true when that whole layout is an option.
- "units": every turret and tool spindle, as seen from the FRONT of the machine (left = the L-spindle side).
  - "type": "turret", "b-turret" (an upper turret that swivels on a B-axis), "tool-spindle" (a B-axis tool spindle with ATC) or "fixed-turret" (indexes only, no axis travel).
  - "tier": "upper" or "lower". "slot": "left", "center" or "right". A machine's only upper turret, or a tool spindle, is "center".
  - "ch": the control channel, "CH1", "CH2" or "CH3" (a fixed turret has none: null).
  - "axes": the standard axes, from "X", "Y" and "Z". "optionalAxes": axes available as an option, such as ["Y"], or [].
- "right": "spindle" is "opposed" (a second main spindle facing the first), "sub" (a sub spindle on a one-turret machine) or "none". "x3": "std" or "op" if the right spindle also moves in X, otherwise null. "tailstock": "std", "op" or null.
- "spec" in millimetres: "maxDia" max turning diameter, "maxLen" max turning length, "bar" standard bar capacity, "barOp" largest optional bar capacity (or null), "chuck" the chuck size as printed (for example "8\\"").
- "summary": one sentence on the layout. "remember": a short way to remember it. Give each in English ("en") and Japanese ("ja"). Japanese: short and plain, with Nakamura's own terms (L側主軸, R側主軸, 又兵衛, 上タレット, 下タレット).
- "sources": the document and page numbers you used, in English and Japanese, for example {"en": "General Catalog E0701 p.12", "ja": "総合カタログ E0701 p.12"}.`;
}

// ---------------------------------------------------------------------------
// Reading the AI's answer
// ---------------------------------------------------------------------------

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown): string => (typeof v === 'string' ? v.trim() : typeof v === 'number' ? String(v) : '');
const text = (v: unknown): T => (isObj(v) ? { en: str(v.en), ja: str(v.ja) } : { en: str(v), ja: '' });
const num = (v: unknown): number | null => {
  const n = typeof v === 'number' ? v : typeof v === 'string' ? Number(v.replace(/[^0-9.]/g, '')) : NaN;
  return Number.isFinite(n) && n > 0 ? n : null;
};
const lower = (v: unknown) => str(v).toLowerCase();
const level = (v: unknown): 'std' | 'op' | undefined => {
  const s = lower(v);
  return s === 'std' || s === 'standard' ? 'std' : s === 'op' || s === 'option' || s === 'optional' ? 'op' : undefined;
};
const axesOf = (v: unknown): Axis[] => {
  const list = Array.isArray(v) ? v.map((a) => str(a).toUpperCase()) : [];
  return (['X', 'Y', 'Z'] as Axis[]).filter((a) => list.includes(a));
};

function unitOf(v: unknown): Unit {
  const o = isObj(v) ? v : {};
  const types: Unit['type'][] = ['turret', 'b-turret', 'tool-spindle', 'fixed-turret'];
  const type = (types.find((t) => t === lower(o.type)) ?? 'turret') as Unit['type'];
  const tier = lower(o.tier) === 'lower' ? 'lower' : 'upper';
  const s = lower(o.slot);
  const slot = s === 'left' || s === 'right' ? s : 'center';
  const ch = str(o.ch).toUpperCase().replace(/\s/g, '');
  const axes = type === 'fixed-turret' ? [] : type === 'tool-spindle' ? (['X', 'Y', 'Z'] as Axis[]) : axesOf(o.axes);
  const optionalAxes = type === 'fixed-turret' ? [] : axesOf(o.optionalAxes).filter((a) => !axes.includes(a));
  const u: Unit = { type, tier, slot, axes };
  if (type !== 'fixed-turret') u.ch = (['CH1', 'CH2', 'CH3'].includes(ch) ? ch : 'CH1') as Unit['ch'];
  if (optionalAxes.length) u.optionalAxes = optionalAxes;
  return u;
}

function configOf(v: unknown, i: number): Config {
  const o = isObj(v) ? v : {};
  const r = isObj(o.right) ? o.right : {};
  const sp = lower(r.spindle);
  const label = text(o.label);
  const c: Config = {
    key: /^[A-Za-z0-9-]{1,20}$/.test(str(o.key)) ? str(o.key) : i === 0 ? 'std' : `layout-${i + 1}`,
    label: label.en || label.ja ? label : i === 0 ? { en: 'Standard', ja: '標準' } : { en: '', ja: '' },
    units: Array.isArray(o.units) ? o.units.map(unitOf) : [],
    right: { spindle: sp === 'opposed' || sp === 'sub' ? sp : 'none' },
  };
  if (o.optional === true) c.optional = true;
  const x3 = level(r.x3);
  const ts = level(r.tailstock);
  if (x3 && c.right.spindle !== 'none') c.right.x3 = x3;
  if (ts) c.right.tailstock = ts;
  return c;
}

/** Read the answer pasted from Claude or Copilot. Returns a draft (still to be checked) or why it could not be read. */
export function readImport(answer: string): { draft: MachineRecord } | { error: T } {
  const start = answer.indexOf('{');
  const end = answer.lastIndexOf('}');
  if (start < 0 || end <= start) {
    return { error: { en: 'No { … } found. Copy the whole answer, including the curly brackets.', ja: '{ … } が見つかりません。波かっこを含めて、回答全体をコピーしてください。' } };
  }
  let data: unknown;
  try {
    data = JSON.parse(answer.slice(start, end + 1));
  } catch {
    return { error: { en: 'The answer could not be read. Ask the AI to answer with the JSON only, then copy it again.', ja: '回答を読み取れませんでした。JSONだけで回答するようAIに頼み、もう一度コピーしてください。' } };
  }
  if (!isObj(data)) return { error: { en: 'The answer is not one machine.', ja: '回答が1機種分のデータになっていません。' } };

  const name = str(data.name);
  const configs = Array.isArray(data.configs) && data.configs.length ? data.configs.map(configOf) : [configOf({}, 0)];
  const s = isObj(data.spec) ? data.spec : isObj(data.sizes) ? data.sizes : null;
  const sources = Array.isArray(data.sources) ? data.sources : [];
  const draft: MachineRecord = {
    id: idFromName(name),
    name,
    plainName: plainNameOf(name),
    family: familyOf(configs),
    series: str(data.series).toUpperCase(),
    summary: text(data.summary),
    remember: text(data.remember),
    configs,
    sources: sources.length
      ? sources.map((x) => {
          const o: Obj = isObj(x) ? x : { label: x };
          const label = text(o.label ?? o);
          const url = str(o.url);
          return { label: { en: label.en || label.ja, ja: label.ja || label.en }, ...(url.startsWith('https://') ? { url } : {}) };
        })
      : [{ label: { en: '', ja: '' } }],
    spec: s ? { maxDia: num(s.maxDia), maxLen: num(s.maxLen), bar: num(s.bar), ...(num(s.barOp) ? { barOp: num(s.barOp)! } : {}), ...(str(s.chuck) ? { chuck: str(s.chuck) } : {}), src: 'cat' } : { maxDia: null, maxLen: null, bar: null, src: 'cat' },
  };
  return { draft };
}
