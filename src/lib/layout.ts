import { MODELS, MODEL_BY_ID } from '../data/models';
import type { Axis, ConcreteRight, ConcreteUnit, Config, Model, Variant } from '../data/types';
import { L, isJa, t, type T } from '../i18n';

// ---------------------------------------------------------------------------
// Expand a model's configs into every concrete layout (options on/off).
// ---------------------------------------------------------------------------
interface OptionSwitch {
  note: T;
  apply: (units: ConcreteUnit[], right: ConcreteRight) => void;
}

function optionSwitches(config: Config): OptionSwitch[] {
  const out: OptionSwitch[] = [];
  config.units.forEach((u, i) => {
    (u.optionalAxes ?? []).forEach((ax) => {
      out.push({
        note: L(`${ax}${chNum(u.ch)} (op.)`, `${ax}${chNum(u.ch)}軸（op.）`),
        apply: (units) => {
          units[i].axes = sortAxes([...units[i].axes, ax]);
        },
      });
    });
  });
  if (config.right.x3 === 'op') {
    out.push({ note: L('X3 on R-spindle (op.)', 'R側主軸のX3（op.）'), apply: (_u, r) => void (r.x3 = true) });
  }
  return out;
}

export function chNum(ch?: string): string {
  return ch ? ch.replace('CH', '') : '';
}

const AXIS_ORDER: Axis[] = ['X', 'Y', 'Z'];
export function sortAxes(axes: Axis[]): Axis[] {
  return AXIS_ORDER.filter((a) => axes.includes(a));
}

export function baseUnits(config: Config): ConcreteUnit[] {
  return config.units.map((u) => ({ ch: u.ch, type: u.type, tier: u.tier, slot: u.slot, axes: sortAxes(u.axes) }));
}

export function baseRight(config: Config): ConcreteRight {
  return {
    spindle: config.right.spindle,
    x3: config.right.x3 === 'std',
    tailstock: config.right.tailstock === 'std',
  };
}

export function variantsOf(model: Model): Variant[] {
  const out: Variant[] = [];
  for (const config of model.configs) {
    const switches = optionSwitches(config);
    const combos = 1 << switches.length;
    for (let mask = 0; mask < combos; mask++) {
      const units = baseUnits(config);
      const right = baseRight(config);
      const notes: T[] = [];
      switches.forEach((s, i) => {
        if (mask & (1 << i)) {
          s.apply(units, right);
          notes.push(s.note);
        }
      });
      out.push({
        modelId: model.id,
        configKey: config.key,
        configLabel: config.label,
        isOption: Boolean(config.optional) || mask !== 0,
        optionNotes: [...(config.optional ? [config.label] : []), ...notes],
        units,
        right,
      });
    }
  }
  return out;
}

/** Standard layout: first config, no options. */
export function baseVariant(model: Model): Variant {
  return variantsOf(model)[0];
}

// ---------------------------------------------------------------------------
// Signatures: two layouts with the same signature look the same to a learner.
// ---------------------------------------------------------------------------
export function signature(units: ConcreteUnit[], right: ConcreteRight): string {
  const hasToolSpindle = units.some((u) => u.type === 'tool-spindle');
  const perTier = { upper: 0, lower: 0 } as Record<string, number>;
  units.forEach((u) => (perTier[u.tier] += 1));
  const unitSig = units
    .map((u) => {
      // Which side a lower turret is on matters under a tool spindle and under two upper turrets (NTY³).
      const slotMatters = (u.tier === 'lower' && (hasToolSpindle || perTier.upper > 1)) || perTier[u.tier] > 1;
      return `${u.tier}:${slotMatters ? u.slot : '*'}:${u.type}:${sortAxes(u.axes).join('')}`;
    })
    .sort()
    .join('|');
  return `${unitSig}${orientation(units) === 'mirror' ? '#mirror' : ''}#${right.spindle}${right.x3 ? '+x3' : ''}`;
}

const SLOT_ORDER = { left: 0, center: 1, right: 2 } as const;

