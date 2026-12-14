// Two figures that explain the turret itself: how the drum holds its tools
// (end view and front view, side by side) and how a turret drills.
import { useState, type ReactNode } from 'react';
import { t as tx } from '../i18n';
import { AxisArrow, CL, DRILL, DRILL_EDGE, Hole, INK, INSERT, INSERT_EDGE, NUT, Part, Sheet, Spindle, SpinMark, Turret, ease, seg } from './lathe';
import '../styles/cutting.css';

export type Holder = 'od' | 'axial' | 'radial-live' | 'axial-live';
export const HOLDERS: Holder[] = ['od', 'axial', 'radial-live', 'axial-live'];
// a typical tooling layout: the four kinds of holder around the 12 faces
const LAYOUT: Holder[] = Array.from({ length: 12 }, (_, k) => (['od', 'radial-live', 'axial', 'axial-live'] as Holder[])[k % 4]);

export function holderName(h: Holder): string {
  switch (h) {
    case 'od':
      return tx('Turning tool', '旋削工具');
    case 'axial':
      return tx('Fixed drill, on center', '固定ドリル（中心）');
    case 'radial-live':
      return tx('Rotating tool, radial', '回転工具（ラジアル）');
    case 'axial-live':
      return tx('Rotating tool, axial', '回転工具（アキシャル）');
  }
}

function holderNote(h: Holder): string {
  switch (h) {
    case 'od':
      return tx('Points straight at the part. It stays still while the part turns.', 'ワークに向かってまっすぐ付きます。ワークが回転し、工具は回りません。');
    case 'axial':
      return tx('Lies along Z in an axial holder. The turret puts it on the centerline and the part turns.', 'アキシャルホルダでZ方向に付きます。タレットが中心線に合わせ、ワークが回転します。');
    case 'radial-live':
      return tx('Turned by the turret and pointing at the part: cross holes, flats, slots.', 'タレットの駆動で回転し、ワークに向かって付きます。横穴・二面幅・溝などに。');
    case 'axial-live':
      return tx('Turned by the turret and lying along Z: holes and slots on the face.', 'タレットの駆動で回転し、Z方向に付きます。端面の穴や溝に。');
  }
}

// ---------------------------------------------------------------------------
// Figure 1: the drum in end view and front view
// ---------------------------------------------------------------------------

const EX = 160; // end view: drum centre
const EY = 170;
const A = 64; // drum apothem in this figure (bigger than in the scenes)
const R = A / Math.cos(Math.PI / 12);
const PY = 350; // part centre height, both views (low enough that the parked tools clear the chuck)
const FX = 690; // front view: drum centre
const FW = 56;

const dodecagon = (cx: number, cy: number, r: number) =>
  Array.from({ length: 12 }, (_, j) => {
    const a = ((105 + 30 * j) * Math.PI) / 180;
    return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
  }).join(' ');

/** A holder on the bottom face of the end view, pointing down (outward). Axial tools are seen end-on. */
function EndHolder({ type, cx, face, active }: { type: Holder; cx: number; face: number; active: boolean }) {
  const block = active ? 'var(--accent)' : INK;
  switch (type) {
    case 'od':
      return (
        <g>
          <rect x={cx - 12} y={face} width="24" height="12" fill={block} />
          <rect x={cx - 6} y={face + 12} width="12" height="22" fill={INK} />
          <path d={`M${cx} ${face + 46}L${cx - 8} ${face + 34}L${cx + 8} ${face + 34}Z`} fill={INSERT} stroke={INSERT_EDGE} strokeWidth="0.8" />
        </g>
      );
    case 'radial-live':
      return (
        <g>
          <rect x={cx - 13} y={face} width="26" height="14" fill={block} />
          <rect x={cx - 9} y={face + 14} width="18" height="9" fill={NUT} />
          <rect x={cx - 4} y={face + 23} width="8" height="23" fill={DRILL} stroke={DRILL_EDGE} strokeWidth="0.8" />
          <path d={`M${cx - 4} ${face + 46}L${cx} ${face + 52}L${cx + 4} ${face + 46}Z`} fill={DRILL} stroke={DRILL_EDGE} strokeWidth="0.8" />
        </g>
      );
    case 'axial':
    case 'axial-live':
      return (
        <g>
          <rect x={cx - 15} y={face} width="30" height="30" fill={block} />
          {type === 'axial-live' && <circle cx={cx} cy={face + 18} r="10" fill={NUT} />}
          <circle cx={cx} cy={face + 18} r="5.5" fill={DRILL} stroke={DRILL_EDGE} strokeWidth="0.8" />
          <circle cx={cx} cy={face + 18} r="1.4" fill={DRILL_EDGE} />
        </g>
      );
  }
}

