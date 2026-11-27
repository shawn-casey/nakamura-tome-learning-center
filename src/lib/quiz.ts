import { MODELS, MODEL_BY_ID } from '../data/models';
import type { ConcreteRight, ConcreteUnit, Model } from '../data/types';
import { CATCHERS, catcherKinds } from '../data/options';
import { FILTER_BY_ID, answerName, baseVariant, features, layoutGroups, orientation, pick, sample, shuffle, signature, variantsOf, type LayoutGroup } from './layout';

export const ROUND = 10;

// ---------------------------------------------------------------------------
// Layout questions (pick / type)
// ---------------------------------------------------------------------------
export interface LayoutQ {
  group: LayoutGroup;
  options: string[]; // model ids shown (pick mode)
}

export function layoutQuestions(n = ROUND): LayoutQ[] {
  const groups = shuffle(layoutGroups());
  const chosen: LayoutGroup[] = [];
  while (chosen.length < n) chosen.push(...groups.slice(0, n - chosen.length));
  return chosen.map((g) => ({ group: g, options: pickOptions(g) }));
}

function pickOptions(g: LayoutGroup): string[] {
  const correct = g.matches.map((m) => m.modelId);
  const shownCorrect = correct.length > 6 ? sample(correct, 6) : correct;
  const fam = MODEL_BY_ID[correct[0]].family;
  const others = MODELS.filter((m) => !correct.includes(m.id));
  const near = shuffle(others.filter((m) => m.family === fam));
  const far = shuffle(others.filter((m) => m.family !== fam));
  const want = shownCorrect.length <= 3 ? 4 : 3;
  const distract = [...near.slice(0, Math.min(near.length, want - 1)), ...far].slice(0, want).map((m) => m.id);
  return shuffle([...shownCorrect, ...distract]);
}

export function scorePick(q: LayoutQ, selected: string[]): number {
  const correct = new Set(q.group.matches.map((m) => m.modelId));
  const shownCorrect = q.options.filter((id) => correct.has(id));
  const right = selected.filter((id) => correct.has(id)).length;
  const wrong = selected.filter((id) => !correct.has(id)).length;
  return Math.max(0, (right - wrong) / shownCorrect.length);
}

// ---------------------------------------------------------------------------
// Build questions
// ---------------------------------------------------------------------------
export function buildTargets(n = ROUND): Model[] {
  const pool = MODELS.filter((m) => m.id !== 'tw-30'); // CH2 with X only can't be built with the toggles
  // one per layout first, so a round isn't five SC machines
  const bySig = new Map<string, Model[]>();
  for (const m of pool) {
    const v = baseVariant(m);
    const s = signature(v.units, v.right);
    bySig.set(s, [...(bySig.get(s) ?? []), m]);
  }
  const firsts = shuffle([...bySig.values()].map((ms) => pick(ms)));
  const out = firsts.slice(0, n);
  while (out.length < n) out.push(pick(pool));
  return out;
}

export interface BuildState {
  upper: 'none' | 'turret' | 'turret2' | 'b-turret' | 'tool-spindle';
  upperY: [boolean, boolean];
  lower: 'none' | 'turret' | 'turret2' | 'fixed';
  lowerSide: 'left' | 'right';
  lowerY: [boolean, boolean];
  right: 'opposed' | 'sub' | 'none';
  x3: boolean;
  flip: boolean; // upper turret on the right, lower turret on the left (WY-100V, WY-150V)
}

export const EMPTY_BUILD: BuildState = {
  upper: 'turret',
  upperY: [false, false],
  lower: 'none',
  lowerSide: 'right',
  lowerY: [false, false],
  right: 'opposed',
  x3: false,
  flip: false,
};

