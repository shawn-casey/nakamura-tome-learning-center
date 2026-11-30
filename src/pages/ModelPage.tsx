import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AxisText } from '../components/bits';
import CatcherMap, { CatcherKey } from '../components/CatcherMap';
import { IconNext, IconPrev } from '../components/icons';
import MachineDiagram, { specFromConfig } from '../components/MachineDiagram';
import { MODELS, MODEL_BY_ID } from '../data/models';
import { CATCHERS, CATCHER_INFO } from '../data/options';
import { FAMILY_BY_ID, SERIES_BY_ID } from '../data/series';
import type { Axis, Config, Model, ModelOption } from '../data/types';
import { baseRight, baseUnits, chNum, describeUnit, features, modelsMatching, signature } from '../lib/layout';
import { L, joinList, t, tr } from '../i18n';

interface Active {
  focus: string[];
  motion: string | null;
}

function legendItems(config: Config) {
  const items: { key: string; label: React.ReactNode; active: Active }[] = [];
  for (const u of config.units) {
    const ch = u.ch;
    if (!ch) {
      items.push({ key: 'fixed', label: <strong>{t('Fixed turret, index only', '割出し専用の固定タレット')}</strong>, active: { focus: ['fixed', 'units'], motion: null } });
      continue;
    }
    const all = (['X', 'Y', 'Z'] as Axis[]).filter((a) => u.axes.includes(a) || u.optionalAxes?.includes(a));
    items.push({ key: ch, label: <strong>{ch}</strong>, active: { focus: [ch], motion: null } });
    for (const a of all) {
      items.push({
        key: `${ch}.${a}`,
        label: (
          <span className={`ax ax-${a.toLowerCase()}`}>
            {a}
            {chNum(ch)}
            {u.optionalAxes?.includes(a) && <span className="ax-op">op.</span>}
          </span>
        ),
        active: { focus: [`${ch}.${a}`], motion: `${ch}.${a}` },
      });
    }
    if (u.type === 'tool-spindle' || u.type === 'b-turret') {
      items.push({ key: `${ch}.B1`, label: <span className="ax ax-b">B1</span>, active: { focus: [`${ch}.B1`], motion: 'B1' } });
    }
  }
  if (config.right.spindle !== 'none') {
    const z = config.right.zLabel ?? (config.right.spindle === 'sub' ? 'B' : 'B2');
    items.push({ key: 'R', label: <strong>{config.right.spindle === 'sub' ? t('Sub spindle', '又兵衛') : t('R-spindle', 'R側主軸')}</strong>, active: { focus: ['R'], motion: null } });
    items.push({ key: 'B2', label: <span className="ax ax-z">{z}</span>, active: { focus: ['B2'], motion: 'B2' } });
    if (config.right.x3) items.push({ key: 'X3', label: <span className="ax ax-x">X3</span>, active: { focus: ['X3'], motion: 'X3' } });
  }
  return items;
}

/** Everything that changes this machine's layout, standard or optional. */
function optionRows(m: Model): ModelOption[] {
  const f = features(m);
  const rows: ModelOption[] = [];
  const flexPlus = m.id === 'nt-flex' ? L('NT-Flex+ spec', 'NT-Flex+仕様') : undefined;
  if (f.upperY === 'op') rows.push({ name: L('Y-axis on the upper turret', '上タレットのY軸'), level: 'op' });
  if (f.lowerY === 'op') rows.push({ name: L('Y-axis on the lower turret', '下タレットのY軸'), level: 'op', note: flexPlus });
  if (f.x3 === 'op') rows.push({ name: L('X-axis on the right spindle (X3)', 'R側主軸のX軸（X3）'), level: 'op', note: flexPlus });
  if (f.rSpindleKind === 'Sub') rows.push({ name: L('Sub spindle', '又兵衛（R側主軸）'), level: f.rSpindle === 'std' ? 'std' : 'op' });
  if (f.turretCount.includes('op.')) rows.push({ name: L('Second lower turret', '2台目の下タレット'), level: 'op', note: L('JX-250W', 'JX-250W') });
  const manual = m.options ?? [];
  if (f.tailstock !== 'none' && !manual.some((o) => o.tailstock))
    rows.push({ name: L('Tailstock', 'テールストック'), level: f.tailstock === 'std' ? 'std' : 'op' });
  return [...rows, ...manual];
}

