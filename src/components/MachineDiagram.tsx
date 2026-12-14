import { MODEL_BY_ID } from '../data/models';
import { useId } from 'react';
import type { Axis, Channel, Config, ConcreteRight, ConcreteUnit, Slot, Tier, UnitType, Variant } from '../data/types';
import { chNum, sortAxes } from '../lib/layout';
import { isJa, t } from '../i18n';

// ---------------------------------------------------------------------------
// Drawing spec: what to draw, independent of where it came from.
// ---------------------------------------------------------------------------
export interface DrawUnit {
  ch?: Channel;
  type: UnitType;
  tier: Tier;
  slot: Slot;
  axes: Axis[];
  optAxes: Axis[];
}

export interface DrawRight {
  spindle: 'opposed' | 'sub' | 'none';
  spindleOptional: boolean;
  x3: 'std' | 'op' | null;
  tailstock: 'std' | 'op' | null;
  zLabel: string;
  xLabel?: string;
}

export interface DrawSpec {
  units: DrawUnit[];
  right: DrawRight;
}

export function specFromConfig(config: Config): DrawSpec {
  return {
    units: config.units.map((u) => ({
      ch: u.ch,
      type: u.type,
      tier: u.tier,
      slot: u.slot,
      axes: sortAxes(u.axes),
      optAxes: u.optionalAxes ?? [],
    })),
    right: {
      spindle: config.right.spindle,
      spindleOptional: Boolean(config.optional) && config.right.spindle === 'sub',
      x3: config.right.x3 ?? null,
      tailstock: config.right.tailstock ?? null,
      zLabel: config.right.zLabel ?? (config.right.spindle === 'sub' ? 'B' : 'B2'),
      xLabel: config.right.xLabel,
    },
  };
}

export function specFromLayout(units: ConcreteUnit[], right: ConcreteRight, zLabel = 'B2', xLabel?: string): DrawSpec {
  return {
    units: units.map((u) => ({ ...u, axes: sortAxes(u.axes), optAxes: [] })),
    right: {
      spindle: right.spindle,
      spindleOptional: false,
      x3: right.x3 ? 'std' : null,
      tailstock: right.tailstock ? 'std' : null,
      zLabel: right.spindle === 'sub' && zLabel === 'B2' ? 'B' : zLabel,
      xLabel,
    },
  };
}

export const specFromVariant = (v: Variant) => {
  // Keep the catalog's own axis names for the right spindle (SC-100X² prints X2/Z2).
  const right = MODEL_BY_ID[v.modelId]?.configs.find((c) => c.key === v.configKey)?.right;
  return specFromLayout(v.units, v.right, right?.zLabel ?? 'B2', right?.xLabel);
};

// ---------------------------------------------------------------------------
// Geometry
// ---------------------------------------------------------------------------
const W = 800;
const H = 540;
const CL = 260; // spindle centerline
const SLOT_X: Record<Slot, number> = { left: 250, center: 400, right: 570 };
const mirrorY = (y: number, tier: Tier) => (tier === 'upper' ? y : 2 * CL - y);

interface Props {
  spec: DrawSpec;
  variant?: 'full' | 'mini';
  theme?: 'paper' | 'blueprint';
  title?: { name: string; sub?: string };
  focus?: string[] | null; // keep these tags bright, dim the rest
  motion?: string | null; // animate one movement, e.g. "CH1.X", "B1", "B2", "X3"
  className?: string;
  label?: string;
}