/**
 * For machines with one upper and one lower turret: 'std' = upper turret left of the lower one,
 * 'mirror' = upper on the right, lower on the left (WY-100V, WY-150V). null otherwise.
 */
export function orientation(units: ConcreteUnit[]): 'std' | 'mirror' | null {
  if (units.some((u) => u.type === 'tool-spindle')) return null;
  const t = units.filter((u) => u.type === 'turret' || u.type === 'b-turret');
  const up = t.filter((u) => u.tier === 'upper');
  const lo = t.filter((u) => u.tier === 'lower');
  if (up.length !== 1 || lo.length !== 1) return null;
  return SLOT_ORDER[up[0].slot] <= SLOT_ORDER[lo[0].slot] ? 'std' : 'mirror';
}

export const variantSignature = (v: Variant) => signature(v.units, v.right);

export interface LayoutGroup {
  sig: string;
  representative: Variant; // prefer a standard (non-option) variant
  matches: { modelId: string; viaOption: boolean; notes: T[] }[];
}

let groupCache: LayoutGroup[] | null = null;

export function layoutGroups(): LayoutGroup[] {
  if (groupCache) return groupCache;
  const map = new Map<string, LayoutGroup>();
  for (const model of MODELS) {
    const seen = new Map<string, { viaOption: boolean; notes: T[] }>();
    for (const v of variantsOf(model)) {
      const sig = variantSignature(v);
      const prev = seen.get(sig);
      if (!prev || (prev.viaOption && !v.isOption)) seen.set(sig, { viaOption: v.isOption, notes: v.optionNotes });
      let g = map.get(sig);
      if (!g) {
        g = { sig, representative: v, matches: [] };
        map.set(sig, g);
      } else if (g.representative.isOption && !v.isOption) {
        g.representative = v;
      }
    }
    for (const [sig, info] of seen) map.get(sig)!.matches.push({ modelId: model.id, ...info });
  }
  groupCache = [...map.values()];
  return groupCache;
}

export function modelsMatching(sig: string) {
  return layoutGroups().find((g) => g.sig === sig)?.matches ?? [];
}

// ---------------------------------------------------------------------------
// Features: answer "which machines have X?" questions.
// 'std' = in the standard layout, 'op' = only with an option or alternate spec.
// ---------------------------------------------------------------------------
export type Level = 'std' | 'op' | 'none';

function level(model: Model, pred: (v: Variant) => boolean): Level {
  const vs = variantsOf(model);
  if (pred(vs[0])) return 'std';
  return vs.some(pred) ? 'op' : 'none';
}

const isTurret = (u: ConcreteUnit) => u.type === 'turret' || u.type === 'b-turret';

export interface Features {
  upper: string; // e.g. "Turret", "2 turrets", "B-axis turret", "Tool spindle"
  lower: string;
  turretCount: string; // "1", "2", "1 (op. 2)", "0"
  toolSpindle: boolean;
  b1: Level;
  b1Kind: 'tool spindle' | 'turret' | null;
  upperY: Level;
  lowerY: Level;
  yCount: number; // standard Y-axes on turrets / tool spindle
  rSpindle: Level;
  rSpindleKind: 'Opposed' | 'Sub' | '—';
  x3: Level;
  tailstock: Level;
  fixedTurret: boolean;
  mirror: Level; // upper turret on the right, lower turret on the left
}

