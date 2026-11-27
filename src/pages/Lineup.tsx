import { useMemo } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { LevelDot, ModelCard } from '../components/bits';
import { MODELS } from '../data/models';
import { FAMILIES, SERIES } from '../data/series';
import type { FamilyId, Model } from '../data/types';
import { FILTERS, FILTER_BY_ID, features, normalizeName } from '../lib/layout';

const MATRIX_COLS = [
  { id: 'upper', label: 'Upper', filters: ['tool-spindle', 'b1-turret'] },
  { id: 'lower', label: 'Lower', filters: [] },
  { id: 'upperY', label: 'Upper Y', filters: ['upper-y'] },
  { id: 'lowerY', label: 'Lower Y', filters: ['lower-y'] },
  { id: 'b1', label: 'B1', filters: ['b1', 'b1-turret', 'tool-spindle'] },
  { id: 'r', label: 'R-spindle (B2)', filters: ['sub'] },
  { id: 'x3', label: 'X3', filters: ['x3'] },
  { id: 'ts', label: 'Tailstock', filters: ['tailstock'] },
  { id: 'pc', label: 'Upper turret right', filters: ['mirror'] },
];

export default function Lineup() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const family = (params.get('family') as FamilyId | null) ?? null;
  const active = (params.get('f') ?? '').split(',').filter((f) => FILTER_BY_ID[f]);
  const q = params.get('q') ?? '';
  const view = params.get('view') === 'matrix' ? 'matrix' : 'cards';

  const update = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) {
      if (v === null || v === '') next.delete(k);
      else next.set(k, v);
    }
    setParams(next, { replace: true });
  };

  const passes = (m: Model, skipFilter?: string) =>
    (!family || m.family === family) &&
    (!q || normalizeName(m.name).includes(normalizeName(q)) || (m.aliases ?? []).some((a) => normalizeName(a).includes(normalizeName(q)))) &&
    active.filter((f) => f !== skipFilter).every((f) => FILTER_BY_ID[f].test(m) !== 'none');

  const activeKey = active.join(',');
  const shown = useMemo(() => MODELS.filter((m) => passes(m)), [family, q, activeKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggleFilter = (id: string) => {
    const next = active.includes(id) ? active.filter((x) => x !== id) : [...active, id];
    update({ f: next.join(',') || null });
  };

  const hlCols = new Set(MATRIX_COLS.filter((c) => c.filters.some((f) => active.includes(f))).map((c) => c.id));

  return (
    <div className="wrap">
      <div className="page-head">
        <h1>Lineup</h1>
        <p className="lead">
          All {MODELS.length} machines, grouped by family and series. Filter by feature to answer questions like “which ones have
          X3?”, or switch to the matrix to compare everything at once.
        </p>
      </div>

      <div className="card toolbar">
        <div className="toolbar-row">
          <div className="seg" role="group" aria-label="Family">
            <button aria-pressed={!family} onClick={() => update({ family: null })}>
              All
            </button>
            {FAMILIES.map((f) => (
              <button key={f.id} aria-pressed={family === f.id} onClick={() => update({ family: f.id })}>
                {f.name}
              </button>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <input
              className="search"
              type="search"
              placeholder="Search a model…"
              value={q}
              onChange={(e) => update({ q: e.target.value || null })}
              aria-label="Search models"
            />
            <div className="seg" role="group" aria-label="View">
              <button aria-pressed={view === 'cards'} onClick={() => update({ view: null })}>
                Cards
              </button>
              <button aria-pressed={view === 'matrix'} onClick={() => update({ view: 'matrix' })}>
                Matrix
              </button>
            </div>
          </div>
        </div>
        <div className="toolbar-row">
          <div className="chips" role="group" aria-label="Feature filters">
            {FILTERS.map((f) => {
              const n = MODELS.filter((m) => passes(m, f.id) && f.test(m) !== 'none').length;
              return (
                <button key={f.id} className="chip" aria-pressed={active.includes(f.id)} onClick={() => toggleFilter(f.id)} title={f.label}>
                  {f.short}
                  <span className="count">{n}</span>
                </button>
              );
            })}
          </div>
          <div className="result-line">
            {shown.length} of {MODELS.length} shown
            {(active.length > 0 || family || q) && (
              <button className="btn btn-sm btn-secondary" style={{ marginLeft: 10 }} onClick={() => setParams({ ...(view === 'matrix' ? { view: 'matrix' } : {}) })}>
                Clear
              </button>
            )}
          </div>
        </div>
      </div>

      {shown.length === 0 && <div className="card empty">No machine has all of those. Try removing a filter.</div>}

      {view === 'cards' ? (
        <div style={{ paddingBottom: 72 }}>
          {FAMILIES.filter((f) => shown.some((m) => m.family === f.id)).map((f) => (
            <section key={f.id}>
              <div className="family-title">
                <h2>{f.name}</h2>
                <p>{f.rule}</p>
              </div>
              {SERIES.filter((s) => s.family === f.id && shown.some((m) => m.series === s.id)).map((s) => (
                <div key={s.id} className="series-block" style={{ marginTop: 24 }}>
                  <div className="series-head">
                    <h3>{s.name}</h3>
                    <p>{s.rule}</p>
                  </div>
                  <div className="model-grid">
                    {shown
                      .filter((m) => m.series === s.id)
                      .map((m) => (
                        <ModelCard key={m.id} m={m} />
                      ))}
                  </div>
                </div>
              ))}
            </section>
          ))}
        </div>
      ) : (
        shown.length > 0 && (
          <div className="card matrix-wrap" style={{ marginBottom: 72 }}>
            <div className="dot-legend" style={{ padding: '14px 12px 0' }}>
              <span>
                <LevelDot level="std" /> Standard
              </span>
              <span>
                <LevelDot level="op" /> Option or alternate spec
              </span>
              <span>
                <LevelDot level="none" /> Not available
              </span>
            </div>
            <table className="matrix">
              <thead>
                <tr>
                  <th>Model</th>
                  {MATRIX_COLS.map((c) => (
                    <th key={c.id} className={hlCols.has(c.id) ? 'hl' : ''}>
                      {c.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {FAMILIES.filter((f) => shown.some((m) => m.family === f.id)).map((f) => (
                  <MatrixGroup key={f.id} name={f.name} models={shown.filter((m) => m.family === f.id)} hl={hlCols} onOpen={(id) => navigate(`/model/${id}`)} />
                ))}
              </tbody>
            </table>
          </div>
        )
      )}
    </div>
  );
}

function MatrixGroup({ name, models, hl, onOpen }: { name: string; models: Model[]; hl: Set<string>; onOpen: (id: string) => void }) {
  return (
    <>
      <tr className="group-row">
        <td colSpan={MATRIX_COLS.length + 1}>{name}</td>
      </tr>
      {models.map((m) => {
        const f = features(m);
        const cell = (id: string, node: React.ReactNode) => (
          <td key={id} className={hl.has(id) ? 'hl' : ''}>
            {node}
          </td>
        );
        return (
          <tr key={m.id} onClick={() => onOpen(m.id)}>
            <td>
              <Link to={`/model/${m.id}`} onClick={(e) => e.stopPropagation()}>
                {m.name}
              </Link>
              {m.isNew && (
                <span className="pill pill-new" style={{ marginLeft: 8 }}>
                  New
                </span>
              )}
            </td>
            {cell('upper', f.upper)}
            {cell('lower', f.lower === '—' ? <span className="muted">—</span> : f.lower)}
            {cell('upperY', f.toolSpindle ? <span className="muted" title="The tool spindle has Y">Tool spindle</span> : <LevelDot level={f.upperY} />)}
            {cell('lowerY', <LevelDot level={f.lowerY} />)}
            {cell('b1', f.b1Kind ? <span>{f.b1Kind === 'turret' ? 'Turret' : 'Tool spindle'}</span> : <LevelDot level="none" />)}
            {cell(
              'r',
              f.rSpindle === 'none' ? (
                <LevelDot level="none" />
              ) : (
                <span style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}>
                  <LevelDot level={f.rSpindle} /> {f.rSpindleKind}
                </span>
              ),
            )}
            {cell('x3', <LevelDot level={f.x3} />)}
            {cell('ts', <LevelDot level={f.tailstock} />)}
            {cell('pc', <LevelDot level={f.mirror} title="Upper turret on the right, lower turret on the left" />)}
          </tr>
        );
      })}
    </>
  );
}
