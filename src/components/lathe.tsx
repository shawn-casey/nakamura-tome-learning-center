// Drawing kit for the Cutting lessons: spindles, parts and drum turrets in the
// catalog's front view. Everything is drawn from a few fixed dimensions so the
// scenes stay consistent and nothing is drawn on top of something it shouldn't be.
//
// How a Nakamura turret looks from the front: the turret is a 12-sided drum that
// turns about an axis parallel to Z. Seen from the front you look at its side, so
// it is a tall block (its diameter runs in X) with bands where the faces meet.
// Tool holders bolt onto the faces; the face nearest the spindle centerline is the
// cutting position. The housing that indexes the drum sits beside it, on its axis.
import type { ReactNode } from 'react';

export const VB_W = 800;
export const VB_H = 440;
export const CL = 220; // spindle centerline

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const ease = (p: number) => p * p * (3 - 2 * p);

// drum turret, front view
export const DRUM_W = 40; // along Z
export const DRUM_A = 42; // apothem: half the drum height
const NECK_W = 12;
const NECK_H = 28;
const HOUSE_W = 80;
const HOUSE_H = 62;

// tools, measured from the active face toward the centerline
export const TIP_OD = 46; // turning tool tip
export const TIP_LIVE = 52; // radial rotating drill tip
export const BORE = 18; // axis of an axial holder

export const INK = '#2b3138';
export const INSERT = '#d9ab1e';
export const INSERT_EDGE = '#7a5f0a';
export const DRILL = '#cfd5dc';
export const DRILL_EDGE = '#6c788d';
export const NUT = '#8a96a8';

export function Defs() {
  return (
    <defs>
      <linearGradient id="cs-cut" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffffff" />
        <stop offset="0.45" stopColor="#eef1f4" />
        <stop offset="1" stopColor="#c9d0d8" />
      </linearGradient>
      <radialGradient id="cs-face" cx="0.4" cy="0.35" r="0.75">
        <stop offset="0" stopColor="#ffffff" />
        <stop offset="1" stopColor="#cdd4dc" />
      </radialGradient>
      <linearGradient id="cs-navy" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#3a63b2" />
        <stop offset="1" stopColor="#1a3b7e" />
      </linearGradient>
      <linearGradient id="cs-house" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#f2f4f6" />
        <stop offset="1" stopColor="#cfd6dd" />
      </linearGradient>
      <pattern id="cs-grid" width="20" height="20" patternUnits="userSpaceOnUse">
        <path d="M20 0H0V20" fill="none" stroke="#eef2f1" strokeWidth="1" />
      </pattern>
      <pattern id="cs-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <line x1="0" y1="0" x2="0" y2="6" stroke="#8d98a5" strokeWidth="1" />
      </pattern>
      <marker id="cs-arr-x" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="var(--axis-x)" /></marker>
      <marker id="cs-arr-y" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="var(--axis-y)" /></marker>
      <marker id="cs-arr-z" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="var(--axis-z)" /></marker>
      <marker id="cs-arr-c" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#55657e" /></marker>
      <marker id="cs-arr-f" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#c8322f" /></marker>
    </defs>
  );
}

export function Sheet({ children, label, cl = true, w = VB_W, h = VB_H }: { children: ReactNode; label: string; cl?: boolean; w?: number; h?: number }) {
  return (
    <svg className="cs" viewBox={`0 0 ${w} ${h}`} role="img" aria-label={label}>
      <Defs />
      <rect width={w} height={h} fill="url(#cs-grid)" />
      {cl && <path d={`M8 ${CL}H${w - 8}`} className="cs-cl" />}
      {children}
    </svg>
  );
}

/** Spindle and chuck. `face` is the x of the chuck face; the part starts there. */
export function Spindle({ side, face, dy = 0, label, open = false }: { side: 'L' | 'R'; face: number; dy?: number; label?: string; open?: boolean }) {
  const m = side === 'L' ? -1 : 1; // direction from the chuck face back into the headstock
  const span = (a: number, b: number) => ({ x: Math.min(face + m * a, face + m * b), width: Math.abs(b - a) });
  const jaw = open ? 12 : 0;
  const body = span(30, 130);
  const chuck = span(0, 30);
  const jaws = span(0, 12);
  return (
    <g transform={dy ? `translate(0 ${dy})` : undefined}>
      <rect {...body} y={CL - 72} height="144" rx="6" fill="url(#cs-navy)" />
      <text x={face + m * 80} y={CL + 7} className="cs-spindle-label" textAnchor="middle">{label ?? side}</text>
      <rect {...chuck} y={CL - 54} height="108" fill="#55657e" />
      <rect {...jaws} y={CL - 52 - jaw} height="22" fill="#8693a8" />
      <rect {...jaws} y={CL + 30 + jaw} height="22" fill="#8693a8" />
    </g>
  );
}