export default function ModelPage() {
  const { id } = useParams();
  const model = id ? MODEL_BY_ID[id] : undefined;
  const [cfgIdx, setCfgIdx] = useState(0);
  const [hover, setHover] = useState<Active | null>(null);
  const [pinned, setPinned] = useState<string | null>(null);

  if (!model) {
    return (
      <div className="wrap section">
        <h1>{t('Not in the lineup', '機種一覧にありません')}</h1>
        <p className="lead" style={{ marginTop: 12 }}>
          <Link to="/lineup">{t('Back to the lineup', '機種一覧に戻る')}</Link>
        </p>
      </div>
    );
  }

  const config = model.configs[Math.min(cfgIdx, model.configs.length - 1)];
  const family = FAMILY_BY_ID[model.family];
  const series = SERIES_BY_ID[model.series];
  const items = legendItems(config);
  const pinnedItem = items.find((it) => it.key === pinned);
  const active = hover ?? pinnedItem?.active ?? null;

  const sig = signature(baseUnits(config), baseRight(config));
  const same = modelsMatching(sig).filter((m) => m.modelId !== model.id);
  const siblings = MODELS.filter((m) => m.series === model.series && m.id !== model.id);
  const idx = MODELS.findIndex((m) => m.id === model.id);
  const prev = MODELS[(idx - 1 + MODELS.length) % MODELS.length];
  const next = MODELS[(idx + 1) % MODELS.length];
  const catchers = CATCHERS[model.id];

  return (
    <div className="wrap" style={{ paddingTop: 36, paddingBottom: 72 }}>
      <nav className="crumbs" aria-label={t('Breadcrumb', 'パンくずリスト')}>
        <Link to="/lineup">{t('Lineup', '機種一覧')}</Link>
        <span>/</span>
        <Link to={`/lineup?family=${model.family}`}>{tr(family.name)}</Link>
        <span>/</span>
        <span>{series.name}</span>
      </nav>

      <div className="model-head">
        <div>
          <h1>
            {model.name}
            {model.isNew && <span className="pill pill-new">{t('New', '新機種')}</span>}
          </h1>
          <p className="lead">{tr(model.summary)}</p>
          {(t(model.tagline, model.taglineJa ?? model.tagline)) && (
            <p className="tagline">
              <q>{t(model.tagline, model.taglineJa ?? model.tagline)}</q>
              <span className="tagline-src">{model.taglineJa ? t('nakamura-tome.com', 'nakamura-tome.co.jp') : 'nakamura-tome.com'}</span>
            </p>
          )}
        </div>
        {model.isNew && <span className="pill pill-outline">{tr(model.isNew)}</span>}
      </div>

      {model.configs.length > 1 && (
        <div style={{ marginTop: 24 }}>
          <div className="seg" role="group" aria-label={t('Choose a spec', '仕様を選ぶ')}>
            {model.configs.map((c, i) => (
              <button
                key={c.key}
                aria-pressed={i === cfgIdx}
                onClick={() => {
                  setCfgIdx(i);
                  setPinned(null);
                }}
              >
                {tr(c.label)}
                {c.optional && !c.label.en.includes('op.') && <span className="ax-op" style={{ marginLeft: 6 }}>{i === 0 ? '' : t('alt.', '別仕様')}</span>}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="model-layout">
        <div className="card diagram-card sticky-figure">
          <MachineDiagram
            spec={specFromConfig(config)}
            title={{ name: model.name, sub: t(`${family.name.en}, ${config.label.en.toLowerCase()}`, `${family.name.ja}・${config.label.ja}`) }}
            focus={active?.focus ?? null}
            motion={active?.motion ?? null}
          />
          <div className="legend" role="group" aria-label={t('Highlight part of the layout', '構成の一部を強調表示する')} onMouseLeave={() => setHover(null)}>
            {items.map((it) => (
              <button
                key={it.key}
                className="legend-chip"
                aria-pressed={pinned === it.key}
                onMouseEnter={() => setHover(it.active)}
                onFocus={() => setHover(it.active)}
                onBlur={() => setHover(null)}
                onClick={() => setPinned((p) => (p === it.key ? null : it.key))}
              >
                {it.label}
              </button>
            ))}
          </div>
          <p className="legend-hint">{t('Hover or tap an axis to see how that unit moves.', '軸の名前にカーソルを合わせる（またはタップする）と、そのユニットの動きを表示します。')}</p>
          {config.note && <p className="note">{tr(config.note)}</p>}
        </div>

        <aside className="panel">
          <section className="panel-sec">
            <h4>{t('Remember it', '覚え方')}</h4>
            <p className="remember">{tr(model.remember)}</p>
          </section>

          <section className="panel-sec">
            <h4>{t('Axis map', '軸の構成')}</h4>
            <table className="axis-table">
              <thead>
                <tr>
                  <th>{t('Unit', '系統')}</th>
                  <th>{t('Where', '位置')}</th>
                  <th>{t('Axes', '軸')}</th>
                </tr>
              </thead>
              <tbody>
                {config.units.map((u, i) => (
                  <tr key={i}>
                    <td>{u.ch ?? (u.type === 'fixed-turret' ? t('Fixed', '固定') : '')}</td>
                    <td>{describeUnit({ ...u, axes: u.axes })}</td>
                    <td>
                      {u.type === 'fixed-turret' ? (
                        <span className="muted">{t('Indexes only', '割出しのみ')}</span>
                      ) : (
                        <AxisText axes={u.axes} opt={u.optionalAxes} ch={u.ch} />
                      )}
                      {(u.type === 'tool-spindle' || u.type === 'b-turret') && <span className="ax ax-b">B1</span>}
                    </td>
                  </tr>
                ))}
                <tr>
                  <td>R</td>
                  <td>
                    {config.right.spindle === 'opposed'
                      ? t('Opposed spindle', '対向主軸（R側主軸）')
                      : config.right.spindle === 'sub'
                        ? t(`Sub spindle${config.optional ? ' (op.)' : ''}`, `又兵衛（R側主軸）${config.optional ? '（op.）' : ''}`)
                        : config.right.tailstock
                          ? t(`Tailstock${config.right.tailstock === 'op' ? ' (op.)' : ''}`, `テールストック${config.right.tailstock === 'op' ? '（op.）' : ''}`)
                          : t('Nothing', 'なし')}
                  </td>
                  <td>
                    {config.right.spindle !== 'none' ? (
                      <>
                        <span className="ax ax-z" style={{ marginRight: 8 }}>
                          {config.right.zLabel ?? (config.right.spindle === 'sub' ? 'B' : 'B2')}
                        </span>
                        {config.right.x3 && <span className="ax ax-x">X3{config.right.x3 === 'op' && <span className="ax-op">op.</span>}</span>}
                      </>
                    ) : (
                      <span className="muted">{t('None', 'なし')}</span>
                    )}
                  </td>
                </tr>
                {config.right.spindle !== 'none' && config.right.tailstock && (
                  <tr>
                    <td>TS</td>
                    <td>{t('NC tailstock', 'NCテールストック')}{config.right.tailstock === 'op' ? t(' (op.)', '（op.）') : ''}</td>
                    <td>
                      <span className="muted">{t('None', 'なし')}</span>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </section>

          {optionRows(model).length > 0 && (
            <section className="panel-sec">
              <h4>{t('Layout options', '構成に関わるオプション')}</h4>
              <ul className="opt-list">
                {optionRows(model).map((o) => (
                  <li key={o.name.en}>
                    <div>
                      {tr(o.name)}
                      {o.note && <div className="muted small">{tr(o.note)}</div>}
                    </div>
                    <span className={`level level-${o.level}`}>{o.level === 'std' ? t('Standard', '標準') : t('Option', 'オプション')}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {catchers && (
            <section className="panel-sec">
              <h4>{t('Parts catchers', 'パーツキャッチャ')}</h4>
              <CatcherMap
                config={config}
                items={catchers.items}
                label={t(`Where the parts catchers sit on the ${model.name}`, `${model.name}のパーツキャッチャの位置`)}
              />
              <ul className="catcher-list">
                {catchers.items.map((c, i) => (
                  <li key={i}>
                    <CatcherKey kind={c.kind} />
                    <div>
                      {tr(CATCHER_INFO[c.kind].name)}
                      {c.std && <span className="level level-std" style={{ marginLeft: 8 }}>{t('Standard', '標準')}</span>}
                      {c.note && <div className="muted small">{tr(c.note)}</div>}
                    </div>
                  </li>
                ))}
              </ul>
              <p className="muted small">
                {catchers.predecessor
                  ? t(
                      `Not in the Options Guide yet. Shown from the ${catchers.guideName} it replaces; confirm before quoting.`,
                      `オプション説明書にはまだ記載がないため、前機種${catchers.guideName}の内容を表示しています。見積の前に確認してください。`,
                    )
                  : t('From the Options Guide Ver.4.0.', 'オプション説明書 Ver.4.0 による。')}{' '}
                <Link to="/options" className="text-link">
                  {t('What each catcher does', '各パーツキャッチャの説明')}
                </Link>
              </p>
            </section>
          )}

          <section className="panel-sec">
            <h4>{t('Same layout', '同じ構成の機種')}</h4>
            {same.length ? (
              <div className="link-list">
                {same.map((s) => (
                  <Link key={s.modelId} to={`/model/${s.modelId}`}>
                    <span className="pill">
                      {MODEL_BY_ID[s.modelId].name}
                      {s.viaOption && (
                        <span className="ax-op">
                          {t(`with ${joinList(s.notes.map((n) => tr(n)))}`, `${joinList(s.notes.map((n) => tr(n)))}で該当`)}
                        </span>
                      )}
                    </span>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="muted">{t('No other machine has exactly this layout.', 'まったく同じ構成の機種はほかにありません。')}</p>
            )}
            {siblings.length > 0 && (
              <>
                <h4 style={{ marginTop: 20 }}>{t(`Rest of the ${series.name} series`, `${series.name}シリーズのほかの機種`)}</h4>
                <div className="link-list">
                  {siblings.map((s) => (
                    <Link key={s.id} to={`/model/${s.id}`}>
                      <span className="pill pill-outline">{s.name}</span>
                    </Link>
                  ))}
                </div>
              </>
            )}
          </section>

          <section className="panel-sec">
            <h4>{t('Sources', '出典')}</h4>
            <ul className="sources">
              {model.sources.map((s) => (
                <li key={s.label.en}>
                  {s.url ? (
                    <a href={s.url} target="_blank" rel="noreferrer">
                      {tr(s.label)}
                    </a>
                  ) : (
                    tr(s.label)
                  )}
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>

      <div className="pager">
        <Link to={`/model/${prev.id}`} className="pager-link">
          <IconPrev size={18} />
          <span>
            <small>{t('Previous', '前へ')}</small>
            <strong>{prev.name}</strong>
          </span>
        </Link>
        <Link to={`/model/${next.id}`} className="pager-link pager-next">
          <span>
            <small>{t('Next', '次へ')}</small>
            <strong>{next.name}</strong>
          </span>
          <IconNext size={18} />
        </Link>
      </div>
    </div>
  );
}