export function features(model: Model): Features {
  const base = baseVariant(model);
  const ups = base.units.filter((u) => u.tier === 'upper');
  const lows = base.units.filter((u) => u.tier === 'lower');
  const describe = (us: ConcreteUnit[]) => {
    if (us.length === 0) return '—';
    if (us.some((u) => u.type === 'tool-spindle')) return t('Tool spindle', '工具主軸');
    if (us.some((u) => u.type === 'b-turret')) return t('B-axis turret', 'B軸タレット');
    if (us.some((u) => u.type === 'fixed-turret')) return t('Fixed turret', '固定タレット');
    if (us.length > 1) return t(`${us.length} turrets`, `タレット${us.length}台`);
    if (us[0].slot === 'center') return t('Turret', 'タレット');
    return us[0].slot === 'left' ? t('Turret, left', 'タレット（左）') : t('Turret, right', 'タレット（右）');
  };
  const turrets = base.units.filter(isTurret).length;
  const maxTurrets = Math.max(...variantsOf(model).map((v) => v.units.filter(isTurret).length));
  const toolSpindle = base.units.some((u) => u.type === 'tool-spindle');
  const hasB1Turret = base.units.some((u) => u.type === 'b-turret');
  const rKinds = variantsOf(model).map((v) => v.right.spindle);
  return {
    upper: describe(ups),
    lower: lows.length === 0 && model.configs.some((c) => c.units.some((u) => u.tier === 'lower'))
      ? t('Turret (op.)', 'タレット（op.）')
      : describe(lows),
    turretCount: maxTurrets > turrets ? `${turrets} (op. ${maxTurrets})` : String(turrets),
    toolSpindle,
    b1: toolSpindle || hasB1Turret ? 'std' : 'none',
    b1Kind: toolSpindle ? 'tool spindle' : hasB1Turret ? 'turret' : null,
    upperY: level(model, (v) => v.units.some((u) => u.tier === 'upper' && isTurret(u) && u.axes.includes('Y'))),
    lowerY: level(model, (v) => v.units.some((u) => u.tier === 'lower' && isTurret(u) && u.axes.includes('Y'))),
    yCount: base.units.filter((u) => u.axes.includes('Y')).length,
    rSpindle: level(model, (v) => v.right.spindle !== 'none'),
    rSpindleKind: rKinds.includes('opposed') ? 'Opposed' : rKinds.includes('sub') ? 'Sub' : '—',
    x3: level(model, (v) => v.right.x3),
    tailstock: model.configs.some((c) => c.right.tailstock === 'std' && !c.optional)
      ? 'std'
      : model.configs.some((c) => c.right.tailstock)
        ? 'op'
        : 'none',
    fixedTurret: base.units.some((u) => u.type === 'fixed-turret'),
    mirror: level(model, (v) => orientation(v.units) === 'mirror'),
  };
}

// ---------------------------------------------------------------------------
// Feature filters used on the lineup page and in "feature hunt".
// ---------------------------------------------------------------------------
export interface FeatureFilter {
  id: string;
  label: T;
  short: T;
  test: (m: Model) => Level;
  pred?: (v: Variant) => boolean; // variant-level test, used to name the spec that adds a feature
}

export const FILTERS: FeatureFilter[] = [
  { id: 'x3', label: L('X3 on the right spindle', 'R側主軸のX軸（X3）'), short: L('X3 on R-spindle', 'R側主軸X3'), test: (m) => features(m).x3, pred: (v) => v.right.x3 },
  { id: 'b1', label: L('B1 swivel axis', 'B1軸（旋回軸）'), short: L('B1 swivel', 'B1軸'), test: (m) => features(m).b1 },
  { id: 'b1-turret', label: L('Swiveling B-axis turret', 'B軸タレット'), short: L('B1 turret', 'B軸タレット'), test: (m) => (features(m).b1Kind === 'turret' ? 'std' : 'none') },
  { id: 'tool-spindle', label: L('ATC tool spindle', 'ATC工具主軸'), short: L('Tool spindle', '工具主軸'), test: (m) => (features(m).toolSpindle ? 'std' : 'none') },
  {
    id: 'upper-y',
    label: L('Y on an upper turret', '上タレットにY軸'),
    short: L('Upper Y', '上Y軸'),
    test: (m) => features(m).upperY,
    pred: (v) => v.units.some((u) => u.tier === 'upper' && isTurret(u) && u.axes.includes('Y')),
  },
  {
    id: 'lower-y',
    label: L('Y on a lower turret', '下タレットにY軸'),
    short: L('Lower Y', '下Y軸'),
    test: (m) => features(m).lowerY,
    pred: (v) => v.units.some((u) => u.tier === 'lower' && isTurret(u) && u.axes.includes('Y')),
  },
  { id: 'no-y', label: L('No Y-axis at all', 'Y軸が1つもない'), short: L('No Y', 'Y軸なし'), test: (m) => (variantsOf(m).every((v) => v.units.every((u) => !u.axes.includes('Y'))) ? 'std' : 'none') },
  { id: 'sub', label: L('Sub spindle', '又兵衛（R側主軸）'), short: L('Sub spindle', '又兵衛'), test: (m) => level(m, (v) => v.right.spindle === 'sub') },
  { id: 'no-turret', label: L('No turret', 'タレットなし'), short: L('No turret', 'タレットなし'), test: (m) => (variantsOf(m)[0].units.some(isTurret) ? 'none' : 'std') },
  { id: 'tailstock', label: L('Tailstock', 'テールストック'), short: L('Tailstock', 'テールストック'), test: (m) => features(m).tailstock },
  {
    id: 'mirror',
    label: L('Upper turret on the right, lower on the left', '上タレットが右、下タレットが左'),
    short: L('Upper turret right', '上タレット右側'),
    test: (m) => features(m).mirror,
    pred: (v) => orientation(v.units) === 'mirror',
  },
];

