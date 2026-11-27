import { useState } from 'react';
import { IconCheck, IconCross } from './icons';

export interface QuickCheckProps {
  question: string;
  options: string[];
  answer: number;
  explain: string;
  onSolved?: () => void;
}

/** One-question check with instant feedback (used inside lessons). */
export default function QuickCheck({ question, options, answer, explain, onSolved }: QuickCheckProps) {
  const [picked, setPicked] = useState<number | null>(null);
  const done = picked !== null;
  return (
    <div className="card check">
      <div className="check-q">{question}</div>
      <div className="options">
        {options.map((o, i) => {
          const state = !done ? '' : i === answer ? ' correct' : i === picked ? ' wrong' : '';
          return (
            <button
              key={o}
              className={`option${state}`}
              disabled={done}
              onClick={() => {
                setPicked(i);
                if (i === answer) onSolved?.();
              }}
            >
              <span className="box">{done && i === answer ? <IconCheck size={13} /> : done && i === picked ? <IconCross size={13} /> : null}</span>
              <span>{o}</span>
            </button>
          );
        })}
      </div>
      {done && (
        <div className={`feedback ${picked === answer ? 'good' : 'bad'}`}>
          <strong>{picked === answer ? 'Right. ' : 'Not quite. '}</strong>
          {explain}
          {picked !== answer && (
            <button className="btn btn-sm btn-secondary" style={{ marginLeft: 10 }} onClick={() => setPicked(null)}>
              Try again
            </button>
          )}
        </div>
      )}
    </div>
  );
}
