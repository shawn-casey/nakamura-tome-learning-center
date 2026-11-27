import { Link } from 'react-router-dom';
import type { Axis, Model } from '../data/types';
import { FAMILY_BY_ID } from '../data/series';
import { baseVariant, chNum, features, type Level } from '../lib/layout';
import MachineDiagram, { specFromConfig } from './MachineDiagram';

export function AxisText({ axes, opt = [], ch }: { axes: Axis[]; opt?: Axis[]; ch?: string }) {
  const n = chNum(ch);
  const all = (['X', 'Y', 'Z'] as Axis[]).filter((a) => axes.includes(a) || opt.includes(a));
  if (all.length === 0) return <span className="muted">no axes</span>;
  return (
    <>
      {all.map((a) => (
        <span key={a} className={`ax ax-${a.toLowerCase()}`} style={{ marginRight: 8 }}>
          {a}
          {n}
          {opt.includes(a) && <span className="ax-op">op.</span>}
        </span>
      ))}
    </>
  );
}

export function LevelDot({ level, title }: { level: Level; title?: string }) {
  const label = level === 'std' ? 'Standard' : level === 'op' ? 'Option' : 'No';
  return <span className={`dot dot-${level}`} title={title ?? label} aria-label={label} role="img" />;
}

export function featurePills(m: Model): { text: string; tone?: 'green' }[] {
  const f = features(m);
  const out: { text: string; tone?: 'green' }[] = [];
  if (f.toolSpindle) out.push({ text: 'Tool spindle, B1' });
  if (f.b1Kind === 'turret') out.push({ text: 'B1 turret' });
  const base = baseVariant(m);
  const turrets = base.units.filter((u) => u.type === 'turret' || u.type === 'b-turret');
  if (f.toolSpindle && turrets.length) {
    out.push({ text: turrets.length === 1 ? `Lower turret ${turrets[0].slot === 'left' ? 'L' : 'R'}` : `${turrets.length} lower turrets` });
  }
  if (f.turretCount.includes('op.')) out.push({ text: `op. ${f.turretCount.split('op. ')[1].replace(')', '')} turrets` });
  if (f.upperY !== 'none') out.push({ text: f.upperY === 'op' ? 'Upper Y op.' : 'Upper Y' });
  if (f.lowerY !== 'none') out.push({ text: f.lowerY === 'op' ? 'Lower Y op.' : 'Lower Y' });
  if (!f.toolSpindle && f.upperY === 'none' && f.lowerY === 'none') out.push({ text: 'No Y' });
  if (f.x3 !== 'none') out.push({ text: f.x3 === 'op' ? 'X3 (spec)' : 'X3', tone: 'green' });
  if (f.rSpindleKind === 'Sub') out.push({ text: f.rSpindle === 'std' ? 'Sub spindle' : 'Sub spindle op.' });
  if (f.fixedTurret) out.push({ text: 'Fixed turret' });
  if (f.mirror === 'std') out.push({ text: 'Upper turret right' });
  return out;
}

export function ModelCard({ m }: { m: Model }) {
  return (
    <Link to={`/model/${m.id}`} className="card card-link model-card">
      <MachineDiagram spec={specFromConfig(m.configs[0])} variant="mini" label={`${m.name} layout`} />
      <div className="model-card-name">
        <h3>{m.name}</h3>
        {m.isNew && <span className="pill pill-new">New</span>}
      </div>
      <div className="pills">
        {featurePills(m).map((p) => (
          <span key={p.text} className={`pill${p.tone === 'green' ? ' pill-green' : ''}`}>
            {p.text}
          </span>
        ))}
      </div>
    </Link>
  );
}

export function familyName(m: Model) {
  return FAMILY_BY_ID[m.family].name;
}
