import { useState } from 'react';
import { Link } from 'react-router-dom';
import { IconNext, IconPrev } from '../components/icons';
import { MODELS } from '../data/models';
import { NAME_TOKENS, SOURCE_LABEL, type TokenSource } from '../data/series';
import { shuffle } from '../lib/layout';

interface Part {
  text: string;
  meaning: string;
  source: TokenSource;
}

const SERIES_PART: Record<string, Part[]> = {
  AS: [{ text: 'AS', meaning: 'One-turret family (with SC).', source: 'fact' }],
  SC: [{ text: 'SC', meaning: 'One-turret family (with AS).', source: 'fact' }],
  WT: [{ text: 'WT', meaning: 'Two turrets, Y on the Top turret only.', source: 'aid' }],
  WY: [{ text: 'WY', meaning: 'Two turrets, Y on both.', source: 'fact' }],
  TW: [{ text: 'TW', meaning: 'Two turrets side by side on top, no Y.', source: 'aid' }],
  JX: [{ text: 'JX', meaning: 'Ends in X → B-axis tool spindle with ATC.', source: 'aid' }],
  MX: [{ text: 'MX', meaning: 'Ends in X → B-axis tool spindle with ATC.', source: 'aid' }],
  RX: [{ text: 'RX', meaning: 'Ends in X → B-axis tool spindle with ATC.', source: 'aid' }],
  NTRX: [
    { text: 'NT', meaning: 'Nakamura-Tome.', source: 'aid' },
    { text: 'RX', meaning: 'Ends in X → B-axis tool spindle with ATC.', source: 'aid' },
  ],
  NTY3: [
    { text: 'NT', meaning: 'Nakamura-Tome.', source: 'aid' },
    { text: 'Y³', meaning: 'Three turrets, three Y-axes.', source: 'fact' },
  ],
  NTJ: [
    { text: 'NT', meaning: 'Nakamura-Tome.', source: 'aid' },
    { text: 'J', meaning: 'Swiveling B-axis turret (B1). Think “J for joint”.', source: 'aid' },
  ],
  FLEX: [
    { text: 'NT', meaning: 'Nakamura-Tome.', source: 'aid' },
    { text: 'Flex', meaning: 'Series name. Tagline: “Compact Meets Flexibility”.', source: 'fact' },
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
  if (m.name.startsWith('Super')) parts.push({ text: 'Super', meaning: 'The other NTJ: Y on the upper turret only.', source: 'aid' });
  parts.push(...SERIES_PART[m.series]);
  const num = m.plainName.match(/-(\d+)/)?.[1];
  if (num) parts.push({ text: num, meaning: 'Size class inside the series. Bigger number, bigger machine. Not a dimension.', source: 'aid' });
  const rest = m.plainName.replace(/^.*?-\d+/, '');
  if (rest.includes('X2')) parts.push({ text: 'X²', meaning: 'The sub spindle has its own X (X3) and Z.', source: 'aid' });
  if (rest.includes('II')) parts.push({ text: 'II', meaning: 'Mk 2: the second generation of that model.', source: 'fact' });
  if (rest.endsWith('L')) parts.push({ text: 'L', meaning: 'Long bed: more distance between spindles or centers.', source: 'fact' });
  if (rest.endsWith('V')) parts.push({ text: 'V', meaning: 'The speed generation. ChronoCut, “Faster than the fastest”.', source: 'fact' });
  if (entry.extra === 'S') parts.push({ text: 'S', meaning: 'Single lower turret.', source: 'fact' });
  if (entry.extra === 'W') parts.push({ text: 'W', meaning: 'Two lower turrets (adds the left one).', source: 'fact' });
  if (entry.extra === '+') parts.push({ text: '+', meaning: 'X3 on the R-spindle, Y on the lower turret, optional NC tailstock.', source: 'fact' });
  return parts;
}

export default function Names() {
  const [pick, setPick] = useState('NTY³-150V');
  const parts = decode(pick);
  const pickModel = DECODABLE.find((d) => d.label === pick)!.model;

  const [deck, setDeck] = useState(() => NAME_TOKENS.map((_, i) => i));
  const [card, setCard] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const t = NAME_TOKENS[deck[card]];
  const next = (d: number) => {
    setFlipped(false);
    setCard((c) => (c + d + deck.length) % deck.length);
  };


  return (
    <div className="wrap" style={{ paddingBottom: 72 }}>
      <div className="page-head">
        <h1>Model names</h1>
        <p className="lead">
          Most model names tell you the layout if you know what to look for. Anything tagged <span className="pill pill-src aid">Memory aid</span> is a way to remember it, not an official meaning. II means Mk 2, the second generation.
        </p>
      </div>

      <section className="card decoder">
        <div className="section-head" style={{ marginBottom: 16 }}>
          <h2>Decode a name</h2>
          <Link to={`/model/${pickModel}`} className="text-link">
            Open the {pick} page
          </Link>
        </div>
        <div className="decoder-input">
          <label htmlFor="decode" className="visually-hidden">
            Model name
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
              <div className="token-meaning">{p.meaning}</div>
              {p.source === 'aid' && <span className={`pill pill-src ${p.source}`}>{SOURCE_LABEL[p.source]}</span>}
            </div>
          ))}
        </div>
      </section>

      <section className="section" style={{ paddingBottom: 0 }}>
        <div className="section-head">
          <h2>Flashcards</h2>
          <p>Tap the card to flip it.</p>
        </div>
        <div className="flash">
          <div
            className={`flash-inner${flipped ? ' flipped' : ''}`}
            onClick={() => setFlipped((f) => !f)}
            role="button"
            tabIndex={0}
            aria-label={flipped ? `${t.token}: ${t.meaning}` : `Card: ${t.token}. Press to flip.`}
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
              <div className="big">{t.token}</div>
              <div className="where">{t.where}</div>
            </div>
            <div className="flash-face flash-back">
              <div className="m">{t.meaning}</div>
              {t.detail && <div className="d">{t.detail}</div>}
              {t.source === 'aid' && (
                <span className={`pill pill-src ${t.source}`} style={{ marginTop: 14 }}>
                  {SOURCE_LABEL[t.source]}
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="flash-controls">
          <button className="btn btn-secondary btn-sm" onClick={() => next(-1)}>
            <IconPrev />
            Previous
          </button>
          <span className="session-count tabular">
            {card + 1} of {deck.length}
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
              Shuffle
            </button>
            <button className="btn btn-primary btn-sm" onClick={() => next(1)}>
              Next
              <IconNext />
            </button>
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingBottom: 0 }}>
        <div className="section-head">
          <h2>Every part of a name</h2>
        </div>
        <dl className="glossary">
          {NAME_TOKENS.map((tk) => (
            <div key={tk.token} className="glossary-row">
              <dt>
                <span className="t">{tk.token}</span>
                <span className="where">{tk.where}</span>
              </dt>
              <dd>
                <div className="m">
                  {tk.meaning}
                  {tk.source === 'aid' && <span className={`pill pill-src ${tk.source}`}>{SOURCE_LABEL[tk.source]}</span>}
                </div>
                {tk.detail && <div className="d">{tk.detail}</div>}
              </dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
