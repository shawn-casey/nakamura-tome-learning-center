import { describe, expect, it } from 'vitest';
import { analyzePositions } from './step';

// A stepped shaft: Ø60 for 40 mm, Ø40 for 60 mm, with an optional flat, tilted off the X/Y/Z axes.
function shaft(flat: boolean): number[] {
  const out: number[] = [];
  const ax = [0.6, 0.64, 0.48]; // unit-ish direction
  const l = Math.hypot(...ax);
  const a = ax.map((v) => v / l);
  const u = [a[1], -a[0], 0].map((v, _i, arr) => v / Math.hypot(arr[0], arr[1], arr[2]));
  const w = [a[1] * u[2] - a[2] * u[1], a[2] * u[0] - a[0] * u[2], a[0] * u[1] - a[1] * u[0]];
  for (let z = 0; z <= 100; z += 2) {
    const r = z < 40 ? 30 : 20;
    for (let k = 0; k < 72; k++) {
      const th = (k / 72) * Math.PI * 2;
      let x = r * Math.cos(th);
      const y = r * Math.sin(th);
      if (flat && z < 40 && x > 24) x = 24; // a milled flat on the big diameter
      out.push(a[0] * z + u[0] * x + w[0] * y, a[1] * z + u[1] * x + w[1] * y, a[2] * z + u[2] * x + w[2] * y);
    }
  }
  return out;
}

describe('STEP envelope', () => {
  it('finds the turning axis, diameter and length of a tilted shaft', () => {
    const s = analyzePositions([shaft(false)]);
    expect(s.dia).toBeGreaterThan(59);
    expect(s.dia).toBeLessThan(61);
    expect(s.len).toBeGreaterThan(99);
    expect(s.len).toBeLessThan(101);
    expect(s.nonRound).toBe(false);
  });
  it('notices a flat on the outside', () => {
    expect(analyzePositions([shaft(true)]).nonRound).toBe(true);
  });
});
