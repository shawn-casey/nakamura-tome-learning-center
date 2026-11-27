import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import MachineDiagram, { specFromConfig } from '../components/MachineDiagram';
import { MODELS, MODEL_BY_ID } from '../data/models';
import { FAMILIES } from '../data/series';
import { FILTER_BY_ID, answerName } from '../lib/layout';
import { getBest } from '../lib/storage';
import { modes } from './practice/modes';
import { L, t, tr } from '../i18n';

const SHOWCASE = [
  { id: 'nty3-150v', config: 'std', caption: L('Three turrets, three Y-axes', '3タレット・3つのY軸') },
  { id: 'jx-250', config: 'W', caption: L('Tool spindle + two lower turrets', '工具主軸＋下タレット2台') },
  { id: 'ntj-100', config: 'std', caption: L('Upper turret swivels on B1', '上タレットがB1軸で旋回') },
  { id: 'sc-100x2', config: 'std', caption: L('Sub spindle with X3 + fixed turret', 'X3付きサブ主軸＋固定タレット') },
  { id: 'wt-100v', config: 'std', caption: L('Y on the upper turret only', 'Y軸は上タレットのみ') },
];

const REPRESENTATIVE: Record<string, string> = { one: 'sc-300-2', two: 'wy-250l', three: 'nty3-150v', atc: 'jx-200' };

const QUESTIONS = [
  { q: L('Which machines have X3 on the right spindle?', 'R主軸にX3があるのはどの機種？'), f: 'x3' },
  { q: L('Which turrets swivel on B1?', 'B1軸で旋回するタレットは？'), f: 'b1-turret' },
  { q: L('Which machines have Y on a lower turret?', '下タレットにY軸があるのは？'), f: 'lower-y' },
  { q: L('Which machines have no turret at all?', 'タレットが1台もないのは？'), f: 'no-turret' },
  { q: L('Which machine has no Y-axis anywhere?', 'Y軸がどこにもないのは？'), f: 'no-y' },
  { q: L('Which machines can take a sub spindle?', 'サブ主軸を付けられるのは？'), f: 'sub' },
  { q: L('Which two-turret machines have the upper turret on the right?', '上タレットが右にある2タレット機は？'), f: 'mirror' },
];

