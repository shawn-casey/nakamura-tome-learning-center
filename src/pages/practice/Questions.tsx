import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import MachineDiagram, { specFromConfig, specFromLayout, specFromVariant } from '../../components/MachineDiagram';
import { IconCheck, IconCross } from '../../components/icons';
import { MODEL_BY_ID } from '../../data/models';
import type { Model } from '../../data/types';
import { layoutSentence, whyMatch, whyNot, whyNotShort } from '../../lib/explain';
import { baseVariant, resolveModel } from '../../lib/layout';
import { joinList, t, tr, type T } from '../../i18n';
import { EMPTY_BUILD, buildLayout, checkBuild, scorePick, type BuildCheck, type BuildState, type HuntQ, type LayoutQ } from '../../lib/quiz';

export interface Result {
  score: number; // 0..1
  summary: string;
  fix?: string; // one sentence shown on the results screen when the answer wasn't perfect
}

type Done = (r: Result) => void;

const nameOf = (id: string) => MODEL_BY_ID[id].name;
const withNotes = (notes: T[]) => t(`with ${joinList(notes.map((n) => tr(n)))}`, `${joinList(notes.map((n) => tr(n)))}を選べば該当`);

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
    onDone({ score, summary: joinList(shownCorrect.map(nameOf)), fix: reasons[0] });
  };

  return (
    <div className="q-layout">
      <div className="card diagram-card">
        <MachineDiagram spec={specFromVariant(q.group.representative)} />
      </div>
      <div>
        <div className="q-prompt">{t('Which machines can have this layout?', 'この構成にできる機種はどれですか？')}</div>
        <p className="q-sub">{t('Select every one that matches. Options count too.', '当てはまる機種をすべて選んでください。オプションで該当する機種も正解です。')}</p>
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
                {checked && via?.viaOption && <span className="opt-note">{withNotes(via.notes)}</span>}
                {checked && isRight && !picked && <span className="opt-note">{t('missed', '選択漏れ')}</span>}
                {checked && !isRight && picked && <span className="opt-note opt-note--bad">{whyNotShort(MODEL_BY_ID[id], shown)}</span>}
              </button>
            );
          })}
        </div>
        {!checked ? (
          <div className="q-actions">
            <button className="btn btn-primary" disabled={sel.length === 0} onClick={check}>
              {t('Check', '答え合わせ')}
            </button>
          </div>
        ) : (
          <>
            <Fix good={reasons.length === 0} layout={layoutSentence(shown)} reasons={reasons} />
            {hidden.length > 0 && (
              <p className="q-sub" style={{ marginTop: 10 }}>
                {t('Also matches: ', 'ほかにも該当：')}
                {joinList(hidden.map((m) => nameOf(m.modelId)))}
                {t('.', '。')}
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
    onDone({ score: found / answer.size, summary: joinList([...answer].map(nameOf)), fix: reasons[0] });
  };

  return (
    <div className="q-layout">
      <div className="card diagram-card">
        <MachineDiagram spec={specFromVariant(q.group.representative)} />
      </div>
      <div>
        <div className="q-prompt">{t('Name the machines with this layout', 'この構成の機種名をすべて入力してください')}</div>
        <p className="q-sub">
          {answer.size === 1 ? t('One machine matches.', '該当は1機種です。') : t(`${answer.size} machines match.`, `該当は${answer.size}機種です。`)}
          {t(' Press Enter after each name.', '機種名を1つ入力するたびにEnterキーを押してください。')}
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
            placeholder={t('e.g. WY-150V', '例：WY-150V')}
            aria-label={t('Model name', '機種名')}
            disabled={checked}
            autoFocus
            autoComplete="off"
            spellCheck={false}
          />
          <button className="btn btn-secondary" type="submit" disabled={checked}>
            {t('Add', '追加')}
          </button>
        </form>
        <div className="answers">
          {entries.map((e, i) => (
            <span
              key={i}
              className={`answer${checked ? (e.ok ? ' good' : e.id ? ' bad' : ' unknown') : ''}`}
              title={e.id ? '' : t('Not a machine in the current lineup', '現行機種にない名前です')}
            >
              {e.id ? nameOf(e.id) : e.raw}
              {!checked && (
                <button aria-label={t(`Remove ${e.raw}`, `${e.raw}を削除`)} onClick={() => setEntries((x) => x.filter((_, j) => j !== i))}>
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
              {t('Check', '答え合わせ')}
            </button>
            <button className="btn btn-secondary" onClick={check}>
              {t("I don't know", '答えを見る')}
            </button>
          </div>
        )}
        {checked && <Fix good={reasons.length === 0 && entries.every((e) => e.ok)} layout={layoutSentence(q.group.representative)} reasons={reasons} />}
        {checked && (entries.some((e) => !e.ok) || entries.length < answer.size) && (
          <p className="q-sub" style={{ marginTop: 12 }}>
            {entries.some((e) => e.id && !e.ok) && t('Red: a real machine, but a different layout. ', '赤：実在する機種ですが、構成が違います。')}
            {entries.some((e) => !e.id) && t('Crossed out: not in the current lineup. ', '取り消し線：現行機種にない名前です。')}
            {entries.filter((e) => e.ok).length < answer.size && t('Dashed: the ones you missed.', '破線：入力されなかった正解の機種です。')}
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
            <MachineDiagram spec={specFromLayout(built.units, built.right)} title={{ name: t('Your build', '組み立てた構成'), sub: target.name }} />
          </div>
        ) : (
          <div className="compare-2">
            <figure>
              <figcaption>{t('Your build', '組み立てた構成')}</figcaption>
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
        <div className="q-prompt">{t(`Build the ${target.name}`, `${target.name}の構成を組み立ててください`)}</div>
        <p className="q-sub">{t('Set up the standard layout. If it matches an optional spec, that counts too.', '標準の構成を作ってください。オプション仕様と一致した場合も正解です。')}</p>
        <div className="builder">
          <div className="builder-row">
            <span className="builder-label">{t('Upper', '上部')}</span>
            <Seg
              label={t('Upper', '上部')}
              value={b.upper}
              onChange={(v) => set('upper', v)}
              options={[
                ['turret', t('1 turret', 'タレット1台')],
                ['turret2', t('2 turrets', 'タレット2台')],
                ['b-turret', t('B-axis turret', 'B軸タレット')],
                ['tool-spindle', t('Tool spindle', '工具主軸')],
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
                    {yUpperCount === 2
                      ? i === 0
                        ? t('Y on CH1 (left)', 'CH1（左）にY軸')
                        : t('Y on CH2 (right)', 'CH2（右）にY軸')
                      : t('Y on CH1', 'CH1にY軸')}
                  </label>
                ))}
              </div>
            )}
          </div>
          <div className="builder-row">
            <span className="builder-label">{t('Lower', '下部')}</span>
            <Seg
              label={t('Lower', '下部')}
              value={b.lower}
              onChange={(v) => set('lower', v)}
              options={[
                ['none', t('Nothing', 'なし')],
                ['turret', t('1 turret', 'タレット1台')],
                ['turret2', t('2 turrets', 'タレット2台')],
                ['fixed', t('Fixed turret', '固定タレット')],
              ]}
            />
            {(b.upper === 'tool-spindle' || b.upper === 'turret2') && b.lower === 'turret' && (
              <Seg
                label={t('Lower turret side', '下タレットの位置')}
                value={b.lowerSide}
                onChange={(v) => set('lowerSide', v)}
                options={[
                  ['left', t('Under L spindle', 'L側')],
                  ['right', t('Under R spindle', 'R側')],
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
                    {yLowerCount === 2
                      ? i === 0
                        ? t('Y on right turret', 'R側のタレットにY軸')
                        : t('Y on left turret', 'L側のタレットにY軸')
                      : t('Y on lower turret', '下タレットにY軸')}
                  </label>
                ))}
              </div>
            )}
          </div>
          {b.upper === 'turret' && b.lower === 'turret' && (
            <label className="toggle">
              <input type="checkbox" checked={b.flip} onChange={(e) => set('flip', e.target.checked)} />
              {t('Swap sides: upper turret on the right, lower turret on the left', '左右を入れ替える：上タレットを右、下タレットを左に')}
            </label>
          )}
          <div className="builder-row">
            <span className="builder-label">{t('Right side', 'R側')}</span>
            <Seg
              label={t('Right side', 'R側')}
              value={b.right}
              onChange={(v) => set('right', v)}
              options={[
                ['opposed', t('Opposed spindle', '対向主軸')],
                ['sub', t('Sub spindle', '又兵衛（R側主軸）')],
                ['none', t('Nothing', 'なし')],
              ]}
            />
            {b.right !== 'none' && (
              <label className="toggle">
                <input type="checkbox" checked={b.x3} onChange={(e) => set('x3', e.target.checked)} />
                {t('Right spindle moves in X (X3)', 'R側主軸にX軸（X3）あり')}
              </label>
            )}
          </div>
        </div>
        {!res ? (
          <div className="q-actions">
            <button className="btn btn-primary" onClick={check}>
              {t('Check', '答え合わせ')}
            </button>
          </div>
        ) : (
          <>
            <div className={`feedback ${res.correct ? 'good' : 'bad'}`}>
              {res.correct
                ? res.viaOption
                  ? t(
                      `Matches the ${target.name} with ${joinList(res.viaOption.map((n) => tr(n)))}. The standard layout is on the right.`,
                      `${target.name}で${joinList(res.viaOption.map((n) => tr(n)))}を選んだ場合の構成と一致します。標準の構成は右の図です。`,
                    )
                  : t(`That's the ${target.name}.`, `正解。${target.name}の構成です。`)
                : t(`Not quite. ${fixSentence}`, `不正解。${fixSentence}`)}
            </div>
            {!res.correct && res.lines.filter((l) => !l.ok).length > 1 && (
              <p className="q-sub" style={{ marginTop: 10 }}>
                {t(
                  `Also check: ${joinList(res.lines.filter((l) => !l.ok).slice(1).map((l) => l.label))}. The answer is drawn on the right.`,
                  `ほかの相違点：${joinList(res.lines.filter((l) => !l.ok).slice(1).map((l) => l.label))}。正解は右の図です。`,
                )}
              </p>
            )}
            <p className="q-sub" style={{ marginTop: 12 }}>
              <Link to={`/model/${target.id}`} target="_blank">
                {t(`Open the ${target.name} page ↗`, `${target.name}のページを開く ↗`)}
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
    return t(`${nameOf(id)} doesn't: it has ${s.charAt(0).toLowerCase()}${s.slice(1)}`, `${nameOf(id)}は該当しません。${nameOf(id)}の構成：${s}`);
  };
  return (
    <div className="q-layout">
      <div>
        <div className="q-prompt">{q.prompt}</div>
        <p className="q-sub">{t('One of these is right.', '正解は1つです。')}</p>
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
              <strong>{t('All correct answers:', '正解の機種：')}</strong> {joinList(q.allCorrect.map((id) => q.labels[id]))}
            </div>
          </div>
        )}
      </div>
      <div>
        {picked && (
          <div className="card diagram-card fade-swap">
            <MachineDiagram spec={specFromConfig(answer.configs[0])} title={{ name: answer.name, sub: t('Standard layout', '標準の構成') }} />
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
        <strong>{good ? t('Right. ', '正解。') : t('This layout: ', 'この構成：')}</strong>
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
