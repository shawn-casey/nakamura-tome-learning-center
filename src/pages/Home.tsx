import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import MachineDiagram, { specFromConfig } from '../components/MachineDiagram';
import { MODELS, MODEL_BY_ID } from '../data/models';
import { FAMILIES } from '../data/series';
import { FILTER_BY_ID, answerName } from '../lib/layout';
import { getBest, getLessonDone, getMarks } from '../lib/storage';
import { modes } from './practice/modes';
import { L, t, tr } from '../i18n';

const SHOWCASE = [
  { id: 'nty3-150v', config: 'std', caption: L('Three turrets, three Y-axes', '3タレット・3つのY軸') },
  { id: 'jx-250', config: 'W', caption: L('Tool spindle + two lower turrets', '工具主軸＋下タレット2台') },
  { id: 'ntj-100', config: 'std', caption: L('Upper turret swivels on B1', '上タレットがB1軸で旋回') },
  { id: 'sc-100x2', config: 'std', caption: L('Sub spindle on X2/Z2 + fixed turret', 'X2・Z2軸のR側主軸＋固定タレット') },
  { id: 'wt-100v', config: 'std', caption: L('Y on the upper turret only', 'Y軸は上タレットのみ') },
];

const REPRESENTATIVE: Record<string, string> = { one: 'sc-300-2', two: 'wy-250l', three: 'nty3-150v', atc: 'jx-200' };

const QUESTIONS = [
  { q: L('Which machines have X3 on the right spindle?', 'R側主軸にX軸（X3）がある機種は？'), f: 'x3' },
  { q: L('Which turrets swivel on B1?', 'B1軸で旋回するタレットがある機種は？'), f: 'b1-turret' },
  { q: L('Which machines have Y on a lower turret?', '下タレットにY軸がある機種は？'), f: 'lower-y' },
  { q: L('Which machines have no turret at all?', 'タレットを持たない機種は？'), f: 'no-turret' },
  { q: L('Which machine has no Y-axis anywhere?', 'Y軸を1つも持たない機種は？'), f: 'no-y' },
  { q: L('Which machines can take a sub spindle?', '又兵衛（R側主軸）を付けられる機種は？'), f: 'sub' },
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
              <h1>{t('Learn Nakamura‑Tome, machine by machine', '中村留を、機械から学ぶ')}</h1>
              <p className="lead">
                {t(
                  `Read the layout of all ${MODELS.length} current machines, see how several turrets cut at once, learn the software, and match a customer's part to a machine.`,
                  `現行${MODELS.length}機種の構成の読み方から、複数タレットの同時加工、ソフトウェア、お客様のワークに合う機種選びまでを学べます。`,
                )}
              </p>
              <div className="btn-row">
                <Link to="/basics" className="btn btn-primary">
                  {t('Learn the basics', '図の読み方を学ぶ')}
                </Link>
                <Link to="/cutting" className="btn btn-outline-light">
                  {t('How several turrets cut at once', '複数タレットの同時加工')}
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

      <RolePaths />

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="section-head">
            <h2>{t('Four families', '4つの機種タイプ')}</h2>
            <p>{t('Start with the family. Count the turrets, then check whether there is a tool spindle up top.', 'まずはタイプを見分けます。タレットの数を数え、上部に工具主軸があるかを確認しましょう。')}</p>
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
                '構成データから集計しています。「op.」は、オプションまたは別仕様を選んだ場合に該当することを示します。',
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
                    <div className="best">{best === null ? t('Not played yet', '未挑戦') : t(`Best score ${Math.round(best * 100)}%`, `自己ベスト ${Math.round(best * 100)}%`)}</div>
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

// ---------------------------------------------------------------------------
// Where to start: a short path for each role, with ticks from this browser's progress.
function RolePaths() {
  const marks = getMarks();
  const basics = getLessonDone().length >= 9;
  const cut = [0, 1, 2, 3, 4, 5, 6].every((i) => marks[`cut:${i}`]);
  const soft = ['soft:q1', 'soft:q2', 'soft:q3'].every((k) => marks[k]);
  const step = (to: string, label: string, done: boolean) => ({ to, label, done });
  const roles = [
    {
      id: 'sales',
      title: t('Overseas sales', '海外営業'),
      lead: t('Explain why Nakamura is fast, and turn a customer part into a shortlist.', '中村留が速い理由を説明し、お客様のワークから候補機種を絞り込む。'),
      steps: [
        step('/basics', t('Read a layout', '図の読み方'), basics),
        step('/cutting', t('Cutting with several tools', '複数工具の同時加工'), cut),
        step('/software', t('Software to mention', '提案できるソフトウェア'), soft),
        step('/sales/compare', t('Sales tools', '営業ツール'), Boolean(marks['sales:compare'] || marks['sales:request'])),
      ],
    },
    {
      id: 'apps',
      title: t('Applications', 'アプリケーション'),
      lead: t('Match parts to machines and plan the work between turrets.', 'ワークに機種を合わせ、タレット間の作業配分を考える。'),
      steps: [
        step('/find', t('Find a machine', '機種選定'), Boolean(marks['find:used'])),
        step('/cutting', t('Wait points and balance', '待ち合わせとバランス'), Boolean(marks['cut:5'])),
        step('/software', t('Programming software', 'プログラム作成ソフト'), soft),
      ],
    },
    {
      id: 'service',
      title: t('Service', 'サービス'),
      lead: t('Know every layout and what NT Smart X does on the machine.', 'すべての構成と、機械上のNT Smart Xの機能を知る。'),
      steps: [
        step('/basics', t('Read a layout', '図の読み方'), basics),
        step('/options', t('Options that change the layout', '構成が変わるオプション'), false),
        step('/software', t('NT Smart X functions', 'NT Smart Xの機能'), soft),
      ],
    },
    {
      id: 'customer',
      title: t('Customers', 'お客様'),
      lead: t('Get to know your machine and what it can do.', 'ご自身の機械と、その機械でできることを知る。'),
      steps: [
        step('/lineup', t('Find your machine', '機種を探す'), false),
        step('/cutting', t('How several tools cut at once', '複数工具の同時加工'), cut),
        step('/software', t('Software on your control', '操作盤のソフトウェア'), soft),
      ],
    },
  ];
  return (
    <section className="section">
      <div className="wrap">
        <div className="section-head">
          <h2>{t('Where to start', 'どこから始めるか')}</h2>
          <p>{t('Pick your role for a short path through the Learning Center. Ticks show what you have done in this browser.', '役割を選ぶと、ラーニングセンターを回る短い順路が表示されます。チェックは、このブラウザで済ませた項目です。')}</p>
        </div>
        <div className="roles">
          {roles.map((r) => (
            <article key={r.id} className={`card role role-${r.id}`}>
              <h3>{r.title}</h3>
              <p>{r.lead}</p>
              <ol>
                {r.steps.map((s) => (
                  <li key={s.to + s.label} className={s.done ? 'done' : ''}>
                    <Link to={s.to}>{s.label}</Link>
                  </li>
                ))}
              </ol>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
