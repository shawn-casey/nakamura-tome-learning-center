// One-sentence explanations for practice feedback: what a layout is, and why
// a machine does or doesn't match it. Every phrase is built in both languages
// (Japanese has its own word order, so sentences are composed separately);
// comparisons use the English form so the logic is language-independent.
import type { ConcreteRight, ConcreteUnit, Model } from '../data/types';
import { L, tr, type T } from '../i18n';
import { orientation, variantsOf } from './layout';

interface Layout {
  units: ConcreteUnit[];
  right: ConcreteRight;
}

const isTurret = (u: ConcreteUnit) => u.type === 'turret' || u.type === 'b-turret';
const ups = (l: Layout) => l.units.filter((u) => u.tier === 'upper');
const lows = (l: Layout) => l.units.filter((u) => u.tier === 'lower');
const hasTS = (l: Layout) => l.units.some((u) => u.type === 'tool-spindle');

function upperPhrase(l: Layout): T {
  const u = ups(l);
  if (u.some((x) => x.type === 'tool-spindle')) return L('a B-axis tool spindle', 'B軸工具主軸');
  if (u.some((x) => x.type === 'b-turret')) return L('a swiveling B1 turret', 'B軸タレット');
  if (u.length === 2) return L('two upper turrets', '上タレット2台');
  if (u.length === 1) return L('one upper turret', '上タレット1台');
  return L('nothing on top', '上部なし');
}

function lowerPhrase(l: Layout): T {
  const u = lows(l);
  if (u.length === 0) return L('no lower turret', '下タレットなし');
  if (u.some((x) => x.type === 'fixed-turret')) return L('a fixed lower turret that only indexes', '割出し専用の固定タレット');
  if (u.length === 2) return L('two lower turrets', '下タレット2台');
  const sideMatters = hasTS(l) || ups(l).length > 1;
  if (!sideMatters) return L('one lower turret', '下タレット1台');
  return L(`a lower turret under the ${u[0].slot} spindle`, `${u[0].slot === 'left' ? 'L' : 'R'}側の下タレット`);
}

/** Japanese "there is …" form with the right particle and counter: 下タレットが1台 / R側の下タレットが. */
function lowerExistsJa(l: Layout): string {
  const u = lows(l);
  if (u.some((x) => x.type === 'fixed-turret')) return '割出し専用の固定タレットが';
  const sideMatters = hasTS(l) || ups(l).length > 1;
  if (u.length === 1 && sideMatters) return `${u[0].slot === 'left' ? 'L' : 'R'}側の下タレットが`;
  return `下タレットが${u.length}台`;
}

function rightPhrase(l: Layout): T {
  const r = l.right;
  // Japanese follows Nakamura's own wording: 対向2スピンドル for twin-spindle machines,
  // 又兵衛（R側主軸） for the SC / AS sub spindle.
  if (r.spindle === 'opposed')
    return r.x3
      ? L('an opposed right spindle that also moves in X (X3)', '対向2スピンドル（R側主軸にX軸）')
      : L('an opposed right spindle', '対向2スピンドル');
  if (r.spindle === 'sub')
    return r.x3 ? L('a sub spindle that also moves in X (X3)', 'X軸付きのR側主軸') : L('a sub spindle', '又兵衛（R側主軸）');
  return L('no right spindle', 'R側主軸なし');
}

const yCount = (us: ConcreteUnit[]) => us.filter((u) => isTurret(u) && u.axes.includes('Y')).length;

/** English: " with Y" / ", all with Y". Japanese: the bare note, put in brackets by the caller. */
function yPhrase(us: ConcreteUnit[]): T {
  const turrets = us.filter(isTurret);
  if (turrets.length === 0) return L('', '');
  const n = yCount(us);
  if (n === 0) return L(' without Y', 'Y軸なし');
  if (n === turrets.length) return turrets.length > 1 ? L(', all with Y', 'すべてY軸付き') : L(' with Y', 'Y軸付き');
  return L(`, ${n} with Y`, `${n}台がY軸付き`);
}