export function TurretViews() {
  const [idx, setIdx] = useState(0);
  const active = ((idx % 12) + 12) % 12;
  const type = LAYOUT[active];
  const pick = (h: Holder) => {
    for (const d of [0, 1, -1, 2, -2, 3, -3]) {
      if (LAYOUT[(((idx + d) % 12) + 12) % 12] === h) {
        setIdx(idx + d);
        return;
      }
    }
  };
  const front: { tool: 'od' | 'axial' | 'radial-live' | 'axial-live'; len?: number } =
    type === 'axial' ? { tool: 'axial', len: 64 } : type === 'axial-live' ? { tool: 'axial-live', len: 54 } : { tool: type };

  return (
    <div className="card diagram-card">
      <Sheet label={tx('A 12-sided drum turret in end view and front view', '12角ドラムタレットの側面図と正面図')} cl={false} w={830}>
        <text x="20" y="28" className="cs-view-title">{tx('End view (along Z)', '側面図（Z方向から）')}</text>
        <text x="314" y="28" className="cs-view-title">{tx('Front view (as in every drawing here)', '正面図（このサイトの図と同じ向き）')}</text>
        <path d="M296 40V420" stroke="#dfe4e9" strokeWidth="1.5" />

        {/* projection lines: the same heights in both views */}
        <path d={`M300 ${EY - A}H${FX - FW / 2 - 6}M300 ${EY + A}H${FX - FW / 2 - 6}`} className="cs-proj" />

        {/* end view: part and chuck */}
        <circle cx={EX} cy={PY} r="56" fill="#6b7890" />
        <circle cx={EX} cy={PY} r="40" fill="url(#cs-face)" stroke="#8d98a5" />
        <path d={`M${EX - 6} ${PY}H${EX + 6}M${EX} ${PY - 6}V${PY + 6}`} stroke="#8d98a5" />

        {/* end view: the drum indexes; holders turn with it */}
        <g className="tv-drum" style={{ transform: `rotate(${-30 * idx}deg)`, transformOrigin: `${EX}px ${EY}px`, transformBox: 'view-box' }}>
          {LAYOUT.map((h, k) => (
            <g key={k} transform={`rotate(${30 * k} ${EX} ${EY})`}>
              <EndHolder type={h} cx={EX} face={EY + A} active={k === active} />
            </g>
          ))}
          <polygon points={dodecagon(EX, EY, R)} fill="url(#cs-face)" stroke="#7d8896" strokeWidth="1.2" />
          <circle cx={EX} cy={EY} r="42" fill="none" stroke="#c3cad2" />
          <circle cx={EX} cy={EY} r="16" fill="#c3cad2" stroke="#8d98a5" />
          {LAYOUT.map((_, k) => (
            <text key={k} x={EX} y={EY + 56} transform={`rotate(${30 * k} ${EX} ${EY})`} textAnchor="middle" className={`cs-station${k === active ? ' is-active' : ''}`}>
              {k + 1}
            </text>
          ))}
        </g>

        {/* front view: spindle and part, parked clear of the turret */}
        <path d={`M300 ${PY}H612`} className="cs-cl" />
        <g transform={`translate(0 ${PY - CL})`}>
          <Spindle side="L" face={450} />
          <Part x0={450} x1={570} r0={40} />
        </g>
        <Turret tier="upper" c={FX} face={EY + A} a={A} w={FW} housing="right" label="CH1" tool={front.tool} len={front.len} dir={-1} />
        <path d={`M${FX} 80V${EY - A - 4}`} stroke="#6c7684" strokeWidth="1" />
        <circle cx={FX} cy={EY - A - 4} r="2" fill="#6c7684" />
        <text x={FX} y="72" textAnchor="middle" className="cs-callout">{tx('12-sided drum, seen from the side', '12角ドラムを横から見た形')}</text>
        <text x={FX + 34} y="252" className="cs-callout">{tx('cutting position', '加工位置')}</text>

        {/* axes */}
        <AxisArrow x1={30} y1={364} x2={30} y2={412} axis="x" label="X" lx={30} ly={354} />
        <AxisArrow x1={48} y1={428} x2={96} y2={428} axis="y" label="Y" lx={104} ly={433} anchor="start" />
        <AxisArrow x1={640} y1={364} x2={640} y2={412} axis="x" label="X" lx={640} ly={354} />
        <AxisArrow x1={658} y1={428} x2={706} y2={428} axis="z" label="Z" lx={714} ly={433} anchor="start" />
      </Sheet>
      <div className="cs-controls">
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setIdx(idx + 1)}>
          {tx('Index to the next face', '次の面へ割り出す')}
        </button>
        <div className="legend" style={{ margin: 0 }}>
          {HOLDERS.map((h) => (
            <button key={h} className="legend-chip" aria-pressed={type === h} onClick={() => pick(h)}>
              {holderName(h)}
            </button>
          ))}
        </div>
      </div>
      <p className="cs-caption" aria-live="polite">
        <strong>
          {tx(`Station ${active + 1}: `, `ステーション${active + 1}：`)}
          {holderName(type)}.
        </strong>{' '}
        {holderNote(type)}
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Figure 2: how a turret drills
// ---------------------------------------------------------------------------

export type DrillMode = 'center' | 'cross' | 'face' | 'offset';
export const DRILL_MODES: DrillMode[] = ['center', 'cross', 'face', 'offset'];

export function drillModeName(m: DrillMode): string {
  switch (m) {
    case 'center':
      return tx('Center hole', '中心の穴');
    case 'cross':
      return tx('Cross hole', '横穴');
    case 'face':
      return tx('Holes on the face', '端面の穴');
    case 'offset':
      return tx('Off-center hole (Y)', '中心から外れた穴（Y軸）');
  }
}

const LF = 130; // L chuck face
const PE = 300; // part's free end
const PR = 40; // part radius
const EVX = 676; // end view: part centre
const inOut = (t: number, a: number, b: number, c: number, d: number) => (t < c ? ease(seg(t, a, b)) : 1 - ease(seg(t, c, d)));

function EndPart({ children, section = false }: { children?: ReactNode; section?: boolean }) {
  return (
    <g>
      {!section && <circle cx={EVX} cy={CL} r="54" fill="#6b7890" />}
      <circle cx={EVX} cy={CL} r={PR} fill="url(#cs-face)" stroke="#8d98a5" />
      <path d={`M${EVX - 6} ${CL}H${EVX + 6}M${EVX} ${CL - 6}V${CL + 6}`} stroke="#8d98a5" />
      {children}
    </g>
  );
}

/** Curved arrow beside the part in the end view. */
function TurnArrow({ label }: { label: string }) {
  const r = 64;
  const p = (deg: number) => [EVX + r * Math.cos((deg * Math.PI) / 180), CL + r * Math.sin((deg * Math.PI) / 180)];
  const [x1, y1] = p(-38);
  const [x2, y2] = p(38);
  return (
    <g>
      <path d={`M${x1.toFixed(1)} ${y1.toFixed(1)}A${r} ${r} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`} stroke="#55657e" strokeWidth="2.2" fill="none" markerEnd="url(#cs-arr-c)" />
      <text x={EVX + r + 8} y={CL + 5} className="cs-axis-label" fill="#55657e">{label}</text>
    </g>
  );
}

export function SceneDrill({ t, mode }: { t: number; mode: DrillMode }) {
  let front: ReactNode = null;
  let end: ReactNode = null;
  let partPhase = 0.15;
  const live = t * 14;

  if (mode === 'center') {
    const deepest = ease(seg(t, 0.15, 0.7));
    const pos = inOut(t, 0.15, 0.7, 0.72, 0.86);
    const tip = 322 - 86 * pos;
    const holeLeft = Math.min(PE, 322 - 86 * deepest);
    partPhase = t * 9;
    front = (
      <>
        <Hole x={holeLeft} y={CL - 9} w={PE - holeLeft} h={18} />
        <Turret tier="upper" c={tip + 107} face={CL - 18} housing="right" label="CH1" tool="axial" dir={-1} len={90} z="Z" />
      </>
    );
    end = (
      <EndPart>
        {holeLeft < PE && <circle cx={EVX} cy={CL} r="9" fill="#2f3b52" />}
        <circle cx={EVX} cy={CL} r="13" fill="none" stroke="var(--accent)" strokeWidth="2" />
        <TurnArrow label={tx('turns', '回転')} />
      </EndPart>
    );
  } else if (mode === 'cross' || mode === 'offset') {
    const yOff = mode === 'offset' ? 24 : 0;
    const entry = CL - Math.sqrt(PR * PR - yOff * yOff);
    const start = entry - 12;
    const bottom = CL;
    const deepest = ease(seg(t, 0.15, 0.7));
    const pos = inOut(t, 0.15, 0.7, 0.72, 0.86);
    const tip = start + (bottom - start) * pos;
    const holeEnd = start + (bottom - start) * deepest;
    const reach = 72; // long enough that the collet nut stays clear of the part at full depth
    const face = tip - reach;
    const c = 230;
    const mid = face - 42;
    const ex = EVX + yOff;
    front = (
      <>
        {holeEnd > entry && <Hole x={c - 4} y={entry} w={8} h={holeEnd - entry} />}
        <Turret tier="upper" c={c} face={face} housing="right" label="CH1" tool="radial-live" reach={reach} spin={live} />
        <AxisArrow x1={c - 36} y1={mid - 22} x2={c - 36} y2={mid + 22} axis="x" label="X" lx={c - 36} ly={mid - 30} />
      </>
    );
    // end view: the same turret seen along Z, shifted sideways by Y
    end = (
      <>
        <EndPart section>
          {holeEnd > entry && <rect x={ex - 4} y={entry} width="8" height={holeEnd - entry} fill="#2f3b52" fillOpacity="0.85" />}
        </EndPart>
        <polygon points={dodecagon(ex, mid, 42 / Math.cos(Math.PI / 12))} fill="url(#cs-face)" stroke="#7d8896" strokeWidth="1.2" />
        <circle cx={ex} cy={mid} r="11" fill="#c3cad2" stroke="#8d98a5" />
        <rect x={ex - 13} y={face} width="26" height="14" fill={INK} />
        <rect x={ex - 9} y={face + 14} width="18" height="9" fill={NUT} />
        <rect x={ex - 4} y={face + 23} width="8" height={reach - 29} fill={DRILL} stroke={DRILL_EDGE} strokeWidth="0.8" />
        <path d={`M${ex - 4} ${tip - 6}L${ex} ${tip}L${ex + 4} ${tip - 6}Z`} fill={DRILL} stroke={DRILL_EDGE} strokeWidth="0.8" />
        <SpinMark cx={ex} cy={face + 30} rx={9} ry={3.5} phase={live} />
        {yOff > 0 && (
          <g>
            <path d={`M${EVX} ${CL + 50}V${CL + 80}M${ex} ${CL + 50}V${CL + 80}`} stroke="#6c7684" strokeWidth="1" />
            <AxisArrow x1={EVX + 2} y1={CL + 72} x2={ex - 2} y2={CL + 72} axis="y" label="Y" lx={ex + 8} ly={CL + 77} anchor="start" />
          </g>
        )}
        <text x={EVX} y={CL + 118} textAnchor="middle" className="cs-callout">{tx('C-axis holds the part still', 'C軸でワークを止めて保持')}</text>
      </>
    );
  } else {
    // four holes on a bolt circle: index with C, drill along Z, repeat
    const slot = Math.min(3, Math.floor(t * 4));
    const u = t * 4 - slot;
    const phi = slot === 0 ? 0 : 90 * (slot - 1) + 90 * ease(seg(u, 0, 0.25));
    const indexed = slot === 0 || u >= 0.25;
    const pos = u < 0.3 ? 0 : inOut(u, 0.3, 0.65, 0.67, 0.85);
    const deepest = u < 0.3 ? 0 : ease(seg(u, 0.3, 0.65));
    const tip = 322 - 42 * pos;
    const holeLeft = Math.min(PE, 322 - 42 * deepest);
    const bc = 26;
    partPhase = phi / 360;
    const holes = Array.from({ length: slot + 1 }, (_, j) => j).filter((j) => j < slot || holeLeft < PE);
    front = (
      <>
        {indexed && holeLeft < PE && <Hole x={holeLeft} y={CL - bc - 5} w={PE - holeLeft} h={10} />}
        <Turret tier="upper" c={tip + 71} face={CL - bc - 18} housing="right" label="CH1" tool="axial-live" dir={-1} len={54} spin={pos > 0 ? live : undefined} z="Z" />
      </>
    );
    end = (
      <EndPart>
        <circle cx={EVX} cy={CL} r={bc} fill="none" stroke="#8d98a5" strokeDasharray="4 4" />
        {holes.map((j) => {
          const a = ((-90 + (phi - 90 * j)) * Math.PI) / 180;
          return <circle key={j} cx={EVX + bc * Math.cos(a)} cy={CL + bc * Math.sin(a)} r="5" fill="#2f3b52" />;
        })}
        <circle cx={EVX} cy={CL - bc} r="10" fill="none" stroke="var(--accent)" strokeWidth="2" />
        <TurnArrow label="C" />
      </EndPart>
    );
  }

  return (
    <Sheet label={tx(`How a turret drills: ${drillModeName(mode)}`, `タレットでの穴あけ：${drillModeName(mode)}`)}>
      <rect x="548" y="0" width="252" height="440" fill="#fff" />
      <path d="M548 10V430" stroke="#dfe4e9" strokeWidth="1.5" />
      <text x="16" y="424" className="cs-view-title">{tx('Front view (cut-away)', '正面図（断面）')}</text>
      <text x="562" y="424" className="cs-view-title">
        {mode === 'cross' || mode === 'offset' ? tx('Section through the hole', '穴の位置での断面') : tx('Part end, seen along Z', 'ワーク端面（Z方向から）')}
      </text>
      <Spindle side="L" face={LF} />
      <Part x0={LF} x1={PE} r0={PR} phase={partPhase} />
      {front}
      {end}
    </Sheet>
  );
}

export function drillCaption(m: DrillMode): string {
  switch (m) {
    case 'center':
      return tx('The drill sits still on the centerline and the part turns. Any lathe can do this; no rotating tool needed.', 'ドリルは中心線上で止まったまま、ワークが回転します。どの旋盤でもでき、回転工具は不要です。');
    case 'cross':
      return tx('The spindle stops and the C-axis holds the part. A rotating drill feeds in X, through the center.', '主軸を止め、C軸でワークを保持。回転するドリルがX方向に送られ、中心に向かって穴をあけます。');
    case 'face':
      return tx('X sets the hole circle, C turns the part to each hole, and a rotating drill feeds in Z.', 'Xで穴のピッチ円を合わせ、Cでワークを各穴の位置へ回し、回転するドリルをZ方向に送ります。');
    case 'offset':
      return tx('From the front it looks like a cross hole. The end view shows the difference: Y has moved the drill off the center. This needs a Y-axis machine.', '正面からは横穴と同じに見えますが、端面図を見るとYでドリルが中心から外れています。Y軸付きの機械が必要です。');
  }
}
