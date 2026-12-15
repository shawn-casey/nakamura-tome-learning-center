import { useState, type ReactNode } from 'react';
import SpecSearch from './SpecSearch';
import { Link, useParams } from 'react-router-dom';
import MachineDiagram, { specFromConfig } from '../components/MachineDiagram';
import { familyName } from '../components/bits';
import { MODEL_BY_ID, MODELS } from '../data/models';
import { FAMILIES } from '../data/series';
import { SPECS } from '../data/specs';
import type { Model } from '../data/types';
import { isJa, t, tr } from '../i18n';
import { layoutSentence } from '../lib/explain';
import { features, baseVariant } from '../lib/layout';
import { getKV, mark, setKV } from '../lib/storage';

const sizeText = (id: string) => {
  const s = SPECS[id];
  if (!s || s.maxDia === null) return '—';
  return `Ø${s.maxDia} × ${s.maxLen} mm`;
};
const barText = (id: string) => {
  const s = SPECS[id];
  if (!s || s.bar === null) return '—';
  return `Ø${s.bar}${s.barOp ? ` (op. Ø${s.barOp})` : ''}`;
};
const tagline = (m: Model) => (isJa() && m.taglineJa ? m.taglineJa : m.tagline ?? '');
const lvText = (l: 'std' | 'op' | 'none') => (l === 'std' ? t('Std', '標準') : l === 'op' ? t('Op.', 'op.') : '—');

