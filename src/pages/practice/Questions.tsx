import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import MachineDiagram, { specFromConfig, specFromLayout, specFromVariant } from '../../components/MachineDiagram';
import { IconCheck, IconCross } from '../../components/icons';
import { MODEL_BY_ID } from '../../data/models';
import type { Model } from '../../data/types';
import { layoutSentence, whyMatch, whyNot, whyNotShort } from '../../lib/explain';
import { baseVariant, resolveModel } from '../../lib/layout';
import { EMPTY_BUILD, buildLayout, checkBuild, scorePick, type BuildCheck, type BuildState, type HuntQ, type LayoutQ } from '../../lib/quiz';

export interface Result {
  score: number; // 0..1
  summary: string;
  fix?: string; // one sentence shown on the results screen when the answer wasn't perfect
}

type Done = (r: Result) => void;

const nameOf = (id: string) => MODEL_BY_ID[id].name;

// ---------------------------------------------------------------------------
// Name the machine (multi-select)
// ---------------------------------------------------------------------------
export function PickQuestion({ q, onDone }: { q: LayoutQ; onDone: Done }) {
  const [sel, setSel] = useState<string[]>([]);
  const [checked, setChecked] = useState(false);
  const correct = useMemo(() => new Map(q.group.matches.map((m) => [m.modelId, m])), [q]);
  const shownCorrect = q.options.filter((id) => correct.has(id));
  const hidden = q.group.matches.filter((m) => !q.options.includes(m.modelId));

  const toggle = (id: string) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const shown = q.group.representative;
  const wrongPicked = sel.filter((id) => !correct.has(id));
  const missed = shownCorrect.filter((id) => !sel.includes(id));
  const reasons = [
    ...wrongPicked.map((id) => whyNot(MODEL_BY_ID[id], shown)),
    ...missed.map((id) => whyMatch(MODEL_BY_ID[id], correct.get(id)!.viaOption, correct.get(id)!.notes)),
  ];
  const check = () => {
    setChecked(true);
    const score = scorePick(q, sel);
    onDone({ score, summary: `${shownCorrect.map(nameOf).join(', ')}`, fix: reasons[0] });
  };

  return (
    <div className="q-layout">
      <div className="card diagram-card">
        <MachineDiagram spec={specFromVariant(q.group.representative)} />
      </div>
      <div>
        <div className="q-prompt">Which machines can have this layout?</div>
        <p className="q-sub">Select every one that matches. Options count too.</p>
        <div className="options">
          {q.options.map((id) => {
            const isRight = correct.has(id);
            const picked = sel.includes(id);
            const state = !checked ? '' : isRight && picked ? ' correct' : !isRight && picked ? ' wrong' : isRight ? ' missed' : '';
            const via = correct.get(id);
            return (
              <button key={id} className={`option${state}`} aria-pressed={picked} disabled={checked} onClick={() => toggle(id)}>
                <span className="box">{picked ? checked && !isRight ? <IconCross size={13} /> : <IconCheck size={13} /> : null}</span>
                <span className="opt-name">{nameOf(id)}</span>
                {checked && via?.viaOption && <span className="opt-note">with {via.notes.join(', ')}</span>}
                {checked && isRight && !picked && <span className="opt-note">missed</span>}
                {checked && !isRight && picked && <span className="opt-note opt-note--bad">{whyNotShort(MODEL_BY_ID[id], shown)}</span>}
              </button>
            );
          })}
        </div>
        {!checked ? (
          <div className="q-actions">
            <button className="btn btn-primary" disabled={sel.length === 0} onClick={check}>
              Check
            </button>
          </div>
        ) : (
          <>
            <Fix good={reasons.length === 0} layout={layoutSentence(shown)} reasons={reasons} />
            {hidden.length > 0 && (
              <p className="q-sub" style={{ marginTop: 10 }}>
                Also matches: {hidden.map((m) => nameOf(m.modelId)).join(', ')}.
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Type it
// ---------------------------------------------------------------------------
export function TypeQuestion({ q, onDone }: { q: LayoutQ; onDone: Done }) {
  const [text, setText] = useState('');
  const [entries, setEntries] = useState<{ raw: string; id: string | null; ok: boolean }[]>([]);
  const [checked, setChecked] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const answer = useMemo(() => new Set(q.group.matches.map((m) => m.modelId)), [q]);

  const add = () => {
    const raw = text.trim();
    if (!raw) return;
    const m = resolveModel(raw);
    if (m && entries.some((e) => e.id === m.id)) {
      setText('');
      return;
    }
    setEntries((e) => [...e, { raw, id: m?.id ?? null, ok: Boolean(m && answer.has(m.id)) }]);
    setText('');
    input.current?.focus();
  };

  const matchInfo = useMemo(() => new Map(q.group.matches.map((m) => [m.modelId, m])), [q]);
  const reasons = [
    ...entries.filter((e) => e.id && !e.ok).map((e) => whyNot(MODEL_BY_ID[e.id!], q.group.representative)),
    ...[...answer]
      .filter((id) => !entries.some((e) => e.id === id))
      .map((id) => whyMatch(MODEL_BY_ID[id], matchInfo.get(id)!.viaOption, matchInfo.get(id)!.notes)),
  ];
  const check = () => {
    setChecked(true);
    const found = entries.filter((e) => e.ok).length;
    onDone({ score: found / answer.size, summary: [...answer].map(nameOf).join(', '), fix: reasons[0] });
  };

  return (
    <div className="q-layout">
      <div className="card diagram-card">
        <MachineDiagram spec={specFromVariant(q.group.representative)} />
      </div>
      <div>
        <div className="q-prompt">Name the machines with this layout</div>
        <p className="q-sub">
          {answer.size === 1 ? 'One machine matches.' : `${answer.size} machines match.`} Press Enter after each name.
        </p>
        <form
          className="type-entry"
          onSubmit={(e) => {
            e.preventDefault();
            add();
          }}
        >
          <input
            ref={input}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="e.g. WY-150V"
            aria-label="Model name"
            disabled={checked}
            autoFocus
            autoComplete="off"
            spellCheck={false}
          />
          <button className="btn btn-secondary" type="submit" disabled={checked}>
            Add
          </button>
        </form>
        <div className="answers">
          {entries.map((e, i) => (
            <span
              key={i}
              className={`answer${checked ? (e.ok ? ' good' : e.id ? ' bad' : ' unknown') : ''}`}
              title={e.id ? '' : 'Not a machine in the current lineup'}
            >
              {e.id ? nameOf(e.id) : e.raw}
              {!checked && (
                <button aria-label={`Remove ${e.raw}`} onClick={() => setEntries((x) => x.filter((_, j) => j !== i))}>
                  <IconCross size={12} />
                </button>
              )}
            </span>
          ))}
          {checked &&
            [...answer]
              .filter((id) => !entries.some((e) => e.id === id))
              .map((id) => (
                <span key={id} className="answer missed">
                  {nameOf(id)}
                </span>
              ))}
        </div>
        {!checked && (
          <div className="q-actions">
            <button className="btn btn-primary" onClick={check} disabled={entries.length === 0}>
              Check
            </button>
            <button className="btn btn-secondary" onClick={check}>
              I don&apos;t know
            </button>
          </div>
        )}
        {checked && <Fix good={reasons.length === 0 && entries.every((e) => e.ok)} layout={layoutSentence(q.group.representative)} reasons={reasons} />}
        {checked && (entries.some((e) => !e.ok) || entries.length < answer.size) && (
          <p className="q-sub" style={{ marginTop: 12 }}>
            {entries.some((e) => e.id && !e.ok) && 'Red: a real machine, but a different layout. '}
            {entries.some((e) => !e.id) && 'Crossed out: not in the current lineup. '}
            {entries.filter((e) => e.ok).length < answer.size && 'Dashed: the ones you missed.'}
          </p>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Build it
// ---------------------------------------------------------------------------
function Seg<T extends string>({ value, options, onChange, label }: { value: T; options: [T, string][]; onChange: (v: T) => void; label: string }) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map(([v, t]) => (
        <button key={v} type="button" aria-pressed={value === v} onClick={() => onChange(v)}>
          {t}
        </button>
      ))}
    </div>
  );
}

export function BuildQuestion({ target, onDone }: { target: Model; onDone: Done }) {
  const [b, setB] = useState<BuildState>(EMPTY_BUILD);
  const [res, setRes] = useState<BuildCheck | null>(null);
  const set = <K extends keyof BuildState>(k: K, v: BuildState[K]) => setB((s) => ({ ...s, [k]: v }));
  const built = buildLayout(b);
  const yUpperCount = b.upper === 'turret2' ? 2 : b.upper === 'turret' || b.upper === 'b-turret' ? 1 : 0;
  const yLowerCount = b.lower === 'turret2' ? 2 : b.lower === 'turret' ? 1 : 0;

  const fixSentence = whyNot(target, built);
  const check = () => {
    const r = checkBuild(target, b);
    setRes(r);
    onDone({ score: r.score, summary: target.name, fix: r.correct ? undefined : fixSentence });
  };

  return (
    <div className="q-layout">
      <div>
        {!res ? (
          <div className="card diagram-card">
            <MachineDiagram spec={specFromLayout(built.units, built.right)} title={{ name: 'Your build', sub: target.name }} />
          </div>
        ) : (
          <div className="compare-2">
            <figure>
              <figcaption>Your build</figcaption>
              <div className="card diagram-card">
                <MachineDiagram spec={specFromLayout(built.units, built.right)} variant="mini" />
              </div>
            </figure>
            <figure>
              <figcaption>{target.name}</figcaption>
              <div className="card diagram-card">
                <MachineDiagram spec={specFromConfig(target.configs[0])} variant="mini" />
              </div>
            </figure>
          </div>
        )}
      </div>
      <div>
        <div className="q-prompt">Build the {target.name}</div>
        <p className="q-sub">Set up the standard layout. If it matches an optional spec, that counts too.</p>
        <div className="builder">
          <div className="builder-row">
            <span className="builder-label">Upper</span>
            <Seg
              label="Upper"
              value={b.upper}
              onChange={(v) => set('upper', v)}
              options={[
                ['turret', '1 turret'],
                ['turret2', '2 turrets'],
                ['b-turret', 'B-axis turret'],
                ['tool-spindle', 'Tool spindle'],
              ]}
            />
            {yUpperCount > 0 && (
              <div className="toggles">
                {Array.from({ length: yUpperCount }, (_, i) => (
                  <label key={i} className="toggle">
                    <input
                      type="checkbox"
                      checked={b.upperY[i]}
                      onChange={(e) => set('upperY', (i === 0 ? [e.target.checked, b.upperY[1]] : [b.upperY[0], e.target.checked]) as [boolean, boolean])}
                    />
                    Y on {yUpperCount === 2 ? (i === 0 ? 'CH1 (left)' : 'CH2 (right)') : 'CH1'}
                  </label>
                ))}
              </div>
            )}
          </div>
          <div className="builder-row">
            <span className="builder-label">Lower</span>
            <Seg
              label="Lower"
              value={b.lower}
              onChange={(v) => set('lower', v)}
              options={[
                ['none', 'Nothing'],
                ['turret', '1 turret'],
                ['turret2', '2 turrets'],
                ['fixed', 'Fixed turret'],
              ]}
            />
            {(b.upper === 'tool-spindle' || b.upper === 'turret2') && b.lower === 'turret' && (
              <Seg
                label="Lower turret side"
                value={b.lowerSide}
                onChange={(v) => set('lowerSide', v)}
                options={[
                  ['left', 'Under L spindle'],
                  ['right', 'Under R spindle'],
                ]}
              />
            )}
            {yLowerCount > 0 && (
              <div className="toggles">
                {Array.from({ length: yLowerCount }, (_, i) => (
                  <label key={i} className="toggle">
                    <input
                      type="checkbox"
                      checked={b.lowerY[i]}
                      onChange={(e) => set('lowerY', (i === 0 ? [e.target.checked, b.lowerY[1]] : [b.lowerY[0], e.target.checked]) as [boolean, boolean])}
                    />
                    Y on {yLowerCount === 2 ? (i === 0 ? 'right turret' : 'left turret') : 'lower turret'}
                  </label>
                ))}
              </div>
            )}
          </div>
          {b.upper === 'turret' && b.lower === 'turret' && (
            <label className="toggle">
              <input type="checkbox" checked={b.flip} onChange={(e) => set('flip', e.target.checked)} />
              Swap sides: upper turret on the right, lower turret on the left
            </label>
          )}
          <div className="builder-row">
            <span className="builder-label">Right side</span>
            <Seg
              label="Right side"
              value={b.right}
              onChange={(v) => set('right', v)}
              options={[
                ['opposed', 'Opposed spindle'],
                ['sub', 'Sub spindle'],
                ['none', 'Nothing'],
              ]}
            />
            {b.right !== 'none' && (
              <label className="toggle">
                <input type="checkbox" checked={b.x3} onChange={(e) => set('x3', e.target.checked)} />
                Right spindle moves in X (X3)
              </label>
            )}
          </div>
        </div>
        {!res ? (
          <div className="q-actions">
            <button className="btn btn-primary" onClick={check}>
              Check
            </button>
          </div>
        ) : (
          <>
            <div className={`feedback ${res.correct ? 'good' : 'bad'}`}>
              {res.correct
                ? res.viaOption
                  ? `Matches the ${target.name} with ${res.viaOption.join(', ')}. The standard layout is on the right.`
                  : `That's the ${target.name}.`
                : `Not quite. ${fixSentence}`}
            </div>
            {!res.correct && res.lines.filter((l) => !l.ok).length > 1 && (
              <p className="q-sub" style={{ marginTop: 10 }}>
                Also check: {res.lines.filter((l) => !l.ok).slice(1).map((l) => l.text.split(':')[0].toLowerCase()).join(', ')}. The answer is drawn on the right.
              </p>
            )}
            <p className="q-sub" style={{ marginTop: 12 }}>
              <Link to={`/model/${target.id}`} target="_blank">
                Open the {target.name} page ↗
              </Link>
            </p>
          </>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Feature hunt
// ---------------------------------------------------------------------------
export function HuntQuestion({ q, onDone }: { q: HuntQ; onDone: Done }) {
  const [picked, setPicked] = useState<string | null>(null);
  const answer = MODEL_BY_ID[q.answerId];
  const huntWhy = (id: string) => {
    const s = layoutSentence(baseVariant(MODEL_BY_ID[id]));
    return `${nameOf(id)} doesn't: it has ${s.charAt(0).toLowerCase()}${s.slice(1)}`;
  };
  return (
    <div className="q-layout">
      <div>
        <div className="q-prompt">{q.prompt}</div>
        <p className="q-sub">One of these is right.</p>
        <div className="options">
          {q.options.map((id) => {
            const state = !picked ? '' : id === q.answerId ? ' correct' : id === picked ? ' wrong' : '';
            return (
              <button
                key={id}
                className={`option${state}`}
                disabled={Boolean(picked)}
                onClick={() => {
                  setPicked(id);
                  onDone({ score: id === q.answerId ? 1 : 0, summary: q.labels[q.answerId], fix: id === q.answerId ? undefined : huntWhy(id) });
                }}
              >
                <span className="box">{picked && id === q.answerId ? <IconCheck size={13} /> : picked === id ? <IconCross size={13} /> : null}</span>
                <span className="opt-name">{q.labels[id]}</span>
              </button>
            );
          })}
        </div>
        {picked && (
          <div className={`feedback ${picked === q.answerId ? 'good' : 'bad'}`}>
            {picked !== q.answerId && <div style={{ marginBottom: 6 }}>{huntWhy(picked)}</div>}
            {q.explain}
            <div style={{ marginTop: 6 }}>
              <strong>All correct answers:</strong> {q.allCorrect.map((id) => q.labels[id]).join(', ')}
            </div>
          </div>
        )}
      </div>
      <div>
        {picked && (
          <div className="card diagram-card fade-swap">
            <MachineDiagram spec={specFromConfig(answer.configs[0])} title={{ name: answer.name, sub: 'Standard layout' }} />
          </div>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Feedback: the layout in one sentence, then one sentence per mistake
// ---------------------------------------------------------------------------
function Fix({ good, layout, reasons }: { good: boolean; layout: string; reasons: string[] }) {
  return (
    <div className={`feedback ${good ? 'good' : 'bad'}`}>
      <div>
        <strong>{good ? 'Right. ' : 'This layout: '}</strong>
        {layout}
      </div>
      {!good && reasons.length > 0 && (
        <ul className="fix-list">
          {reasons.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
