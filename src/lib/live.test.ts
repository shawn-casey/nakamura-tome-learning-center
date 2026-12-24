import { afterEach, describe, expect, it } from 'vitest';
import { MODELS, MODEL_BY_ID } from '../data/models';
import { FAMILIES, SERIES_BY_ID } from '../data/series';
import { SPECS } from '../data/specs';
import { applyLive, builtinModels } from './live';
import { EMPTY_DOC, recordOf, type LiveDoc } from './machineCheck';

const base = recordOf(MODEL_BY_ID['wy-150v'], SPECS['wy-150v']);
const added = { ...base, id: 'wy-200v', name: 'WY-200V', plainName: 'WY-200V', spec: { maxDia: 300, maxLen: 500, bar: 65, src: 'cat' as const } };

afterEach(() => applyLive(EMPTY_DOC));

describe('saved machines merged into the lineup', () => {
  it('adds a machine after the last one of its series', () => {
    applyLive({ ...EMPTY_DOC, version: 1, machines: { 'wy-200v': added } });
    const ids = MODELS.map((m) => m.id);
    expect(ids.indexOf('wy-200v')).toBe(ids.indexOf('wy-250l') + 1);
    expect(MODEL_BY_ID['wy-200v'].name).toBe('WY-200V');
    expect(SPECS['wy-200v'].maxDia).toBe(300);
    expect(MODELS.length).toBe(builtinModels().length + 1);
  });

  it('replaces an edited built-in machine in place, and hides one', () => {
    const edited = { ...recordOf(MODEL_BY_ID['tw-30'], SPECS['tw-30']), summary: { en: 'Changed.', ja: '変更。' } };
    applyLive({ ...EMPTY_DOC, version: 2, machines: { 'tw-30': edited }, hidden: ['rx-50'] });
    expect(MODEL_BY_ID['tw-30'].summary.en).toBe('Changed.');
    expect(MODELS.findIndex((m) => m.id === 'tw-30')).toBe(builtinModels().findIndex((m) => m.id === 'tw-30') - 0);
    expect(MODEL_BY_ID['rx-50']).toBeUndefined();
    expect(MODELS.some((m) => m.id === 'rx-50')).toBe(false);
  });

  it('adds a new series to its family', () => {
    const doc: LiveDoc = { ...EMPTY_DOC, version: 3, series: [{ id: 'ZX', name: 'ZX', family: 'two', rule: { en: 'New.', ja: '新。' } }], machines: { 'zx-1': { ...added, id: 'zx-1', series: 'ZX' } } };
    applyLive(doc);
    expect((SERIES_BY_ID as Record<string, { name: string } | undefined>)['ZX']?.name).toBe('ZX');
    expect(FAMILIES.find((f) => f.id === 'two')!.series).toContain('ZX');
    expect(MODELS[MODELS.length - 1].id).toBe('zx-1');
  });

  it('goes back to the built-in lineup exactly', () => {
    const before = MODELS.map((m) => m.id).join();
    applyLive({ ...EMPTY_DOC, version: 4, machines: { 'wy-200v': added }, hidden: ['tw-30'] });
    applyLive(EMPTY_DOC);
    expect(MODELS.map((m) => m.id).join()).toBe(before);
    expect(SPECS['wy-200v']).toBeUndefined();
    expect(FAMILIES.find((f) => f.id === 'two')!.series).not.toContain('ZX');
  });
});