export default function MachineDiagram({
  spec,
  variant = 'full',
  theme = 'paper',
  title,
  focus = null,
  motion = null,
  className = '',
  label,
}: Props) {
  const uid = useId().replace(/:/g, '');
  const mini = variant === 'mini';
  const dim = (tags: string[]) => (focus && focus.length && !tags.some((t) => focus.includes(t)) ? ' md-dim' : '');

  const motionClass = (tags: string[], kind: 'unit' | 'right') => {
    if (!motion) return '';
    if (kind === 'right') {
      if (motion === 'B2') return ' md-jog-z';
      if (motion === 'X3') return ' md-jog-x';
      return '';
    }
    const [ch, ax] = motion.split('.');
    if (motion === 'B1' && tags.includes('b1')) return ' md-swing';
    if (ax && tags.includes(ch)) return ax === 'X' ? ' md-jog-x' : ax === 'Z' ? ' md-jog-z' : ' md-jog-y';
    return '';
  };

  const viewBox = mini ? '0 28 800 452' : `0 0 ${W} ${H}`;
  const aria = label ?? describeSpec(spec, title?.name);

  return (
    <svg
      className={`md md--${theme} md--${variant} ${className}`}
      viewBox={viewBox}
      role="img"
      aria-label={aria}
      preserveAspectRatio="xMidYMid meet"
    >
      <defs>
        <pattern id={`g-minor-${uid}`} width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M20 0H0V20" className="md-grid-minor" fill="none" />
        </pattern>
        <pattern id={`g-major-${uid}`} width="100" height="100" patternUnits="userSpaceOnUse">
          <rect width="100" height="100" fill={`url(#g-minor-${uid})`} />
          <path d="M100 0H0V100" className="md-grid-major" fill="none" />
        </pattern>
        <pattern id={`hatch-${uid}`} width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="8" className="md-hatch" />
        </pattern>
        <linearGradient id={`steel-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className="md-stop-steel-1" />
          <stop offset="0.55" className="md-stop-steel-2" />
          <stop offset="1" className="md-stop-steel-3" />
        </linearGradient>
        <linearGradient id={`steelH-${uid}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" className="md-stop-steel-3" />
          <stop offset="0.35" className="md-stop-steel-1" />
          <stop offset="1" className="md-stop-steel-3" />
        </linearGradient>
        <linearGradient id={`dark-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className="md-stop-dark-1" />
          <stop offset="1" className="md-stop-dark-2" />
        </linearGradient>
        <linearGradient id={`chuck-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className="md-stop-chuck-1" />
          <stop offset="0.4" className="md-stop-chuck-2" />
          <stop offset="1" className="md-stop-chuck-3" />
        </linearGradient>
        <linearGradient id={`jaw-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className="md-stop-jaw-1" />
          <stop offset="1" className="md-stop-jaw-2" />
        </linearGradient>
        <linearGradient id={`part-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className="md-stop-part-1" />
          <stop offset="0.45" className="md-stop-part-2" />
          <stop offset="1" className="md-stop-part-3" />
        </linearGradient>
        {(['x', 'y', 'z', 'b', 'ink'] as const).map((k) => (
          <marker
            key={k}
            id={`arrow-${k}-${uid}`}
            viewBox="0 0 10 10"
            refX="8.5"
            refY="5"
            markerWidth={mini ? 3.2 : 5.5}
            markerHeight={mini ? 3.2 : 5.5}
            orient="auto-start-reverse"
          >
            <path d="M0 0L10 5L0 10z" className={`md-head-${k}`} />
          </marker>
        ))}
      </defs>

      {/* sheet */}
      <rect x="0" y="0" width={W} height={H} className="md-sheet" />
      <rect x="0" y="0" width={W} height={H} fill={`url(#g-major-${uid})`} />

      {/* centerline */}
      <path d={`M10 ${CL}H790`} className="md-cl" />

      {/* left spindle */}
      <g className={`md-part${dim(['L', 'spindles'])}`}>
        <rect x="22" y={CL - 84} width="98" height="168" rx="8" fill={`url(#dark-${uid})`} className="md-headstock" />
        <Chuck uid={uid} x0={120} r={60} depth={40} part={{ r: 20, end: 274, steps: [226, 248] }} />
        <text x="71" y={CL + 10} className="md-spindle-label">
          L
        </text>
      </g>

      {/* right side */}
      <RightSide spec={spec.right} uid={uid} mini={mini} dim={dim} motionClass={motionClass} />

      {/* units */}
      {spec.units.map((u, i) => (
        <UnitDrawing key={i} u={u} uid={uid} mini={mini} dim={dim} motionClass={motionClass} />
      ))}

      {/* title block + axis key */}
      {!mini && (
        <g className="md-titleblock">
          <g transform={`translate(24 ${H - 50})`}>
            {(
              [
                ['x', 'X'],
                ['y', 'Y'],
                ['z', 'Z'],
                ['b', 'B'],
              ] as const
            ).map(([k, t], i) => (
              <g key={k} transform={`translate(${i * 58} 0)`}>
                <path d="M0 14H24" className={`md-axis md-axis-${k}`} />
                <text x="30" y="19" className={`md-key md-label-${k}`}>
                  {t}
                </text>
              </g>
            ))}
            <text x="0" y="40" className="md-key-note">
              {t('dashed = option', '破線＝オプション')}
            </text>
          </g>
          {title && (
            <g transform={`translate(${W - 330} ${H - 62})`}>
              <rect width="308" height="56" className="md-tb-box" />
              <path d="M246 0V56M0 30H246" className="md-tb-line" />
              <text x="10" y="23" className="md-tb-name">
                {title.name}
              </text>
              <text x="10" y="47" className="md-tb-sub">
                {truncate((title.sub ?? '').toUpperCase(), isJa() ? 19 : 36)}
              </text>
              <text x="277" y="23" className="md-tb-small" textAnchor="middle">
                {t('VIEW', '図名')}
              </text>
              <text x="277" y="45" className="md-tb-small md-tb-strong" textAnchor="middle">
                {t('FRONT', '正面図')}
              </text>
            </g>
          )}
        </g>
      )}
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Chuck: drawn for the left spindle (jaws facing right) and mirrored for the
// right side. The part runs back into the chuck and the stepped jaws clamp
// down on its diameter, so it reads as held. With no part the jaws stand open.
// ---------------------------------------------------------------------------
function Chuck({
  uid,
  x0,
  r,
  depth,
  part,
  openR,
}: {
  uid: string;
  x0: number; // headstock front face
  r: number; // chuck body half-height
  depth: number; // chuck body length
  part?: { r: number; end: number; steps?: number[] };
  openR?: number; // jaw opening when no part is held
}) {
  const nose = 6;
  const b = x0 + nose; // chuck back face
  const f = b + depth; // chuck front face
  const c = Math.round(r * 0.1); // front chamfer
  const grip = part ? part.r : (openR ?? 20); // the jaw's gripping face
  const reach = Math.round(depth * 0.8); // gripping step, standing proud of the chuck face
  const step = Math.round(depth * 0.38); // outer step
  const outer = r - 5; // jaw's outer edge
  const mid = grip + Math.max(12, Math.round((outer - grip) * 0.42));
  const jaw = (sgn: 1 | -1) =>
    `M${f - 2} ${CL - sgn * outer}H${f + step}V${CL - sgn * mid}H${f + reach}V${CL - sgn * grip}H${f - 2}z`;
  return (
    <g>
      {/* spindle nose between headstock and chuck */}
      <rect x={x0} y={CL - r + 14} width={nose + 2} height={2 * (r - 14)} className="md-nose" />
      {/* chuck body, a cylinder seen from the side */}
      <path
        d={`M${b} ${CL - r}H${f - c}L${f} ${CL - r + c}V${CL + r - c}L${f - c} ${CL + r}H${b}z`}
        fill={`url(#chuck-${uid})`}
        className="md-chuck-body"
      />
      <path d={`M${b + 6} ${CL - r}V${CL + r}`} className="md-chuck-line" />
      {part && (
        <>
          {/* hidden lines: the part continues into the chuck bore */}
          <path d={`M${b + 10} ${CL - part.r}H${f}M${b + 10} ${CL + part.r}H${f}M${b + 10} ${CL - part.r}V${CL + part.r}`} className="md-hidden" />
          {/* the part, from the chuck face out */}
          <path
            d={`M${f} ${CL - part.r}H${part.end - 7}l7 7v${2 * part.r - 14}l-7 7H${f}z`}
            fill={`url(#part-${uid})`}
            className="md-workpiece"
          />
          {part.steps && <path d={part.steps.map((x) => `M${x} ${CL - part.r}v${2 * part.r}`).join('')} className="md-workpiece-line" />}
        </>
      )}
      {/* top and bottom jaws, clamped on the part */}
      {([1, -1] as const).map((sgn) => (
        <g key={sgn}>
          <path d={jaw(sgn)} fill={`url(#jaw-${uid})`} className="md-jaw-body" />
          <circle cx={f + step / 2} cy={CL - sgn * Math.round((outer + mid) / 2)} r={2.4} className="md-jaw-bolt" />
          {part && <path d={`M${f + 2} ${CL - sgn * grip}H${f + reach - 1}`} className="md-grip" />}
        </g>
      ))}
    </g>
  );
}

// ---------------------------------------------------------------------------
// Right side: opposed spindle, sub spindle, tailstock, B2 / X3 arrows
// ---------------------------------------------------------------------------
function RightSide({
  spec,
  uid,
  mini,
  dim,
  motionClass,
}: {
  spec: DrawRight;
  uid: string;
  mini: boolean;
  dim: (t: string[]) => string;
  motionClass: (t: string[], k: 'unit' | 'right') => string;
}) {
  const tags = ['R', 'spindles', 'B2', 'X3'];
  const hasSpindle = spec.spindle !== 'none';
  const optional = spec.spindleOptional ? ' md-optional' : '';
  return (
    <>
      {hasSpindle && (
        <g className={`md-part${dim(tags)}`}>
          <g className={`md-mover${motionClass(tags, 'right')}${optional}`}>
            {spec.spindle === 'opposed' ? (
              <>
                <rect x="680" y={CL - 84} width="98" height="168" rx="8" fill={`url(#dark-${uid})`} className="md-headstock" />
                <g transform={`matrix(-1 0 0 1 ${W} 0)`}>
                  <Chuck uid={uid} x0={120} r={60} depth={40} part={{ r: 18, end: 244 }} />
                </g>
                <text x="729" y={CL + 10} className="md-spindle-label">
                  R
                </text>
              </>
            ) : (
              <>
                <rect x="692" y={CL - 66} width="86" height="132" rx="8" fill={`url(#dark-${uid})`} className="md-headstock" />
                <g transform={`matrix(-1 0 0 1 ${W} 0)`}>
                  <Chuck uid={uid} x0={108} r={46} depth={30} openR={20} />
                </g>
                <text x="735" y={CL + 7} className="md-spindle-label md-spindle-label--sm">
                  {t('SUB', '又兵衛')}
                </text>
              </>
            )}
          </g>
        </g>
      )}

      {!hasSpindle && spec.tailstock && (
        <g className={`md-part${dim(['tailstock', 'R'])}${spec.tailstock === 'op' ? ' md-optional' : ''}`}>
          <rect x="700" y={CL - 46} width="78" height="116" rx="6" className="md-tailstock" />
          <rect x="644" y={CL - 13} width="56" height="26" rx="3" className="md-quill" />
          <path d={`M644 ${CL - 13}L622 ${CL}L644 ${CL + 13}z`} className="md-center" />
          {!mini && (
            <text x="739" y={CL + 6} className="md-spindle-label md-spindle-label--sm">
              TS
            </text>
          )}
          {!mini && spec.tailstock === 'op' && (
            <text x="739" y={CL + 92} className="md-opt-tag" textAnchor="middle">
              {t('TAILSTOCK (OP.)', 'テールストック op.')}
            </text>
          )}
        </g>
      )}

      {hasSpindle && (
        <g className={`md-part${dim(['R', 'B2'])}${optional}`}>
          <path d={`M694 ${CL + 108}H768`} className="md-axis md-axis-z" markerStart={`url(#arrow-z-${uid})`} markerEnd={`url(#arrow-z-${uid})`} />
          {!mini && (
            <text x="731" y={CL + 136} className="md-axis-label md-label-z" textAnchor="middle">
              {spec.zLabel}
            </text>
          )}
        </g>
      )}

      {hasSpindle && spec.x3 && (
        <g className={`md-part${dim(['X3', 'R'])}${spec.x3 === 'op' ? ' md-optional' : ''}`}>
          <path d={`M748 ${CL - 168}V${CL - 104}`} className="md-axis md-axis-x" markerStart={`url(#arrow-x-${uid})`} markerEnd={`url(#arrow-x-${uid})`} />
          {!mini && (
            <text x="748" y={CL - 178} className="md-axis-label md-label-x" textAnchor="middle">
              {spec.xLabel ?? 'X3'}{spec.x3 === 'op' ? ' op.' : ''}
            </text>
          )}
        </g>
      )}
    </>
  );
}

// ---------------------------------------------------------------------------
// Units: turret, B-axis turret, tool spindle, fixed turret
// ---------------------------------------------------------------------------
function UnitDrawing({
  u,
  uid,
  mini,
  dim,
  motionClass,
}: {
  u: DrawUnit;
  uid: string;
  mini: boolean;
  dim: (t: string[]) => string;
  motionClass: (t: string[], k: 'unit' | 'right') => string;
}) {
  const cx = SLOT_X[u.slot];
  const ch = u.ch ?? 'fixed';
  const isB1 = u.type === 'tool-spindle' || u.type === 'b-turret';
  const tags = [ch, 'units', ...(isB1 ? ['b1'] : [])];
  const bodyTags = [ch, 'units', ...u.axes.map((a) => `${ch}.${a}`), ...u.optAxes.map((a) => `${ch}.${a}`), ...(isB1 ? ['B1', `${ch}.B1`] : [])];
  const unitClass = `md-part${dim(bodyTags)}`;

  if (u.type === 'fixed-turret') {
    // A real turret that indexes to change tools but has no axis travel:
    // drawn like any turret, grounded with a fixed-support symbol, no axis arrows.
    const side = turretBodySide(u.slot, u.tier);
    const ix = side === 'left' ? cx + BAR_W / 2 + 50 : cx - BAR_W / 2 - 50;
    const iy = mirrorY(BAR_MID, u.tier);
    return (
      <g className={unitClass}>
        <Turret cx={cx} tier={u.tier} uid={uid} label="FIX" tilt={false} bodySide={side} fixed />
        <path
          d={`M${ix + 16} ${iy}A16 16 0 1 1 ${ix} ${iy - 16}`}
          className="md-axis md-axis-ink"
          markerEnd={`url(#arrow-ink-${uid})`}
        />
        {!mini && (
          <>
            <text x={ix} y={iy + 38} className="md-opt-tag" textAnchor="middle">
              {t('FIXED', '固定')}
            </text>
            <text x={ix} y={iy + 52} className="md-opt-tag" textAnchor="middle">
              {t('INDEX ONLY', '割出しのみ')}
            </text>
          </>
        )}
      </g>
    );
  }

  const bodySide = turretBodySide(u.slot, u.tier);
  const gizmoSide: 'left' | 'right' =
    u.type === 'tool-spindle' ? 'right' : u.type === 'b-turret' ? 'right' : bodySide === 'left' ? 'right' : 'left';
  const reach = u.type === 'tool-spindle' ? 42 + 62 : u.type === 'b-turret' ? 124 : BAR_W / 2 + 54;
  const gx = gizmoSide === 'left' ? cx - reach : cx + reach;
  const gy = mirrorY(u.type === 'tool-spindle' ? 118 : u.type === 'b-turret' ? 66 : BAR_MID, u.tier);

  const arc = isB1 ? <B1Arc cx={cx} type={u.type} uid={uid} mini={mini} dimClass={dim([ch, 'B1', `${ch}.B1`])} /> : null;
  return (
    <g>
      {u.type === 'tool-spindle' && arc}
      <g className={unitClass}>
        {u.type === 'tool-spindle' && <AtcGlyph cx={cx} mini={mini} />}
        <g className={`md-mover${motionClass(tags, 'unit')}`} style={isB1 ? pivotStyle(cx, B1_PIVOT_Y[u.type]!) : undefined}>
          {u.type === 'tool-spindle' ? (
            <ToolSpindle cx={cx} uid={uid} ch={u.ch} />
          ) : u.type === 'b-turret' ? (
            <BTurret cx={cx} uid={uid} />
          ) : (
            <Turret cx={cx} tier={u.tier} uid={uid} ch={u.ch} tilt={false} bodySide={bodySide} />
          )}
        </g>
        {u.type === 'b-turret' && u.ch && (
          <text x={cx} y={BT_Y + 8} className="md-ch-label" textAnchor="middle">
            {u.ch}
          </text>
        )}
      </g>
      {u.type !== 'tool-spindle' && arc}
      <Gizmo
        gx={gx}
        gy={gy}
        side={gizmoSide}
        ch={u.ch}
        axes={u.axes}
        optAxes={u.optAxes}
        uid={uid}
        mini={mini}
        dim={dim}
      />
    </g>
  );
}

// Turret, drawn the way the team sketches it (and like the catalog pictograms):
// a tall turret head seen edge-on, a short neck, and the housing box on the
// outer side. Drawn for the upper tier and mirrored for the lower tier.
const BAR_W = 40;
const BAR_TOP = 56;
const BAR_BOT = 190;
const BAR_MID = (BAR_TOP + BAR_BOT) / 2;
const NECK_W = 14;
// Where the faces of a 12-sided drum meet, seen from the side, as a fraction of
// its half height: the faces at 30°, 60° and 90° to the view show as bands.
const DRUM_EDGES = [-0.732, -0.268, 0.268, 0.732];
const BOX_W = 56;
const BOX_H = 88;

export function turretBodySide(slot: Slot, tier: Tier): 'left' | 'right' {
  if (slot === 'left') return 'left';
  if (slot === 'right') return 'right';
  // a single centre turret (SC / AS): housing box on the right, head facing the left spindle, like the catalog SC pictogram
  return tier === 'upper' ? 'right' : 'left';
}

function Turret({
  cx,
  tier,
  uid,
  ch,
  label,
  tilt,
  bodySide,
  fixed = false,
}: {
  cx: number;
  tier: Tier;
  uid: string;
  ch?: Channel;
  label?: string;
  tilt: boolean;
  bodySide: 'left' | 'right';
  fixed?: boolean;
}) {
  const flip = tier === 'lower' ? `matrix(1 0 0 -1 0 ${2 * CL})` : undefined;
  const barX = cx - BAR_W / 2;
  const neckX = bodySide === 'left' ? barX - NECK_W : barX + BAR_W;
  const boxX = bodySide === 'left' ? neckX - BOX_W : neckX + NECK_W;
  const segs = DRUM_EDGES.map((f) => BAR_MID + f * ((BAR_BOT - BAR_TOP) / 2));
  const rot = tilt ? `rotate(-14 ${cx} ${BAR_MID})` : undefined;

  const groundY = BAR_MID - BOX_H / 2 - 5;
  const shape = (
    <>
      {fixed && (
        <g className="md-ground">
          <path d={`M${boxX - 8} ${groundY}H${boxX + BOX_W + 8}`} className="md-ground-line" />
          <path
            d={Array.from({ length: 7 }, (_, i) => `M${boxX - 4 + i * 11} ${groundY}l-8 -9`).join('')}
            className="md-ground-hatch"
          />
        </g>
      )}
      {/* housing + neck */}
      <rect x={boxX} y={BAR_MID - BOX_H / 2} width={BOX_W} height={BOX_H} rx="6" fill={`url(#steel-${uid})`} className="md-tbox" />
      <rect x={neckX - 1} y={BAR_MID - 17} width={NECK_W + 2} height="34" className="md-neck" />
      {/* turret head, edge-on, with its stations */}
      <rect x={barX} y={BAR_TOP} width={BAR_W} height={BAR_BOT - BAR_TOP} rx="5" fill={`url(#steelH-${uid})`} className="md-bar" />
      <path d={segs.map((y) => `M${barX + 3} ${y}H${barX + BAR_W - 3}`).join('')} className="md-seg" />
      {/* active tool at the cutting end */}
      <rect x={cx - 9} y={BAR_BOT} width="18" height="22" rx="2" className="md-holder" />
      <path d={`M${cx - 8} ${BAR_BOT + 22}H${cx + 8}L${cx} ${BAR_BOT + 38}z`} className="md-insert" />
    </>
  );

  const labelX = boxX + BOX_W / 2;
  const labelY = tier === 'upper' ? BAR_MID + 7 : 2 * CL - BAR_MID + 7;
  return (
    <g>
      {tilt && (
        <g transform={flip} className="md-ghost">
          <rect x={barX} y={BAR_TOP} width={BAR_W} height={BAR_BOT - BAR_TOP} rx="5" />
          <rect x={boxX} y={BAR_MID - BOX_H / 2} width={BOX_W} height={BOX_H} rx="6" />
        </g>
      )}
      <g transform={flip}>
        <g transform={rot}>{shape}</g>
      </g>
      {(ch || label) && (
        <text x={labelX} y={labelY} className="md-ch-label" textAnchor="middle" transform={tilt ? `rotate(-14 ${cx} ${BAR_MID})` : undefined}>
          {ch ?? label}
        </text>
      )}
    </g>
  );
}

// B-axis turret (NTJ): the housing box sits top-middle and the neck, turret head
// and tool hang off it at an angle, like the team's sketch. B1 swings the whole
// unit about the centre of the box.
const BT_Y = 84; // centre of the housing box = B1 pivot
const BT_TILT = -42; // head hangs down-left of the box, tool pointing down and to the right
const BT_BOX_W = 64;
const BT_BOX_H = 80;
const BT_REACH = 124; // pivot to tool tip
const BT_TIP_DEG = 80; // direction of the tool tip from the pivot (0° = right, 90° = down)

function BTurret({ cx, uid }: { cx: number; uid: string }) {
  // Drawn upright (head on the left of the box), then tilted about the box centre.
  const boxX = cx - BT_BOX_W / 2;
  const neckX = boxX - NECK_W;
  const barX = neckX - BAR_W;
  const barMidX = barX + BAR_W / 2;
  const len = BAR_BOT - BAR_TOP;
  const top = BT_Y - len / 2;
  const segs = DRUM_EDGES.map((f) => top + len / 2 + f * (len / 2));
  const bot = top + len;
  return (
    <g transform={`rotate(${BT_TILT} ${cx} ${BT_Y})`}>
      <rect x={barX} y={top} width={BAR_W} height={len} rx="5" fill={`url(#steelH-${uid})`} className="md-bar" />
      <path d={segs.map((y) => `M${barX + 3} ${y}H${barX + BAR_W - 3}`).join('')} className="md-seg" />
      <rect x={barMidX - 9} y={bot} width="18" height="22" rx="2" className="md-holder" />
      <path d={`M${barMidX - 8} ${bot + 22}H${barMidX + 8}L${barMidX} ${bot + 38}z`} className="md-insert" />
      <rect x={neckX - 1} y={BT_Y - 17} width={NECK_W + 2} height="34" className="md-neck" />
      <rect x={boxX} y={BT_Y - BT_BOX_H / 2} width={BT_BOX_W} height={BT_BOX_H} rx="6" fill={`url(#steel-${uid})`} className="md-tbox" />
    </g>
  );
}

// B1 rotates about a fixed pivot: inside the tool spindle head just above the
// nose, or the centre of the B-axis turret's housing box. Never about the drawing's centre.
const B1_PIVOT_Y: Partial<Record<UnitType, number>> = { 'tool-spindle': 126, 'b-turret': BT_Y };
const pivotStyle = (x: number, y: number): React.CSSProperties => ({ transformBox: 'view-box', transformOrigin: `${x}px ${y}px` });

// ATC magazine glyph (stays put while the head swivels)
function AtcGlyph({ cx, mini }: { cx: number; mini: boolean }) {
  return (
    <g className="md-atc">
      <circle cx={cx - 150} cy="96" r="30" className="md-atc-ring" />
      {Array.from({ length: 10 }, (_, i) => {
        const a = (i / 10) * Math.PI * 2;
        return <circle key={i} cx={cx - 150 + Math.cos(a) * 30} cy={96 + Math.sin(a) * 30} r="4.2" className="md-atc-pot" />;
      })}
      {!mini && (
        <text x={cx - 150} y="101" className="md-atc-label" textAnchor="middle">
          ATC
        </text>
      )}
    </g>
  );
}

// Tool spindle: a tall head coming down from the top with the tool sticking out.
function ToolSpindle({ cx, uid, ch }: { cx: number; uid: string; ch?: Channel }) {
  return (
    <g>
      <path
        d={`M${cx - 42} -10V140q0 12 12 12H${cx + 30}q12 0 12-12V-10z`}
        fill={`url(#dark-${uid})`}
        className="md-head"
      />
      <path d={`M${cx - 42} 40H${cx + 42}`} className="md-head-line" />
      <rect x={cx - 15} y="152" width="30" height="16" rx="3" className="md-nose" />
      <rect x={cx - 9} y="168" width="18" height="22" rx="2" className="md-holder" />
      <rect x={cx - 6} y="190" width="12" height="40" rx="2" className="md-tool" />
      <path d={`M${cx - 6} 198l12 7M${cx - 6} 209l12 7M${cx - 6} 220l12 7`} className="md-flute" />
      {ch && (
        <text x={cx} y="112" className="md-ch-label md-ch-label--inv" textAnchor="middle">
          {ch}
        </text>
      )}
    </g>
  );
}

function B1Arc({ cx, type, uid, mini, dimClass }: { cx: number; type: UnitType; uid: string; mini: boolean; dimClass: string }) {
  const at = (cy: number, r: number, deg: number) => [cx + r * Math.cos((deg * Math.PI) / 180), cy + r * Math.sin((deg * Math.PI) / 180)];
  let d: string;
  let label: { x: number; y: number; anchor: 'start' | 'end' };
  if (type === 'tool-spindle') {
    // swings under the head, around the spindle nose
    const cy = 126;
    const r = 66;
    const [x1, y1] = at(cy, r, 150);
    const [x2, y2] = at(cy, r, 30);
    d = `M${x2.toFixed(1)} ${y2.toFixed(1)}A${r} ${r} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`;
    label = { x: x2 + 6, y: y2 + 22, anchor: 'start' };
  } else {
    // the tool tip's swing path, centred on the pivot in the housing box
    const cy = BT_Y;
    const r = BT_REACH + 18;
    const [x1, y1] = at(cy, r, BT_TIP_DEG + 45);
    const [x2, y2] = at(cy, r, BT_TIP_DEG - 45);
    d = `M${x2.toFixed(1)} ${y2.toFixed(1)}A${r} ${r} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`;
    label = { x: x1 - 8, y: y1 + 4, anchor: 'end' };
  }
  return (
    <g className={`md-part${dimClass}`}>
      <path d={d} className="md-axis md-axis-b" markerStart={`url(#arrow-b-${uid})`} markerEnd={`url(#arrow-b-${uid})`} />
      {!mini && (
        <text x={label.x} y={label.y} className="md-axis-label md-label-b" textAnchor={label.anchor}>
          B1
        </text>
      )}
    </g>
  );
}

function Gizmo({
  gx,
  gy,
  side,
  ch,
  axes,
  optAxes,
  uid,
  mini,
  dim,
}: {
  gx: number;
  gy: number;
  side: 'left' | 'right';
  ch?: Channel;
  axes: Axis[];
  optAxes: Axis[];
  uid: string;
  mini: boolean;
  dim: (t: string[]) => string;
}) {
  const n = chNum(ch);
  const all = sortAxes([...axes, ...optAxes]);
  const L = mini ? 32 : 27;
  // labels go on the side away from the unit so they never sit on the drawing
  const out = side === 'left' ? -1 : 1;
  const anchor = side === 'left' ? ('end' as const) : ('start' as const);
  const seg = (ax: Axis) => {
    const k = L * 0.72;
    switch (ax) {
      case 'X':
        return { d: `M${gx} ${gy - L}V${gy + L}`, lx: gx, ly: gy - L - 9, anchor: 'middle' as const };
      case 'Z':
        return { d: `M${gx - L} ${gy}H${gx + L}`, lx: gx + out * (L + 9), ly: gy + 5, anchor };
      case 'Y':
        return side === 'left'
          ? { d: `M${gx - k} ${gy + k}L${gx + k} ${gy - k}`, lx: gx - k - 5, ly: gy + k + 14, anchor }
          : { d: `M${gx - k} ${gy + k}L${gx + k} ${gy - k}`, lx: gx + k + 5, ly: gy - k - 3, anchor };
    }
  };
  return (
    <g className="md-gizmo">
      <circle cx={gx} cy={gy} r={mini ? 4 : 3} className="md-gizmo-dot" />
      {/* Y is the depth axis: draw it first, then a halo in the sheet colour under X and Z,
          so Y reads as passing behind them instead of tangling with them */}
      {[...all.filter((ax) => ax === 'Y'), 'halo' as const, ...all.filter((ax) => ax !== 'Y')].map((ax) => {
        if (ax === 'halo') {
          if (!all.includes('Y')) return null;
          return (
            <g key="halo">
              {all
                .filter((a) => a !== 'Y')
                .map((a) => (
                  <path key={a} d={seg(a).d} className={`md-halo md-part${dim([ch ?? '', `${ch}.${a}`, `axis-${a}`])}`} />
                ))}
            </g>
          );
        }
        const s = seg(ax);
        const opt = optAxes.includes(ax);
        const k = ax.toLowerCase();
        return (
          <g key={ax} className={`md-part${dim([ch ?? '', `${ch}.${ax}`, `axis-${ax}`])}${opt ? ' md-optional' : ''}`}>
            <path d={s.d} className={`md-axis md-axis-${k}`} markerStart={`url(#arrow-${k}-${uid})`} markerEnd={`url(#arrow-${k}-${uid})`} />
            {!mini && (
              <text x={s.lx} y={s.ly} className={`md-axis-label md-label-${k}`} textAnchor={s.anchor}>
                {ax}
                {n}
                {opt && <tspan className="md-op"> op.</tspan>}
              </text>
            )}
          </g>
        );
      })}
    </g>
  );
}

function truncate(s: string, n: number) {
  return s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s;
}

// ---------------------------------------------------------------------------
// Text description for screen readers and alt text
// ---------------------------------------------------------------------------
export function describeSpec(spec: DrawSpec, name?: string): string {
  if (isJa()) {
    const parts = spec.units.map((u) => {
      const what =
        u.type === 'tool-spindle'
          ? 'B軸工具主軸'
          : u.type === 'b-turret'
            ? 'B軸タレット'
            : u.type === 'fixed-turret'
              ? '固定タレット（割出しのみ、軸移動なし）'
              : 'タレット';
      const where = `${u.tier === 'upper' ? '上' : '下'}${u.slot === 'left' ? '左' : u.slot === 'right' ? '右' : ''}`;
      const axes = u.axes.length ? `、軸：${u.axes.join('・')}${u.optAxes.length ? `（${u.optAxes.join('・')}はオプション）` : ''}` : '';
      return `${where}の${what}${u.ch ? `（${u.ch}）` : ''}${axes}`;
    });
    const right =
      spec.right.spindle === 'opposed'
        ? `対向2スピンドル${spec.right.x3 ? '（R側主軸にX軸）' : ''}`
        : spec.right.spindle === 'sub'
          ? `${spec.right.x3 ? 'X軸付きのR側主軸' : '又兵衛（R側主軸）'}`
          : spec.right.tailstock
            ? 'テールストック'
            : 'R側主軸なし';
    return `${name ? name + '：' : ''}${parts.join('。')}。${right}。`;
  }
  const parts = spec.units.map((u) => {
    const what =
      u.type === 'tool-spindle'
        ? 'B-axis tool spindle'
        : u.type === 'b-turret'
          ? 'swiveling B-axis turret'
          : u.type === 'fixed-turret'
            ? 'fixed turret (indexes only, no axis travel)'
            : 'turret';
    const axes = u.axes.length ? ` with ${u.axes.join(', ')}${u.optAxes.length ? ` (${u.optAxes.join(', ')} optional)` : ''}` : '';
    return `${u.tier} ${u.slot === 'center' ? '' : u.slot + ' '}${what}${u.ch ? ` ${u.ch}` : ''}${axes}`;
  });
  const right =
    spec.right.spindle === 'opposed'
      ? `opposed right spindle${spec.right.x3 ? ' with X3' : ''}`
      : spec.right.spindle === 'sub'
        ? `sub spindle${spec.right.x3 ? ' with X3' : ''}`
        : spec.right.tailstock
          ? 'tailstock'
          : 'no right spindle';
  return `${name ? name + ': ' : ''}${parts.join('; ')}; ${right}.`;
}
