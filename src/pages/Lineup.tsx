import { useMemo } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { LevelDot, ModelCard } from '../components/bits';
import { MODELS } from '../data/models';
import { FAMILIES, SERIES } from '../data/series';
import type { FamilyId, Model } from '../data/types';
import { FILTERS, FILTER_BY_ID, features, normalizeName } from '../lib/layout';
import { L, t, tr } from '../i18n';

const MATRIX_COLS = [
  { id: 'upper', label: L('Upper', '上部'), filters: ['tool-spindle', 'b1-turret'] },
  { id: 'lower', label: L('Lower', '下部'), filters: [] },
  { id: 'upperY', label: L('Upper Y', '上Y軸'), filters: ['upper-y'] },
  { id: 'lowerY', label: L('Lower Y', '下Y軸'), filters: ['lower-y'] },
  { id: 'b1', label: L('B1', 'B1'), filters: ['b1', 'b1-turret', 'tool-spindle'] },
  { id: 'r', label: L('R-spindle (B2)', 'R側主軸（B2）'), filters: ['sub'] },
  { id: 'x3', label: L('X3', 'X3'), filters: ['x3'] },
  { id: 'ts', label: L('Tailstock', 'テールストック'), filters: ['tailstock'] },
  { id: 'pc', label: L('Upper turret right', '上タレット右'), filters: ['mirror'] },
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
        <h1>{t('Lineup', '機種一覧')}</h1>
        <p className="lead">
          {t(
            `All ${MODELS.length} machines, grouped by family and series. Filter by feature to answer questions like “which ones have X3?”, or switch to the matrix to compare everything at once.`,
            `現行${MODELS.length}機種を、タイプ・シリーズ別に掲載しています。「X3があるのはどれ？」といった疑問は特徴で絞り込み、全体を比べるときは一覧表に切り替えてください。`,
          )}
        </p>
      </div>

      <div className="card toolbar">
        <div className="toolbar-row">
          <div className="seg" role="group" aria-label={t('Family', 'タイプ')}>
            <button aria-pressed={!family} onClick={() => update({ family: null })}>
              {t('All', 'すべて')}
            </button>
            {FAMILIES.map((f) => (
              <button key={f.id} aria-pressed={family === f.id} onClick={() => update({ family: f.id })}>
                {tr(f.name)}
              </button>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <input
              className="search"
              type="search"
              placeholder={t('Search a model…', '機種名で検索…')}
              value={q}
              onChange={(e) => update({ q: e.target.value || null })}
              aria-label={t('Search models', '機種を検索')}
            />
            <div className="seg" role="group" aria-label={t('View', '表示')}>
              <button aria-pressed={view === 'cards'} onClick={() => update({ view: null })}>
                {t('Cards', 'カード')}
              </button>
              <button aria-pressed={view === 'matrix'} onClick={() => update({ view: 'matrix' })}>
                {t('Matrix', '一覧表')}
              </button>
            </div>
          </div>
        </div>
        <div className="toolbar-row">
          <div className="chips" role="group" aria-label={t('Feature filters', '特徴で絞り込み')}>
            {FILTERS.map((f) => {
              const n = MODELS.filter((m) => passes(m, f.id) && f.test(m) !== 'none').length;
              return (
                <button key={f.id} className="chip" aria-pressed={active.includes(f.id)} onClick={() => toggleFilter(f.id)} title={tr(f.label)}>
                  {tr(f.short)}
                  <span className="count">{n}</span>
                </button>
              );
            })}
          </div>
          <div className="result-line">
            {t(`${shown.length} of ${MODELS.length} shown`, `${MODELS.length}機種中 ${shown.length}機種を表示`)}
            {(active.length > 0 || family || q) && (
              <button className="btn btn-sm btn-secondary" style={{ marginLeft: 10 }} onClick={() => setParams({ ...(view === 'matrix' ? { view: 'matrix' } : {}) })}>
                {t('Clear', 'クリア')}
              </button>
            )}
          </div>
        </div>
      </div>

      {shown.length === 0 && (
        <div className="card empty">
          {t('No machine has all of those. Try removing a filter.', 'すべての条件に当てはまる機種はありません。条件を減らしてみてください。')}
        </div>
      )}

      {view === 'cards' ? (
        <div style={{ paddingBottom: 72 }}>
          {FAMILIES.filter((f) => shown.some((m) => m.family === f.id)).map((f) => (
            <section key={f.id}>
              <div className="family-title">
                <h2>{tr(f.name)}</h2>
                <p>{tr(f.rule)}</p>
              </div>
              {SERIES.filter((s) => s.family === f.id && shown.some((m) => m.series === s.id)).map((s) => (
                <div key={s.id} className="series-block" style={{ marginTop: 24 }}>
                  <div className="series-head">
                    <h3>{s.name}</h3>
                    <p>{tr(s.rule)}</p>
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
                <LevelDot level="std" /> {t('Standard', '標準')}
              </span>
              <span>
                <LevelDot level="op" /> {t('Option or alternate spec', 'オプションまたは別仕様')}
              </span>
              <span>
                <LevelDot level="none" /> {t('Not available', 'なし')}
              </span>
            </div>
            <table className="matrix">
              <thead>
                <tr>
                  <th>{t('Model', '機種')}</th>
                  {MATRIX_COLS.map((c) => (
                    <th key={c.id} className={hlCols.has(c.id) ? 'hl' : ''}>
                      {tr(c.label)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {FAMILIES.filter((f) => shown.some((m) => m.family === f.id)).map((f) => (
                  <MatrixGroup key={f.id} name={tr(f.name)} models={shown.filter((m) => m.family === f.id)} hl={hlCols} onOpen={(id) => navigate(`/model/${id}`)} />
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
                  {t('New', '新機種')}
                </span>
              )}
            </td>
            {cell('upper', f.upper)}
            {cell('lower', f.lower === '—' ? <span className="muted">—</span> : f.lower)}
            {cell('upperY', f.toolSpindle ? <span className="muted" title={t('The tool spindle has Y', '工具主軸はY軸付き')}>{t('Tool spindle', '工具主軸')}</span> : <LevelDot level={f.upperY} />)}
            {cell('lowerY', <LevelDot level={f.lowerY} />)}
            {cell('b1', f.b1Kind ? <span>{f.b1Kind === 'turret' ? t('Turret', 'タレット') : t('Tool spindle', '工具主軸')}</span> : <LevelDot level="none" />)}
            {cell(
              'r',
              f.rSpindle === 'none' ? (
                <LevelDot level="none" />
              ) : (
                <span style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}>
                  <LevelDot level={f.rSpindle} /> {f.rSpindleKind === 'Opposed' ? t('Opposed', '対向') : f.rSpindleKind === 'Sub' ? t('Sub', '又兵衛') : '—'}
                </span>
              ),
            )}
            {cell('x3', <LevelDot level={f.x3} />)}
            {cell('ts', <LevelDot level={f.tailstock} />)}
            {cell('pc', <LevelDot level={f.mirror} title={t('Upper turret on the right, lower turret on the left', '上タレットが右、下タレットが左')} />)}
          </tr>
        );
      })}
    </>
  );
}