/**
 * A round bar seen from the side, from the chuck face (x0) to its free end (x1).
 * Between the free end and `cut` it has been turned down to r1. `phase` counts
 * turns of the spindle; the marks across the bar move with it (keep it fixed when
 * the spindle is stopped).
 */
export function Part({ x0, x1, r0, r1 = r0, cut = x1, phase = 0, dy = 0, bend = 0 }: {
  x0: number; x1: number; r0: number; r1?: number; cut?: number; phase?: number; dy?: number; bend?: number;
}) {
  const dir = Math.sign(x1 - x0);
  const len = Math.abs(x1 - x0);
  const yOff = (x: number) => bend * Math.pow(Math.abs(x - x0) / len, 2);
  const turned = (x: number) => (dir > 0 ? x >= cut : x <= cut);
  const radius = (x: number) => (turned(x) ? r1 : r0);
  const xs = [x0, ...Array.from({ length: 23 }, (_, i) => x0 + ((x1 - x0) * (i + 1)) / 24), x1];
  const stepX = clamp(cut, Math.min(x0, x1), Math.max(x0, x1));
  const all = [...xs, stepX - dir * 0.01, stepX + dir * 0.01].sort((a, b) => dir * (a - b));
  const pts = [
    ...all.map((x) => `${x.toFixed(1)},${(CL - radius(x) + yOff(x)).toFixed(1)}`),
    ...[...all].reverse().map((x) => `${x.toFixed(1)},${(CL + radius(x) + yOff(x)).toFixed(1)}`),
  ];
  const marks = [0, 1, 2, 3, 4, 5].map((k) => {
    const ph = (k / 6) * Math.PI * 2 + phase * Math.PI * 2;
    const s = Math.sin(ph);
    return { y: -Math.cos(ph), o: s > 0 ? 0.08 + 0.22 * s : 0 };
  });
  const mid = yOff((x0 + x1) / 2);
  return (
    <g transform={dy ? `translate(0 ${dy})` : undefined}>
      <polygon points={pts.join(' ')} fill="url(#cs-cut)" stroke="#8d98a5" strokeWidth="1.2" />
      {marks.map((mk, i) =>
        mk.o > 0 ? (
          <line key={i} x1={x0 + dir * 4} x2={x1 - dir * 4} y1={CL + mk.y * (r1 - 2) + mid} y2={CL + mk.y * (r1 - 2) + mid} stroke="#6f7a86" strokeOpacity={mk.o} strokeWidth="1" />
        ) : null,
      )}
    </g>
  );
}

