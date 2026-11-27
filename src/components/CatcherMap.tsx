// Catalog-style pictogram (like the General Catalog's series icons) with the
// parts catchers from the Options Guide placed where they sit in the machine.
import type { Config } from '../data/types';
import { CATCHER_INFO, type Catcher, type CatcherKind, type CatcherSpot } from '../data/options';

const W = 240;
const H = 150;
const SLOT_X = { left: 86, center: 120, right: 154 } as const;

export const CATCHER_COLOR: Record<CatcherKind, { fill: string; text: string }> = {
  PCA: { fill: '#d9393e', text: '#fff' },
  PCG: { fill: '#f2c230', text: '#2b2100' },
  PCT: { fill: '#1f9a57', text: '#fff' },
  TG: { fill: '#1c4189', text: '#fff' },
  TSG: { fill: '#7650b5', text: '#fff' },
  REM: { fill: '#5d666d', text: '#fff' },
};

const SPOT: Record<CatcherSpot, [number, number]> = {
  'lower-left': [50, 118],
  'lower-right': [190, 118],
  'upper-right': [194, 30],
  'turret-left': [SLOT_X.left, 128],
  'turret-right': [SLOT_X.right, 128],
  'upper-turret': [120, 50],
  'tool-spindle': [120, 50],
};

function Spindle({ side }: { side: 'L' | 'R' }) {
  const x = side === 'L' ? 14 : W - 14 - 26;
  const jaw = side === 'L' ? x + 26 : x - 6;
  return (
    <g>
      <rect x={side === 'L' ? x - 4 : x + 26} y={58} width={4} height={34} fill="#1c4189" />
      <rect x={x} y={62} width={26} height={26} fill="#1c4189" />
      <rect x={jaw} y={63} width={6} height={6} fill="#1c4189" />
      <rect x={jaw} y={81} width={6} height={6} fill="#1c4189" />
    </g>
  );
}

function Turret({ x, tier }: { x: number; tier: 'upper' | 'lower' }) {
  const y = tier === 'upper' ? 10 : 96;
  const boxX = x < 120 ? x - 15 : x + 7;
  return (
    <g>
      <rect x={boxX} y={y + 8} width={8} height={26} fill="#fff" stroke="#1c4189" strokeWidth={1.2} />
      <rect x={x - 7} y={y} width={14} height={44} fill="#7b7979" stroke="#1c4189" strokeWidth={1.2} />
      {[11, 22, 33].map((d) => (
        <line key={d} x1={x - 7} x2={x + 7} y1={y + d} y2={y + d} stroke="#1c4189" strokeWidth={0.8} />
      ))}
    </g>
  );
}

function Tag({ c, x, y }: { c: Catcher; x: number; y: number }) {
  const label = CATCHER_INFO[c.kind].short;
  const w = 10 + label.length * 7.5;
  const col = CATCHER_COLOR[c.kind];
  return (
    <g>
      <rect x={x - w / 2} y={y - 9} width={w} height={18} rx={3} fill={col.fill} stroke="#fff" strokeWidth={1.5} />
      <text x={x} y={y + 4} textAnchor="middle" fill={col.text} style={{ font: '700 11px var(--font-body)' }}>
        {label}
      </text>
    </g>
  );
}

export default function CatcherMap({ config, items, label }: { config: Config; items: Catcher[]; label: string }) {
  const ups = config.units.filter((u) => u.tier === 'upper');
  const lows = config.units.filter((u) => u.tier === 'lower');
  const placed: Record<string, number> = {};
  return (
    <svg className="catcher-map" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
      <rect x={0.5} y={0.5} width={W - 1} height={H - 1} rx={4} fill="#eaf0ee" stroke="#c9d6dc" />
      <line x1={44} x2={W - 44} y1={75} y2={75} stroke="#9fb0c8" strokeWidth={1} strokeDasharray="10 3 2 3" />
      <Spindle side="L" />
      {config.right.spindle !== 'none' && <Spindle side="R" />}
      {ups.map((u, i) =>
        u.type === 'tool-spindle' ? (
          <g key={i}>
            <rect x={104} y={8} width={32} height={22} fill="#fff" stroke="#1c4189" strokeWidth={1.4} />
            <rect x={117} y={30} width={6} height={10} fill="#1c4189" />
          </g>
        ) : u.type === 'b-turret' ? (
          <g key={i}>
            <rect x={108} y={8} width={24} height={18} fill="#fff" stroke="#1c4189" strokeWidth={1.4} />
            <rect x={94} y={26} width={52} height={10} fill="#7b7979" stroke="#1c4189" strokeWidth={1.2} />
          </g>
        ) : (
          <Turret key={i} x={SLOT_X[u.slot]} tier="upper" />
        ),
      )}
      {lows.map((u, i) => (
        <Turret key={i} x={SLOT_X[u.slot === 'center' ? 'right' : u.slot]} tier="lower" />
      ))}
      {items.map((c, i) => {
        const [x, y] = SPOT[c.spot];
        const n = placed[c.spot] ?? 0;
        placed[c.spot] = n + 1;
        return <Tag key={i} c={c} x={x} y={y - n * 20} />;
      })}
    </svg>
  );
}

export function CatcherKey({ kind }: { kind: CatcherKind }) {
  const col = CATCHER_COLOR[kind];
  return (
    <span className="catcher-key" style={{ background: col.fill, color: col.text }}>
      {CATCHER_INFO[kind].short}
    </span>
  );
}
