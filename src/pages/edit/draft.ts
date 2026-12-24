// Drafts on the Edit machines page: a blank machine, the tidy-up before checking and saving,
// and the draft kept while the page redraws (switching language redraws every page).
import type { Config, ModelOption, Source } from '../../data/types';
import { familyOf, idFromName, plainNameOf, type MachineRecord, type NewSeries } from '../../lib/machineCheck';
import type { T } from '../../lib/text';

const empty = (): T => ({ en: '', ja: '' });
const isEmpty = (x?: T) => !x || (!x.en.trim() && !x.ja.trim());
const clone = <X,>(x: X): X => JSON.parse(JSON.stringify(x)) as X;

export function blankMachine(): MachineRecord {
  return {
    id: '',
    name: '',
    plainName: '',
    family: 'one',
    series: '',
    summary: empty(),
    remember: empty(),
    configs: [{ key: 'std', label: { en: 'Standard', ja: '標準' }, units: [{ ch: 'CH1', type: 'turret', tier: 'upper', slot: 'center', axes: ['X', 'Z'] }], right: { spindle: 'none' } }],
    sources: [{ label: empty() }],
    spec: { maxDia: null, maxLen: null, bar: null, src: 'cat' },
  };
}

/** What gets checked and saved: empty optional fields dropped, id and family worked out. */
export function tidy(d: MachineRecord, mode: 'new' | 'edit', original?: MachineRecord): MachineRecord {
  const r = clone(d);
  r.name = r.name.trim();
  if (mode === 'new') r.id = idFromName(r.name);
  r.plainName = original && original.name === r.name ? original.plainName : plainNameOf(r.name);
  r.family = familyOf(r.configs);
  if (isEmpty(r.isNew)) delete r.isNew;
  if (!r.tagline?.trim()) delete r.tagline;
  if (!r.taglineJa?.trim()) delete r.taglineJa;
  r.configs = r.configs.map((c) => {
    const out: Config = { ...c, units: c.units.map((u) => ({ ...u })), right: { ...c.right } };
    if (isEmpty(out.note)) delete out.note;
    if (!out.alias?.trim()) delete out.alias;
    if (!out.optional) delete out.optional;
    for (const u of out.units) {
      if (!u.optionalAxes?.length) delete u.optionalAxes;
      if (u.type === 'fixed-turret') delete u.ch;
      if (isEmpty(u.note)) delete u.note;
    }
    for (const k of ['x3', 'tailstock', 'zLabel', 'xLabel'] as const) if (!out.right[k]) delete out.right[k];
    if (out.right.spindle === 'none') delete out.right.x3;
    return out;
  });
  const options = (r.options ?? []).filter((o) => !isEmpty(o.name)).map((o) => {
    const x: ModelOption = { ...o };
    if (isEmpty(x.note)) delete x.note;
    return x;
  });
  if (options.length) r.options = options;
  else delete r.options;
  r.sources = r.sources
    .map((s): Source => {
      const en = s.label.en.trim();
      const ja = s.label.ja.trim();
      const url = s.url?.trim();
      return { label: { en: en || ja, ja: ja || en }, ...(url ? { url } : {}) };
    })
    .filter((s) => s.label.en || s.url);
  const s = r.spec;
  if (s && s.maxDia === null && s.maxLen === null && s.bar === null && !s.barOp && !s.chuck) r.spec = null;
  else if (s) {
    if (!s.barOp) delete s.barOp;
    if (!s.chuck?.trim()) delete s.chuck;
  }
  return r;
}


interface Kept {
  key: string;
  draft: MachineRecord;
  series: NewSeries | null;
  started: boolean;
}
let kept: Kept | null = null;
export const keepDraft = (k: Kept) => void (kept = k);
export const readDraft = (key: string): Kept | null => (kept?.key === key ? kept : null);
export const clearDraft = () => void (kept = null);
