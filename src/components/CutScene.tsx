// Clean, schematic animations for the Cutting lessons: spindles, parts and
// turrets drawn like the catalog front view, with no chips or coolant.
// Every scene is a pure function of t (0..1, looping), so it can be paused and scrubbed.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { t as tx } from '../i18n';
import { AxisArrow, BORE, CL, Force, Hole, Part, Sheet, Spindle, TIP_OD, Turret, ease, seg } from './lathe';
import '../styles/cutting.css';

function prefersReducedMotion(): boolean {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

/** A looping clock 0..1 with play/pause and scrubbing. */
export function useLoop(seconds: number) {
  const [t, setT] = useState(0.35);
  const [playing, setPlaying] = useState(() => !prefersReducedMotion());
  const last = useRef<number | null>(null);
  useEffect(() => {
    if (!playing) {
      last.current = null;
      return;
    }
    let raf = 0;
    const tick = (now: number) => {
      if (last.current !== null) {
        const dt = (now - last.current) / 1000;
        setT((v) => (v + dt / seconds) % 1);
      }
      last.current = now;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, seconds]);
  return { t, setT, playing, setPlaying };
}

export function SceneControls({ t, setT, playing, setPlaying, children }: ReturnType<typeof useLoop> & { children?: ReactNode }) {
  return (
    <div className="cs-controls">
      <button type="button" className="cs-play" onClick={() => setPlaying(!playing)} aria-label={playing ? tx('Pause', '一時停止') : tx('Play', '再生')}>
        {playing ? (
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M4 3h3v10H4zM9 3h3v10H9z" fill="currentColor" /></svg>
        ) : (
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M4 2.5l9 5.5-9 5.5z" fill="currentColor" /></svg>
        )}
      </button>
      <input
        type="range"
        min={0}
        max={1000}
        value={Math.round(t * 1000)}
        aria-label={tx('Position in the cycle', 'サイクル内の位置')}
        onChange={(e) => {
          setPlaying(false);
          setT(Number(e.target.value) / 1000);
        }}
      />
      {children}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Scenes. All drawing comes from ./lathe, so turrets and tools look the same
// in every lesson.
// ---------------------------------------------------------------------------

const RETRACT = 24;
const cutPhase = (t: number) => ease(seg(t, 0.12, 0.86));
const inOut = (t: number) => (t < 0.12 ? ease(seg(t, 0, 0.12)) : t > 0.88 ? 1 - ease(seg(t, 0.88, 1)) : 1);
const turns = (t: number) => t * 9;

function Caption({ children }: { children: ReactNode }) {
  return <p className="cs-caption">{children}</p>;
}

/** L/R simultaneous: upper turret on the L part, lower turret on the R part. */
export function SceneLR({ t }: { t: number }) {
  const p = cutPhase(t);
  const a = inOut(t);
  const upX = 316 - 120 * p;
  const loX = 484 + 120 * p;
  const upTip = CL - 36 - (1 - a) * RETRACT;
  const loTip = CL + 36 + (1 - a) * RETRACT;
  return (
    <Sheet label={tx('Upper turret turning the left part while the lower turret turns the right part', '上タレットがL側のワークを、下タレットがR側のワークを同時に加工')}>
      <Spindle side="L" face={146} />
      <Spindle side="R" face={654} />
      <Part x0={146} x1={316} r0={46} r1={36} cut={upX} phase={turns(t)} />
      <Part x0={654} x1={484} r0={46} r1={36} cut={loX} phase={turns(t)} />
      <Turret tier="upper" c={upX} face={upTip - TIP_OD} housing="right" label="CH1" sub={tx('upper turret', '上タレット')} tool="od" z="Z1" />
      <Turret tier="lower" c={loX} face={loTip + TIP_OD} housing="left" label="CH2" sub={tx('lower turret', '下タレット')} tool="od" z="Z2" />
    </Sheet>
  );
}

/** Upper/lower on the same part: OD turning from above while the lower turret drills the center. */
export function SceneUL({ t }: { t: number }) {
  const p = cutPhase(t);
  const a = inOut(t);
  const upX = 316 - 120 * p;
  const upTip = CL - 36 - (1 - a) * RETRACT;
  // fixed drill in an axial holder, its axis on the centerline: the part turns, the drill does not
  const len = 120;
  const tip = 344 - 124 * p;
  const c = tip + 17 + len;
  return (
    <>
      <Sheet label={tx('Upper and lower turrets cutting the same part at once', '上下のタレットが同じワークを同時に加工')}>
        <Spindle side="L" face={146} />
        <Part x0={146} x1={316} r0={46} r1={36} cut={upX} phase={turns(t)} />
        <Hole x={tip} y={CL - 11} w={316 - tip} h={22} />
        <Turret tier="lower" c={c} face={CL + BORE} housing="right" label="CH2" sub={tx('center drill', 'センタ穴あけ')} tool="axial" dir={-1} len={len} z="Z2" />
        <Turret tier="upper" c={upX} face={upTip - TIP_OD} housing="right" label="CH1" sub={tx('OD turning', '外径旋削')} tool="od" z="Z1" />
      </Sheet>
      <Caption>{tx('Cut-away view. The part turns; the drill on the centerline does not.', '断面図。ワークが回転し、中心線上のドリルは回転しません。')}</Caption>
    </>
  );
}

/** Balanced (pinch) cut: two tools on the same diameter from opposite sides. */
export function SceneBalance({ t, two }: { t: number; two: boolean }) {
  // with two tools the same pass finishes in half the time
  const p = two ? ease(seg(t, 0.12, 0.49)) : cutPhase(t);
  const a = inOut(t);
  const x = 546 - 340 * p;
  const r0 = 30;
  const r1 = 24;
  const bend = two ? 0 : 9 * ((x - 146) / 400) * a;
  const upTip = CL - r1 - (1 - a) * RETRACT + bend * Math.pow((x - 146) / 400, 2);
  const loTip = CL + r1 + (1 - a) * RETRACT;
  const done = two && t > 0.5 && t < 0.88;
  return (
    <>
      <Sheet label={two ? tx('Balanced cut: two tools pinch the bar from above and below', 'バランスカット：上下2本の工具でワークを挟んで加工') : tx('One tool pushing a long bar out of line', '1本の工具が長いワークを押し、たわませる')}>
        <Spindle side="L" face={146} />
        <Part x0={146} x1={546} r0={r0} r1={r1} cut={x} phase={turns(t)} bend={bend} />
        {!two && bend > 0.5 && <path d={`M146 ${CL}L546 ${CL}`} className="cs-ghost" />}
        <Turret tier="upper" c={x} face={upTip - TIP_OD} housing="right" label="CH1" tool="od" />
        {a > 0.6 && p < 1 && <Force x={x - 26} y={CL - r0 - 4} dir="down" />}
        {two && (
          <>
            <Turret tier="lower" c={x} face={loTip + TIP_OD} housing="right" label="CH2" tool="od" />
            {a > 0.6 && p < 1 && <Force x={x - 26} y={CL + r0 + 4} dir="up" />}
          </>
        )}
      </Sheet>
      <Caption>
        {two
          ? done
            ? tx('Pass done in half the time.', '半分の時間で完了。')
            : tx('Feed per tool ×2, and the two forces cancel.', '工具1本あたりの送り×2、2つの切削力が打ち消し合う。')
          : tx('One tool: the bar bends away from it (exaggerated).', '工具1本：ワークが逃げてたわむ（誇張表示）。')}
      </Caption>
    </>
  );
}

/**
 * Superimposed cutting on the SC-100X²: one station on the upper turret holds a
 * tool on each side of the drum, one for each spindle. The turret's own path cuts
 * the left part; the R-spindle (X2/Z2) moves by the turret's motion plus the path
 * its own part needs. The two tools are only a holder's width apart, so the two
 * part ends sit close together under the turret and never meet.
 */
export function SceneSuper({ t, partView }: { t: number; partView: boolean }) {
  const p = cutPhase(t);
  const a = inOut(t);
  const spread = 36; // tool A and tool B sit just outside the drum, one each side
  const cutL = 26; // how far tool A turns along the L part
  const cutR = 26; // how far tool B turns along the R part
  const lEnd = 372; // L part's free end
  const toolA = lEnd - cutL * p; // Z1
  const toolB = toolA + spread * 2;
  const tip = CL - 36 - (1 - a) * RETRACT; // X1: both tools sit at the same height
  const freeEnd = toolB - cutR * p; // R part: tool B works in from its free end
  const face = freeEnd + 150; // R chuck face (Z2 = Z1 motion + the part's own path)
  const dz = face - (lEnd + spread * 2 + 150);
  const dy = a * -6 + (1 - a) * 18; // X2: lines the R part up for its own diameter
  const camX = partView ? -dz : 0;
  const camY = partView ? -dy : 0;
  return (
    <>
      <Sheet label={partView ? tx('Part view: the right part stays still and the tool runs along it', 'ワーク視点：R側ワークを止めて見ると、工具がワークに沿って進む') : tx('Machine view: one turret station with a tool on each side, and the right spindle following the turret', '機械視点：1つのステーションの両側に工具、R側主軸がタレットを追う')}>
        <g transform={`translate(${camX} ${camY})`}>
          {!partView && (
            <>
              <Spindle side="L" face={146} />
              <Part x0={146} x1={lEnd} r0={46} r1={36} cut={toolA} phase={turns(t)} />
            </>
          )}
          <Spindle side="R" face={face} dy={dy} />
          <Part x0={face} x1={freeEnd} r0={40} r1={30} cut={toolB} phase={turns(t)} dy={dy} />
          {partView && <path d={`M${freeEnd} ${CL - 30 + dy}L${toolB} ${CL - 30 + dy}`} className="cs-trace" />}
          <Turret tier="upper" c={toolA + spread} face={tip - TIP_OD} a={52} w={64} housing="right" label={tx('Upper turret', '上タレット')} sub="X1 · Z1" tool="twin-od" spread={spread} z={partView ? undefined : 'Z1'} fade={partView ? 'A' : null} />
          <text x={toolA - 12} y={tip - 20} textAnchor="end" className="cs-tool-tag" opacity={partView ? 0.3 : 1}>A</text>
          <text x={toolB + 12} y={tip - 20} className="cs-tool-tag">B</text>
          {!partView && (
            <>
              <AxisArrow x1={face + 52} y1={CL + 96 + dy} x2={face + 108} y2={CL + 96 + dy} axis="z" label="Z2" lx={face + 114} ly={CL + 101 + dy} anchor="start" />
              <AxisArrow x1={face + 146} y1={CL - 34 + dy} x2={face + 146} y2={CL + 34 + dy} axis="x" label="X2" lx={face + 146} ly={CL - 44 + dy} />
            </>
          )}
        </g>
      </Sheet>
      <Caption>
        {partView ? tx('Seen from the R part, tool B simply runs along it.', 'R側ワークから見ると、工具Bはワークに沿って進むだけ。') : tx('Z2 = the turret’s Z1 motion + the R part’s own path.', 'Z2＝タレットのZ1の動き＋R側ワーク自身の加工経路。')}
      </Caption>
    </>
  );
}

// ---------------------------------------------------------------------------
// Timelines
// ---------------------------------------------------------------------------

export interface Op {
  label: string;
  s: number;
  kind?: 'cut' | 'mill' | 'drill' | 'transfer';
}
export interface Lane {
  label: string;
  ops: Op[];
}
export interface MachineRow {
  title: string;
  lanes: Lane[];
  transfer?: number; // part transfer at the end of the cycle, done together
}

export const cycleOf = (m: MachineRow) => Math.max(...m.lanes.map((l) => l.ops.reduce((a, o) => a + o.s, 0))) + (m.transfer ?? 0);

/** Lanes of work per turret. The cycle is set by the longest lane; shorter lanes wait. */
export function Timeline({ rows, playhead }: { rows: MachineRow[]; playhead?: number }) {
  const max = Math.max(...rows.map(cycleOf));
  const pct = (s: number) => `${(s / max) * 100}%`;
  return (
    <div className="tl">
      {rows.map((m) => {
        const cycle = cycleOf(m);
        const work = cycle - (m.transfer ?? 0);
        return (
          <div key={m.title} className="tl-machine">
            <div className="tl-head">
              <span className="tl-title">{m.title}</span>
              <span className="tl-cycle">
                {tx('Cycle', 'サイクル')} <strong>{cycle}</strong>{tx(' s', '秒')}
              </span>
            </div>
            <div className="tl-lanes" style={{ ['--w' as string]: pct(cycle) }}>
              {m.lanes.map((l) => {
                const used = l.ops.reduce((a, o) => a + o.s, 0);
                return (
                  <div key={l.label} className="tl-lane">
                    <span className="tl-lane-label">{l.label}</span>
                    <div className="tl-track">
                      {l.ops.map((o, i) => (
                        <span key={i} className={`tl-op tl-${o.kind ?? 'cut'}`} style={{ width: pct(o.s) }} title={`${o.label} ${o.s}s`}>
                          {/* short blocks carry no text (it would only show as "O…"); the name is in the tooltip */}
                          {o.s / max >= 0.09 && <span>{o.label}</span>}
                        </span>
                      ))}
                      {work - used > 0 && (
                        <span className="tl-op tl-wait" style={{ width: pct(work - used) }} title={tx('Waiting', '待ち')}>
                          <span>{tx('wait', '待ち')}</span>
                        </span>
                      )}
                      {m.transfer ? (
                        <span className="tl-op tl-transfer" style={{ width: pct(m.transfer) }} title={tx('Part transfer', 'ワーク受け渡し')}>
                          <span>⇄</span>
                        </span>
                      ) : null}
                    </div>
                  </div>
                );
              })}
              {playhead !== undefined && <span className="tl-playhead" style={{ left: `calc(var(--lane-label) + (100% - var(--lane-label)) * ${(playhead * cycle) / max})` }} />}
            </div>
          </div>
        );
      })}
    </div>
  );
}