export function buildLayout(b: BuildState): { units: ConcreteUnit[]; right: ConcreteRight } {
  const units: ConcreteUnit[] = [];
  const axes = (y: boolean) => (y ? (['X', 'Y', 'Z'] as const) : (['X', 'Z'] as const)).slice();
  let next = 1;
  const ch = () => `CH${next++}` as ConcreteUnit['ch'];
  const hasLower = b.lower !== 'none';

  if (b.upper === 'tool-spindle') units.push({ ch: ch(), type: 'tool-spindle', tier: 'upper', slot: 'center', axes: ['X', 'Y', 'Z'] });
  const flip = b.flip && b.upper === 'turret' && b.lower === 'turret';
  if (b.upper === 'b-turret') units.push({ ch: ch(), type: 'b-turret', tier: 'upper', slot: 'center', axes: [...axes(b.upperY[0])] });
  if (b.upper === 'turret')
    units.push({ ch: ch(), type: 'turret', tier: 'upper', slot: flip ? 'right' : hasLower ? 'left' : 'center', axes: [...axes(b.upperY[0])] });
  if (b.upper === 'turret2') {
    units.push({ ch: ch(), type: 'turret', tier: 'upper', slot: 'left', axes: [...axes(b.upperY[0])] });
    units.push({ ch: ch(), type: 'turret', tier: 'upper', slot: 'right', axes: [...axes(b.upperY[1])] });
  }

  const ts = b.upper === 'tool-spindle';
  if (b.lower === 'turret') {
    const slot = ts || b.upper === 'turret2' ? b.lowerSide : flip ? 'left' : 'right';
    units.push({ ch: ch(), type: 'turret', tier: 'lower', slot, axes: [...axes(b.lowerY[0])] });
  }
  if (b.lower === 'turret2') {
    units.push({ ch: ch(), type: 'turret', tier: 'lower', slot: 'right', axes: [...axes(b.lowerY[0])] });
    units.push({ ch: ch(), type: 'turret', tier: 'lower', slot: 'left', axes: [...axes(b.lowerY[1])] });
  }
  if (b.lower === 'fixed') units.push({ type: 'fixed-turret', tier: 'lower', slot: 'left', axes: [] });

  return { units, right: { spindle: b.right, x3: b.right !== 'none' && b.x3, tailstock: false } };
}

export interface BuildCheck {
  correct: boolean;
  viaOption: string[] | null;
  lines: { ok: boolean; text: string }[];
  score: number;
}

export function checkBuild(target: Model, b: BuildState): BuildCheck {
  const built = buildLayout(b);
  const sig = signature(built.units, built.right);
  const hit = variantsOf(target).find((v) => signature(v.units, v.right) === sig);
  const base = baseVariant(target);

  const upperOf = (units: ConcreteUnit[]) => units.filter((u) => u.tier === 'upper');
  const lowerOf = (units: ConcreteUnit[]) => units.filter((u) => u.tier === 'lower');
  const kind = (us: ConcreteUnit[]) =>
    us.length === 0 ? 'nothing' : us[0].type === 'tool-spindle' ? 'a tool spindle' : us[0].type === 'b-turret' ? 'a B-axis turret' : us[0].type === 'fixed-turret' ? 'a fixed turret (index only)' : us.length === 2 ? '2 turrets' : '1 turret';
  const yCount = (us: ConcreteUnit[]) => us.filter((u) => u.type !== 'tool-spindle' && u.axes.includes('Y')).length;

  const tu = upperOf(base.units);
  const bu = upperOf(built.units);
  const sideMatters = tu.some((u) => u.type === 'tool-spindle') || tu.length > 1;
  const sideOf = (units: ConcreteUnit[]) => orientation(units) ?? 'n/a';
  const tl = lowerOf(base.units);
  const bl = lowerOf(built.units);
  const lines = [
    { ok: kind(tu) === kind(bu), text: `Upper: ${target.name} has ${kind(tu)}` },
    { ok: yCount(tu) === yCount(bu), text: `Y on the upper turret(s): ${yCount(tu) ? `${yCount(tu)} with Y` : 'none'}${tu[0]?.type === 'tool-spindle' ? ' (the tool spindle always has Y)' : ''}` },
    {
      ok: kind(tl) === kind(bl) && (tl.length !== 1 || !sideMatters || tl[0].slot === bl[0]?.slot),
      text: `Lower: ${kind(tl)}${tl.length === 1 && sideMatters ? ` under the ${tl[0].slot} spindle` : ''}`,
    },
    ...(sideOf(base.units) !== 'n/a'
      ? [
          {
            ok: sideOf(base.units) === sideOf(built.units),
            text: `Sides: upper turret on the ${sideOf(base.units) === 'mirror' ? 'right, lower on the left' : 'left, lower on the right'}`,
          },
        ]
      : []),
    { ok: yCount(tl) === yCount(bl), text: `Y on the lower turret(s): ${yCount(tl) ? `${yCount(tl)} with Y` : 'none'}` },
    { ok: base.right.spindle === built.right.spindle, text: `Right side: ${base.right.spindle === 'opposed' ? 'opposed spindle' : base.right.spindle === 'sub' ? 'sub spindle' : 'no spindle'}` },
    { ok: base.right.x3 === built.right.x3, text: `X3 on the right spindle: ${base.right.x3 ? 'yes' : 'no'}` },
  ];
  if (hit) return { correct: true, viaOption: hit.isOption ? hit.optionNotes : null, lines: lines.map((l) => ({ ...l, ok: true })), score: 1 };
  const score = lines.filter((l) => l.ok).length / lines.length;
  return { correct: false, viaOption: null, lines, score: Math.round(score * 10) / 10 * 0.8 };
}

