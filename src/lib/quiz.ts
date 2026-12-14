import { MODELS, MODEL_BY_ID } from '../data/models';
import type { ConcreteRight, ConcreteUnit, Model } from '../data/types';
import { CATCHERS, catcherKinds } from '../data/options';
import { L, t, tr, type T } from '../i18n';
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
  viaOption: T[] | null;
  lines: { ok: boolean; label: string; text: string }[];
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
    us.length === 0
      ? t('nothing', 'なし')
      : us[0].type === 'tool-spindle'
        ? t('a tool spindle', '工具主軸')
        : us[0].type === 'b-turret'
          ? t('a B-axis turret', 'B軸タレット')
          : us[0].type === 'fixed-turret'
            ? t('a fixed turret (index only)', '割出し専用の固定タレット')
            : us.length === 2
              ? t('2 turrets', 'タレット2台')
              : t('1 turret', 'タレット1台');
  const yCount = (us: ConcreteUnit[]) => us.filter((u) => u.type !== 'tool-spindle' && u.axes.includes('Y')).length;

  const tu = upperOf(base.units);
  const bu = upperOf(built.units);
  const sideMatters = tu.some((u) => u.type === 'tool-spindle') || tu.length > 1;
  const sideOf = (units: ConcreteUnit[]) => orientation(units) ?? 'n/a';
  const tl = lowerOf(base.units);
  const bl = lowerOf(built.units);
  const yText = (n: number) => (n ? t(`${n} with Y`, `${n}台`) : t('none', 'なし'));
  const sideJa = (slot: string) => (slot === 'left' ? '（L側）' : '（R側）');
  const lines: BuildCheck['lines'] = [
    { ok: kind(tu) === kind(bu), label: t('upper', '上部'), text: t(`Upper: ${target.name} has ${kind(tu)}`, `上部：${target.name}は${kind(tu)}`) },
    {
      ok: yCount(tu) === yCount(bu),
      label: t('Y on the upper turret(s)', '上タレットのY軸'),
      text: t(
        `Y on the upper turret(s): ${yText(yCount(tu))}${tu[0]?.type === 'tool-spindle' ? ' (the tool spindle always has Y)' : ''}`,
        `上タレットのY軸：${yText(yCount(tu))}${tu[0]?.type === 'tool-spindle' ? '（工具主軸には必ずY軸があります）' : ''}`,
      ),
    },
    {
      ok: kind(tl) === kind(bl) && (tl.length !== 1 || !sideMatters || tl[0].slot === bl[0]?.slot),
      label: t('lower', '下部'),
      text: t(
        `Lower: ${kind(tl)}${tl.length === 1 && sideMatters ? ` under the ${tl[0].slot} spindle` : ''}`,
        `下部：${kind(tl)}${tl.length === 1 && sideMatters ? sideJa(tl[0].slot) : ''}`,
      ),
    },
    ...(sideOf(base.units) !== 'n/a'
      ? [
          {
            ok: sideOf(base.units) === sideOf(built.units),
            label: t('sides', '左右'),
            text:
              sideOf(base.units) === 'mirror'
                ? t('Sides: upper turret on the right, lower on the left', '左右：上タレットが右、下タレットが左')
                : t('Sides: upper turret on the left, lower on the right', '左右：上タレットが左、下タレットが右'),
          },
        ]
      : []),
    { ok: yCount(tl) === yCount(bl), label: t('Y on the lower turret(s)', '下タレットのY軸'), text: t(`Y on the lower turret(s): ${yText(yCount(tl))}`, `下タレットのY軸：${yText(yCount(tl))}`) },
    {
      ok: base.right.spindle === built.right.spindle,
      label: t('right side', 'R側'),
      text:
        base.right.spindle === 'opposed'
          ? t('Right side: opposed spindle', 'R側：対向主軸')
          : base.right.spindle === 'sub'
            ? t('Right side: sub spindle', 'R側：又兵衛（R側主軸）')
            : t('Right side: no spindle', 'R側：主軸なし'),
    },
    { ok: base.right.x3 === built.right.x3, label: t('X3 on the right spindle', 'R側主軸のX3'), text: t(`X3 on the right spindle: ${base.right.x3 ? 'yes' : 'no'}`, `R側主軸のX3：${base.right.x3 ? 'あり' : 'なし'}`) },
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
  prompt: T;
  filter?: string;
  yes: (m: Model) => boolean;
  no: (m: Model) => boolean;
  explain: T;
}

const lvl = (f: string) => (m: Model) => FILTER_BY_ID[f].test(m);

