import { useState } from 'react';
import { Link } from 'react-router-dom';
import QuickCheck from '../components/QuickCheck';
import { IconNext } from '../components/icons';
import { KIND_LABEL, SOFT_GROUPS, SOFTWARE } from '../data/software';
import { t, tr } from '../i18n';
import { getMarks, mark } from '../lib/storage';

function checks() {
  return [
    {
      id: 'soft:q1',
      question: t('A customer machines long shafts and fights stringy chips on a box-way machine. Which function fits?', '角スライド機で長い切粉に困っているお客様。合う機能はどれですか？'),
      options: ['Triangle Cut', 'NT Smart Sign', 'Protona'],
      answer: 0,
      explain: t('Triangle Cut breaks chips by moving the tool in small triangles, and it works on box-way machines too.', 'トライアングルカットは工具を小さな三角形に動かして切粉を分断し、角スライド機にも使えます。'),
    },
    {
      id: 'soft:q2',
      question: t('Which one writes an NC program from a 3D model in about a minute?', '3Dモデルから約1分でNCプログラムを作るのはどれですか？'),
      options: ['NT Work Navigator', '3D Smart Pro AI', 'Airbag'],
      answer: 1,
      explain: t('3D Smart Pro AI reads the 3D CAD model and works out tools, paths, conditions and process order.', '3D Smart Pro AIは3D CADモデルを読み込み、工具・パス・条件・工程順序を解析します。'),
    },
    {
      id: 'soft:q3',
      question: t('Sizes drift during warm-up. What does Nakamura offer?', '暖機中に寸法がずれる。中村留の答えは？'),
      options: ['ChronoCut', 'NT Thermo Navigator AI', 'RoboSync'],
      answer: 1,
      explain: t('NT Thermo Navigator AI compensates for thermal growth; on the V series it uses temperatures from the whole machine.', 'NT Thermo Navigator AIが熱変位を補正します。Vシリーズでは機械全体の温度情報を使います。'),
    },
  ];
}

export default function Software() {
  const [marks, setMarks] = useState(() => getMarks());
  const [Q] = useState(checks);
  const solved = Q.filter((q) => marks[q.id]).length;
  return (
    <div className="wrap" style={{ paddingBottom: 72 }}>
      <div className="page-head">
        <h1>{t('Software and solutions', 'ソフトウェアとソリューション')}</h1>
        <p className="lead">
          {t(
            'What each Nakamura function does and the problem it prevents. From public catalogs, press releases and distributor pages.',
            '中村留の各機能について、何をするのか、何を防ぐのかをまとめました。公開されているカタログ、プレスリリース、販売店のページをもとにしています。',
          )}
        </p>
        <nav className="toc" aria-label={t('Groups', 'グループ')}>
          {SOFT_GROUPS.map((g) => (
            <a key={g.id} href={`#sw-${g.id}`} onClick={(e) => { e.preventDefault(); document.getElementById(`sw-${g.id}`)?.scrollIntoView({ behavior: 'smooth' }); }}>
              {tr(g.name)}
            </a>
          ))}
        </nav>
      </div>

      {SOFT_GROUPS.map((g) => (
        <section key={g.id} id={`sw-${g.id}`} className="sw-group">
          <div className="section-head">
            <h2>{tr(g.name)}</h2>
            <p>{tr(g.lead)}</p>
          </div>
          <div className="sw-grid">
            {SOFTWARE.filter((s) => s.group === g.id).map((s) => (
              <article key={s.id} className="card sw-card">
                <header>
                  <h3>{tr(s.name)}</h3>
                  <span className={`sw-kind sw-kind-${s.kind}`}>{tr(KIND_LABEL[s.kind])}</span>
                </header>
                <dl>
                  <dt>{t('What it does', '機能')}</dt>
                  <dd>{tr(s.what)}</dd>
                  <dt>{t('Prevents', '防ぐこと')}</dt>
                  <dd>{tr(s.prevents)}</dd>
                  {s.where && (
                    <>
                      <dt>{t('Where', '対象')}</dt>
                      <dd>{tr(s.where)}</dd>
                    </>
                  )}
                </dl>
                {s.training && (
                  <a className="sw-train" href={`${s.training.url}?lang=${t('en', 'ja')}`} target="_blank" rel="noreferrer">
                    {tr(s.training.label)}
                  </a>
                )}
                <a className="sw-src" href={s.src.url} target="_blank" rel="noreferrer">
                  {t('Source: ', '出典：')}
                  {s.src.label}
                </a>
              </article>
            ))}
          </div>
        </section>
      ))}

      <section className="sw-group">
        <div className="section-head">
          <h2>{t('Check yourself', '確認問題')}</h2>
          <p>{t(`${solved} of ${Q.length} answered correctly.`, `${Q.length}問中${solved}問正解。`)}</p>
        </div>
        <div className="sw-checks">
          {Q.map((q) => (
            <QuickCheck
              key={q.id}
              question={q.question}
              options={q.options}
              answer={q.answer}
              explain={q.explain}
              onSolved={() => {
                mark(q.id);
                setMarks(getMarks());
              }}
            />
          ))}
        </div>
        <div className="btn-row" style={{ marginTop: 24 }}>
          <Link to="/find" className="btn btn-primary">
            {t('Find a machine for a part', 'ワークに合う機種を探す')}
            <IconNext />
          </Link>
        </div>
      </section>
    </div>
  );
}
