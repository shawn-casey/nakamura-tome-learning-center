import { useState } from 'react';
import { Link } from 'react-router-dom';
import { IconNext, IconPrev } from '../components/icons';
import { MODELS } from '../data/models';
import { NAME_TOKENS, SOURCE_LABEL, type TokenSource } from '../data/series';
import { shuffle } from '../lib/layout';
import { L, t, tr, type T } from '../i18n';

interface Part {
  text: string;
  meaning: T;
  source: TokenSource;
}

const SERIES_PART: Record<string, Part[]> = {
  AS: [{ text: 'AS', meaning: L('One-turret family (with SC).', '1タレット機（SCと同じタイプ）。'), source: 'fact' }],
  SC: [{ text: 'SC', meaning: L('One-turret family (with AS).', '1タレット機（ASと同じタイプ）。'), source: 'fact' }],
  WT: [{ text: 'WT', meaning: L('Two turrets, Y on the Top turret only.', '2タレット、Y軸は上（Top）タレットのみ。'), source: 'aid' }],
  WY: [{ text: 'WY', meaning: L('Two turrets, Y on both.', '2タレット、両方にY軸。'), source: 'fact' }],
  TW: [{ text: 'TW', meaning: L('Two turrets side by side on top, no Y.', '上部に2タレットを左右に配置、Y軸なし。'), source: 'aid' }],
  JX: [{ text: 'JX', meaning: L('Ends in X → B-axis tool spindle with ATC.', 'Xで終わる → ATC付きのB軸工具主軸。'), source: 'aid' }],
  MX: [{ text: 'MX', meaning: L('Ends in X → B-axis tool spindle with ATC.', 'Xで終わる → ATC付きのB軸工具主軸。'), source: 'aid' }],
  RX: [{ text: 'RX', meaning: L('Ends in X → B-axis tool spindle with ATC.', 'Xで終わる → ATC付きのB軸工具主軸。'), source: 'aid' }],
  NTRX: [
    { text: 'NT', meaning: L('Nakamura-Tome.', '中村留（Nakamura-Tome）。'), source: 'aid' },
    { text: 'RX', meaning: L('Ends in X → B-axis tool spindle with ATC.', 'Xで終わる → ATC付きのB軸工具主軸。'), source: 'aid' },
  ],
  NTY3: [
    { text: 'NT', meaning: L('Nakamura-Tome.', '中村留（Nakamura-Tome）。'), source: 'aid' },
    { text: 'Y³', meaning: L('Three turrets, three Y-axes.', '3タレット・3つのY軸。'), source: 'fact' },
  ],
  NTJ: [
    { text: 'NT', meaning: L('Nakamura-Tome.', '中村留（Nakamura-Tome）。'), source: 'aid' },
    { text: 'J', meaning: L('Swiveling B-axis turret (B1). Think “J for joint”.', 'B軸タレット（B1）。「J＝joint（関節）」で覚える。'), source: 'aid' },
  ],
  FLEX: [
    { text: 'NT', meaning: L('Nakamura-Tome.', '中村留（Nakamura-Tome）。'), source: 'aid' },
    { text: 'Flex', meaning: L('Series name. Tagline: “Compact Meets Flexibility”.', 'シリーズ名。キャッチコピーは「Compact Meets Flexibility」。'), source: 'fact' },
  ],
};

// names you can decode, including spec names that aren't separate models
const DECODABLE = [
  ...MODELS.map((m) => ({ label: m.name, model: m.id, extra: '' })),
  { label: 'JX-250S', model: 'jx-250', extra: 'S' },
  { label: 'JX-250W', model: 'jx-250', extra: 'W' },
  { label: 'NT-Flex+', model: 'nt-flex', extra: '+' },
].sort((a, b) => a.label.localeCompare(b.label));

function decode(label: string): Part[] {
  const entry = DECODABLE.find((d) => d.label === label)!;
  const m = MODELS.find((x) => x.id === entry.model)!;
  const parts: Part[] = [];
  if (m.name.startsWith('Super')) parts.push({ text: 'Super', meaning: L('The other NTJ: Y on the upper turret only.', 'もう1つのNTJ。Y軸は上タレットのみ。'), source: 'aid' });
  parts.push(...SERIES_PART[m.series]);
  const num = m.plainName.match(/-(\d+)/)?.[1];
  if (num) parts.push({ text: num, meaning: L('Size class inside the series. Bigger number, bigger machine. Not a dimension.', 'シリーズ内のサイズ。数字が大きいほど大きい機械。寸法ではない。'), source: 'aid' });
  const rest = m.plainName.replace(/^.*?-\d+/, '');
  if (rest.includes('X2')) parts.push({ text: 'X²', meaning: L('The sub spindle has its own X (X3) and Z.', 'R側主軸に専用のX軸（X3）とZ軸。'), source: 'aid' });
  if (rest.includes('II')) parts.push({ text: 'II', meaning: L('Mk 2: the second generation of that model.', 'Mk 2：その機種の第2世代。'), source: 'fact' });
  if (rest.endsWith('L')) parts.push({ text: 'L', meaning: L('Long bed: more distance between spindles or centers.', 'ロングベッド：主軸間またはセンター間の距離が長い。'), source: 'fact' });
  if (rest.endsWith('V')) parts.push({ text: 'V', meaning: L('The speed generation. ChronoCut, “Faster than the fastest”.', '速さに特化したVシリーズ。クロノカット搭載、「最速の、その先へ。」'), source: 'fact' });
  if (entry.extra === 'S') parts.push({ text: 'S', meaning: L('Single lower turret.', '下タレット1台（シングル）。'), source: 'fact' });
  if (entry.extra === 'W') parts.push({ text: 'W', meaning: L('Two lower turrets (adds the left one).', '下タレット2台（L側の1台を追加）。'), source: 'fact' });
  if (entry.extra === '+') parts.push({ text: '+', meaning: L('X3 on the R-spindle, Y on the lower turret, optional NC tailstock.', 'R側主軸のX軸（X3）、下タレットのY軸、オプションの退避式NCテールストック。'), source: 'fact' });
  return parts;
}

