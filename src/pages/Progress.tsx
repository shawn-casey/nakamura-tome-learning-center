import { useState } from 'react';
import { Link } from 'react-router-dom';
import logo from '../assets/nt-logo.png';
import { IconCheck } from '../components/icons';
import { t } from '../i18n';
import { getBest, getLessonDone, getMarks, getName, setName } from '../lib/storage';

interface Level {
  id: string;
  title: string;
  what: string;
  to: string;
  parts: { label: string; done: boolean }[];
}

function levels(): Level[] {
  const m = getMarks();
  const basics = getLessonDone().length;
  const bestPractice = Math.max(...['pick', 'type', 'build', 'hunt'].map((k) => getBest(k) ?? 0));
  const cut = [0, 1, 2, 3, 4, 5, 6].filter((i) => m[`cut:${i}`]).length;
  const soft = ['soft:q1', 'soft:q2', 'soft:q3'].filter((k) => m[k]).length;
  return [
    {
      id: 'machines',
      title: t('Level 1 · Machines', 'レベル1・機械'),
      what: t('Read any layout drawing and name the machine.', '構成図を読み、機種名が分かる。'),
      to: '/basics',
      parts: [
        { label: t(`Basics: ${Math.min(basics, 9)} of 9 steps`, `図の読み方：9ステップ中${Math.min(basics, 9)}`), done: basics >= 9 },
        { label: t(`Practice: best ${Math.round(bestPractice * 100)}% (70% to pass)`, `練習問題：最高${Math.round(bestPractice * 100)}%（合格70%）`), done: bestPractice >= 0.7 },
      ],
    },
    {
      id: 'cutting',
      title: t('Level 2 · Cutting', 'レベル2・加工'),
      what: t('Explain simultaneous, balanced and superimposed cutting.', '同時加工・バランスカット・重畳加工を説明できる。'),
      to: '/cutting',
      parts: [{ label: t(`Cutting: ${cut} of 7 steps`, `加工：7ステップ中${cut}`), done: cut >= 7 }],
    },
    {
      id: 'software',
      title: t('Level 3 · Software', 'レベル3・ソフトウェア'),
      what: t('Match a customer problem to the right Nakamura function.', 'お客様の課題に合う中村留の機能を選べる。'),
      to: '/software',
      parts: [{ label: t(`Software check: ${soft} of 3`, `ソフトウェア確認問題：3問中${soft}`), done: soft >= 3 }],
    },
    {
      id: 'apply',
      title: t('Level 4 · Proposals', 'レベル4・提案'),
      what: t('Shortlist machines for a part and prepare a time study request.', 'ワークに合う機種を絞り込み、加工検討依頼を準備できる。'),
      to: '/find',
      parts: [
        { label: t('Used Find a machine', '機種選定を使った'), done: Boolean(m['find:used']) },
        { label: t('Compared machines or filled a request sheet', '機種比較または加工検討依頼書を作成した'), done: Boolean(m['sales:compare'] || m['sales:request']) },
      ],
    },
  ];
}

export default function Progress() {
  const [LV] = useState(levels);
  const [name, setNameState] = useState(getName);
  const [today] = useState(() => new Date().toISOString().slice(0, 10));
  const passed = LV.filter((l) => l.parts.every((p) => p.done));
  return (
    <div className="wrap" style={{ paddingBottom: 72 }}>
      <div className="page-head no-print">
        <h1>{t('Progress and certificate', '進捗と修了証')}</h1>
        <p className="lead">
          {t(
            'Four levels. Progress is kept in this browser only, so each person sees their own. Finish a level to add it to your certificate.',
            '4つのレベルがあります。進捗はこのブラウザにだけ保存されるため、表示されるのは自分の進捗です。レベルを修了すると修了証に加わります。',
          )}
        </p>
      </div>
      <div className="lvl-grid no-print">
        {LV.map((l) => {
          const ok = l.parts.every((p) => p.done);
          return (
            <article key={l.id} className={`card lvl${ok ? ' lvl-done' : ''}`}>
              <header>
                <h2>{l.title}</h2>
                {ok && <span className="lvl-badge"><IconCheck size={13} />{t('Done', '修了')}</span>}
              </header>
              <p>{l.what}</p>
              <ul>
                {l.parts.map((p) => (
                  <li key={p.label} className={p.done ? 'ok' : ''}>{p.label}</li>
                ))}
              </ul>
              {!ok && (
                <Link to={l.to} className="btn btn-secondary btn-sm">
                  {t('Continue', '続ける')}
                </Link>
              )}
            </article>
          );
        })}
      </div>

      <section className="cert-wrap">
        <div className="no-print cert-tools">
          <label className="field">
            <span>{t('Name on the certificate', '修了証に載せる名前')}</span>
            <input
              value={name}
              onChange={(e) => {
                setNameState(e.target.value);
                setName(e.target.value);
              }}
            />
          </label>
          <button className="btn btn-primary" disabled={!passed.length || !name.trim()} onClick={() => window.print()}>
            {t('Print certificate', '修了証を印刷')}
          </button>
        </div>
        <div className={`cert${passed.length ? '' : ' cert-empty'}`}>
          <img src={logo} alt="Nakamura-Tome" width={196} height={31} />
          <p className="cert-kicker">Learning Center · ラーニングセンター</p>
          <h2>{t('Certificate of completion', '修了証')}</h2>
          <p className="cert-name">{name.trim() || t('Your name', '氏名')}</p>
          <p>{t('has completed the following Learning Center levels:', '以下のラーニングセンターのレベルを修了しました。')}</p>
          <ul>
            {passed.length ? passed.map((l) => <li key={l.id}>{l.title}</li>) : <li>{t('No level finished yet', 'まだ修了したレベルはありません')}</li>}
          </ul>
          <p className="cert-date">{today}</p>
        </div>
      </section>
    </div>
  );
}
