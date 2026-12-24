import { describe, expect, it } from 'vitest';
import { MODELS } from '../data/models';
import { SERIES } from '../data/series';
import { SPECS } from '../data/specs';
import { BUILTIN_MACHINE_IDS, BUILTIN_SERIES_IDS, checkDoc, checkMachine, familyOf, idFromName, plainNameOf, recordOf, type MachineRecord } from './machineCheck';

const allSeries = SERIES.map((s) => s.id as string);
const sample = (): MachineRecord => recordOf(MODELS.find((m) => m.id === 'wy-150v')!, SPECS['wy-150v']);

describe('machine checks', () => {
  it('lists the built-in machines and series', () => {
    expect([...BUILTIN_MACHINE_IDS].sort()).toEqual(MODELS.map((m) => m.id).sort());
    expect([...BUILTIN_SERIES_IDS].sort()).toEqual([...allSeries].sort());
  });

  it('accepts every built-in machine as it is', () => {
    for (const m of MODELS) {
      const problems = checkMachine(recordOf(m, SPECS[m.id]), allSeries);
      expect(problems.map((p) => `${m.id}: ${p.where.en}: ${p.what.en}`)).toEqual([]);
    }
  });

  it('works out the family from the layout the same way the lineup groups them', () => {
    for (const m of MODELS) expect(`${m.id} ${familyOf(m.configs)}`).toBe(`${m.id} ${m.family}`);
  });

  it('makes ids and plain names from machine names', () => {
    expect(idFromName('WY-200V')).toBe('wy-200v');
    expect(idFromName('NTY³-300')).toBe('nty3-300');
    expect(plainNameOf('SC-100X²')).toBe('SC-100X2');
  });

  it('explains what is missing, in both languages', () => {
    const m = sample();
    m.summary = { en: 'Two turrets.', ja: '' };
    m.configs[0].units[0].axes = ['Y'];
    m.configs[0].units.push({ ...m.configs[0].units[1] });
    const ps = checkMachine(m, allSeries);
    const text = ps.map((p) => p.what.en).join(' | ');
    expect(text).toContain('Japanese is missing');
    expect(text).toContain('Every turret and tool spindle moves in X');
    expect(text).toContain('same place');
    expect(ps.every((p) => p.what.ja.length > 0 && p.where.ja.length > 0)).toBe(true);
  });

  it('checks the stored document as the server does', () => {
    const m = sample();
    const added = { ...m, id: 'wy-200v', name: 'WY-200V', plainName: 'WY-200V' };
    expect(checkDoc({ version: 0, machines: { 'wy-200v': added }, hidden: ['tw-30'], series: [] })).toEqual([]);
    expect(checkDoc({ version: 0, machines: { 'zx-1': { ...added, id: 'zx-1', series: 'ZX' } }, hidden: [], series: [{ id: 'ZX', name: 'ZX', family: 'two', rule: { en: 'New.', ja: '新しい。' } }] })).toEqual([]);
    expect(checkDoc({ version: 0, machines: { 'zx-1': { ...added, id: 'zx-1', series: 'ZX' } }, hidden: [], series: [] }).length).toBeGreaterThan(0);
    expect(checkDoc({ version: 0, machines: {}, hidden: ['not-a-machine'], series: [] }).length).toBe(1);
    expect(checkDoc({ version: 0, machines: { other: added }, hidden: [], series: [] }).some((p) => p.what.en.includes('differ'))).toBe(true);
    expect(checkDoc('nope').length).toBe(1);
  });
});