// ---------------------------------------------------------------------------
function Compare() {
  const [ids, setIds] = useState<string[]>(() => (getKV('cmp.ids') ?? 'wy-100v,nty3-100v,jx-200').split(','));
  const set = (i: number, id: string) => {
    const next = [...ids];
    next[i] = id;
    setIds(next);
    setKV('cmp.ids', next.join(','));
    mark('sales:compare');
  };
  const ms = ids.map((id) => MODEL_BY_ID[id]).filter(Boolean);
  const rows: { label: string; cell: (m: Model) => ReactNode }[] = [
    { label: t('Family', 'タイプ'), cell: (m) => familyName(m) },
    { label: t('Layout', '構成'), cell: (m) => layoutSentence(baseVariant(m)) },
    { label: t('Max turning Ø × length', '最大加工径×長さ'), cell: (m) => sizeText(m.id) },
    { label: t('Bar capacity (L)', 'バー能力（L側）'), cell: (m) => barText(m.id) },
    { label: t('Chuck', 'チャック'), cell: (m) => SPECS[m.id]?.chuck ?? '—' },
    { label: t('Turrets', 'タレット数'), cell: (m) => features(m).turretCount },
    { label: t('Y-axes (standard)', 'Y軸（標準）'), cell: (m) => String(features(m).yCount) },
    { label: t('B-axis', 'B軸'), cell: (m) => lvText(features(m).b1) },
    { label: t('R-spindle', 'R側主軸'), cell: (m) => lvText(features(m).rSpindle) },
    { label: t('Tailstock', 'テールストック'), cell: (m) => lvText(features(m).tailstock) },
    { label: t('Catch copy', 'キャッチコピー'), cell: (m) => tagline(m) || '—' },
    { label: t('Remember', '覚え方'), cell: (m) => tr(m.remember) },
  ];
  return (
    <>
      <p className="lead">{t('Pick up to three machines to put side by side. Sizes from the General Catalog E0701 and distributor spec pages.', '最大3機種を並べて比較できます。サイズは総合カタログE0701と販売店の仕様ページによります。')}</p>
      <div className="cmp-wrap">
        <table className="cmp">
          <thead>
            <tr>
              <th />
              {[0, 1, 2].map((i) => (
                <th key={i}>
                  <select value={ids[i] ?? ''} onChange={(e) => set(i, e.target.value)} aria-label={t(`Machine ${i + 1}`, `機種${i + 1}`)}>
                    {FAMILIES.map((f) => (
                      <optgroup key={f.id} label={tr(f.name)}>
                        {MODELS.filter((m) => m.family === f.id).map((m) => (
                          <option key={m.id} value={m.id}>{m.name}</option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              <th />
              {ms.map((m) => (
                <td key={m.id} className="cmp-fig">
                  <MachineDiagram spec={specFromConfig(m.configs[0])} variant="mini" />
                  <Link to={`/model/${m.id}`}>{t('Model page', '機種ページ')}</Link>
                </td>
              ))}
            </tr>
            {rows.map((r) => (
              <tr key={r.label}>
                <th>{r.label}</th>
                {ms.map((m) => (
                  <td key={m.id}>{r.cell(m)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

// ---------------------------------------------------------------------------
function pitchText(m: Model, lang: 'en' | 'ja') {
  const tag = lang === 'ja' ? m.taglineJa ?? m.tagline : m.tagline;
  const size = SPECS[m.id]?.maxDia ? (lang === 'ja' ? `最大加工径Ø${SPECS[m.id].maxDia}、最大加工長さ${SPECS[m.id].maxLen}mm、バー能力${barText(m.id)}` : `Max turning Ø${SPECS[m.id].maxDia} × ${SPECS[m.id].maxLen} mm, bar ${barText(m.id)}`) : '';
  return [`Nakamura-Tome ${m.name}${tag ? ` — ${tag}` : ''}`, m.summary[lang], size].filter(Boolean).join('\n');
}

function Pitch() {
  const [copied, setCopied] = useState('');
  const copy = async (m: Model, lang: 'en' | 'ja') => {
    try {
      await navigator.clipboard.writeText(pitchText(m, lang));
      setCopied(`${m.id}-${lang}`);
      mark('sales:pitch');
      setTimeout(() => setCopied(''), 1600);
    } catch {
      setCopied('');
    }
  };
  return (
    <>
      <p className="lead">{t('One short introduction per machine, ready to paste into an email to a distributor or customer, in English or Japanese.', '機種ごとの短い紹介文です。販売店やお客様へのメールに、英語・日本語どちらでも貼り付けられます。')}</p>
      {FAMILIES.map((f) => (
        <section key={f.id} className="pitch-group">
          <h2>{tr(f.name)}</h2>
          <div className="pitch-grid">
            {MODELS.filter((m) => m.family === f.id).map((m) => (
              <article key={m.id} className="card pitch">
                <h3>
                  <Link to={`/model/${m.id}`}>{m.name}</Link>
                </h3>
                {tagline(m) && <p className="tagline-sm">“{tagline(m)}”</p>}
                <p>{tr(m.summary)}</p>
                <p className="muted">{sizeText(m.id)} · {t('bar', 'バー')} {barText(m.id)}</p>
                <div className="btn-row">
                  <button className="btn btn-sm btn-secondary" onClick={() => copy(m, 'en')}>{copied === `${m.id}-en` ? t('Copied', 'コピーしました') : t('Copy English', '英語でコピー')}</button>
                  <button className="btn btn-sm btn-secondary" onClick={() => copy(m, 'ja')}>{copied === `${m.id}-ja` ? t('Copied', 'コピーしました') : t('Copy Japanese', '日本語でコピー')}</button>
                </div>
              </article>
            ))}
          </div>
        </section>
      ))}
    </>
  );
}

// ---------------------------------------------------------------------------
const NEWS: { date: string; en: string; ja: string; url: string }[] = [
  { date: '2026-07', en: 'JX-50 launched: compact ATC-type multitasking machine with opposed spindles (on sale Jul 1).', ja: 'JX-50発売：対向2スピンドルの省スペースATC型複合加工機（7月1日発売）。', url: 'https://monoist.itmedia.co.jp/mn/spv/2607/01/news044.html' },
  { date: '2025-10', en: 'NT-Flex+ on sale: X on the R-spindle and Y on the lower turret for three tools cutting at once.', ja: 'NT-Flex+発売：R側主軸にX軸、下タレットにY軸を追加し、3本の工具で同時加工。', url: 'https://monoist.itmedia.co.jp/mn/articles/2508/19/news048.html' },
  { date: '2025-10', en: 'RoboSync Type D: built-in work stocker and automatic changeover rack.', ja: 'RoboSync TypeD：ワークストッカーと自動交換用ラックを内蔵。', url: 'https://monoist.itmedia.co.jp/mn/spv/2509/18/news036.html' },
  { date: '2025-06', en: 'Protona conversational programming, standard on NT-Flex first.', ja: '対話型ソフトProtona、まずNT-Flexに標準搭載。', url: 'https://monoist.itmedia.co.jp/mn/spv/2506/27/news036.html' },
  { date: '2025-05', en: 'Dr. Tool adds tool wear detection.', ja: 'Dr. Toolに摩耗検知機能を追加。', url: 'https://monoist.itmedia.co.jp/mn/articles/2505/30/news092.html' },
  { date: '2024-11', en: 'NT-Flex launched at JIMTOF 2024: "100 kinds of parts in a small space".', ja: 'NT-FlexをJIMTOF 2024で発表：「100種類の製品をわずかなスペースで」。', url: 'https://monoist.itmedia.co.jp/mn/spv/2411/07/news103.html' },
  { date: '2024-10', en: 'RoboSync robot system for machines of any maker.', ja: 'メーカーを問わず接続できるロボットシステムRoboSync。', url: 'https://monoist.itmedia.co.jp/mn/articles/2411/11/news078.html' },
  { date: '2024-05', en: 'Triangle Cut chip breaking, usable on every model.', ja: '切粉分断機能トライアングルカット、全機種で使用可能に。', url: 'https://monoist.itmedia.co.jp/mn/articles/2405/15/news070.html' },
  { date: '2024-05', en: 'Dr. Tool tool-breakage detection (Bridg3 division).', ja: '工具破損検知Dr. Tool提供開始（Bridg3事業部）。', url: 'https://monoist.itmedia.co.jp/mn/articles/2404/01/news064.html' },
  { date: '2024-03', en: 'NTY³-100V: second V-series machine, cycle time cut about 30%.', ja: 'NTY³-100V：Vシリーズ第2弾、サイクルタイム約30%短縮。', url: 'https://monoist.itmedia.co.jp/mn/articles/2404/15/news068.html' },
  { date: '2023-09', en: 'SC-200IIL long-bed single-turret lathe.', ja: 'ロングベッドの1タレット機SC-200IIL。', url: 'https://monoist.itmedia.co.jp/mn/spv/2309/08/news072.html' },
  { date: '2023-07', en: 'WY-100V: first V-series machine, with ChronoCut.', ja: 'WY-100V：Vシリーズ第1弾、クロノカット搭載。', url: 'https://monoist.itmedia.co.jp/mn/spv/2404/15/news068.html' },
];

function News() {
  return (
    <>
      <p className="lead">{t('Recent Nakamura-Tome launches, newest first, with the public source for each.', '中村留の最近の新製品・新機能を、新しい順に出典付きでまとめました。')}</p>
      <ol className="news">
        {NEWS.map((n) => (
          <li key={n.date + n.en}>
            <time>{n.date}</time>
            <span>{isJa() ? n.ja : n.en}</span>
            <a href={n.url} target="_blank" rel="noreferrer">{t('Source', '出典')}</a>
          </li>
        ))}
      </ol>
    </>
  );
}

// ---------------------------------------------------------------------------
export const SALES_TABS = () => [
  { id: 'compare', label: t('Compare', '比較') },
  { id: 'pitch', label: t('Machine intros', '機種紹介文') },
  { id: 'news', label: t('New launches', '新製品') },
  { id: 'specs', label: t('Spec search', '仕様検索') },
];

export default function Sales() {
  const { tab = 'compare' } = useParams();
  const tabs = SALES_TABS();
  const cur = tabs.find((x) => x.id === tab) ?? tabs[0];
  return (
    <div className="wrap" style={{ paddingBottom: 72 }}>
      <div className="page-head">
        <h1>{cur.label}</h1>
      </div>
      {cur.id === 'compare' && <Compare />}
      {cur.id === 'pitch' && <Pitch />}
      {cur.id === 'news' && <News />}
      {cur.id === 'specs' && <SpecSearch />}
    </div>
  );
}