const TEMPLATES: Template[] = [
  {
    prompt: L('Which machine can have X3, X travel on the right spindle?', 'R側主軸にX軸（X3）があるのはどの機種ですか？'),
    filter: 'x3',
    yes: (m) => lvl('x3')(m) !== 'none',
    no: (m) => lvl('x3')(m) === 'none',
    explain: L('X3 lets the right spindle line up with a tool while another tool keeps cutting. On NT-Flex it comes with the NT-Flex+ spec.', 'X3があると、L側で加工を続けたまま、R側主軸が自ら工具の位置に合わせて動けます。NT-FlexはNT-Flex+仕様で付きます。'),
  },
  {
    prompt: L('Which machine has an upper turret that swivels on B1?', '上タレットがB1軸で旋回するのはどの機種ですか？'),
    yes: (m) => features(m).b1Kind === 'turret',
    no: (m) => features(m).b1Kind !== 'turret',
    explain: L('Only the NTJ family (NTJ-100, Super NTJ) swivels the turret itself. ATC machines swivel a tool spindle instead.', 'タレット自体が旋回するのはNTJ（NTJ-100、Super NTJ）だけです。ATC型複合加工機で旋回するのは工具主軸です。'),
  },
  {
    prompt: L('Which machine has a B-axis tool spindle with an ATC?', 'ATC付きのB軸工具主軸を持つのはどの機種ですか？'),
    yes: (m) => features(m).toolSpindle,
    no: (m) => !features(m).toolSpindle,
    explain: L('Series letters ending in X (JX, MX, RX, NTRX) mean a B-axis tool spindle with an automatic tool changer.', 'シリーズ名がXで終わる機種（JX、MX、RX、NTRX）は、ATC付きのB軸工具主軸です。'),
  },
  {
    prompt: L('Which machine has Y on its lower turret as standard?', '下タレットにY軸が標準で付くのはどの機種ですか？'),
    yes: (m) => features(m).lowerY === 'std',
    no: (m) => features(m).lowerY === 'none',
    explain: L('WY means Y on both turrets; NTY³ has Y on all three. NT-Flex only gets lower Y with the Flex+ spec.', 'WYは上下タレットともY軸付き、NTY³は3台すべてにY軸があります。NT-Flexの下タレットのY軸はNT-Flex+仕様のみです。'),
  },
  {
    prompt: L('Which machine has no turret at all?', 'タレットを1台も持たないのはどの機種ですか？'),
    yes: (m) => lvl('no-turret')(m) !== 'none',
    no: (m) => lvl('no-turret')(m) === 'none',
    explain: L('These machines do everything with the B-axis tool spindle. Nothing sits underneath.', 'これらの機種はB軸工具主軸ですべての加工を行います。下部には何もありません。'),
  },
  {
    prompt: L('Which machine has no Y-axis anywhere?', 'Y軸を1つも持たないのはどの機種ですか？'),
    yes: (m) => lvl('no-y')(m) !== 'none',
    no: (m) => features(m).upperY === 'std' || features(m).toolSpindle,
    explain: L('TW = two turrets up top, no Y. Every other machine has Y somewhere, at least as an option.', 'TW＝上部に2タレット、Y軸なし。ほかの機種には、少なくともオプションでいずれかにY軸があります。'),
  },
  {
    prompt: L('Which machine has three turrets?', 'タレットが3台あるのはどの機種ですか？'),
    yes: (m) => m.family === 'three',
    no: (m) => m.family !== 'three',
    explain: L('NTY³: two upper turrets plus one lower, Y on all three.', 'NTY³：上タレット2台と下タレット1台で、3台すべてにY軸。'),
  },
  {
    prompt: L('Which two-turret machine has Y on the upper turret only, as standard?', '標準で上タレットだけにY軸がある2タレット機はどれですか？'),
    yes: (m) => m.family === 'two' && features(m).upperY === 'std' && features(m).lowerY === 'none',
    no: (m) => m.family === 'two' && (features(m).lowerY === 'std' || features(m).upperY !== 'std'),
    explain: L('WT = Y on the Top turret only. Super NTJ also has Y on top only.', 'WT＝Y軸は上（Top）タレットのみ。Super NTJもY軸は上タレットだけです。'),
  },
  {
    prompt: L('Which machine comes with a sub spindle as standard?', 'R側主軸が標準で付く1タレット機はどれですか？'),
    yes: (m) => m.id === 'sc-100x2',
    no: (m) => m.family === 'one' && m.id !== 'sc-100x2',
    explain: L('SC-100X² has the sub spindle (with X3) as standard. On the other single-turret machines it is an option or not offered.', 'SC-100X²はX軸付きのR側主軸が標準です。ほかの1タレット機では、又兵衛（R側主軸）はオプションか設定なしです。'),
  },
  {
    prompt: L('Which ATC machine has its lower turret under the LEFT spindle?', '下タレットが「L側」にあるATC型複合加工機はどれですか？'),
    yes: (m) => ['mx-100', 'jx-50'].includes(m.id),
    no: (m) => ['jx-200', 'rx-50', 'ntrx-300', 'ntrx-300l'].includes(m.id),
    explain: L('MX-100 and JX-50 have the lower turret on the left (TL). JX-200 and JX-250S have it on the right (TR).', 'MX-100とJX-50は下タレットがL側（TL）。JX-200とJX-250SはR側（TR）です。'),
  },
  {
    prompt: L('Which ATC machine can take a second lower turret?', '下タレットを2台にできるATC型複合加工機はどれですか？'),
    yes: (m) => m.id === 'jx-250',
    no: (m) => m.family === 'atc' && m.id !== 'jx-250',
    explain: L('JX-250W: the optional left lower turret (CH3) joins the right one.', 'JX-250W：R側の下タレットに、オプションのL側の下タレット（CH3）が加わります。'),
  },
  {
    prompt: L('On which machine is upper-turret Y an option, not standard?', '上タレットのY軸が標準ではなくオプションなのはどの機種ですか？'),
    yes: (m) => m.family !== 'atc' && features(m).upperY === 'op',
    no: (m) => features(m).upperY === 'std' || features(m).toolSpindle,
    explain: L('On these machines Y is an option or an alternate spec, so check the order before assuming milling with Y.', 'これらの機種ではY軸がオプションまたは別仕様です。Y軸を使うミーリングを前提にする前に、仕様を確認してください。'),
  },
  {
    prompt: L('Which machine has its upper turret on the right and its lower turret on the left?', '上タレットが右側、下タレットが左側にあるのはどの機種ですか？'),
    filter: 'mirror',
    yes: (m) => features(m).mirror !== 'none',
    no: (m) => m.family === 'two' && features(m).mirror === 'none',
    explain: L('The WY-100V and WY-150V flip the usual two-turret layout. WT machines and the WY-250L keep the upper turret on the left.', 'WY-100VとWY-150Vは、一般的な2タレット機と左右が逆です。WTとWY-250Lは上タレットが左側です。'),
  },
  {
    prompt: L('Which three-turret machine has its lower turret under the RIGHT spindle?', '下タレットが「R側」にある3タレット機はどれですか？'),
    yes: (m) => m.id === 'nty3-250',
    no: (m) => m.family === 'three' && m.id !== 'nty3-250',
    explain: L('NTY³-250 puts the lower turret on the right. On the NTY³-100V and 150V it sits under the left spindle.', 'NTY³-250は下タレットがR側です。NTY³-100Vと150VではL側にあります。'),
  },
  {
    prompt: L('Parts catcher T rides on a turret station. Which machine can take it?', 'パーツキャッチャTはタレットのステーションに取り付けます。取り付けられるのはどの機種ですか？'),
    yes: (m) => catcherKinds(m.id).includes('PCT') && !CATCHERS[m.id].predecessor,
    no: (m) => Boolean(CATCHERS[m.id]) && !CATCHERS[m.id].predecessor && !catcherKinds(m.id).includes('PCT'),
    explain: L('PCT needs a lower turret to carry the bucket: WT-100, WY-250L, NTJ-100, NTY³-250 and JX-250 in the Options Guide.', 'PCTにはバケットを取り付ける下タレットが必要です。オプション説明書の適応機種はWT-100、WY-250L、NTJ-100、NTY³-250、JX-250です。'),
  },
  {
    prompt: L('Which machine can unload parts with its own tool spindle?', '工具主軸でワークを排出できるのはどの機種ですか？'),
    yes: (m) => catcherKinds(m.id).includes('TSG'),
    no: (m) => Boolean(CATCHERS[m.id]) && !catcherKinds(m.id).includes('TSG'),
    explain: L('The tool spindle gripper is offered on the JX-250 (unloading) and the NTRX-300 / 300L (loading and unloading).', '工具主軸ハンドはJX-250（アンローディング）とNTRX-300／300L（ローディング・アンローディング）に設定があります。'),
  },
  {
    prompt: L('Which machine has two turrets side by side on top?', '上部に2台のタレットが左右に並ぶのはどの機種ですか？'),
    yes: (m) => m.id === 'tw-30' || m.family === 'three',
    no: (m) => m.family === 'two' && m.id !== 'tw-30',
    explain: L('TW-30 (no Y) and the NTY³ machines both have two upper turrets. Only the NTY³ adds a lower one.', 'TW-30（Y軸なし）とNTY³はどちらも上タレットが2台。下タレットもあるのはNTY³だけです。'),
  },
];

export function huntQuestions(n = ROUND): HuntQ[] {
  return shuffle(TEMPLATES)
    .slice(0, n)
    .map((q) => {
      const yes = MODELS.filter(q.yes);
      const no = MODELS.filter((m) => !q.yes(m) && q.no(m));
      const answer = pick(yes);
      const wrong = sample(no, 3).map((m) => m.id);
      const labels: Record<string, string> = {};
      for (const m of MODELS) labels[m.id] = q.filter ? answerName(m, q.filter).name : m.name;
      return {
        prompt: tr(q.prompt),
        labels,
        answerId: answer.id,
        options: shuffle([answer.id, ...wrong]),
        allCorrect: yes.map((m) => m.id),
        explain: tr(q.explain),
      };
    });
}
