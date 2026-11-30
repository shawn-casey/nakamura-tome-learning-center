import { Link } from 'react-router-dom';
import type { Axis, Model } from '../data/types';
import { FAMILY_BY_ID } from '../data/series';
import { baseVariant, chNum, features, type Level } from '../lib/layout';
import { t, tr } from '../i18n';
import MachineDiagram, { specFromConfig } from './MachineDiagram';

export function AxisText({ axes, opt = [], ch }: { axes: Axis[]; opt?: Axis[]; ch?: string }) {
  const n = chNum(ch);
  const all = (['X', 'Y', 'Z'] as Axis[]).filter((a) => axes.includes(a) || opt.includes(a));
  if (all.length === 0) return <span className="muted">{t('no axes', '軸なし')}</span>;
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
  const label = level === 'std' ? t('Standard', '標準') : level === 'op' ? t('Option', 'オプション') : t('No', 'なし');
  return <span className={`dot dot-${level}`} title={title ?? label} aria-label={label} role="img" />;
}

export function featurePills(m: Model): { text: string; tone?: 'green' }[] {
  const f = features(m);
  const out: { text: string; tone?: 'green' }[] = [];
  if (f.toolSpindle) out.push({ text: t('Tool spindle, B1', '工具主軸・B1') });
  if (f.b1Kind === 'turret') out.push({ text: t('B1 turret', 'B軸タレット') });
  const base = baseVariant(m);
  const turrets = base.units.filter((u) => u.type === 'turret' || u.type === 'b-turret');
  if (f.toolSpindle && turrets.length) {
    const lr = turrets[0].slot === 'left' ? 'L' : 'R';
    out.push({ text: turrets.length === 1 ? t(`Lower turret ${lr}`, `下タレット${lr}側`) : t(`${turrets.length} lower turrets`, `下タレット${turrets.length}台`) });
  }
  if (f.turretCount.includes('op.')) {
    const n = f.turretCount.split('op. ')[1].replace(')', '');
    out.push({ text: t(`op. ${n} turrets`, `op. タレット${n}台`) });
  }
  if (f.upperY !== 'none') out.push({ text: f.upperY === 'op' ? t('Upper Y op.', '上Y軸 op.') : t('Upper Y', '上Y軸') });
  if (f.lowerY !== 'none') out.push({ text: f.lowerY === 'op' ? t('Lower Y op.', '下Y軸 op.') : t('Lower Y', '下Y軸') });
  if (!f.toolSpindle && f.upperY === 'none' && f.lowerY === 'none') out.push({ text: t('No Y', 'Y軸なし') });
  if (f.x3 !== 'none') out.push({ text: f.x3 === 'op' ? t('X3 (spec)', 'X3（仕様による）') : 'X3', tone: 'green' });
  if (f.rSpindleKind === 'Sub') out.push({ text: f.rSpindle === 'std' ? t('Sub spindle', '又兵衛') : t('Sub spindle op.', '又兵衛 op.') });
  if (f.fixedTurret) out.push({ text: t('Fixed turret', '固定タレット') });
  if (f.mirror === 'std') out.push({ text: t('Upper turret right', '上タレット右側') });
  return out;
}

export function ModelCard({ m }: { m: Model }) {
  return (
    <Link to={`/model/${m.id}`} className="card card-link model-card">
      <MachineDiagram spec={specFromConfig(m.configs[0])} variant="mini" label={t(`${m.name} layout`, `${m.name}の構成`)} />
      <div className="model-card-name">
        <h3>{m.name}</h3>
        {m.isNew && <span className="pill pill-new">{t('New', '新機種')}</span>}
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
  return tr(FAMILY_BY_ID[m.family].name);
}