export default function Names() {
  const [pick, setPick] = useState('NTY³-150V');
  const parts = decode(pick);
  const pickModel = DECODABLE.find((d) => d.label === pick)!.model;

  const [deck, setDeck] = useState(() => NAME_TOKENS.map((_, i) => i));
  const [card, setCard] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const tok = NAME_TOKENS[deck[card]];
  const next = (d: number) => {
    setFlipped(false);
    setCard((c) => (c + d + deck.length) % deck.length);
  };


  return (
    <div className="wrap" style={{ paddingBottom: 72 }}>
      <div className="page-head">
        <h1>{t('Model names', '機種名の読み方')}</h1>
        <p className="lead">
          {t(
            <>
              Most model names tell you the layout if you know what to look for. Anything tagged <span className="pill pill-src aid">Memory aid</span> is a
              way to remember it, not an official meaning. II means Mk 2, the second generation.
            </>,
            <>
              機種名の多くは、見るべきところが分かれば構成を表しています。<span className="pill pill-src aid">覚え方</span>
              のタグが付いたものは覚えるための目安で、公式の意味ではありません。IIはMk 2（第2世代）を表します。
            </>,
          )}
        </p>
      </div>

      <section className="card decoder">
        <div className="section-head" style={{ marginBottom: 16 }}>
          <h2>{t('Decode a name', '機種名を分解する')}</h2>
          <Link to={`/model/${pickModel}`} className="text-link">
            {t(`Open the ${pick} page`, `${pick}のページを開く`)}
          </Link>
        </div>
        <div className="decoder-input">
          <label htmlFor="decode" className="visually-hidden">
            {t('Model name', '機種名')}
          </label>
          <select id="decode" value={pick} onChange={(e) => setPick(e.target.value)}>
            {DECODABLE.map((d) => (
              <option key={d.label}>{d.label}</option>
            ))}
          </select>
        </div>
        <div className="decoded" key={pick}>
          {parts.map((p, i) => (
            <div key={i} className="token">
              <div className="token-text">{p.text}</div>
              <div className="token-meaning">{tr(p.meaning)}</div>
              {p.source === 'aid' && <span className={`pill pill-src ${p.source}`}>{tr(SOURCE_LABEL[p.source])}</span>}
            </div>
          ))}
        </div>
      </section>

      <section className="section" style={{ paddingBottom: 0 }}>
        <div className="section-head">
          <h2>{t('Flashcards', 'フラッシュカード')}</h2>
          <p>{t('Tap the card to flip it.', 'カードをクリック（タップ）すると裏返ります。')}</p>
        </div>
        <div className="flash">
          <div
            className={`flash-inner${flipped ? ' flipped' : ''}`}
            onClick={() => setFlipped((f) => !f)}
            role="button"
            tabIndex={0}
            aria-label={flipped ? `${tok.token}: ${tr(tok.meaning)}` : t(`Card: ${tok.token}. Press to flip.`, `カード：${tok.token}。押すと裏返ります。`)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setFlipped((f) => !f);
              }
              if (e.key === 'ArrowRight') next(1);
              if (e.key === 'ArrowLeft') next(-1);
            }}
          >
            <div className="flash-face flash-front">
              <div className="big">{tok.token}</div>
              <div className="where">{tr(tok.where)}</div>
            </div>
            <div className="flash-face flash-back">
              <div className="m">{tr(tok.meaning)}</div>
              {tok.detail && <div className="d">{tr(tok.detail)}</div>}
              {tok.source === 'aid' && (
                <span className={`pill pill-src ${tok.source}`} style={{ marginTop: 14 }}>
                  {tr(SOURCE_LABEL[tok.source])}
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="flash-controls">
          <button className="btn btn-secondary btn-sm" onClick={() => next(-1)}>
            <IconPrev />
            {t('Previous', '前へ')}
          </button>
          <span className="session-count tabular">
            {t(`${card + 1} of ${deck.length}`, `${card + 1}／${deck.length}`)}
          </span>
          <div className="btn-row">
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => {
                setDeck(shuffle(deck));
                setCard(0);
                setFlipped(false);
              }}
            >
              {t('Shuffle', 'シャッフル')}
            </button>
            <button className="btn btn-primary btn-sm" onClick={() => next(1)}>
              {t('Next', '次へ')}
              <IconNext />
            </button>
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingBottom: 0 }}>
        <div className="section-head">
          <h2>{t('Every part of a name', '機種名の要素一覧')}</h2>
        </div>
        <dl className="glossary">
          {NAME_TOKENS.map((tk) => (
            <div key={tk.token} className="glossary-row">
              <dt>
                <span className="t">{tk.token}</span>
                <span className="where">{tr(tk.where)}</span>
              </dt>
              <dd>
                <div className="m">
                  {tr(tk.meaning)}
                  {tk.source === 'aid' && <span className={`pill pill-src ${tk.source}`}>{tr(SOURCE_LABEL[tk.source])}</span>}
                </div>
                {tk.detail && <div className="d">{tr(tk.detail)}</div>}
              </dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
