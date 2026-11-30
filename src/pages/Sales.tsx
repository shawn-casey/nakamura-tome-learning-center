import { useMemo, useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import MachineDiagram, { specFromConfig } from '../components/MachineDiagram';
import { familyName } from '../components/bits';
import { TERM_GROUPS, TERMS, type TermGroup } from '../data/glossary';
import { MODEL_BY_ID, MODELS } from '../data/models';
import { FAMILIES } from '../data/series';
import { SPECS } from '../data/specs';
import type { Model } from '../data/types';
import { isJa, t, tr } from '../i18n';
import { layoutSentence } from '../lib/explain';
import { features, baseVariant } from '../lib/layout';
import { EMPTY_NEED, type Need } from '../lib/finder';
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
function Glossary() {
  const [q, setQ] = useState('');
  const [g, setG] = useState<TermGroup | 'all'>('all');
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return TERMS.filter((x) => (g === 'all' || x.group === g) && (!s || x.en.toLowerCase().includes(s) || x.ja.includes(q.trim())));
  }, [q, g]);
  return (
    <>
      <p className="lead">{t('The words used in Nakamura catalogs, the Options Guide and this Learning Center, in both languages.', '中村留のカタログ、オプション説明書、このラーニングセンターで使う用語の英日対照表です。')}</p>
      <div className="gl-tools">
        <input type="search" placeholder={t('Search English or Japanese', '英語・日本語で検索')} value={q} onChange={(e) => { setQ(e.target.value); mark('sales:glossary'); }} />
        <div className="chips">
          <button className="chip" aria-pressed={g === 'all'} onClick={() => setG('all')}>{t('All', 'すべて')}</button>
          {TERM_GROUPS.map((x) => (
            <button key={x.id} className="chip" aria-pressed={g === x.id} onClick={() => setG(x.id)}>{tr(x.name)}</button>
          ))}
        </div>
      </div>
      <table className="gl">
        <thead>
          <tr>
            <th>English</th>
            <th>日本語</th>
            <th>{t('Note', '補足')}</th>
          </tr>
        </thead>
        <tbody>
          {list.map((x) => (
            <tr key={x.en}>
              <td lang="en">{x.en}</td>
              <td lang="ja">{x.ja}</td>
              <td className="muted">{x.note ? tr(x.note) : ''}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

// ---------------------------------------------------------------------------
interface ReqForm {
  customer: string;
  distributor: string;
  part: string;
  material: string;
  annual: string;
  lot: string;
  current: string;
  target: string;
  notes: string;
  files: string;
}
const EMPTY_FORM: ReqForm = { customer: '', distributor: '', part: '', material: '', annual: '', lot: '', current: '', target: '', notes: '', files: '' };

function Request() {
  const [form, setFormRaw] = useState<ReqForm>(() => {
    try {
      return { ...EMPTY_FORM, ...JSON.parse(getKV('req.form') ?? '{}') };
    } catch {
      return EMPTY_FORM;
    }
  });
  const need: Need = (() => {
    try {
      return { ...EMPTY_NEED, ...JSON.parse(getKV('req.part') ?? getKV('finder.need') ?? '{}') };
    } catch {
      return EMPTY_NEED;
    }
  })();
  const models = (getKV('req.models') ?? '').split(',').filter(Boolean).map((id) => MODEL_BY_ID[id]).filter(Boolean);
  const setForm = (k: keyof ReqForm, v: string) => {
    const next = { ...form, [k]: v };
    setFormRaw(next);
    setKV('req.form', JSON.stringify(next));
    mark('sales:request');
  };
  const yes = (b: boolean) => (b ? 'Yes / あり' : 'No / なし');
  const lines: [string, string, string][] = [
    ['Customer', 'お客様', form.customer],
    ['Distributor / sales', '販売店・担当', form.distributor],
    ['Part name / number', '品名・品番', form.part],
    ['Material', '材質', form.material],
    ['Size (max Ø × length)', 'サイズ（最大径×長さ）', `Ø${need.dia ?? '–'} × ${need.len ?? '–'} mm`],
    ['Stock', '素材', need.stock === 'bar' ? 'Bar / 棒材' : 'Chucked blank / チャックワーク'],
    ['Back side machining', '裏側の加工', yes(need.back)],
    ['Off-center holes / flats', '偏心穴・二面幅', yes(need.offCenter)],
    ['Angled holes / 5-axis', '傾斜穴・5軸形状', yes(need.angled)],
    ['Annual quantity', '年間数量', form.annual],
    ['Lot size', 'ロット', form.lot],
    ['Current process & cycle', '現状の工程・サイクル', form.current],
    ['Target cycle time', '目標サイクルタイム', form.target],
    ['Candidate machines', '候補機種', models.map((m) => m.name).join(', ')],
    ['Files to send', '送付するファイル', form.files],
    ['Notes, tolerances', '備考・公差', form.notes],
  ];
  const asText = lines.map(([en, ja, v]) => `${en} / ${ja}: ${v || '—'}`).join('\n');
  const [copied, setCopied] = useState(false);
  const [today] = useState(() => new Date().toISOString().slice(0, 10));
  const field = (k: keyof ReqForm, en: string, ja: string, multi = false) => (
    <label className="field">
      <span>{t(en, ja)}</span>
      {multi ? <textarea rows={3} value={form[k]} onChange={(e) => setForm(k, e.target.value)} /> : <input value={form[k]} onChange={(e) => setForm(k, e.target.value)} />}
    </label>
  );
  return (
    <>
      <p className="lead">
        {t(
          'Collect what Nakamura’s applications team needs for a time study, and print it or paste it into an email. Labels are in English and Japanese, so the same sheet works on both sides. Nothing is sent from this page.',
          '加工検討（タイムスタディ）に必要な情報をまとめ、印刷やメールへの貼り付けができます。項目名は英日併記なので、海外と日本の両方でそのまま使えます。このページから情報が送信されることはありません。',
        )}
      </p>
      <div className="req">
        <div className="card card-pad req-form no-print">
          {field('customer', 'Customer', 'お客様')}
          {field('distributor', 'Distributor / sales person', '販売店・担当者')}
          {field('part', 'Part name / number', '品名・品番')}
          {field('material', 'Material', '材質')}
          <div className="field-row">
            {field('annual', 'Annual quantity', '年間数量')}
            {field('lot', 'Lot size', 'ロット')}
          </div>
          {field('current', 'Current process and cycle time', '現状の工程とサイクルタイム', true)}
          {field('target', 'Target cycle time', '目標サイクルタイム')}
          {field('files', 'Files to send (drawing, STEP)', '送付ファイル（図面・STEP）')}
          {field('notes', 'Notes, tolerances, special requests', '備考・公差・特記事項', true)}
          <p className="muted">
            {t('Size, features and candidate machines come from ', 'サイズ・加工内容・候補機種は')}
            <Link to="/find">{t('Find a machine', '機種選定')}</Link>
            {t('.', 'から入ります。')}
          </p>
        </div>
        <div className="card card-pad req-sheet">
          <div className="req-head">
            <strong>Time study request / 加工検討依頼</strong>
            <span>{today}</span>
          </div>
          <dl>
            {lines.map(([en, ja, v]) => (
              <div key={en}>
                <dt>
                  {en}
                  <small>{ja}</small>
                </dt>
                <dd>{v || '—'}</dd>
              </div>
            ))}
          </dl>
          <div className="btn-row no-print">
            <button className="btn btn-primary btn-sm" onClick={() => window.print()}>{t('Print', '印刷')}</button>
            <button
              className="btn btn-secondary btn-sm"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(asText);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1600);
                } catch {
                  setCopied(false);
                }
              }}
            >
              {copied ? t('Copied', 'コピーしました') : t('Copy as text', 'テキストでコピー')}
            </button>
          </div>
        </div>
      </div>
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
  { id: 'glossary', label: t('Glossary', '用語集') },
  { id: 'request', label: t('Time study request', '加工検討依頼') },
  { id: 'news', label: t('New launches', '新製品') },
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
      {cur.id === 'glossary' && <Glossary />}
      {cur.id === 'request' && <Request />}
      {cur.id === 'news' && <News />}
    </div>
  );
}
