import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import MachineDiagram, { specFromConfig } from '../components/MachineDiagram';
import { IconCheck } from '../components/icons';
import { familyName } from '../components/bits';
import { SPECS } from '../data/specs';
import { t } from '../i18n';
import { EMPTY_NEED, findMachines, type Need, type Volume } from '../lib/finder';
import { readCadFile, type StepShape } from '../lib/step';
import { getKV, mark, setKV } from '../lib/storage';

function loadNeed(): Need {
  try {
    const raw = getKV('finder.need');
    return raw ? { ...EMPTY_NEED, ...JSON.parse(raw) } : EMPTY_NEED;
  } catch {
    return EMPTY_NEED;
  }
}

function Profile({ shape, unit }: { shape: StepShape; unit: number }) {
  const W = 640, H = 200, pad = 20;
  const sx = (W - pad * 2) / (shape.len || 1);
  const sy = (H / 2 - pad) / ((shape.dia / 2) || 1);
  const s = Math.min(sx, sy);
  const x = (z: number) => pad + z * s;
  const top = shape.profile.map((p) => `${x(p.z)},${H / 2 - p.r * s}`);
  const bottom = [...shape.profile].reverse().map((p) => `${x(p.z)},${H / 2 + p.r * s}`);
  const d = (v: number) => (v * unit).toFixed(1);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="profile" role="img" aria-label={t('Turned outline of the part', 'ワークの旋削外形')}>
      <polygon points={[...top, ...bottom].join(' ')} fill="#e6eaee" stroke="#55657e" strokeWidth="1.4" />
      <path d={`M4 ${H / 2}H${W - 4}`} stroke="#98a1ab" strokeDasharray="18 4 3 4" />
      <text x={W - 6} y={16} textAnchor="end" className="profile-dim">Ø{d(shape.dia)} × {d(shape.len)} mm</text>
    </svg>
  );
}

