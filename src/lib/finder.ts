// "Find a machine": rank the lineup for a part, with a reason for every pick.
// Hard limits come from the catalog sizes; the rest is a simple, explainable score.
import { MODELS } from '../data/models';
import { SPECS } from '../data/specs';
import type { Model, Variant } from '../data/types';
import { t } from '../i18n';
import { features, variantsOf } from './layout';

export type Volume = 'low' | 'mid' | 'high';

export interface Need {
  dia: number | null; // largest diameter, mm
  len: number | null; // overall length, mm
  stock: 'bar' | 'chuck';
  back: boolean; // back side needs machining
  offCenter: boolean; // off-center holes, flats, slots
  angled: boolean; // angled holes or 5-axis surfaces
  manyTools: boolean; // many different tools / part numbers
  slender: boolean; // long and thin (length > ~4 × diameter)
  volume: Volume;
}

export const EMPTY_NEED: Need = { dia: null, len: null, stock: 'bar', back: true, offCenter: false, angled: false, manyTools: false, slender: false, volume: 'mid' };

export interface Fit {
  model: Model;
  score: number;
  reasons: string[];
  notes: string[];
}

export type ExcludeWhy = 'size' | 'bar' | 'back' | 'y' | 'b';

export interface FinderResult {
  fits: Fit[];
  excluded: { model: Model; why: ExcludeWhy; text: string }[];
}

type Lv = 'std' | 'op' | 'none';
function lv(m: Model, pred: (v: Variant) => boolean): Lv {
  const vs = variantsOf(m);
  if (pred(vs[0])) return 'std';
  return vs.some(pred) ? 'op' : 'none';
}

const turretCount = (v: Variant) => v.units.filter((u) => u.type === 'turret' || u.type === 'b-turret').length;
const fmt = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