const sideOf = (l: Layout) => {
  const o = orientation(l.units);
  return o === 'mirror' ? { up: L(' on the right', '右側'), low: L(' on the left', '左側') } : { up: L('', ''), low: L('', '') };
};

const bracket = (parts: string[]) => {
  const p = parts.filter(Boolean);
  return p.length ? `（${p.join('・')}）` : '';
};

/** "One upper turret with Y, one lower turret without Y, and an opposed right spindle." */
export function layoutSentence(l: Layout): string {
  const side = sideOf(l);
  const upY = hasTS(l) ? L('', '') : yPhrase(ups(l));
  const lowY = yPhrase(lows(l));
  // A one-turret machine (nothing underneath) just has "a turret" in Japanese; diffs keep 上タレット so the two sides compare.
  const singleTurret = ups(l).length === 1 && lows(l).length === 0 && !hasTS(l);
  const topJa = singleTurret ? 'タレット1台' : upperPhrase(l).ja;
  const top = L(upperPhrase(l).en + side.up.en + upY.en, topJa + bracket([side.up.ja, upY.ja]));
  const bottom = L(lowerPhrase(l).en + side.low.en + lowY.en, lowerPhrase(l).ja + bracket([side.low.ja, lowY.ja]));
  const en = `${top.en}, ${bottom.en}, and ${rightPhrase(l).en}.`;
  const ja = singleTurret ? `${top.ja}、${rightPhrase(l).ja}。` : `${top.ja}、${bottom.ja}、${rightPhrase(l).ja}。`;
  return tr(L(en.charAt(0).toUpperCase() + en.slice(1), ja));
}

interface Diff {
  full: T; // one sentence for the feedback box
  short: T; // a few words for the answer row
}

