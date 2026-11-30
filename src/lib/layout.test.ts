import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { setLang, type T } from '../i18n';

// The app opens in Japanese; these assertions are written in English.
setLang('en');
import { MODELS } from '../data/models';
import { CALL_BY_ID } from '../data/notes';
import { CATCHERS, catcherKinds } from '../data/options';
import { FILTER_BY_ID, baseVariant, features, layoutGroups, resolveModel, signature, variantsOf } from './layout';

const ids = (f: string) =>
  MODELS.filter((m) => FILTER_BY_ID[f].test(m) !== 'none')
    .map((m) => m.id)
    .sort();

describe('lineup data', () => {
  it('has the 31 machines on the current site', () => {
    expect(MODELS).toHaveLength(31);
    expect(new Set(MODELS.map((m) => m.id)).size).toBe(31);
  });

  it('every judgment-call id exists', () => {
    for (const m of MODELS) for (const c of m.calls ?? []) expect(CALL_BY_ID[c], `${m.id}:${c}`).toBeTruthy();
  });

  it('family counts', () => {
    const count = (f: string) => MODELS.filter((m) => m.family === f).length;
    expect([count('one'), count('two'), count('three'), count('atc')]).toEqual([9, 12, 3, 7]);
  });
});

describe('layout facts', () => {
  it('X3 on the right spindle: JX-50, SC-100X², NT-Flex(+)', () => {
    expect(ids('x3')).toEqual(['jx-50', 'nt-flex', 'sc-100x2']);
  });

  it('B1 turrets are the NTJs', () => {
    expect(ids('b1-turret')).toEqual(['ntj-100', 'super-ntj']);
  });

  it('turret-less machines', () => {
    expect(ids('no-turret')).toEqual(['ntrx-300', 'ntrx-300l', 'rx-50']);
  });

  it('TW-30 is the only machine with no Y at all', () => {
    expect(ids('no-y')).toEqual(['tw-30']);
  });

  it('WT has Y on top only, WY on both', () => {
    expect(features(MODELS.find((m) => m.id === 'wt-100')!).lowerY).toBe('none');
    expect(features(MODELS.find((m) => m.id === 'wy-100v')!).lowerY).toBe('std');
    expect(features(MODELS.find((m) => m.id === 'wt-300')!).upperY).toBe('op');
  });
});

describe('turret sides', () => {
  it('only WY-100V and WY-150V have the upper turret on the right', () => {
    expect(ids('mirror')).toEqual(['wy-100v', 'wy-150v']);
  });
  it('WY-100V and WY-150V share a layout; WY-250L keeps the WT sides', () => {
    const v = baseVariant(MODELS.find((m) => m.id === 'wy-150v')!);
    const g = layoutGroups().find((x) => x.sig === signature(v.units, v.right))!;
    expect(g.matches.map((m) => m.modelId).sort()).toEqual(['wy-100v', 'wy-150v']);
  });
  it('explains a side mix-up in one sentence', () => {
    const shown = baseVariant(MODELS.find((m) => m.id === 'wy-100v')!);
    expect(whyNot(MODELS.find((m) => m.id === 'wy-250l')!, shown)).toBe(
      'WY-250L has the upper turret on the left and the lower turret on the right.',
    );
  });
  it('NTY3-250 has its lower turret on the right, the V models on the left', () => {
    const s = (id: string) => {
      const v = baseVariant(MODELS.find((m) => m.id === id)!);
      return signature(v.units, v.right);
    };
    expect(s('nty3-100v')).toEqual(s('nty3-150v'));
    expect(s('nty3-250')).not.toEqual(s('nty3-100v'));
  });
  it('the B-axis turret sits at the top middle', () => {
    expect(MODELS.find((m) => m.id === 'ntj-100')!.configs[0].units[0]).toMatchObject({ type: 'b-turret', slot: 'center', tier: 'upper' });
  });
});

describe('parts catchers', () => {
  it('PCT only where the Options Guide lists it', () => {
    const pct = MODELS.filter((m) => catcherKinds(m.id).includes('PCT') && !CATCHERS[m.id].predecessor).map((m) => m.id);
    expect(pct).toEqual(['wt-100', 'wy-250l', 'ntj-100', 'nty3-250', 'jx-250']);
  });
  it('every catcher entry points at a real machine', () => {
    for (const id of Object.keys(CATCHERS)) expect(MODELS.some((m) => m.id === id)).toBe(true);
  });
});

