import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { IconCheck, IconNext, IconPrev } from '../../components/icons';
import MachineDiagram, { specFromConfig, specFromVariant } from '../../components/MachineDiagram';
import { MODEL_BY_ID } from '../../data/models';
import { ROUND, buildTargets, huntQuestions, layoutQuestions } from '../../lib/quiz';
import { getBest, saveBest } from '../../lib/storage';
import { MODES, type ModeInfo } from './modes';
import { BuildQuestion, HuntQuestion, PickQuestion, TypeQuestion, type Result } from './Questions';

export function PracticeHub() {
  return (
    <div className="wrap">
      <div className="page-head">
        <h1>Practice</h1>
        <p className="lead">
          Ten questions a round. The layouts come straight from the lineup data, so every round is different. Scores stay in this
          browser only.
        </p>
      </div>
      <div className="mode-grid" style={{ marginBottom: 72 }}>
        {MODES.map((m) => {
          const best = getBest(m.id);
          return (
            <Link key={m.id} to={`/practice/${m.id}`} className="card card-link mode-card">
              <div>
                <h3>{m.title}</h3>
                <p>{m.blurb}</p>
                <div className="best">{best === null ? 'Not played yet' : `Best score ${Math.round(best * 100)}%`}</div>
              </div>
              <div className="mode-icon">
                <MachineDiagram spec={specFromConfig(MODEL_BY_ID[m.icon].configs[0])} variant="mini" label="" />
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

export function PracticeSession() {
  const { mode } = useParams();
  const info = MODES.find((m) => m.id === mode);
  const [round, setRound] = useState(0);
  if (!info) {
    return (
      <div className="wrap section">
        <h1>Unknown mode</h1>
        <p className="lead" style={{ marginTop: 12 }}>
          <Link to="/practice">Back to practice</Link>
        </p>
      </div>
    );
  }
  return <Session key={`${info.id}-${round}`} info={info} onAgain={() => setRound((r) => r + 1)} />;
}

interface Item {
  key: string;
  render: (onDone: (r: Result) => void) => React.ReactNode;
  thumb: React.ReactNode;
  label: string;
}

function makeItems(mode: ModeInfo['id']): Item[] {
  if (mode === 'pick' || mode === 'type') {
    return layoutQuestions(ROUND).map((q, i) => ({
      key: `${i}`,
      render: (done) => (mode === 'pick' ? <PickQuestion q={q} onDone={done} /> : <TypeQuestion q={q} onDone={done} />),
      thumb: <MachineDiagram spec={specFromVariant(q.group.representative)} variant="mini" label="" />,
      label: q.group.matches.map((m) => MODEL_BY_ID[m.modelId].name).join(', '),
    }));
  }
  if (mode === 'build') {
    return buildTargets(ROUND).map((m, i) => ({
      key: `${i}`,
      render: (done) => <BuildQuestion target={m} onDone={done} />,
      thumb: <MachineDiagram spec={specFromConfig(m.configs[0])} variant="mini" label="" />,
      label: m.name,
    }));
  }
  return huntQuestions(ROUND).map((q, i) => ({
    key: `${i}`,
    render: (done) => <HuntQuestion q={q} onDone={done} />,
    thumb: <MachineDiagram spec={specFromConfig(MODEL_BY_ID[q.answerId].configs[0])} variant="mini" label="" />,
    label: q.prompt,
  }));
}

function Session({ info, onAgain }: { info: ModeInfo; onAgain: () => void }) {
  const items = useMemo(() => makeItems(info.id), [info.id]);
  const [i, setI] = useState(0);
  const [results, setResults] = useState<(Result | null)[]>(() => items.map(() => null));
  const finished = i >= items.length;
  const current = results[i];

  const total = results.reduce((s, r) => s + (r?.score ?? 0), 0) / items.length;

  const next = () => {
    if (i + 1 >= items.length) {
      saveBest(info.id, total);
    }
    setI((x) => x + 1);
  };

  if (finished) {
    const pct = Math.round(total * 100);
    return (
      <div className="wrap" style={{ paddingBottom: 72 }}>
        <div className="card result-hero" style={{ marginTop: 40 }}>
          <h2 className="result-title">{info.title}</h2>
          <div className="result-score tabular">
            {pct}
            <small>%</small>
          </div>
          <p className="lead" style={{ margin: '8px auto 0' }}>
            {pct >= 90 ? 'You know these layouts.' : pct >= 60 ? 'Close. Read the fixes below, then go again.' : 'Read the fixes below. Each model page shows the full layout.'}
          </p>
          <div className="btn-row" style={{ justifyContent: 'center', marginTop: 24 }}>
            <button className="btn btn-primary" onClick={onAgain}>
              Play again
            </button>
            <Link to="/practice" className="btn btn-secondary">
              All modes
            </Link>
          </div>
        </div>
        <div className="review">
          {items.map((it, k) => {
            const r = results[k]!;
            const good = r.score >= 0.999;
            return (
              <div key={it.key} className="card review-row">
                {it.thumb}
                <div>
                  <div style={{ fontWeight: 600 }}>{info.id === 'hunt' ? it.label : `Answer: ${r.summary}`}</div>
                  {info.id === 'hunt' && <div className="muted">Answer: {r.summary}</div>}
                  {!good && r.fix && <div className="review-fix">{r.fix}</div>}
                </div>
                <div className={`mark tabular ${good ? 'good' : 'bad'}`}>{good ? <IconCheck size={22} /> : `${Math.round(r.score * 100)}%`}</div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="wrap" style={{ paddingTop: 32, paddingBottom: 72 }}>
      <div className="session-top">
        <Link to="/practice" className="btn btn-sm btn-secondary">
          <IconPrev />
          All modes
        </Link>
        <div className="progress" aria-hidden>
          <span style={{ width: `${(i / items.length) * 100}%` }} />
        </div>
        <div className="session-count tabular">
          {info.title}: {i + 1} of {items.length}
        </div>
      </div>
      <div key={items[i].key} className="fade-swap">
        {items[i].render((r) => setResults((rs) => rs.map((x, k) => (k === i ? r : x))))}
      </div>
      {current && (
        <div className="q-actions" style={{ justifyContent: 'flex-end' }}>
          <button className="btn btn-primary" onClick={next} autoFocus>
            {i + 1 >= items.length ? 'See results' : 'Next question'}
            {i + 1 < items.length && <IconNext />}
          </button>
        </div>
      )}
    </div>
  );
}
