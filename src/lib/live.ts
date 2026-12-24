// Merges machines added or changed on the Edit machines page into the built-in lineup.
//
// The site loads the saved document once, before it draws anything (main.tsx), and every
// page reads the same MODELS / MODEL_BY_ID / SPECS / SERIES it always has. The offline file
// gets the document written into it when it is downloaded from /download/offline.
import { MODELS, MODEL_BY_ID } from '../data/models';
import { SPECS, type Spec } from '../data/specs';
import { FAMILIES, SERIES, SERIES_BY_ID, type SeriesInfo } from '../data/series';
import type { Model, SeriesId } from '../data/types';
import { EMPTY_DOC, type LiveDoc, type MachineRecord } from './machineCheck';

// The lineup as built into the site, kept so changes can be undone and compared.
const BUILTIN_MODELS: Model[] = [...MODELS];
const BUILTIN_SPECS: Record<string, Spec> = { ...SPECS };
const BUILTIN_SERIES: SeriesInfo[] = [...SERIES];
const BUILTIN_FAMILY_SERIES = FAMILIES.map((f) => [...f.series]);

let current: LiveDoc = EMPTY_DOC;

export const builtinModels = (): Model[] => BUILTIN_MODELS;
export const builtinSpec = (id: string): Spec | undefined => BUILTIN_SPECS[id];
export const isBuiltin = (id: string): boolean => BUILTIN_MODELS.some((m) => m.id === id);
export const liveDoc = (): LiveDoc => current;

function toModel(r: MachineRecord): Model {
  const { spec: _spec, ...rest } = r;
  return { ...rest, series: r.series as SeriesId };
}

/** Rebuild the lineup from the built-in data plus `doc`. Safe to call again after a publish. */
export function applyLive(doc: LiveDoc): void {
  current = doc;

  // series
  SERIES.length = 0;
  SERIES.push(...BUILTIN_SERIES);
  FAMILIES.forEach((f, i) => (f.series = [...BUILTIN_FAMILY_SERIES[i]]));
  for (const s of doc.series ?? []) {
    const info: SeriesInfo = { id: s.id as SeriesId, name: s.name, family: s.family, rule: s.rule };
    SERIES.push(info);
    FAMILIES.find((f) => f.id === s.family)?.series.push(info.id);
  }
  for (const k of Object.keys(SERIES_BY_ID)) delete (SERIES_BY_ID as Record<string, SeriesInfo>)[k];
  for (const s of SERIES) (SERIES_BY_ID as Record<string, SeriesInfo>)[s.id] = s;

  // machines
  const hidden = new Set(doc.hidden ?? []);
  const list: Model[] = BUILTIN_MODELS.filter((m) => !hidden.has(m.id));
  for (const k of Object.keys(SPECS)) delete SPECS[k];
  Object.assign(SPECS, BUILTIN_SPECS);

  for (const r of Object.values(doc.machines ?? {})) {
    const model = toModel(r);
    const at = list.findIndex((m) => m.id === r.id);
    if (at >= 0) list[at] = model;
    else if (isBuiltin(r.id)) continue; // edited but hidden: stays hidden
    else {
      // a new machine goes after the last machine of its series, so the lineup stays in order
      let after = -1;
      list.forEach((m, i) => {
        if (m.series === model.series) after = i;
      });
      list.splice(after >= 0 ? after + 1 : list.length, 0, model);
    }
    if (r.spec) SPECS[r.id] = r.spec;
    else delete SPECS[r.id];
  }

  MODELS.length = 0;
  MODELS.push(...list);
  for (const k of Object.keys(MODEL_BY_ID)) delete MODEL_BY_ID[k];
  for (const m of MODELS) MODEL_BY_ID[m.id] = m;
}

declare global {
  interface Window {
    __NT_LIVE__?: LiveDoc;
  }
}

/** Load the saved machines before the site draws. Never throws, never waits more than ~2.5 s. */
export async function loadLive(): Promise<void> {
  try {
    const injected = typeof window !== 'undefined' ? window.__NT_LIVE__ : undefined;
    if (injected && typeof injected === 'object') {
      applyLive(injected);
      return;
    }
    if (typeof window === 'undefined' || !/^https?:$/.test(window.location.protocol)) return;
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 2500);
    const res = await fetch('/api/machines', { signal: ctl.signal, headers: { accept: 'application/json' } });
    clearTimeout(timer);
    if (!res.ok || !(res.headers.get('content-type') ?? '').includes('json')) return;
    const doc = (await res.json()) as LiveDoc;
    if (doc && typeof doc === 'object' && doc.machines) applyLive(doc);
  } catch {
    /* offline, local preview or no server: the built-in lineup is used */
  }
}
