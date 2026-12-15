// The spec search's word handling (no spec data here: the table is private, see src/data/private/).
import { describe, expect, it } from 'vitest';
import { CONCEPT_BY_ID, detectConcept, fold, queryTerms, toks } from './specSearch';

const srcs = (q: string, c: string | null = null) => queryTerms(q, c ? CONCEPT_BY_ID[c] : null).filter((t) => !t.soft).map((t) => t.src);

describe('Japanese spelling variants', () => {
  it('folds okurigana and compound variants', () => {
    expect(fold('割出し精度')).toBe(fold('割出精度'));
    expect(fold('割り出し時間')).toBe(fold('割出時間'));
    expect(fold('工具取り付け本数')).toBe('工具取付本数');
    expect(fold('工具取付け本数')).toBe('工具取付本数');
    expect(fold('早送り速度')).toBe(fold('早送速度'));
    expect(fold('モーター')).toBe('モータ');
    expect(fold('主軸の端面の振れ')).not.toBe(fold('振り'));
  });
  it('does not pair characters across の', () => {
    expect(toks('ベッド上の振り')).not.toContain('の振');
  });
});

describe('the answer gate: the words a row must say', () => {
  it('drops question words, machine-free fillers and generic words', () => {
    expect(srcs('could you tell me the max capacity please')).toEqual([]);
    expect(srcs('coolant pump capacity')).toEqual(['coolant', 'pump']);
  });
  it('keeps unit qualifiers', () => {
    expect(srcs('lower turret tool count')).toEqual(expect.arrayContaining(['lower', 'turret', 'tool']));
    expect(srcs('ATC magazine how many tools')).toEqual(expect.arrayContaining(['atc', 'magazine', 'how many', 'tool']));
    expect(srcs('下刃物台の工具本数')).toEqual(expect.arrayContaining(['下刃物台', '工具本数']));
  });
  it('splits Japanese questions at particles and drops question wording', () => {
    expect(srcs('B軸の割出精度を教えてください')).toEqual(expect.arrayContaining(['B', '割出精度']));
    expect(srcs('B軸の割出精度を教えてください')).not.toContain('教えて');
  });
  it('lets the concept cover its own words on its rows', () => {
    const t = queryTerms('how fast does the spindle spin', CONCEPT_BY_ID.spin_speed);
    expect(t.find((x) => x.src === 'spin')?.byConcept).toBe(true);
    expect(t.find((x) => x.src === 'spindle')?.byConcept).toBe(false); // the row must say spindle itself
    expect(queryTerms('how many tool stations', CONCEPT_BY_ID.stations).find((x) => x.src === 'station')?.byConcept).toBe(true);
  });
  it('reads "delivery" as delivery, not as live tooling', () => {
    expect(detectConcept('coolant pump delivery')?.id ?? null).not.toBe('live_speed');
    expect(detectConcept('live tool speed')?.id).toBe('live_speed');
  });
  it('knows NC questions, and does not take "weight (including NC unit)" for one', () => {
    expect(detectConcept('which NC control')?.id).toBe('nc');
    expect(CONCEPT_BY_ID.nc.rowNot?.test('general › weight (including nc unit)')).toBe(true);
  });
});
