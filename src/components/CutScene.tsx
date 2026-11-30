// Clean, schematic animations for the Cutting lessons: spindles, parts and
// turrets drawn like the catalog front view, with no chips or coolant.
// Every scene is a pure function of t (0..1, looping), so it can be paused and scrubbed.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { t as tx } from '../i18n';
import '../styles/cutting.css';

const CL = 200; // centerline
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const ease = (p: number) => p * p * (3 - 2 * p);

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
// Drawing parts
// ---------------------------------------------------------------------------

function Defs() {
  return (
    <defs>
      <linearGradient id="cs-steel" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#f4f6f8" />
        <stop offset="0.5" stopColor="#dfe4e9" />
        <stop offset="1" stopColor="#b9c1ca" />
      </linearGradient>
      <linearGradient id="cs-cut" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffffff" />
        <stop offset="0.45" stopColor="#eef1f4" />
        <stop offset="1" stopColor="#c9d0d8" />
      </linearGradient>
      <linearGradient id="cs-navy" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#3a63b2" />
        <stop offset="1" stopColor="#1a3b7e" />
      </linearGradient>
      <pattern id="cs-grid" width="20" height="20" patternUnits="userSpaceOnUse">
        <path d="M20 0H0V20" fill="none" stroke="#eef2f1" strokeWidth="1" />
      </pattern>
      <marker id="cs-arr-x" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="var(--axis-x)" /></marker>
      <marker id="cs-arr-z" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="var(--axis-z)" /></marker>
      <marker id="cs-arr-f" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#c8322f" /></marker>
    </defs>
  );
}

function Sheet({ children, label }: { children: ReactNode; label: string }) {
  return (
    <svg className="cs" viewBox="0 0 800 400" role="img" aria-label={label}>
      <Defs />
      <rect width="800" height="400" fill="url(#cs-grid)" />
      <path d={`M8 ${CL}H792`} className="cs-cl" />
      {children}
    </svg>
  );
}

/** Spindle with chuck. side L: chuck face at x=146. side R: chuck face at x=654. dx/dy move it. */
function Spindle({ side, dx = 0, dy = 0, label, open = false }: { side: 'L' | 'R'; dx?: number; dy?: number; label?: string; open?: boolean }) {
  const m = side === 'L' ? 1 : -1;
  const X = (x: number) => (side === 'L' ? x : 800 - x);
  const jaw = open ? 14 : 0;
  return (
    <g transform={`translate(${dx} ${dy})`}>
      <rect x={Math.min(X(16), X(116))} y={CL - 72} width="100" height="144" fill="url(#cs-navy)" />
      <text x={X(66)} y={CL + 6} className="cs-spindle-label" textAnchor="middle">{label ?? side}</text>
      <rect x={Math.min(X(116), X(146))} y={CL - 54} width="30" height="108" fill="#55657e" />
      <rect x={Math.min(X(140), X(156)) + (m === 1 ? 0 : 0)} y={CL - 54 - jaw} width="16" height="22" fill="#8693a8" />
      <rect x={Math.min(X(140), X(156))} y={CL + 32 + jaw} width="16" height="22" fill="#8693a8" />
    </g>
  );
}

/**
 * A round bar seen from the side. It runs from the chuck face (x0) to the free end (x1).
 * Material between the free end and `cut` has been turned down to r1; a hole of radius rh
 * goes in from the free end to `hole`.
 */