export default function Finder() {
  const [need, setNeedRaw] = useState<Need>(loadNeed);
  const [shape, setShape] = useState<StepShape | null>(null);
  const [unit, setUnit] = useState(1);
  const [status, setStatus] = useState<'idle' | 'loading' | 'error'>('idle');
  const [fileName, setFileName] = useState('');
  const [added, setAdded] = useState<string[]>(() => (getKV('req.models') ?? '').split(',').filter(Boolean));
  const fileRef = useRef<HTMLInputElement>(null);

  const setNeed = (patch: Partial<Need>) => {
    const next = { ...need, ...patch };
    setNeedRaw(next);
    setKV('finder.need', JSON.stringify(next));
    mark('find:used');
  };

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    setFileName(file.name);
    setStatus('loading');
    try {
      const s = await readCadFile(file);
      setShape(s);
      setStatus('idle');
      setUnit(1);
      setNeed({ dia: Math.round(s.dia * 10) / 10, len: Math.round(s.len * 10) / 10, offCenter: need.offCenter || s.nonRound });
    } catch {
      setStatus('error');
    }
  };

  const result = useMemo(() => findMachines(need), [need]);
  const top = result.fits.slice(0, 6);
  const whyCount = (w: string) => result.excluded.filter((e) => e.why === w).length;

  const toggleAdd = (id: string) => {
    const next = added.includes(id) ? added.filter((x) => x !== id) : [...added, id].slice(-3);
    setAdded(next);
    setKV('req.models', next.join(','));
    setKV('req.part', JSON.stringify(need));
  };

  const num = (v: string) => (v.trim() === '' ? null : Math.max(0, Number(v)));
  const vols: { id: Volume; label: string }[] = [
    { id: 'low', label: t('Low, small lots', '少量・小ロット') },
    { id: 'mid', label: t('Medium', '中量') },
    { id: 'high', label: t('High, 1000s a year', '量産') },
  ];
  const checks: { key: keyof Need; label: string; hint: string }[] = [
    { key: 'back', label: t('Back side needs machining', '裏側（R側）の加工がある'), hint: t('Both ends of the part are machined', 'ワークの両端を加工する') },
    { key: 'offCenter', label: t('Off-center holes, flats or slots', '偏心穴・二面幅・溝がある'), hint: t('Needs a Y-axis', 'Y軸が必要') },
    { key: 'angled', label: t('Angled holes or 5-axis surfaces', '傾斜穴・5軸形状がある'), hint: t('Needs a B-axis', 'B軸が必要') },
    { key: 'manyTools', label: t('Many different tools or part numbers', '工具の種類・品番が多い'), hint: t('Favors an ATC tool magazine', 'ATC工具マガジンが有利') },
    { key: 'slender', label: t('Long and thin (length over 4× diameter)', '細長い（長さが径の4倍以上）'), hint: t('Favors tailstock or balanced cut', 'テールストックやバランスカットが有利') },
  ];

  return (
    <div className="wrap" style={{ paddingBottom: 72 }}>
      <div className="page-head">
        <h1>{t('Find a machine for a part', 'ワークに合う機種を探す')}</h1>
        <p className="lead">
          {t(
            'Describe the part, or open its STEP file to measure it. You get a ranked shortlist with the reason for each machine. A starting point for the conversation with Nakamura’s applications team, not a quote.',
            'ワークの条件を入力するか、STEPファイルを開いて寸法を測ります。機種ごとの理由付きで候補を並べます。見積りではなく、中村留のアプリケーション担当と相談するための出発点です。',
          )}
        </p>
      </div>

      <div className="finder">
        <div className="finder-form">
          <section className="card card-pad">
            <h2 className="h-sm">{t('1. Open a 3D file (optional)', '1. 3Dファイルを開く（任意）')}</h2>
            <p className="muted">{t('STEP or IGES. The file is read in this browser and is not uploaded anywhere.', 'STEPまたはIGES形式。ファイルはこのブラウザ内で読み込み、どこにも送信しません。')}</p>
            <div
              className="drop"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                onFile(e.dataTransfer.files[0]);
              }}
            >
              <input ref={fileRef} type="file" accept=".step,.stp,.iges,.igs" hidden onChange={(e) => onFile(e.target.files?.[0])} />
              <button className="btn btn-secondary btn-sm" onClick={() => fileRef.current?.click()} disabled={status === 'loading'}>
                {status === 'loading' ? t('Reading…', '読み込み中…') : t('Choose a file', 'ファイルを選ぶ')}
              </button>
              <span className="muted">{fileName || t('or drop it here', 'またはここにドロップ')}</span>
            </div>
            {status === 'loading' && <p className="muted">{t('The first time, the 3D reader (about 8 MB) is downloaded from this site.', '初回は3D読み込み機能（約8MB）をこのサイトから取得します。')}</p>}
            {status === 'error' && (
              <p className="warn">{t('This file could not be read here. The 3D reader needs the web version of the Learning Center; you can still enter the sizes below.', 'このファイルはここでは読み込めませんでした。3D読み込みはWeb版で使えます。下の欄にサイズを入力しても検索できます。')}</p>
            )}
            {shape && (
              <div className="shape">
                <Profile shape={shape} unit={unit} />
                <p className="muted">
                  {t(
                    `Turning axis: ${shape.axis}. ${shape.nonRound ? 'Non-round features found on the outside, so "off-center" is ticked.' : 'The outside looks round.'} Check the sizes below.`,
                    `回転軸：${shape.axis}。${shape.nonRound ? '外周に丸くない形状があるため、「偏心穴・二面幅・溝」にチェックを入れました。' : '外周はほぼ丸形状です。'}下のサイズを確認してください。`,
                  )}
                </p>
                <label className="unit-toggle">
                  <input
                    type="checkbox"
                    checked={unit !== 1}
                    onChange={(e) => {
                      const u = e.target.checked ? 25.4 : 1;
                      setUnit(u);
                      setNeed({ dia: Math.round(shape.dia * u * 10) / 10, len: Math.round(shape.len * u * 10) / 10 });
                    }}
                  />
                  {t('The model was drawn in inches without units (×25.4)', '単位なしのインチで作図されている（×25.4）')}
                </label>
              </div>
            )}
          </section>

          <section className="card card-pad">
            <h2 className="h-sm">{t('2. Describe the part', '2. ワークの条件')}</h2>
            <div className="field-row">
              <label className="field">
                <span>{t('Largest diameter (mm)', '最大径（mm）')}</span>
                <input type="number" inputMode="decimal" min={0} value={need.dia ?? ''} onChange={(e) => setNeed({ dia: num(e.target.value) })} />
              </label>
              <label className="field">
                <span>{t('Length (mm)', '長さ（mm）')}</span>
                <input type="number" inputMode="decimal" min={0} value={need.len ?? ''} onChange={(e) => setNeed({ len: num(e.target.value) })} />
              </label>
            </div>
            <fieldset className="seg">
              <legend>{t('Material', '素材')}</legend>
              <button aria-pressed={need.stock === 'bar'} onClick={() => setNeed({ stock: 'bar' })}>{t('Bar stock', '棒材')}</button>
              <button aria-pressed={need.stock === 'chuck'} onClick={() => setNeed({ stock: 'chuck' })}>{t('Chucked blank', 'チャックワーク')}</button>
            </fieldset>
            <div className="checks">
              {checks.map((c) => (
                <label key={c.key} className="check-row">
                  <input type="checkbox" checked={Boolean(need[c.key])} onChange={(e) => setNeed({ [c.key]: e.target.checked } as Partial<Need>)} />
                  <span>
                    {c.label}
                    <small>{c.hint}</small>
                  </span>
                </label>
              ))}
            </div>
            <fieldset className="seg seg-3">
              <legend>{t('Quantity', '数量')}</legend>
              {vols.map((v) => (
                <button key={v.id} aria-pressed={need.volume === v.id} onClick={() => setNeed({ volume: v.id })}>
                  {v.label}
                </button>
              ))}
            </fieldset>
          </section>
        </div>

        <div className="finder-results" aria-live="polite">
          <h2 className="h-sm">{t(`Best matches (${result.fits.length} of ${result.fits.length + result.excluded.length} fit)`, `候補（${result.fits.length + result.excluded.length}機種中${result.fits.length}機種が該当）`)}</h2>
          {top.length === 0 && <p className="warn">{t('No machine fits all of these. Try relaxing the size or a feature.', 'すべての条件に合う機種がありません。サイズや条件を見直してください。')}</p>}
          <ol className="fit-list">
            {top.map((f, i) => {
              const spec = SPECS[f.model.id];
              return (
                <li key={f.model.id} className="card fit">
                  <div className="fit-head">
                    <span className="fit-rank">{i + 1}</span>
                    <div>
                      <Link to={`/model/${f.model.id}`} className="fit-name">{f.model.name}</Link>
                      <span className="fit-family">{familyName(f.model)}{spec?.maxDia ? ` · Ø${spec.maxDia} × ${spec.maxLen} mm` : ''}</span>
                    </div>
                    <button className={`btn btn-sm ${added.includes(f.model.id) ? 'btn-primary' : 'btn-secondary'}`} onClick={() => toggleAdd(f.model.id)}>
                      {added.includes(f.model.id) ? t('On request sheet', '依頼書に追加済み') : t('Add to request sheet', '依頼書に追加')}
                    </button>
                  </div>
                  <div className="fit-body">
                    <div className="fit-figure">
                      <MachineDiagram spec={specFromConfig(f.model.configs[0])} variant="mini" />
                    </div>
                    <ul className="fit-reasons">
                      {f.reasons.map((r) => (
                        <li key={r}>
                          <IconCheck size={13} />
                          {r}
                        </li>
                      ))}
                      {f.notes.map((r) => (
                        <li key={r} className="note">{r}</li>
                      ))}
                    </ul>
                  </div>
                </li>
              );
            })}
          </ol>
          {result.excluded.length > 0 && (
            <p className="muted excluded">
              {t('Left out: ', '除外：')}
              {[
                ['size', t('too small for the part', 'ワークに対して小さい')],
                ['bar', t('bar too large', '棒材が太すぎる')],
                ['back', t('no R-spindle', 'R側主軸なし')],
                ['y', t('no Y-axis', 'Y軸なし')],
                ['b', t('no B-axis', 'B軸なし')],
              ]
                .filter(([w]) => whyCount(w) > 0)
                .map(([w, label]) => `${label} ${whyCount(w)}`)
                .join(t(', ', '、'))}
            </p>
          )}
          {added.length > 0 && (
            <Link to="/sales/request" className="btn btn-primary">
              {t('Open the request sheet', '加工検討依頼書を開く')}
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
