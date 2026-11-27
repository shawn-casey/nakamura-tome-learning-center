// One-sentence explanations for practice feedback: what a layout is, and why
// a machine does or doesn't match it.
import type { ConcreteRight, ConcreteUnit, Model } from '../data/types';
import { orientation, variantsOf } from './layout';

interface Layout {
  units: ConcreteUnit[];
  right: ConcreteRight;
}

const isTurret = (u: ConcreteUnit) => u.type === 'turret' || u.type === 'b-turret';
const ups = (l: Layout) => l.units.filter((u) => u.tier === 'upper');
const lows = (l: Layout) => l.units.filter((u) => u.tier === 'lower');
const hasTS = (l: Layout) => l.units.some((u) => u.type === 'tool-spindle');

function upperPhrase(l: Layout): string {
  const u = ups(l);
  if (u.some((x) => x.type === 'tool-spindle')) return 'a B-axis tool spindle';
  if (u.some((x) => x.type === 'b-turret')) return 'a swiveling B1 turret';
  if (u.length === 2) return 'two upper turrets';
  if (u.length === 1) return 'one upper turret';
  return 'nothing on top';
}

function lowerPhrase(l: Layout): string {
  const u = lows(l);
  if (u.length === 0) return 'no lower turret';
  if (u.some((x) => x.type === 'fixed-turret')) return 'a fixed lower turret that only indexes';
  if (u.length === 2) return 'two lower turrets';
  const sideMatters = hasTS(l) || ups(l).length > 1;
  return sideMatters ? `a lower turret under the ${u[0].slot} spindle` : 'one lower turret';
}

function rightPhrase(l: Layout): string {
  const r = l.right;
  const base = r.spindle === 'opposed' ? 'an opposed right spindle' : r.spindle === 'sub' ? 'a sub spindle' : 'no right spindle';
  return r.x3 && r.spindle !== 'none' ? `${base} that also moves in X (X3)` : base;
}

const yCount = (us: ConcreteUnit[]) => us.filter((u) => isTurret(u) && u.axes.includes('Y')).length;

function yPhrase(us: ConcreteUnit[]): string {
  const turrets = us.filter(isTurret);
  if (turrets.length === 0) return '';
  const n = yCount(us);
  if (n === 0) return ' without Y';
  if (n === turrets.length) return turrets.length > 1 ? ', all with Y' : ' with Y';
  return `, ${n} with Y`;
}

const sideOf = (l: Layout) => {
  const o = orientation(l.units);
  return o === 'mirror' ? { up: ' on the right', low: ' on the left' } : { up: '', low: '' };
};

/** "One upper turret with Y, one lower turret without Y, and an opposed right spindle." */
export function layoutSentence(l: Layout): string {
  const side = sideOf(l);
  const top = upperPhrase(l) + side.up + (hasTS(l) ? '' : yPhrase(ups(l)));
  const bottom = lowerPhrase(l) + side.low + yPhrase(lows(l));
  const s = `${top}, ${bottom}, and ${rightPhrase(l)}.`;
  return s.charAt(0).toUpperCase() + s.slice(1);
}

interface Diff {
  full: string; // one sentence for the feedback box
  short: string; // a few words for the answer row
}

function diffs(m: Model, v: Layout, shown: Layout): Diff[] {
  const n = m.name;
  const out: Diff[] = [];
  if (upperPhrase(v) !== upperPhrase(shown))
    out.push({ full: `${n} has ${upperPhrase(v)} on top, not ${upperPhrase(shown)}.`, short: `${upperPhrase(v)} on top` });
  if (lowerPhrase(v) !== lowerPhrase(shown))
    out.push({
      full:
        lows(shown).length === 0
          ? `${n} has ${lowerPhrase(v)}; this layout has nothing underneath.`
          : `${n} has ${lowerPhrase(v)}, not ${lowerPhrase(shown)}.`,
      short: lowerPhrase(v),
    });
  const [vo, so] = [orientation(v.units), orientation(shown.units)];
  if (vo && so && vo !== so)
    out.push(
      so === 'mirror'
        ? { full: `${n} has the upper turret on the left and the lower turret on the right.`, short: 'upper turret left' }
        : { full: `${n} has the upper turret on the right and the lower turret on the left.`, short: 'upper turret right' },
    );
  const [vu, su] = [yCount(ups(v)), yCount(ups(shown))];
  if (vu !== su)
    out.push(
      vu > su
        ? { full: `${n} has Y on the upper turret${vu > 1 ? 's' : ''}.`, short: 'has upper Y' }
        : { full: `${n} can't have Y on the upper turret in this layout.`, short: 'no upper Y' },
    );
  const [vl, sl] = [yCount(lows(v)), yCount(lows(shown))];
  if (vl !== sl)
    out.push(
      vl > sl
        ? { full: `${n} has Y on the lower turret too.`, short: 'Y on lower turret too' }
        : { full: `${n} has no Y on the lower turret.`, short: 'no lower Y' },
    );
  if (v.right.spindle !== shown.right.spindle) {
    const tailstock = m.configs.some((c) => c.right.tailstock);
    if (shown.right.spindle === 'sub' && v.right.spindle === 'none')
      out.push({
        full: `${n} can't take a sub spindle in any spec${tailstock ? ', only a tailstock' : ''}.`,
        short: 'no sub spindle option',
      });
    else if (shown.right.spindle === 'opposed' && v.right.spindle === 'none')
      out.push({ full: `${n} has no right spindle.`, short: 'no right spindle' });
    else if (shown.right.spindle === 'none')
      out.push({ full: `${n} always has ${rightPhrase(v)}.`, short: v.right.spindle === 'sub' ? 'has a sub spindle' : 'has a right spindle' });
    else out.push({ full: `${n} has ${rightPhrase(v)}, not ${rightPhrase(shown)}.`, short: rightPhrase(v) });
  } else if (v.right.x3 !== shown.right.x3) {
    out.push(
      v.right.x3
        ? { full: `${n}'s right spindle also moves in X (X3).`, short: 'has X3' }
        : { full: `${n}'s right spindle doesn't move in X (no X3).`, short: 'no X3' },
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
  return best && best.length ? best[0] : { full: `${m.name} has a different layout in every spec.`, short: 'different layout' };
}

/** Why a machine doesn't have the shown layout, as one sentence. */
export function whyNot(m: Model, shown: Layout): string {
  return closestDiff(m, shown).full;
}

/** The same reason in a few words, for the answer row. */
export function whyNotShort(m: Model, shown: Layout): string {
  return closestDiff(m, shown).short;
}

/** Why a machine does match (for answers the learner missed). */
export function whyMatch(m: Model, viaOption: boolean, notes: string[]): string {
  return viaOption ? `${m.name} matches with ${notes.join(', ')}.` : `${m.name} has exactly this layout.`;
}