function Part({ x0, x1, r0, r1, cut, hole, rh = 10, t, dx = 0, dy = 0, bend = 0 }: {
  x0: number; x1: number; r0: number; r1: number; cut: number; hole?: number; rh?: number; t: number; dx?: number; dy?: number; bend?: number;
}) {
  const dir = Math.sign(x1 - x0);
  const len = Math.abs(x1 - x0);
  const yOff = (x: number) => bend * Math.pow(Math.abs(x - x0) / len, 2);
  const turned = (x: number) => (dir > 0 ? x >= cut : x <= cut);
  const radius = (x: number) => (turned(x) ? r1 : r0);
  // the profile has a step at `cut`, so sample it on both sides of the step
  const pts: string[] = [];
  const xs = [x0, ...Array.from({ length: 23 }, (_, i) => x0 + ((x1 - x0) * (i + 1)) / 24), x1];
  const stepX = clamp(cut, Math.min(x0, x1), Math.max(x0, x1));
  const all = [...xs, stepX - dir * 0.01, stepX + dir * 0.01].sort((a, b) => dir * (a - b));
  all.forEach((x) => pts.push(`${x},${CL - radius(x) + yOff(x)}`));
  [...all].reverse().forEach((x) => pts.push(`${x},${CL + radius(x) + yOff(x)}`));
  // rotation marks: lines across the visible half of the bar, moving with the spin
  const marks = [0, 1, 2, 3, 4, 5].map((k) => {
    const ph = (k / 6) * Math.PI * 2 + t * Math.PI * 2 * 9;
    const s = Math.sin(ph);
    return { y: -Math.cos(ph), o: s > 0 ? 0.08 + 0.22 * s : 0 };
  });
  return (
    <g transform={`translate(${dx} ${dy})`}>
      <polygon points={pts.join(' ')} fill="url(#cs-cut)" stroke="#8d98a5" strokeWidth="1.2" />
      {marks.map((mk, i) =>
        mk.o > 0 ? (
          <line key={i} x1={x0 + dir * 4} x2={x1 - dir * 4} y1={CL + mk.y * (r1 - 2) + yOff((x0 + x1) / 2)} y2={CL + mk.y * (r1 - 2) + yOff((x0 + x1) / 2)} stroke="#6f7a86" strokeOpacity={mk.o} strokeWidth="1" />
        ) : null,
      )}
      {hole !== undefined && Math.abs(hole - x1) > 1 && (
        <rect x={Math.min(hole, x1)} y={CL - rh} width={Math.abs(hole - x1)} height={rh * 2} fill="#3b475c" fillOpacity="0.55" />
      )}
    </g>
  );
}

/** A turning tool: holder plus insert, tip at (x, y), pointing down (into the part from above) or up. */
function Tool({ x, y, dir, color = 'var(--md-insert, #d9ab1e)' }: { x: number; y: number; dir: 'down' | 'up'; color?: string }) {
  const s = dir === 'down' ? -1 : 1;
  return (
    <g>
      <rect x={x - 7} y={dir === 'down' ? y - 56 : y + 12} width="14" height="44" fill="#2b3138" />
      <path d={`M${x} ${y}L${x - 9} ${y + s * 14}L${x + 9} ${y + s * 14}Z`} fill={color} stroke="#7a5f0a" strokeWidth="0.8" />
    </g>
  );
}

function Turret({ x, y, w = 96, h = 54, label, sub }: { x: number; y: number; w?: number; h?: number; label: string; sub?: string }) {
  return (
    <g>
      <rect x={x - w / 2} y={y} width={w} height={h} fill="#dfe4e9" stroke="#9aa4af" />
      <text x={x} y={y + h / 2 + (sub ? -2 : 5)} textAnchor="middle" className="cs-turret-label">{label}</text>
      {sub && <text x={x} y={y + h / 2 + 14} textAnchor="middle" className="cs-turret-sub">{sub}</text>}
    </g>
  );
}

function AxisArrow({ x1, y1, x2, y2, axis, label, lx, ly }: { x1: number; y1: number; x2: number; y2: number; axis: 'x' | 'z'; label: string; lx: number; ly: number }) {
  return (
    <g>
      <path d={`M${x1} ${y1}L${x2} ${y2}`} className={`cs-axis cs-axis-${axis}`} markerStart={`url(#cs-arr-${axis})`} markerEnd={`url(#cs-arr-${axis})`} />
      <text x={lx} y={ly} className={`cs-axis-label cs-axis-label-${axis}`} textAnchor="middle">{label}</text>
    </g>
  );
}

function Force({ x, y, dir }: { x: number; y: number; dir: 'down' | 'up' }) {
  const d = dir === 'down' ? 1 : -1;
  return <path d={`M${x + 22} ${y - d * 30}L${x + 22} ${y - d * 4}`} stroke="#c8322f" strokeWidth="3" markerEnd="url(#cs-arr-f)" />;
}

const cutPhase = (t: number) => ease(seg(t, 0.12, 0.86));
const inOut = (t: number) => (t < 0.12 ? ease(seg(t, 0, 0.12)) : t > 0.88 ? 1 - ease(seg(t, 0.88, 1)) : 1);

