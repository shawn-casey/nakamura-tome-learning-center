import { describe, expect, it } from 'vitest';
import { setLang } from '../i18n';
import { EMPTY_NEED, findMachines } from './finder';

setLang('en');

describe('Find a machine', () => {
  it('puts a three-turret machine first for a small, high-volume part with off-center work on both ends', () => {
    const r = findMachines({ ...EMPTY_NEED, dia: 40, len: 80, back: true, offCenter: true, volume: 'high' });
    expect(r.fits[0].model.family).toBe('three');
    expect(r.fits[0].reasons.length).toBeGreaterThan(2);
  });
  it('only keeps B-axis machines for angled holes', () => {
    const r = findMachines({ ...EMPTY_NEED, angled: true });
    expect(r.fits.length).toBeGreaterThan(0);
    expect(r.fits.every((f) => f.model.family === 'atc' || f.model.id === 'ntj-100' || f.model.id === 'super-ntj')).toBe(true);
  });
  it('drops machines that are too small, with the reason', () => {
    const r = findMachines({ ...EMPTY_NEED, dia: 450, len: 1200, stock: 'chuck', back: false });
    expect(r.fits.map((f) => f.model.id)).toContain('sc-450l');
    expect(r.excluded.find((e) => e.model.id === 'wt-100')?.why).toBe('size');
  });
  it('flags the bar option when the bar is over the standard size', () => {
    const r = findMachines({ ...EMPTY_NEED, dia: 60, len: 100, back: true });
    const wy150 = r.fits.find((f) => f.model.id === 'wy-150v');
    expect(wy150?.notes.join(' ')).toMatch(/bar option/);
  });
});