/** A drilled hole shown in cut-away: dark inside, hatched walls are left to the part. */
export function Hole({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  if (w <= 0.5 || h <= 0.5) return null;
  return <rect x={x} y={y} width={w} height={h} fill="#2f3b52" fillOpacity="0.8" />;
}

export type ToolKind = 'od' | 'twin-od' | 'axial' | 'axial-live' | 'radial-live';

/** A twist drill lying along Z, from its holder side `xs` to its tip, axis at y. */
function DrillZ({ xs, tip, y, collar, nut, spin }: { xs: number; tip: number; y: number; collar: number; nut?: boolean; spin?: number }) {
  const d = Math.sign(tip - xs);
  const x = (a: number, b: number) => ({ x: Math.min(xs + d * a, xs + d * b), width: Math.abs(b - a) });
  const len = Math.abs(tip - xs);
  const bodyEnd = len - 8;
  const flutes: string[] = [];
  for (let k = collar + 6; k < bodyEnd - 4; k += 10) flutes.push(`M${xs + d * k} ${y + 5}l${d * 7} -10`);
  return (
    <g>
      <rect {...x(0, collar)} y={y - (nut ? 9 : 7)} height={nut ? 18 : 14} fill={nut ? NUT : '#55657e'} />
      <rect {...x(collar, bodyEnd)} y={y - 5} height="10" fill={DRILL} stroke={DRILL_EDGE} strokeWidth="0.8" />
      <path d={flutes.join('')} stroke={DRILL_EDGE} strokeWidth="0.8" fill="none" />
      <path d={`M${xs + d * bodyEnd} ${y - 5}L${tip} ${y}L${xs + d * bodyEnd} ${y + 5}Z`} fill={DRILL} stroke={DRILL_EDGE} strokeWidth="0.8" />
      {spin !== undefined && <SpinMark cx={xs + d * (collar + 10)} cy={y} rx={3.5} ry={9} phase={spin} />}
    </g>
  );
}

/** A dashed ring around a rotating tool; the dashes run as it turns. */
export function SpinMark({ cx, cy, rx, ry, phase }: { cx: number; cy: number; rx: number; ry: number; phase: number }) {
  return <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="none" stroke="var(--accent)" strokeWidth="2" strokeDasharray="5 4" strokeDashoffset={-phase * 36} />;
}

export interface TurretProps {
  tier: 'upper' | 'lower';
  /** drum centre, along Z */
  c: number;
  /** y of the active face: the drum edge nearest the centerline */
  face: number;
  housing: 'left' | 'right';
  label: string;
  sub?: string;
  tool: ToolKind;
  /** axial tools: which way along Z the tool points */
  dir?: -1 | 1;
  /** axial tools: length from the holder to the tip */
  len?: number;
  /** double holder: half the distance between its two tools (one each side of the drum) */
  spread?: number;
  /** rotating tools: spin phase (turns) */
  spin?: number;
  /** Z axis label, drawn beside the housing */
  z?: string;
  /** fade one of the twin tools (part view) */
  fade?: 'A' | null;
  /** radial rotating drill: distance from the face to its tip */
  reach?: number;
  /** drum apothem (half its height) and width, for a larger drawing */
  a?: number;
  w?: number;
}

/**
 * A drum turret in front view with the tool in the cutting position.
 * Drawn from the active face outward, so the same code draws the upper turret
 * (tools pointing down) and the lower turret (tools pointing up).
 */
export function Turret({ tier, c, face, housing, label, sub, tool, dir = -1, len = 100, spread = 80, spin, z, fade = null, reach = TIP_LIVE, a = DRUM_A, w = DRUM_W }: TurretProps) {
  const s = tier === 'upper' ? 1 : -1; // toward the centerline
  const Y = (d: number) => face + s * d;
  const vr = (x: number, w: number, d1: number, d2: number) => ({ x, width: w, y: Math.min(Y(d1), Y(d2)), height: Math.abs(d2 - d1) });
  const mid = Y(-a);
  const h = housing === 'right' ? 1 : -1;
  const xr = (a: number, b: number) => ({ x: Math.min(c + h * a, c + h * b), width: Math.abs(b - a) });

  // drum bands: the faces at 30°, 60° and 90° to the view, projected
  const k = [1, 0.732, 0.268, -0.268, -0.732, -1].map((f) => mid + s * f * a);
  const shades = ['#bcc4cc', '#d8dde2', '#f1f3f5', '#d8dde2', '#bcc4cc'];
  const houseX = w / 2 + NECK_W;
  const houseC = c + h * (houseX + HOUSE_W / 2);

  const insert = (x: number) => <path d={`M${x} ${Y(46)}L${x - 8} ${Y(34)}L${x + 8} ${Y(34)}Z`} fill={INSERT} stroke={INSERT_EDGE} strokeWidth="0.8" />;
  const odTool = (x: number, key?: string, op = 1) => (
    <g key={key} opacity={op}>
      <rect {...vr(x - 6, 12, 12, 34)} fill={INK} />
      {insert(x)}
    </g>
  );

  let toolNode: ReactNode = null;
  if (tool === 'od') {
    toolNode = (
      <>
        <rect {...vr(c - 12, 24, 0, 12)} fill={INK} />
        {odTool(c)}
      </>
    );
  } else if (tool === 'twin-od') {
    // one station, one holder, a turning tool on each side of the drum
    toolNode = (
      <>
        <rect {...vr(c - spread - 8, spread * 2 + 16, 0, 14)} fill={INK} />
        {odTool(c - spread, 'a', fade === 'A' ? 0.25 : 1)}
        {odTool(c + spread, 'b')}
      </>
    );
  } else if (tool === 'radial-live') {
    const flutes: string[] = [];
    for (let d = 27; d < reach - 10; d += 8) flutes.push(`M${c - 4} ${Y(d)}l8 ${s * 5}`);
    toolNode = (
      <>
        <rect {...vr(c - 13, 26, 0, 14)} fill={INK} />
        <rect {...vr(c - 9, 18, 14, 23)} fill={NUT} />
        <rect {...vr(c - 4, 8, 23, reach - 6)} fill={DRILL} stroke={DRILL_EDGE} strokeWidth="0.8" />
        <path d={flutes.join('')} stroke={DRILL_EDGE} strokeWidth="0.8" fill="none" />
        <path d={`M${c - 4} ${Y(reach - 6)}L${c} ${Y(reach)}L${c + 4} ${Y(reach - 6)}Z`} fill={DRILL} stroke={DRILL_EDGE} strokeWidth="0.8" />
        {spin !== undefined && <SpinMark cx={c} cy={Y(30)} rx={9} ry={3.5} phase={spin} />}
      </>
    );
  } else {
    // axial holder: a block on the face with the tool along Z, on the bore axis
    const live = tool === 'axial-live';
    toolNode = (
      <>
        <rect {...vr(c - 17, 34, 0, 30)} fill={INK} />
        <circle cx={c} cy={Y(BORE)} r="4" fill="#55657e" />
        <DrillZ xs={c + dir * 17} tip={c + dir * (17 + len)} y={Y(BORE)} collar={live ? 12 : 10} nut={live} spin={live ? spin : undefined} />
      </>
    );
  }

  return (
    <g>
      {/* housing and neck, on the drum axis */}
      <rect {...xr(w / 2 - 1, houseX + 1)} y={mid - NECK_H / 2} height={NECK_H} fill="#c3cad2" stroke="#8d98a5" />
      <rect {...xr(houseX, houseX + HOUSE_W)} y={mid - HOUSE_H / 2} height={HOUSE_H} rx="6" fill="url(#cs-house)" stroke="#8d98a5" />
      <text x={houseC} y={mid + (sub ? -1 : 5)} textAnchor="middle" className="cs-turret-label">{label}</text>
      {sub && <text x={houseC} y={mid + 15} textAnchor="middle" className="cs-turret-sub">{sub}</text>}
      {/* drum, side on */}
      {shades.map((fill, i) => (
        <rect key={i} x={c - w / 2} y={Math.min(k[i], k[i + 1])} width={w} height={Math.abs(k[i + 1] - k[i])} fill={fill} />
      ))}
      <path d={k.slice(1, 5).map((y) => `M${c - w / 2} ${y}H${c + w / 2}`).join('')} stroke="#97a2ae" strokeWidth="1" />
      <rect x={c - w / 2} y={Math.min(k[0], k[5])} width={w} height={a * 2} rx="3" fill="none" stroke="#7d8896" strokeWidth="1.2" />
      {toolNode}
      {z && (
        <AxisArrow
          x1={houseC - 26}
          y1={mid - s * (HOUSE_H / 2 + 14)}
          x2={houseC + 26}
          y2={mid - s * (HOUSE_H / 2 + 14)}
          axis="z"
          label={z}
          lx={houseC + 32}
          ly={mid - s * (HOUSE_H / 2 + 14) + 5}
          anchor="start"
        />
      )}
    </g>
  );
}

export function AxisArrow({ x1, y1, x2, y2, axis, label, lx, ly, anchor = 'middle' }: {
  x1: number; y1: number; x2: number; y2: number; axis: 'x' | 'y' | 'z'; label: string; lx: number; ly: number; anchor?: 'start' | 'middle' | 'end';
}) {
  return (
    <g>
      <path d={`M${x1} ${y1}L${x2} ${y2}`} className={`cs-axis cs-axis-${axis}`} markerStart={`url(#cs-arr-${axis})`} markerEnd={`url(#cs-arr-${axis})`} />
      <text x={lx} y={ly} className={`cs-axis-label cs-axis-label-${axis}`} textAnchor={anchor}>{label}</text>
    </g>
  );
}

/** Cutting force on the part, drawn beside the tool. */
export function Force({ x, y, dir }: { x: number; y: number; dir: 'down' | 'up' }) {
  const d = dir === 'down' ? 1 : -1;
  return <path d={`M${x} ${y - d * 28}L${x} ${y - d * 4}`} stroke="#c8322f" strokeWidth="3" markerEnd="url(#cs-arr-f)" />;
}