// ---------------------------------------------------------------------------
// Scenes
// ---------------------------------------------------------------------------

/** L/R simultaneous: upper turret on the L part, lower turret on the R part. */
export function SceneLR({ t }: { t: number }) {
  const p = cutPhase(t);
  const a = inOut(t);
  const upX = 316 - 120 * p;
  const loX = 484 + 120 * p;
  const upY = CL - 36 - (1 - a) * 34;
  const loY = CL + 36 + (1 - a) * 34;
  return (
    <Sheet label={tx('Upper turret turning the left part while the lower turret turns the right part', '上タレットがL側のワークを、下タレットがR側のワークを同時に加工')}>
      <Spindle side="L" />
      <Spindle side="R" />
      <Part x0={146} x1={316} r0={46} r1={36} cut={upX} t={t} />
      <Part x0={654} x1={484} r0={46} r1={36} cut={loX} t={t} />
      <Turret x={upX + 36} y={22} label="CH1" sub={tx('upper turret', '上タレット')} />
      <Tool x={upX} y={upY} dir="down" />
      <Turret x={loX - 36} y={324} label="CH2" sub={tx('lower turret', '下タレット')} />
      <Tool x={loX} y={loY} dir="up" />
      <AxisArrow x1={upX + 96} y1={52} x2={upX + 150} y2={52} axis="z" label="Z1" lx={upX + 123} ly={44} />
      <AxisArrow x1={loX - 150} y1={350} x2={loX - 96} y2={350} axis="z" label="Z2" lx={loX - 123} ly={372} />
    </Sheet>
  );
}