/** Name to show for a machine in a feature answer: the spec's own name (NT-Flex+) when only that spec has it. */
export function answerName(m: Model, filterId: string): { name: string; op: boolean } {
  const f = FILTER_BY_ID[filterId];
  const lvl = f.test(m);
  if (lvl !== 'op' || !f.pred) return { name: m.name, op: lvl === 'op' };
  const v = variantsOf(m).find(f.pred);
  const cfg = v && m.configs.find((c) => c.key === v.configKey);
  if (cfg?.alias && v && v.optionNotes.length <= 1) return { name: cfg.alias, op: false };
  return { name: m.name, op: true };
}

export const FILTER_BY_ID = Object.fromEntries(FILTERS.map((f) => [f.id, f])) as Record<string, FeatureFilter>;

// ---------------------------------------------------------------------------
// Name matching for typed answers
// ---------------------------------------------------------------------------
export function normalizeName(s: string): string {
  return s
    .toUpperCase()
    .replace(/³/g, '3')
    .replace(/²/g, '2')
    .replace(/Ⅱ/g, 'II')
    .replace(/\+/g, '')
    .replace(/^NEW\s*/, '')
    .replace(/[^A-Z0-9]/g, '');
}

let nameIndex: Map<string, string> | null = null;

export function resolveModel(input: string): Model | null {
  if (!nameIndex) {
    nameIndex = new Map();
    for (const m of MODELS) {
      const names = [m.name, m.plainName, ...(m.aliases ?? [])];
      // allow "II" ↔ "2" spellings
      for (const n of [...names]) if (n.includes('II')) names.push(n.replace('II', '2'), n.replace('II', '-2'));
      for (const n of names) nameIndex.set(normalizeName(n), m.id);
    }
  }
  const id = nameIndex.get(normalizeName(input));
  return id ? MODEL_BY_ID[id] : null;
}

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------
export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function sample<T>(arr: T[], n: number): T[] {
  return shuffle(arr).slice(0, n);
}

export function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function describeUnit(u: ConcreteUnit): string {
  if (isJa()) {
    const side = u.slot === 'left' ? '（左）' : u.slot === 'right' ? '（右）' : '';
    if (u.type === 'tool-spindle') return '工具主軸（上部）';
    if (u.type === 'b-turret') return 'B軸タレット（上部）';
    if (u.type === 'fixed-turret') return '固定下タレット（割出しのみ）';
    return `${u.tier === 'upper' ? '上' : '下'}タレット${side}`;
  }
  const where =
    u.tier === 'upper'
      ? u.slot === 'left'
        ? 'Upper left'
        : u.slot === 'right'
          ? 'Upper right'
          : 'Upper'
      : u.slot === 'left'
        ? 'Lower left'
        : u.slot === 'right'
          ? 'Lower right'
          : 'Lower';
  const what =
    u.type === 'tool-spindle'
      ? 'tool spindle'
      : u.type === 'b-turret'
        ? 'B-axis turret'
        : u.type === 'fixed-turret'
          ? 'fixed turret (index only)'
          : 'turret';
  return `${where} ${what}`;
}
