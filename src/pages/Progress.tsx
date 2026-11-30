import { useState } from 'react';
import { Link } from 'react-router-dom';
import { t } from '../i18n';
import { getBest, getLessonDone, getMarks } from '../lib/storage';
import { CUT_STEP_IDS } from '../data/cutting';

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
  const cut = CUT_STEP_IDS.filter((id) => m[`cut:${id}`]).length;
  const cutTotal = CUT_STEP_IDS.length;
  const soft = ['soft:q1', 'soft:q2', 'soft:q3'].filter((k) => m[k]).length;
  return [
    {
      id: 'machines',
      title: t('Machines', '機械'),
      what: t('Read any layout drawing and name the machine.', '構成図を読み、機種名が分かる。'),
      to: '/basics',
      parts: [
        { label: t(`Basics: ${Math.min(basics, 9)} of 9 steps read`, `図の読み方：9ステップ中${Math.min(basics, 9)}を確認`), done: basics >= 9 },
        { label: bestPractice > 0 ? t(`Practice: tried (best round ${Math.round(bestPractice * 100)}%)`, `練習問題：挑戦済み（最高${Math.round(bestPractice * 100)}%）`) : t('Practice: not tried yet', '練習問題：まだ挑戦していません'), done: bestPractice > 0 },
      ],
    },
    {
      id: 'cutting',
      title: t('Cutting', '加工'),
      what: t('Explain how a turret holds and drives its tools, and simultaneous, balanced and superimposed cutting.', 'タレットの工具の付き方と回り方、同時加工・バランスカット・重畳加工を説明できる。'),
      to: '/cutting',
      parts: [{ label: t(`Cutting: ${cut} of ${cutTotal} steps read`, `加工：${cutTotal}ステップ中${cut}を確認`), done: cut >= cutTotal }],
    },
    {
      id: 'software',
      title: t('Software', 'ソフトウェア'),
      what: t('Match a customer problem to the right Nakamura function.', 'お客様の課題に合う中村留の機能を選べる。'),
      to: '/software',
      parts: [{ label: t(`Software questions: ${soft} of 3 tried`, `ソフトウェアの確認問題：3問中${soft}に回答`), done: soft >= 3 }],
    },
    {
      id: 'apply',
      title: t('Proposals', '提案'),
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
  return (
    <div className="wrap" style={{ paddingBottom: 72 }}>
      <div className="page-head">
        <h1>{t('Your progress', '学習の進み具合')}</h1>
        <p className="lead">
          {t(
            'What you have covered so far. It is kept in this browser only, so each person sees their own. Nothing here is graded; go through whatever is useful to you.',
            'これまでに見た内容です。このブラウザにだけ保存されるため、表示されるのは自分の進み具合です。採点や合格基準はありません。役に立つところから進めてください。',
          )}
        </p>
      </div>
      <div className="lvl-grid">
        {LV.map((l) => (
          <article key={l.id} className="card lvl">
            <header>
              <h2>{l.title}</h2>
            </header>
            <p>{l.what}</p>
            <ul>
              {l.parts.map((p) => (
                <li key={p.label} className={p.done ? 'ok' : ''}>{p.label}</li>
              ))}
            </ul>
            <Link to={l.to} className="btn btn-secondary btn-sm">
              {t('Open', '開く')}
            </Link>
          </article>
        ))}
      </div>
    </div>
  );
}
