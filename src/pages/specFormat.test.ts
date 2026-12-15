// The spec page's display formatter: units read normally, and no figure from the manual is ever lost.
import { describe, expect, it } from 'vitest';
// The private spec table, when a local copy exists (CI skips the tests that need it).
const files = import.meta.glob('../data/private/specTable.json', { eager: true, import: 'default' });
const raw = files['../data/private/specTable.json'];
import { decode, type SpecRow } from '../lib/specSearch';
import { cleanRemarks, convertsTo, figures, footnoteMarks, formatText, formatValue, imperialMismatch, labelCase, localLabel, optionLines, questionLang, sameFigures, shownLabels, splitUnit, tidy, unitFactor } from './specFormat';

const plain = (s: string) => s.replace(/ /g, ' ');
const f = (v: string, u: string) => plain(formatText(v, u));

describe('formatValue', () => {
  it('pairs each metric figure with its unit, imperial second', () => {
    expect(f('510 [134.74]', 'L [gal]')).toBe('510 L (134.74 gal)');
    expect(f('18×2 [4.76×2]', 'L [gal]')).toBe('18×2 L (4.76×2 gal)');
    expect(f('230 (60.77)', 'L (gal.)')).toBe('230 L (60.77 gal)');
    expect(f('4000 [8820]', 'kg [lbs]')).toBe('4000 kg (8820 lbs)');
    expect(f('190 (7.48)', 'mm(in)')).toBe('190 mm (7.48 in)');
    expect(f('Max. 600 [23.62] Min. 200 [7.87]', 'mm [in]')).toBe('Max. 600 mm (23.62 in) Min. 200 mm (7.87 in)');
    expect(f('1 [0.26] (effective: 0.8 [0.21 gal.])', 'L [gal]')).toBe('1 L (0.26 gal) (effective: 0.8 L (0.21 gal))');
    expect(f('φ51: 165(6), 210 (8)', 'mm (in)')).toBe('φ51: 165 mm (6 in), 210 mm (8 in)');
    expect(f('66 (2.60)', 'φmm(in)')).toBe('φ66 mm (2.60 in)');
    expect(f('20 (5.28)', 'L(gal) /min')).toBe('20 L/min (5.28 gal/min)');
    expect(f('±75 (±2.95)', 'mm (in)')).toBe('±75 mm (±2.95 in)');
    expect(f('305 (12)(L side) 210 (8)(R side)', 'mm (in)')).toBe('305 mm (12 in) (L side) 210 mm (8 in) (R side)');
    expect(f('Max.800 (31.50)/Min.200 (7.87)', 'mm(in)')).toBe('Max.800 mm (31.50 in) / Min.200 mm (7.87 in)');
    expect(f('sq.25 [0.9843]: Europe sq.25.4 [1.0000]: USA', 'mm [in]')).toBe('sq.25 mm (0.9843 in): Europe sq.25.4 mm (1.0000 in): USA');
    expect(f('5875 × 5113 (231.3×201.3)', 'mm×mm (in×in)')).toBe('5875 × 5113 mm (231.3×201.3 in)');
  });

  it('takes the imperial bracket type from the unit, and checks every pair numerically', () => {
    // parentheses are metric here, only the square brackets are inches
    expect(f('±227.5 (455) [±8.9567 (17.9134)]', 'mm [in]')).toBe('±227.5 (455) mm (±8.9567 (17.9134) in)');
    expect(f('32 (38) [1.2598 (1.4961)]', 'mm [in]')).toBe('32 (38) mm (1.2598 (1.4961) in)');
    // square brackets are metric here, the parentheses are inches
    expect(f('250 [±125] (9.84[±4.92])', 'mm (in)')).toBe('250 [±125] mm (9.84[±4.92] in)');
    // not a conversion: as printed, the unit once
    expect(f('6/5(6)', 'mm (in)')).toBe('6/5(6) mm (in)');
    expect(f('1125 (48.23)', 'mm (in)')).toBe('1125 (48.23) mm (in)');
    expect(imperialMismatch('1125 (48.23)', 'mm (in)')).toBe(true);
    expect(imperialMismatch('1100 (43.31)', 'mm (in)')).toBe(false);
    // nominal chuck sizes are the inch figure rounded
    expect(f('254 [10]', 'mm [in]')).toBe('254 mm (10 in)');
  });

  it('marks the imperial part as secondary', () => {
    expect(formatValue('510 [134.74]', 'L [gal]').map((s) => s.k)).toEqual(['v', 'u', 'alt']);
  });

  it('writes single units normally', () => {
    expect(f('4500', 'min-1')).toBe('4500 min⁻¹');
    expect(f('4500', 'kg [lbs]')).toBe('4500 kg');
    expect(f('12', 'm3')).toBe('12 m³');
    expect(f('0.003以内', 'mm')).toBe('0.003 mm以内');
    expect(f('50 (50Hz) /67 (60Hz)', 'L/min')).toBe('50 (50Hz) /67 (60Hz) L/min');
  });

  it('falls back safely', () => {
    expect(f('Not equipped', 'kg [lbs]')).toBe('Not equipped');
    expect(f('165 mm (6”), 210 mm (8”)', 'mm(in)')).toBe('165 mm (6”), 210 mm (8”)');
    expect(f('A2-8', '')).toBe('A2-8');
    expect(f('ATC 40 spec.', 'kg (lbs.)')).toBe('ATC 40 spec.');
    expect(f('Within 0.003', 'mm')).toBe('Within 0.003 mm');
    expect(f('15/11 (30 min)', 'kW')).toBe('15/11 (30 min) kW');
  });

  it.skipIf(!raw)('never loses a figure, over every value in the spec table', () => {
    const { rows } = decode(raw as never);
    expect(rows.length).toBe(9628);
    const bad: string[] = [];
    for (const r of rows) {
      const src = tidy(r.value);
      const out = formatText(src, r.unit);
      const have = new Map<string, number>();
      for (const d of out.match(/\d+/g) ?? []) have.set(d, (have.get(d) ?? 0) + 1);
      for (const d of src.match(/\d+/g) ?? []) {
        const n = have.get(d) ?? 0;
        if (n === 0) bad.push(`${r.value} | ${r.unit} -> ${out}`);
        have.set(d, n - 1);
      }
      // nothing glued: a unit never touches a digit or letter directly
      if (/[A-Za-z] ?\( /.test(out)) bad.push(`glued: ${out}`);
    }
    expect(bad.slice(0, 10)).toEqual([]);
  });

  it.skipIf(!raw)('gives an imperial unit only to a figure that is the metric figure converted, over every value', () => {
    const { rows } = decode(raw as never);
    const bad: string[] = [];
    let checked = 0;
    for (const r of rows) {
      const segs = formatValue(tidy(r.value), r.unit);
      const dual = splitUnit(r.unit);
      segs.forEach((s, i) => {
        if (s.k !== 'alt') return;
        checked++;
        const metric = segs[i - 2]?.t ?? '';
        const imperial = s.t.replace(/^ \(|\)$/g, '');
        const factor = dual ? unitFactor(dual.u1, dual.u2) : null;
        // independent of the formatter: every figure of the imperial part against the metric part
        const nums = (x: string) => (x.match(/\d+(?:\.\d+)?/g) ?? []).map(Number);
        const a = nums(metric);
        const b = nums(imperial);
        const ok =
          factor !== null &&
          a.length === b.length &&
          a.every((x, j) => {
            const want = x * factor;
            const dec = (String(b[j]).split('.')[1] ?? '').length;
            return x === b[j] || Math.abs(b[j] - want) <= Math.max(0.03 * want, 0.5 * 10 ** -dec) + 1e-9;
          });
        if (!ok || !convertsTo(metric, imperial, factor ?? 0)) bad.push(`${r.model} ${r.item}: ${r.value} | ${r.unit} -> ${segs.map((x) => x.t).join('')}`);
      });
    }
    expect(checked).toBeGreaterThan(1000);
    expect(bad.slice(0, 10)).toEqual([]);
  });
});

describe('labels and notes', () => {
  it('puts all-caps labels in sentence case, keeping axis letters and abbreviations', () => {
    expect(labelCase('COOLANT UNIT')).toBe('Coolant unit');
    expect(labelCase('MAX. BAR SIZE (ROUND BAR)')).toBe('Max. bar size (round bar)');
    expect(labelCase('ATC MAGAZINE MOTOR')).toBe('ATC magazine motor');
    expect(labelCase('AXIS TRAVEL (X1/Z2 AXIS)')).toBe('Axis travel (X1/Z2 axis)');
    expect(labelCase('R-SPINDLE SPEED')).toBe('R-spindle speed');
    expect(labelCase('Coolant unit')).toBe('Coolant unit');
    expect(labelCase('MATA-BEI (OP)')).toBe('MATA-BEI (OP)');
    expect(labelCase('切削油')).toBe('切削油');
  });

  it('drops bare footnote markers from table notes', () => {
    expect(cleanRemarks('9)')).toBe('');
    expect(cleanRemarks('又兵衛無し仕様7)')).toBe('又兵衛無し仕様');
    expect(tidy('早送り速度 (Y1 軸)')).toBe('早送り速度 (Y1軸)');
    expect(cleanRemarks('2) 3) 4)')).toBe('');
    expect(cleanRemarks('23) Total weight added on the floor')).toBe('Total weight added on the floor');
    expect(cleanRemarks('φ65 only 2) 3) 4)')).toBe('φ65 only');
    expect(cleanRemarks('Accomplished by ISO230/1')).toBe('Accomplished by ISO230/1');
    expect(cleanRemarks('BiI200S (φ80, φ 90)')).toBe('BiI200S (φ80, φ 90)');
  });

  it('compares figures across manuals without the conversions', () => {
    expect(figures('230 (60.77)')).toBe(figures('230'));
    expect(figures('Within 0.003 (0.0001)')).toBe(figures('0.003以内'));
    expect(figures('A2-8')).not.toBe(figures('A1-8'));
  });

  it('sees the same figures written per frequency in two formats (no false EN/JP warning)', () => {
    // made-up figures, the two manuals' formats
    expect(sameFigures('60Hz: 12(3.2) 50Hz: 10(2.6)', '12/10 (60Hz/50Hz)')).toBe(true);
    expect(sameFigures('10 (50Hz) /12 (60Hz)', '12/10 (60Hz/50Hz)')).toBe(true);
    expect(sameFigures('60Hz: 12(3.2) 50Hz: 10(2.6)', '12/9 (60Hz/50Hz)')).toBe(false);
    expect(sameFigures('30(50Hz) / 20(60Hz)', '30(50Hz) 25(60Hz)')).toBe(false);
    expect(sameFigures('20 (0.79)', '25')).toBe(false);
  });

  it('reads the question language', () => {
    expect(questionLang('SC-100の機械質量')).toBe('ja');
    expect(questionLang('WT-150II coolant tank')).toBe('en');
  });
});

// Made-up rows (no real spec values): option columns and their labels.
const row = (option: string, value: string, lang: 'en' | 'ja' = 'en', remarks = ''): SpecRow => ({
  model: 'M', edition: '', lang, group: 'G', item: 'I', option, value, unit: 'kW', remarks, doc: 'D', page: '1', other: '', ver: 'ej', conflict: '', conflictJa: '', xs: '', updated: '',
});

describe('option columns', () => {
  it('reads a dash as "none here", never as a column label', () => {
    const ls = optionLines([row('col1', '−'), row('col2', '9/8'), row('col3', '7/6')]);
    expect(ls.every((l) => l.label !== '−')).toBe(true);
    expect(ls.flatMap((l) => l.cells.map((c) => c.value))).toEqual(['−', '9/8', '7/6']);
  });
  it('labels unlabelled columns with names found elsewhere, merged cells once', () => {
    const rows = [row('col1', '9/8'), row('col2', '7/6'), row('col3', '7/6'), row('col4', '−')];
    const labels = shownLabels({ labels: ['φ11仕様', 'φ22仕様 (R側OP)', 'φ22仕様 (R側OP)', 'φ33仕様 (OP)'], from: 'twin', lang: 'ja' }, 'en');
    expect(optionLines(rows, labels).map((l) => `${l.label}=${l.cells[0].value}`)).toEqual(['φ11=9/8', 'φ22 (R-side OP)=7/6', 'φ33 (OP)=−']);
  });
  it('names a bar-size column as the bar size, in the row’s language', () => {
    expect(shownLabels({ labels: ['φ11', 'φ22 (OP)'], from: 'bar', lang: 'en' }, 'en')!.labels).toEqual(['Bar φ11', 'Bar φ22 (OP)']);
    expect(shownLabels({ labels: ['φ11', 'φ22 (OP)'], from: 'bar', lang: 'ja' }, 'ja')!.labels).toEqual(['棒材φ11', '棒材φ22 (OP)']);
  });
  it('puts a label in the other language only when it can be put whole', () => {
    expect(localLabel('φ22仕様 (R側OP)', 'ja', 'en')).toBe('φ22 (R-side OP)');
    expect(localLabel('φ22 spec. (OP)', 'en', 'ja')).toBe('φ22仕様 (OP)');
    expect(localLabel('ATC多数本仕様', 'ja', 'en')).toBe('ATC多数本仕様');
  });
});

describe('table notes', () => {
  it('keeps the numbers of several numbered notes in one remark', () => {
    expect(cleanRemarks('11) 9/8 MOTOR-A 13)7/6 MOTOR-B')).toBe('11) 9/8 MOTOR-A 13) 7/6 MOTOR-B');
    expect(cleanRemarks('23) Total weight')).toBe('Total weight');
  });
  it('finds bare note markers, whose text is on the manual page', () => {
    expect(footnoteMarks([{ remarks: '10)' }])).toEqual(['10)']);
    expect(footnoteMarks([{ remarks: '2) 3) 4)' }, { remarks: '3)' }])).toEqual(['2)', '3)', '4)']);
    expect(footnoteMarks([{ remarks: 'S2 30min' }])).toEqual([]);
  });
});