function prefersReduced() {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

export default function Home() {
  const [idx, setIdx] = useState(0);
  const paused = useRef(false);
  const [reduced] = useState(prefersReduced);

  useEffect(() => {
    if (reduced) return;
    const t = window.setInterval(() => {
      if (!paused.current) setIdx((i) => (i + 1) % SHOWCASE.length);
    }, 4800);
    return () => window.clearInterval(t);
  }, [reduced]);

  const show = SHOWCASE[idx];
  const showModel = MODEL_BY_ID[show.id];
  const showConfig = showModel.configs.find((c) => c.key === show.config)!;

  return (
    <>
      <section className="hero">
        <div className="wrap">
          <div className="hero-grid">
            <div>
              <h1>{t('Read any Nakamura‑Tome layout', '中村留の機械構成を読み解く')}</h1>
              <p className="lead">
                {t(
                  `Where the turrets sit, which axes each one has, and how to tell the ${MODELS.length} machines in the current lineup apart. Learn the drawing in a few minutes, then practice until you can name a machine from it.`,
                  `タレットの位置、各ユニットの軸、そして現行${MODELS.length}機種の見分け方。数分で図の見方を覚えたら、図から機種名を言えるまで練習しましょう。`,
                )}
              </p>
              <div className="btn-row">
                <Link to="/basics" className="btn btn-primary">
                  {t('Learn the basics', '図の読み方を学ぶ')}
                </Link>
                <Link to="/lineup" className="btn btn-outline-light">
                  {t('Browse the lineup', '機種一覧を見る')}
                </Link>
              </div>
            </div>
            <div
              className="hero-figure"
              onMouseEnter={() => (paused.current = true)}
              onMouseLeave={() => (paused.current = false)}
              onFocus={() => (paused.current = true)}
              onBlur={() => (paused.current = false)}
            >
              <Link to={`/model/${showModel.id}`} aria-label={t(`Open ${showModel.name}`, `${showModel.name}を開く`)} style={{ display: 'block' }}>
                <div key={idx} className="fade-swap">
                  <MachineDiagram
                    spec={specFromConfig(showConfig)}
                    theme="blueprint"
                    title={{ name: (showConfig.optional && showConfig.alias) || showModel.name, sub: tr(show.caption) }}
                  />
                </div>
              </Link>
              <div className="hero-caption">
                <div>
                  <strong>{(showConfig.optional && showConfig.alias) || showModel.name}</strong>
                  <span style={{ marginLeft: 10 }}>{tr(show.caption)}</span>
                </div>
                <div className="hero-dots" role="group" aria-label={t('Choose example', '例を選ぶ')}>
                  {SHOWCASE.map((s, i) => (
                    <button key={s.id} aria-pressed={i === idx} aria-label={MODEL_BY_ID[s.id].name} onClick={() => setIdx(i)} />
                  ))}
                </div>
              </div>
            </div>
          </div>

        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="section-head">
            <h2>{t('Four families', '4つのタイプ')}</h2>
            <p>{t('Start with the family. Count the turrets, then check whether there is a tool spindle up top.', 'まずはタイプから。タレットの数を数え、上に工具主軸があるかを確認します。')}</p>
          </div>
          <div className="family-grid">
            {FAMILIES.map((f) => {
              const rep = MODEL_BY_ID[REPRESENTATIVE[f.id]];
              const n = MODELS.filter((m) => m.family === f.id).length;
              return (
                <Link key={f.id} to={`/lineup?family=${f.id}`} className="card card-link family-card">
                  <MachineDiagram spec={specFromConfig(rep.configs[0])} variant="mini" label={`${tr(f.name)}: ${rep.name}`} />
                  <h3>
                    {tr(f.name)}
                    <small className="tabular">{t(`${n} machines`, `${n}機種`)}</small>
                  </h3>
                  <p>{tr(f.rule)}</p>
                  <div className="chips">
                    {f.series.map((s) => (
                      <span key={s} className="pill">
                        {s === 'NTY3' ? 'NTY³' : s === 'FLEX' ? 'NT-Flex' : s}
                      </span>
                    ))}
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="section-head">
            <h2>{t('Quick answers', '早見表')}</h2>
            <p>
              {t(
                'From the layout data. “op.” means the machine only has it with an option or another spec.',
                '構成データから集計しています。「op.」はオプションまたは別仕様の場合のみ該当するという意味です。',
              )}
            </p>
          </div>
          <div className="qa">
            {QUESTIONS.map(({ q, f }) => {
              const hits = MODELS.map((m) => ({ m, lvl: FILTER_BY_ID[f].test(m) })).filter((x) => x.lvl !== 'none');
              return (
                <div key={f} className="qa-row">
                  <div className="qa-q">{tr(q)}</div>
                  <div className="qa-a">
                    {hits.map(({ m }) => {
                      const a = answerName(m, f);
                      return (
                        <Link key={m.id} to={`/model/${m.id}`}>
                          <span className="pill">
                            {a.name}
                            {a.op && <span className="ax-op">op.</span>}
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                  <Link to={`/lineup?f=${f}`} className="text-link qa-more">
                    {t('Show in lineup', '機種一覧で見る')}
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="section-head">
            <h2>{t('Practice', '練習問題')}</h2>
            <p>{t('Ten questions a round. Scores stay in this browser only.', '1回10問。スコアはこのブラウザにだけ保存されます。')}</p>
          </div>
          <div className="mode-grid">
            {modes().map((m) => {
              const best = getBest(m.id);
              return (
                <Link key={m.id} to={`/practice/${m.id}`} className="card card-link mode-card">
                  <div>
                    <h3>{m.title}</h3>
                    <p>{m.blurb}</p>
                    <div className="best">{best === null ? t('Not played yet', '未挑戦') : t(`Best score ${Math.round(best * 100)}%`, `ベストスコア ${Math.round(best * 100)}%`)}</div>
                  </div>
                  <div className="mode-icon">
                    <MachineDiagram spec={specFromConfig(MODEL_BY_ID[m.icon].configs[0])} variant="mini" label="" />
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}