export function findMachines(need: Need, models: Model[] = MODELS): FinderResult {
  const fits: Fit[] = [];
  const excluded: FinderResult['excluded'] = [];
  const simple = !need.back && !need.offCenter && !need.angled;

  for (const m of models) {
    const f = features(m);
    const base = variantsOf(m)[0];
    const spec = SPECS[m.id];
    const reasons: string[] = [];
    const notes: string[] = [];
    let score = 0;
    let out: { why: ExcludeWhy; text: string } | null = null;

    // --- size -------------------------------------------------------------
    if (need.dia || need.len) {
      if (!spec || (spec.maxDia === null && spec.maxLen === null)) {
        notes.push(t('Size not checked: this model is newer than the catalog data here.', 'サイズ未確認：この機種は、ここにあるカタログデータより新しい機種です。'));
        score -= 6;
      } else {
        if (need.dia && spec.maxDia && need.dia > spec.maxDia) out = { why: 'size', text: t(`Ø${fmt(need.dia)} is over its max turning diameter Ø${spec.maxDia}`, `Ø${fmt(need.dia)}は最大加工径Ø${spec.maxDia}を超える`) };
        else if (need.len && spec.maxLen && need.len > spec.maxLen) out = { why: 'size', text: t(`${fmt(need.len)} mm is over its max turning length ${spec.maxLen} mm`, `${fmt(need.len)}mmは最大加工長さ${spec.maxLen}mmを超える`) };
        else {
          reasons.push(
            t(
              `Fits: Ø${need.dia ? fmt(need.dia) : '–'} × ${need.len ? fmt(need.len) : '–'} mm (max Ø${spec.maxDia ?? '–'} × ${spec.maxLen ?? '–'} mm)`,
              `サイズ：Ø${need.dia ? fmt(need.dia) : '–'}×${need.len ? fmt(need.len) : '–'}mm（最大Ø${spec.maxDia ?? '–'}×${spec.maxLen ?? '–'}mm）`,
            ),
          );
          // prefer the smallest machine that still fits
          if (need.dia && spec.maxDia) score += 10 * (need.dia / spec.maxDia);
        }
        if (!out && need.stock === 'bar' && need.dia && spec.bar) {
          const max = spec.barOp ?? spec.bar;
          if (need.dia > max) out = { why: 'bar', text: t(`bar Ø${fmt(need.dia)} is over its largest bar capacity Ø${max}`, `棒材Ø${fmt(need.dia)}は最大バー能力Ø${max}を超える`) };
          else if (need.dia > spec.bar) {
            notes.push(t(`Needs the Ø${max} bar option (standard Ø${spec.bar}).`, `Ø${max}のバー仕様（オプション）が必要（標準はØ${spec.bar}）。`));
            score -= 2;
          } else reasons.push(t(`Bar Ø${fmt(need.dia)} runs through the standard Ø${spec.bar} spindle`, `棒材Ø${fmt(need.dia)}は標準のØ${spec.bar}で対応`));
        }
      }
    }

    // --- back side ----------------------------------------------------------
    if (!out && need.back) {
      const r = lv(m, (v) => v.right.spindle !== 'none');
      if (r === 'none') out = { why: 'back', text: t('no R-spindle for the back side', '裏側を加工するR側主軸がない') };
      else {
        const opposed = f.rSpindleKind === 'Opposed';
        reasons.push(opposed ? t('Back side done on the opposed R-spindle in the same cycle', '裏側は対向のR側主軸で、同じサイクル内に加工') : t('Back side done on the sub spindle (又兵衛)', '裏側は又兵衛（R側主軸）で加工'));
        if (r === 'op') {
          notes.push(t('The R-spindle is an option on this model.', 'この機種のR側主軸はオプション。'));
          score -= 3;
        }
        score += opposed ? 6 : 3;
      }
    }

    // --- off-center work (Y) -----------------------------------------------
    if (!out && need.offCenter) {
      const y = lv(m, (v) => v.units.some((u) => u.axes.includes('Y')));
      if (y === 'none') out = { why: 'y', text: t('no Y-axis for off-center holes and flats', '偏心穴や二面幅に必要なY軸がない') };
      else {
        const yUnits = base.units.filter((u) => u.axes.includes('Y')).length;
        reasons.push(
          f.toolSpindle
            ? t('Y-axis on the B-axis tool spindle for off-center features', 'B軸工具主軸のY軸で偏心形状を加工')
            : yUnits > 1
              ? t(`Y-axis on ${yUnits} turrets, so off-center work can be done on both sides`, `${yUnits}台のタレットにY軸があり、両側で偏心形状を加工できる`)
              : t('Y-axis for off-center holes and flats', '偏心穴や二面幅にY軸で対応'),
        );
        if (y === 'op') {
          notes.push(t('Y-axis is an option on this model.', 'この機種のY軸はオプション。'));
          score -= 2;
        }
        score += 2 + 2 * Math.min(yUnits, 3);
      }
    }

    // --- angled work (B) ----------------------------------------------------
    if (!out && need.angled) {
      if (f.b1 === 'none') out = { why: 'b', text: t('no B-axis for angled holes', '傾斜穴に必要なB軸がない') };
      else {
        reasons.push(f.toolSpindle ? t('B-axis tool spindle for angled holes and 5-axis surfaces', '傾斜穴や5軸加工にB軸工具主軸') : t('Swiveling B-axis turret for angled holes', '傾斜穴にB軸タレット'));
        score += f.toolSpindle ? 10 : 7;
      }
    }

    if (out) {
      excluded.push({ model: m, ...out });
      continue;
    }

    // --- soft preferences ----------------------------------------------------
    const turrets = turretCount(base);
    if (need.manyTools) {
      if (f.toolSpindle) {
        score += 8;
        reasons.push(t('ATC tool magazine for many different tools', '多くの工具を持てるATC工具マガジン'));
      } else if (turrets >= 2) score += 2;
    }
    if (need.slender) {
      const ts = lv(m, (v) => v.right.tailstock);
      if (ts !== 'none') {
        score += ts === 'std' ? 4 : 2;
        reasons.push(ts === 'std' ? t('Tailstock supports long parts', 'テールストックで長尺ワークを支持') : t('Tailstock available as an option for long parts', '長尺ワーク向けにテールストック（オプション）'));
      }
      if (f.rSpindleKind === 'Opposed' && turrets >= 2) {
        score += 3;
        reasons.push(t('Upper and lower turrets can pinch a long part (balanced cut)', '上下のタレットで長いワークを挟んで削れる（バランスカット）'));
      }
      if (m.id === 'ntrx-300l') score += 3;
    }
    const tsp = f.toolSpindle;
    if (need.volume === 'high') {
      score += turrets >= 3 ? 12 : turrets === 2 ? 7 : tsp ? -2 : 0;
      if (turrets >= 2) reasons.push(t(`${turrets} turrets cutting at the same time for volume`, `${turrets}台のタレットで同時加工し、量産に対応`));
    } else if (need.volume === 'mid') {
      score += turrets >= 2 ? 5 : tsp ? 3 : 1;
    } else {
      score += tsp ? 6 : turrets === 1 ? 4 : 2;
      if (tsp) reasons.push(t('Tool-spindle machine: quick changeovers for small lots', '工具主軸型：小ロットでも段取り替えが早い'));
    }
    if (simple) score += turrets === 1 && !tsp ? 4 : tsp ? -4 : 0;

    fits.push({ model: m, score, reasons, notes });
  }

  fits.sort((a, b) => b.score - a.score);
  return { fits, excluded };
}