describe('layout groups', () => {
  it('the user example: upper XYZ + lower XZ matches the WT family', () => {
    const sig = signature(
      [
        { ch: 'CH1', type: 'turret', tier: 'upper', slot: 'left', axes: ['X', 'Y', 'Z'] },
        { ch: 'CH2', type: 'turret', tier: 'lower', slot: 'right', axes: ['X', 'Z'] },
      ],
      { spindle: 'opposed', x3: false, tailstock: false },
    );
    const g = layoutGroups().find((x) => x.sig === sig)!;
    const got = g.matches.map((m) => m.modelId).sort();
    expect(got).toEqual(['nt-flex', 'wt-100', 'wt-100v', 'wt-150v', 'wt-250-2', 'wt-300'].sort());
    expect(g.matches.find((m) => m.modelId === 'wt-300')!.viaOption).toBe(true);
    expect(g.matches.find((m) => m.modelId === 'wt-100')!.viaOption).toBe(false);
  });

  it('NTY3 groups split by lower-turret side', () => {
    const v = variantsOf(MODELS.find((m) => m.id === 'nty3-100v')!)[0];
    const g = layoutGroups().find((x) => x.sig === signature(v.units, v.right))!;
    expect(g.matches.map((m) => m.modelId).sort()).toEqual(['nty3-100v', 'nty3-150v']);
  });

  it('MX-100 and JX-200 differ by lower-turret side and Y', () => {
    const s = (id: string) => {
      const v = variantsOf(MODELS.find((m) => m.id === id)!)[0];
      return signature(v.units, v.right);
    };
    expect(s('mx-100')).not.toEqual(s('jx-200'));
    expect(s('jx-200')).toEqual(s('jx-250'));
  });
});

describe('typed names', () => {
  it.each([
    ['nty3-100v', 'nty3-100v'],
    ['NTY³ 150V', 'nty3-150v'],
    ['sc 200 ii', 'sc-200-2'],
    ['SC-200-2L', 'sc-200-2l'],
    ['sc100x2', 'sc-100x2'],
    ['NT-Flex+', 'nt-flex'],
    ['jx250w', 'jx-250'],
    ['super ntj', 'super-ntj'],
    ['NTRX50', 'rx-50'],
    ['new tw-30', 'tw-30'],
  ])('%s → %s', (input, id) => {
    expect(resolveModel(input)?.id).toBe(id);
  });

  it('rejects names that are not machines', () => {
    expect(resolveModel('SC-400L')).toBeNull();
    expect(resolveModel('WT-150II')).toBeNull();
  });
});

import { layoutSentence, whyNot, whyNotShort } from './explain';

describe('one-sentence fixes', () => {
  const m = (id: string) => MODELS.find((x) => x.id === id)!;
  it('describes the WT layout', () => {
    expect(layoutSentence(baseVariant(m('wt-100')))).toBe(
      'One upper turret with Y, one lower turret without Y, and an opposed right spindle.',
    );
  });
  it('explains why WY-250L is not the WT layout', () => {
    expect(whyNot(m('wy-250l'), baseVariant(m('wt-100')))).toBe('WY-250L has Y on the lower turret too.');
  });
  it('explains tool spindle vs turret', () => {
    expect(whyNot(m('jx-200'), baseVariant(m('wt-100')))).toBe(
      'JX-200 has a B-axis tool spindle on top, not one upper turret.',
    );
  });
  it('gives the real reason SC-200II misses the sub-spindle layout (Y is only an option there)', () => {
    const shown = variantsOf(m('sc-300-2')).find((v) => v.right.spindle === 'sub')!;
    expect(whyNot(m('sc-200-2'), shown)).toBe("SC-200II can't take a sub spindle in any spec, only a tailstock.");
    expect(whyNotShort(m('sc-200-2'), shown)).toBe('no sub spindle option');
  });
  it('describes the SC-100X² fixed turret', () => {
    expect(layoutSentence(baseVariant(m('sc-100x2')))).toBe(
      'One upper turret with Y, a fixed lower turret that only indexes, and a sub spindle that also moves in X (X3).',
    );
  });
});

import { EMPTY_BUILD, checkBuild } from './quiz';