/** Upper/lower on the same part: OD turning from above while the lower turret drills the center. */
export function SceneUL({ t }: { t: number }) {
  const p = cutPhase(t);
  const a = inOut(t);
  const upX = 316 - 120 * p;
  const upY = CL - 36 - (1 - a) * 34;
  const drillTip = 340 - 130 * p;
  const drillIn = Math.min(316, drillTip);
  return (
    <Sheet label={tx('Upper and lower turrets cutting the same part at once', '上下のタレットが同じワークを同時に加工')}>
      <Spindle side="L" />
      <Spindle side="R" open label="R" />
      <Part x0={146} x1={316} r0={46} r1={36} cut={upX} hole={drillIn} rh={11} t={t} />
      <Turret x={upX + 36} y={22} label="CH1" sub={tx('OD turning', '外径旋削')} />
      <Tool x={upX} y={upY} dir="down" />
      {/* lower turret holding a drill on the centerline */}
      <Turret x={drillTip + 150} y={324} label="CH2" sub={tx('center drill', 'センタ穴あけ')} />
      <rect x={drillTip + 112} y={CL - 12} width="22" height={124 + 12} fill="#2b3138" />
      <rect x={drillTip} y={CL - 7} width="114" height="14" fill="#b9c1ca" stroke="#6c788d" />
      <path d={`M${drillTip} ${CL - 7}L${drillTip - 10} ${CL}L${drillTip} ${CL + 7}Z`} fill="#d9ab1e" />
      <AxisArrow x1={upX + 96} y1={52} x2={upX + 150} y2={52} axis="z" label="Z1" lx={upX + 123} ly={44} />
    </Sheet>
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
  const bend = two ? 0 : 9 * Math.pow((x - 146) / 400, 1) * a;
  const upY = CL - r1 - (1 - a) * 34 + bend * Math.pow((x - 146) / 400, 2);
  const loY = CL + r1 + (1 - a) * 34;
  const done = two && t > 0.5 && t < 0.88;
  return (
    <Sheet label={two ? tx('Balanced cut: two tools pinch the bar from above and below', 'バランスカット：上下2本の工具でワークを挟んで加工') : tx('One tool pushing a long bar out of line', '1本の工具が長いワークを押し、たわませる')}>
      <Spindle side="L" />
      <Part x0={146} x1={546} r0={r0} r1={r1} cut={x} t={t} bend={bend} />
      {!two && bend > 0.5 && <path d={`M146 ${CL}L546 ${CL}`} className="cs-ghost" />}
      <Turret x={x + 36} y={22} label="CH1" />
      <Tool x={x} y={upY} dir="down" />
      {a > 0.6 && p < 1 && <Force x={x} y={CL - r0 - 4} dir="down" />}
      {two && (
        <>
          <Turret x={x + 36} y={324} label="CH2" />
          <Tool x={x} y={loY} dir="up" />
          {a > 0.6 && p < 1 && <Force x={x} y={CL + r0 + 4} dir="up" />}
        </>
      )}
      <text x="780" y="392" textAnchor="end" className="cs-readout">
        {two
          ? done
            ? tx('Pass done in half the time', '半分の時間で完了')
            : tx('Feed per tool ×2 · forces cancel', '工具1本あたりの送り×2・切削力が打ち消し合う')
          : tx('One tool: the bar bends away (exaggerated)', '工具1本：ワークが逃げてたわむ（誇張表示）')}
      </text>
    </Sheet>
  );
}

/**
 * Superimposed cutting on the SC-100X²: one upper turret carries two tools,
 * one for each spindle. The turret's own path cuts the left part; the R-spindle
 * (X2/Z2) moves by the turret's motion plus the path its own part needs.
 */
export function SceneSuper({ t, partView }: { t: number; partView: boolean }) {
  const p = cutPhase(t);
  const a = inOut(t);
  const tc = 400 - 110 * p; // turret center (Z1)
  const toolA = tc - 74;
  const toolB = tc + 74;
  const tipY = CL - 36 - (1 - a) * 34; // X1: both tools sit at the same height
  // the R part needs its own cut: from its free end (484) toward its chuck, to radius 30
  const bRel = 484 + 110 * p; // where tool B should be on the R part, if the R part were still
  const dz = toolB - bRel; // Z2: the R-spindle follows the turret plus its own path
  const dy = -6 * a + (1 - a) * 18; // X2: lines the R part up for its own diameter
  const camX = partView ? -dz : 0;
  const camY = partView ? -dy : 0;
  return (
    <Sheet label={partView ? tx('Part view: the right part stays still and the tool runs along it', 'ワーク視点：R側ワークを止めて見ると、工具がワークに沿って進む') : tx('Machine view: one turret, two tools, and the right spindle following the turret', '機械視点：1つのタレットに2本の工具、R側主軸がタレットを追う')}>
      <g transform={`translate(${camX} ${camY})`}>
        <g opacity={partView ? 0.1 : 1}>
          <Spindle side="L" />
          <Part x0={146} x1={316} r0={46} r1={36} cut={toolA} t={t} />
        </g>
        <Spindle side="R" dx={dz} dy={dy} />
        <Part x0={654} x1={484} r0={40} r1={30} cut={bRel} t={t} dx={dz} dy={dy} />
        {partView && <path d={`M${484 + dz} ${CL - 30 + dy}L${bRel + dz} ${CL - 30 + dy}`} className="cs-trace" />}
        <Turret x={tc} y={22} w={190} label={tx('Upper turret', '上タレット')} sub="X1 · Z1" />
        <Tool x={toolA} y={tipY} dir="down" />
        <Tool x={toolB} y={tipY} dir="down" />
        <text x={toolA - 14} y={tipY - 30} textAnchor="end" className="cs-tool-tag">A</text>
        <text x={toolB + 14} y={tipY - 30} className="cs-tool-tag">B</text>
        {!partView && (
          <>
            <AxisArrow x1={tc - 95} y1={18} x2={tc + 95} y2={18} axis="z" label="Z1" lx={tc} ly={13} />
            <AxisArrow x1={700 + dz} y1={CL + 92 + dy} x2={770 + dz} y2={CL + 92 + dy} axis="z" label="Z2" lx={735 + dz} ly={CL + 116 + dy} />
            <AxisArrow x1={784 + dz} y1={CL - 120 + dy} x2={784 + dz} y2={CL - 80 + dy} axis="x" label="X2" lx={772 + dz} ly={CL - 128 + dy} />
          </>
        )}
      </g>
      <text x="780" y="392" textAnchor="end" className="cs-readout">
        {partView ? tx('Seen from the R part: tool B runs steadily along it', 'R側ワークから見ると、工具Bはワークに沿って一定に進む') : tx('Z2 = the turret’s Z1 motion + the R part’s own path', 'Z2＝タレットのZ1の動き＋R側ワーク自身の加工経路')}
      </text>
    </Sheet>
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
                          <span>{o.label}</span>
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