// ---------------------------------------------------------------------------
// Feature hunt
// ---------------------------------------------------------------------------
export interface HuntQ {
  prompt: string;
  labels: Record<string, string>; // display name per model id (e.g. NT-Flex+ when only that spec qualifies)
  answerId: string;
  options: string[];
  allCorrect: string[];
  explain: string;
}

interface Template {
  prompt: string;
  filter?: string;
  yes: (m: Model) => boolean;
  no: (m: Model) => boolean;
  explain: string;
}

const lvl = (f: string) => (m: Model) => FILTER_BY_ID[f].test(m);

const TEMPLATES: Template[] = [
  {
    prompt: 'Which machine can have X3, X travel on the right spindle?',
    filter: 'x3',
    yes: (m) => lvl('x3')(m) !== 'none',
    no: (m) => lvl('x3')(m) === 'none',
    explain: 'X3 lets the right spindle line up with a tool while another tool keeps cutting. On NT-Flex it comes with the NT-Flex+ spec.',
  },
  {
    prompt: 'Which machine has an upper turret that swivels on B1?',
    yes: (m) => features(m).b1Kind === 'turret',
    no: (m) => features(m).b1Kind !== 'turret',
    explain: 'Only the NTJ family (NTJ-100, Super NTJ) swivels the turret itself. ATC machines swivel a tool spindle instead.',
  },
  {
    prompt: 'Which machine has a B-axis tool spindle with an ATC?',
    yes: (m) => features(m).toolSpindle,
    no: (m) => !features(m).toolSpindle,
    explain: 'Series letters ending in X (JX, MX, RX, NTRX) mean a B-axis tool spindle with an automatic tool changer.',
  },
  {
    prompt: 'Which machine has Y on its lower turret as standard?',
    yes: (m) => features(m).lowerY === 'std',
    no: (m) => features(m).lowerY === 'none',
    explain: 'WY means Y on both turrets; NTY³ has Y on all three. NT-Flex only gets lower Y with the Flex+ spec.',
  },
  {
    prompt: 'Which machine has no turret at all?',
    yes: (m) => lvl('no-turret')(m) !== 'none',
    no: (m) => lvl('no-turret')(m) === 'none',
    explain: 'These machines do everything with the B-axis tool spindle. Nothing sits underneath.',
  },
  {
    prompt: 'Which machine has no Y-axis anywhere?',
    yes: (m) => lvl('no-y')(m) !== 'none',
    no: (m) => features(m).upperY === 'std' || features(m).toolSpindle,
    explain: 'TW = two turrets up top, no Y. Every other machine has Y somewhere, at least as an option.',
  },
  {
    prompt: 'Which machine has three turrets?',
    yes: (m) => m.family === 'three',
    no: (m) => m.family !== 'three',
    explain: 'NTY³: two upper turrets plus one lower, Y on all three.',
  },
  {
    prompt: 'Which two-turret machine has Y on the upper turret only, as standard?',
    yes: (m) => m.family === 'two' && features(m).upperY === 'std' && features(m).lowerY === 'none',
    no: (m) => m.family === 'two' && (features(m).lowerY === 'std' || features(m).upperY !== 'std'),
    explain: 'WT = Y on the Top turret only. Super NTJ also has Y on top only.',
  },
  {
    prompt: 'Which machine comes with a sub spindle as standard?',
    yes: (m) => m.id === 'sc-100x2',
    no: (m) => m.family === 'one' && m.id !== 'sc-100x2',
    explain: 'SC-100X² has the sub spindle (with X3) as standard. On the other single-turret machines it is an option or not offered.',
  },
  {
    prompt: 'Which ATC machine has its lower turret under the LEFT spindle?',
    yes: (m) => ['mx-100', 'jx-50'].includes(m.id),
    no: (m) => ['jx-200', 'rx-50', 'ntrx-300', 'ntrx-300l'].includes(m.id),
    explain: 'MX-100 and JX-50 have the lower turret on the left (TL). JX-200 and JX-250S have it on the right (TR).',
  },
  {
    prompt: 'Which ATC machine can take a second lower turret?',
    yes: (m) => m.id === 'jx-250',
    no: (m) => m.family === 'atc' && m.id !== 'jx-250',
    explain: 'JX-250W: the optional left lower turret (CH3) joins the right one.',
  },
  {
    prompt: 'On which machine is upper-turret Y an option, not standard?',
    yes: (m) => m.family !== 'atc' && features(m).upperY === 'op',
    no: (m) => features(m).upperY === 'std' || features(m).toolSpindle,
    explain: 'On these machines Y is an option or an alternate spec, so check the order before assuming milling with Y.',
  },
  {
    prompt: 'Which machine has its upper turret on the right and its lower turret on the left?',
    filter: 'mirror',
    yes: (m) => features(m).mirror !== 'none',
    no: (m) => m.family === 'two' && features(m).mirror === 'none',
    explain: 'The WY-100V and WY-150V flip the usual two-turret layout. WT machines and the WY-250L keep the upper turret on the left.',
  },
  {
    prompt: 'Which three-turret machine has its lower turret under the RIGHT spindle?',
    yes: (m) => m.id === 'nty3-250',
    no: (m) => m.family === 'three' && m.id !== 'nty3-250',
    explain: 'NTY³-250 puts the lower turret on the right. On the NTY³-100V and 150V it sits under the left spindle.',
  },
  {
    prompt: 'Parts catcher T rides on a turret station. Which machine can take it?',
    yes: (m) => catcherKinds(m.id).includes('PCT') && !CATCHERS[m.id].predecessor,
    no: (m) => Boolean(CATCHERS[m.id]) && !CATCHERS[m.id].predecessor && !catcherKinds(m.id).includes('PCT'),
    explain: 'PCT needs a lower turret to carry the bucket: WT-100, WY-250L, NTJ-100, NTY³-250 and JX-250 in the Options Guide.',
  },
  {
    prompt: 'Which machine can unload parts with its own tool spindle?',
    yes: (m) => catcherKinds(m.id).includes('TSG'),
    no: (m) => Boolean(CATCHERS[m.id]) && !catcherKinds(m.id).includes('TSG'),
    explain: 'The tool spindle gripper is offered on the JX-250 (unloading) and the NTRX-300 / 300L (loading and unloading).',
  },
  {
    prompt: 'Which machine has two turrets side by side on top?',
    yes: (m) => m.id === 'tw-30' || m.family === 'three',
    no: (m) => m.family === 'two' && m.id !== 'tw-30',
    explain: 'TW-30 (no Y) and the NTY³ machines both have two upper turrets. Only the NTY³ adds a lower one.',
  },
];

export function huntQuestions(n = ROUND): HuntQ[] {
  return shuffle(TEMPLATES)
    .slice(0, n)
    .map((t) => {
      const yes = MODELS.filter(t.yes);
      const no = MODELS.filter((m) => !t.yes(m) && t.no(m));
      const answer = pick(yes);
      const wrong = sample(no, 3).map((m) => m.id);
      const labels: Record<string, string> = {};
      for (const m of MODELS) labels[m.id] = t.filter ? answerName(m, t.filter).name : m.name;
      return {
        prompt: t.prompt,
        labels,
        answerId: answer.id,
        options: shuffle([answer.id, ...wrong]),
        allCorrect: yes.map((m) => m.id),
        explain: t.explain,
      };
    });
}