describe('build mode', () => {
  const m = (id: string) => MODELS.find((x) => x.id === id)!;
  const nty = { ...EMPTY_BUILD, upper: 'turret2' as const, upperY: [true, true] as [boolean, boolean], lower: 'turret' as const, lowerY: [true, false] as [boolean, boolean] };
  it('NTY3-250 needs the lower turret on the right', () => {
    expect(checkBuild(m('nty3-250'), { ...nty, lowerSide: 'right' }).correct).toBe(true);
    expect(checkBuild(m('nty3-250'), { ...nty, lowerSide: 'left' }).correct).toBe(false);
    expect(checkBuild(m('nty3-100v'), { ...nty, lowerSide: 'left' }).correct).toBe(true);
  });
  it('WY-150V needs the sides swapped', () => {
    const wy = { ...EMPTY_BUILD, upperY: [true, false] as [boolean, boolean], lower: 'turret' as const, lowerY: [true, false] as [boolean, boolean] };
    expect(checkBuild(m('wy-150v'), { ...wy, flip: true }).correct).toBe(true);
    const miss = checkBuild(m('wy-150v'), wy);
    expect(miss.correct).toBe(false);
    expect(miss.lines.find((l) => !l.ok)?.text).toBe('Sides: upper turret on the right, lower on the left');
    expect(checkBuild(m('wy-250l'), wy).correct).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// Japanese
// ---------------------------------------------------------------------------
import { CALLS } from '../data/notes';
import { FAMILIES, NAME_TOKENS, SERIES } from '../data/series';
import { CATCHER_INFO, INCOMPATIBLE, TAILSTOCK_TYPES } from '../data/options';
import { FILTERS } from './layout';

const JA_CHARS = /[\u3040-\u30ff\u3400-\u9fff]/;
const isT = (x: unknown): x is T => typeof x === 'object' && x !== null && 'en' in x && 'ja' in x;
function collect(x: unknown, out: T[] = [], seen = new Set<unknown>()): T[] {
  if (!x || typeof x !== 'object' || seen.has(x)) return out;
  seen.add(x);
  if (isT(x)) out.push(x);
  else for (const v of Object.values(x as object)) collect(v, out, seen);
  return out;
}

describe('Japanese text', () => {
  const m = (id: string) => MODELS.find((x) => x.id === id)!;
  beforeAll(() => setLang('ja'));
  afterAll(() => setLang('en'));

  it('every bilingual string in the data has Japanese', () => {
    const all = collect([MODELS, CALLS, FAMILIES, SERIES, NAME_TOKENS, CATCHER_INFO, INCOMPATIBLE, TAILSTOCK_TYPES, FILTERS]);
    expect(all.length).toBeGreaterThan(300);
    // Codes and names (NT-Flex+, X3, B1) are the same in both languages; anything with English words needs Japanese.
    const missing = all.filter((x) => x.en !== x.ja && /[a-z]{3,}/.test(x.en) && !JA_CHARS.test(x.ja));
    expect(missing.map((x) => x.en)).toEqual([]);
    const empty = all.filter((x) => Boolean(x.en) !== Boolean(x.ja));
    expect(empty).toEqual([]);
  });

  it('JX-250W has Y on both lower turrets', () => {
    const jx = m('jx-250');
    const w = variantsOf(jx).filter((v) => v.configKey === 'W');
    expect(w).toHaveLength(1);
    expect(layoutSentence(w[0])).toBe('B軸工具主軸、下タレット2台（すべてY軸付き）、対向2スピンドル。');
    setLang('en');
    expect(layoutSentence(w[0])).toBe('A B-axis tool spindle, two lower turrets, all with Y, and an opposed right spindle.');
    setLang('ja');
  });

  it('builds the layout sentence in Japanese word order', () => {
    expect(layoutSentence(baseVariant(m('wt-100')))).toBe('上タレット1台（Y軸付き）、下タレット1台（Y軸なし）、対向2スピンドル。');
    expect(layoutSentence(baseVariant(m('wy-100v')))).toBe('上タレット1台（右側・Y軸付き）、下タレット1台（左側・Y軸付き）、対向2スピンドル。');
    expect(layoutSentence(baseVariant(m('sc-100x2')))).toBe('上タレット1台（Y軸付き）、割出し専用の固定タレット、X軸付きのR側主軸。');
  });

  it('calls a one-turret machine just "タレット1台"', () => {
    expect(layoutSentence(baseVariant(m('sc-200-2')))).toBe('タレット1台（Y軸なし）、R側主軸なし。');
    expect(whyNot(m('wt-100'), baseVariant(m('sc-200-2l')))).toBe('WT-100には下タレットが1台あります（この構成は下部なし）。');
  });

  it('gives one-sentence fixes in Japanese', () => {
    expect(whyNot(m('wy-250l'), baseVariant(m('wt-100')))).toBe('WY-250Lは下タレットにもY軸があります。');
    expect(whyNotShort(m('wy-250l'), baseVariant(m('wt-100')))).toBe('下タレットにもY軸');
    const wy = { ...EMPTY_BUILD, upper: 'turret', lower: 'turret', upperY: [true, false], lowerY: [true, false] } as const;
    const miss = checkBuild(m('wy-150v'), { ...wy, upperY: [true, false], lowerY: [true, false] });
    expect(miss.lines.find((l) => !l.ok)?.text).toBe('左右：上タレットが右、下タレットが左');
  });
});