function diffs(m: Model, v: Layout, shown: Layout): Diff[] {
  const n = m.name;
  const out: Diff[] = [];
  const [uv, us] = [upperPhrase(v), upperPhrase(shown)];
  if (uv.en !== us.en)
    out.push({
      full: L(`${n} has ${uv.en} on top, not ${us.en}.`, `${n}の上部は${uv.ja}です（${us.ja}ではありません）。`),
      short: L(`${uv.en} on top`, `上部は${uv.ja}`),
    });
  const [lv, ls] = [lowerPhrase(v), lowerPhrase(shown)];
  if (lv.en !== ls.en)
    out.push({
      full:
        lows(shown).length === 0
          ? L(`${n} has ${lv.en}; this layout has nothing underneath.`, `${n}には${lowerExistsJa(v)}あります（この構成は下部なし）。`)
          : lows(v).length === 0
            ? L(`${n} has ${lv.en}, not ${ls.en}.`, `${n}には下タレットがありません（この構成は${ls.ja}）。`)
            : L(`${n} has ${lv.en}, not ${ls.en}.`, `${n}の下部は${lv.ja}です（${ls.ja}ではありません）。`),
      short: lv,
    });
  const [vo, so] = [orientation(v.units), orientation(shown.units)];
  if (vo && so && vo !== so)
    out.push(
      so === 'mirror'
        ? {
            full: L(`${n} has the upper turret on the left and the lower turret on the right.`, `${n}は上タレットが左、下タレットが右です。`),
            short: L('upper turret left', '上タレットは左'),
          }
        : {
            full: L(`${n} has the upper turret on the right and the lower turret on the left.`, `${n}は上タレットが右、下タレットが左です。`),
            short: L('upper turret right', '上タレットは右'),
          },
    );
  const [vu, su] = [yCount(ups(v)), yCount(ups(shown))];
  if (vu !== su)
    out.push(
      vu > su
        ? { full: L(`${n} has Y on the upper turret${vu > 1 ? 's' : ''}.`, `${n}は上タレットにY軸があります。`), short: L('has upper Y', '上タレットにY軸あり') }
        : {
            full: L(`${n} can't have Y on the upper turret in this layout.`, `${n}は、この構成では上タレットにY軸を付けられません。`),
            short: L('no upper Y', '上タレットにY軸なし'),
          },
    );
  const [vl, sl] = [yCount(lows(v)), yCount(lows(shown))];
  if (vl !== sl)
    out.push(
      vl > sl
        ? { full: L(`${n} has Y on the lower turret too.`, `${n}は下タレットにもY軸があります。`), short: L('Y on lower turret too', '下タレットにもY軸') }
        : { full: L(`${n} has no Y on the lower turret.`, `${n}の下タレットにはY軸がありません。`), short: L('no lower Y', '下タレットにY軸なし') },
    );
  const [rv, rs] = [rightPhrase(v), rightPhrase(shown)];
  const sideJa = (sp: string) => (sp === 'sub' ? '又兵衛（R側主軸）' : sp === 'opposed' ? '対向主軸' : 'R側主軸なし');
  if (v.right.spindle !== shown.right.spindle) {
    const tailstock = m.configs.some((c) => c.right.tailstock);
    if (shown.right.spindle === 'sub' && v.right.spindle === 'none')
      out.push({
        full: L(
          `${n} can't take a sub spindle in any spec${tailstock ? ', only a tailstock' : ''}.`,
          `${n}はどの仕様でも又兵衛（R側主軸）を選べません${tailstock ? '（選べるのはテールストックのみ）' : ''}。`,
        ),
        short: L('no sub spindle option', '又兵衛の設定なし'),
      });
    else if (shown.right.spindle === 'opposed' && v.right.spindle === 'none')
      out.push({ full: L(`${n} has no right spindle.`, `${n}にはR側主軸がありません。`), short: L('no right spindle', 'R側主軸なし') });
    else if (shown.right.spindle === 'none')
      out.push({
        full: L(
          `${n} always has ${rv.en}.`,
          v.right.spindle === 'sub' ? `${n}には必ずR側主軸が付きます。` : `${n}は対向2スピンドル機で、必ずR側主軸があります。`,
        ),
        short: v.right.spindle === 'sub' ? L('has a sub spindle', 'R側主軸あり') : L('has a right spindle', 'R側主軸あり'),
      });
    else
      out.push({
        full: L(`${n} has ${rv.en}, not ${rs.en}.`, `${n}のR側は${sideJa(v.right.spindle)}です（${sideJa(shown.right.spindle)}ではありません）。`),
        short: L(rv.en, sideJa(v.right.spindle)),
      });
  } else if (v.right.x3 !== shown.right.x3) {
    out.push(
      v.right.x3
        ? { full: L(`${n}'s right spindle also moves in X (X3).`, `${n}のR側主軸にはX軸（X3）があります。`), short: L('has X3', 'X3あり') }
        : { full: L(`${n}'s right spindle doesn't move in X (no X3).`, `${n}のR側主軸にはX軸（X3）がありません。`), short: L('no X3', 'X3なし') },
    );
  }
  return out;
}

/** Compare against the machine's closest spec (options included), so the reason is the real one. */
function closestDiff(m: Model, shown: Layout): Diff {
  let best: Diff[] | null = null;
  for (const v of variantsOf(m)) {
    const d = diffs(m, v, shown);
    if (!best || d.length < best.length) best = d;
  }
  return best && best.length
    ? best[0]
    : {
        full: L(`${m.name} has a different layout in every spec.`, `${m.name}はどの仕様でも構成が異なります。`),
        short: L('different layout', '構成が異なる'),
      };
}

/** Why a machine doesn't have the shown layout, as one sentence. */
export function whyNot(m: Model, shown: Layout): string {
  return tr(closestDiff(m, shown).full);
}

/** The same reason in a few words, for the answer row. */
export function whyNotShort(m: Model, shown: Layout): string {
  return tr(closestDiff(m, shown).short);
}

/** Why a machine does match (for answers the learner missed). */
export function whyMatch(m: Model, viaOption: boolean, notes: T[]): string {
  return viaOption
    ? tr(L(`${m.name} matches with ${notes.map((x) => x.en).join(', ')}.`, `${m.name}も${notes.map((x) => x.ja).join('・')}を選べばこの構成になります。`))
    : tr(L(`${m.name} has exactly this layout.`, `${m.name}は標準でこの構成です。`));
}
