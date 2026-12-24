// The add / edit form on the Edit machines page, with the machine drawing next to it.
import { Component, useEffect, useMemo, useState, type ReactNode } from 'react';
import MachineDiagram, { specFromConfig } from '../../components/MachineDiagram';
import { MODELS } from '../../data/models';
import { SERIES } from '../../data/series';
import type { Axis, Config, Unit } from '../../data/types';
import { t, tr } from '../../i18n';
import { BUILTIN_SERIES_IDS, checkMachine, familyOf, type LiveDoc, type MachineRecord, type NewSeries, type Problem } from '../../lib/machineCheck';
import type { T } from '../../lib/text';
import { blankMachine, keepDraft, readDraft, tidy } from './draft';
import { importPrompt, readImport } from './importMachine';

export interface FormResult {
  machine: MachineRecord;
  series: NewSeries | null;
}

interface Props {
  mode: 'new' | 'edit';
  initial: MachineRecord;
  doc: LiveDoc;
  existingIds: string[];
  busy: boolean;
  serverProblems: Problem[] | null;
  copyOf: (id: string) => MachineRecord;
  defaultBy: string;
  onPublish: (r: FormResult, by: string, note: string) => void;
  onCancel: () => void;
}

const empty = (): T => ({ en: '', ja: '' });
const clone = <X,>(x: X): X => JSON.parse(JSON.stringify(x)) as X;

// ---------------------------------------------------------------------------
// Small inputs

function Choice<V extends string>({ label, value, options, onChange }: { label: string; value: V; options: { v: V; label: string }[]; onChange: (v: V) => void }) {
  return (
    <div className="ed-choice">
      <span className="ed-label">{label}</span>
      <div className="ed-seg" role="group" aria-label={label}>
        {options.map((o) => (
          <button type="button" key={o.v} aria-pressed={value === o.v} onClick={() => onChange(o.v)}>
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function TextPair({ label, value, onChange, multiline = false, hint }: { label: string; value?: T; onChange: (v: T) => void; multiline?: boolean; hint?: string }) {
  const v = value ?? empty();
  return (
    <div className="ed-pair">
      <span className="ed-label">{label}</span>
      {hint && <small className="ed-hint">{hint}</small>}
      <div className="ed-pair-row">
        {(['en', 'ja'] as const).map((k) => (
          <label key={k} className="ed-input">
            <span>{k === 'en' ? 'English' : '日本語'}</span>
            {multiline ? (
              <textarea rows={2} value={v[k]} onChange={(e) => onChange({ ...v, [k]: e.target.value })} />
            ) : (
              <input value={v[k]} onChange={(e) => onChange({ ...v, [k]: e.target.value })} />
            )}
          </label>
        ))}
      </div>
    </div>
  );
}

function NumberInput({ label, value, onChange, unit = 'mm' }: { label: string; value: number | null | undefined; onChange: (v: number | null) => void; unit?: string }) {
  return (
    <label className="ed-input ed-num">
      <span>{label}</span>
      <span className="ed-num-row">
        <input inputMode="decimal" value={value ?? ''} onChange={(e) => {
          const n = Number(e.target.value.replace(/[^0-9.]/g, ''));
          onChange(e.target.value.trim() === '' || !Number.isFinite(n) || n <= 0 ? null : n);
        }} />
        <em>{unit}</em>
      </span>
    </label>
  );
}

/** Keeps a broken draft from blanking the page: the drawing just says it can't be drawn yet. */
class DrawingGuard extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? <p className="ed-muted">{t('This layout cannot be drawn yet. Check the turrets.', 'この構成はまだ描けません。タレットの設定を確認してください。')}</p> : this.props.children;
  }
}

// ---------------------------------------------------------------------------
// One turret / tool spindle

const KIND_LABEL = (k: Unit['type']) =>
  ({
    turret: t('Turret', 'タレット'),
    'b-turret': t('Turret on a B-axis', 'B軸旋回タレット'),
    'tool-spindle': t('Tool spindle (ATC)', '工具主軸（ATC）'),
    'fixed-turret': t('Fixed turret (index only)', '固定タレット（割出しのみ）'),
  })[k];

function UnitRow({ unit, index, onChange, onRemove, freeCh }: { unit: Unit; index: number; onChange: (u: Unit) => void; onRemove: () => void; freeCh: () => Unit['ch'] }) {
  const y = unit.axes.includes('Y') ? 'std' : unit.optionalAxes?.includes('Y') ? 'op' : 'none';
  const setKind = (type: Unit['type']) => {
    if (type === 'tool-spindle') return onChange({ ch: unit.ch ?? freeCh(), type, tier: 'upper', slot: 'center', axes: ['X', 'Y', 'Z'] });
    if (type === 'fixed-turret') return onChange({ type, tier: unit.tier, slot: unit.slot, axes: [] });
    const axes: Axis[] = unit.type === 'fixed-turret' || unit.type === 'tool-spindle' ? ['X', 'Z'] : unit.axes;
    onChange({ ...unit, type, ch: unit.ch ?? freeCh(), axes, ...(type === 'b-turret' ? { tier: 'upper' as const } : {}) });
  };
  const setY = (v: 'none' | 'std' | 'op') => {
    const axes = unit.axes.filter((a) => a !== 'Y');
    const next: Unit = { ...unit, axes: v === 'std' ? sortAxes([...axes, 'Y']) : axes, optionalAxes: v === 'op' ? ['Y'] : undefined };
    onChange(next);
  };
  const setZ = (on: boolean) => onChange({ ...unit, axes: sortAxes(on ? [...unit.axes.filter((a) => a !== 'Z'), 'Z'] : unit.axes.filter((a) => a !== 'Z')) });
  const moving = unit.type !== 'fixed-turret';
  return (
    <div className="ed-unit">
      <div className="ed-unit-head">
        <strong>{t(`Unit ${index + 1}`, `ユニット${index + 1}`)}</strong>
        <button type="button" className="ed-link" onClick={onRemove}>
          {t('Remove', '削除')}
        </button>
      </div>
      <label className="ed-input">
        <span>{t('What it is', '種類')}</span>
        <select value={unit.type} onChange={(e) => setKind(e.target.value as Unit['type'])}>
          {(['turret', 'b-turret', 'tool-spindle', 'fixed-turret'] as Unit['type'][]).map((k) => (
            <option key={k} value={k}>
              {KIND_LABEL(k)}
            </option>
          ))}
        </select>
      </label>
      <div className="ed-unit-grid">
        <Choice label={t('Position', '位置')} value={unit.tier} options={[{ v: 'upper', label: t('Upper', '上') }, { v: 'lower', label: t('Lower', '下') }]} onChange={(tier) => onChange({ ...unit, tier })} />
        <Choice
          label={t('Side (seen from the front)', '左右（正面から見て）')}
          value={unit.slot}
          options={[
            { v: 'left', label: t('Left', '左') },
            { v: 'center', label: t('Center', '中央') },
            { v: 'right', label: t('Right', '右') },
          ]}
          onChange={(slot) => onChange({ ...unit, slot })}
        />
      </div>
      {moving && (
        <div className="ed-unit-grid">
          <Choice label={t('Channel', '系統')} value={unit.ch ?? 'CH1'} options={(['CH1', 'CH2', 'CH3'] as const).map((c) => ({ v: c, label: c }))} onChange={(ch) => onChange({ ...unit, ch })} />
          {unit.type === 'tool-spindle' ? (
            <div className="ed-choice">
              <span className="ed-label">{t('Axes', '軸')}</span>
              <p className="ed-fixed-axes">X · Y · Z · B</p>
            </div>
          ) : (
            <div className="ed-axes">
              <Choice label={t('Y-axis', 'Y軸')} value={y} options={[{ v: 'none', label: t('None', 'なし') }, { v: 'std', label: t('Standard', '標準') }, { v: 'op', label: t('Option', 'オプション') }]} onChange={setY} />
              <label className="ed-check">
                <input type="checkbox" checked={unit.axes.includes('Z')} onChange={(e) => setZ(e.target.checked)} />
                {t('Moves in Z (almost always)', 'Z方向に移動（ほぼすべての機種）')}
              </label>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const sortAxes = (axes: Axis[]): Axis[] => (['X', 'Y', 'Z'] as Axis[]).filter((a) => axes.includes(a));

// ---------------------------------------------------------------------------
// One layout (config)

const PRESETS: { id: string; label: T }[] = [
  { id: 'std', label: { en: 'Standard', ja: '標準' } },
  { id: 'sub', label: { en: 'Sub spindle (op.)', ja: '又兵衛（op.）' } },
  { id: 'ts', label: { en: 'Tailstock spec', ja: 'テールストック仕様' } },
  { id: 'r', label: { en: 'R-spindle spec', ja: 'R側主軸仕様' } },
];

function LayoutEditor({ config, onChange }: { config: Config; onChange: (c: Config) => void }) {
  const preset = PRESETS.find((p) => p.label.en === config.label.en && p.label.ja === config.label.ja)?.id ?? 'custom';
  const freeCh = (): Unit['ch'] => (['CH1', 'CH2', 'CH3'] as const).find((c) => !config.units.some((u) => u.ch === c)) ?? 'CH3';
  const setUnit = (i: number, u: Unit) => onChange({ ...config, units: config.units.map((x, j) => (j === i ? u : x)) });
  const r = config.right;
  return (
    <div className="ed-layout">
      <div className="ed-row2">
        <label className="ed-input">
          <span>{t('Layout name', '構成の名前')}</span>
          <select
            value={preset}
            onChange={(e) => {
              const p = PRESETS.find((x) => x.id === e.target.value);
              if (p) onChange({ ...config, label: { ...p.label } });
            }}
          >
            {PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {tr(p.label)}
              </option>
            ))}
            <option value="custom">{t('Other (type below)', 'その他（下に入力）')}</option>
          </select>
        </label>
        <label className="ed-check ed-check-box">
          <input type="checkbox" checked={Boolean(config.optional)} onChange={(e) => onChange({ ...config, optional: e.target.checked })} />
          {t('This whole layout is an option', 'この構成全体がオプション')}
        </label>
      </div>
      {preset === 'custom' && <TextPair label={t('Layout name', '構成の名前')} value={config.label} onChange={(label) => onChange({ ...config, label })} />}

      <h4 className="ed-sub">{t('Turrets and tool spindle', 'タレットと工具主軸')}</h4>
      {config.units.map((u, i) => (
        <UnitRow key={i} unit={u} index={i} onChange={(x) => setUnit(i, x)} onRemove={() => onChange({ ...config, units: config.units.filter((_, j) => j !== i) })} freeCh={freeCh} />
      ))}
      {config.units.length < 4 && (
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => onChange({ ...config, units: [...config.units, { ch: freeCh(), type: 'turret', tier: config.units.some((u) => u.tier === 'upper') ? 'lower' : 'upper', slot: 'right', axes: ['X', 'Z'] }] })}>
          {t('+ Add a turret', '＋ タレットを追加')}
        </button>
      )}

      <h4 className="ed-sub">{t('Right side', '右側')}</h4>
      <Choice
        label={t('Right spindle', 'R側主軸')}
        value={r.spindle}
        options={[
          { v: 'none', label: t('None', 'なし') },
          { v: 'sub', label: t('Sub spindle (又兵衛)', '又兵衛') },
          { v: 'opposed', label: t('Second main spindle', '対向主軸') },
        ]}
        onChange={(spindle) => onChange({ ...config, right: { ...r, spindle, ...(spindle === 'none' ? { x3: undefined } : {}) } })}
      />
      <div className="ed-unit-grid">
        {r.spindle !== 'none' && (
          <Choice label={t('Right spindle moves in X (X3)', 'R側主軸のX移動（X3）')} value={r.x3 ?? 'no'} options={[{ v: 'no', label: t('No', 'なし') }, { v: 'std', label: t('Standard', '標準') }, { v: 'op', label: t('Option', 'オプション') }]} onChange={(v) => onChange({ ...config, right: { ...r, x3: v === 'no' ? undefined : v } })} />
        )}
        <Choice label={t('Tailstock', 'テールストック')} value={r.tailstock ?? 'no'} options={[{ v: 'no', label: t('No', 'なし') }, { v: 'std', label: t('Standard', '標準') }, { v: 'op', label: t('Option', 'オプション') }]} onChange={(v) => onChange({ ...config, right: { ...r, tailstock: v === 'no' ? undefined : v } })} />
      </div>

      <details className="ed-more">
        <summary>{t('More: own model name, note, axis names', '詳細：機種名・注記・軸名')}</summary>
        <label className="ed-input">
          <span>{t('Sold under its own name (optional, e.g. NT-Flex+)', '別の機種名で販売（任意、例：NT-Flex+）')}</span>
          <input value={config.alias ?? ''} onChange={(e) => onChange({ ...config, alias: e.target.value })} />
        </label>
        <TextPair label={t('Note under the drawing (optional)', '図の下の注記（任意）')} value={config.note} onChange={(note) => onChange({ ...config, note })} multiline />
        <div className="ed-row2">
          <label className="ed-input">
            <span>{t('Name of the right spindle’s Z axis (default B2)', 'R側主軸のZ軸名（初期値B2）')}</span>
            <input value={r.zLabel ?? ''} placeholder={r.spindle === 'sub' ? 'B' : 'B2'} onChange={(e) => onChange({ ...config, right: { ...r, zLabel: e.target.value.toUpperCase().trim() || undefined } })} />
          </label>
          <label className="ed-input">
            <span>{t('Name of its X axis (default X3)', 'X軸名（初期値X3）')}</span>
            <input value={r.xLabel ?? ''} placeholder="X3" onChange={(e) => onChange({ ...config, right: { ...r, xLabel: e.target.value.toUpperCase().trim() || undefined } })} />
          </label>
        </div>
      </details>
    </div>
  );
}

// ---------------------------------------------------------------------------
// The form


export default function MachineForm({ mode, initial, doc, existingIds, busy, serverProblems, copyOf, defaultBy, onPublish, onCancel }: Props) {
  const key = `${mode}:${initial.id}`;
  const fromCache = readDraft(key);
  const [draft, setDraft] = useState<MachineRecord>(fromCache?.draft ?? clone(initial));
  const [series, setSeries] = useState<NewSeries | null>(fromCache?.series ?? null);
  const [started, setStarted] = useState(fromCache?.started ?? mode === 'edit');
  const [tab, setTab] = useState(0);
  const [by, setBy] = useState(defaultBy);
  const [note, setNote] = useState('');
  const [pasted, setPasted] = useState('');
  const [importMsg, setImportMsg] = useState<string | null>(null);
  const [copyId, setCopyId] = useState(MODELS[0]?.id ?? '');
  const [copied, setCopied] = useState<'en' | 'ja' | null>(null);

  useEffect(() => {
    keepDraft({ key, draft, series, started });
  }, [key, draft, series, started]);

  const set = (patch: Partial<MachineRecord>) => setDraft((d) => ({ ...d, ...patch }));
  const configs = draft.configs;
  const active = Math.min(tab, configs.length - 1);

  const machine = useMemo(() => tidy(draft, mode, mode === 'edit' ? initial : undefined), [draft, mode, initial]);
  const problems: Problem[] = useMemo(() => {
    const seriesIds = [...BUILTIN_SERIES_IDS, ...doc.series.map((s) => s.id), ...(series ? [series.id] : [])];
    const out = checkMachine(machine, seriesIds);
    if (mode === 'new' && machine.id && existingIds.includes(machine.id)) {
      out.unshift({ where: { en: 'Name', ja: '機種名' }, what: { en: `${machine.name} is already on the site. Edit it from the list instead, or use another name.`, ja: `${machine.name}はすでにサイトにあります。一覧から編集するか、別の名前にしてください。` } });
    }
    if (series) {
      const w = { en: 'New series', ja: '新しいシリーズ' };
      if (!/^[A-Z0-9]{1,10}$/.test(series.id)) out.push({ where: w, what: { en: 'Give the series a short code in capital letters (e.g. ZX).', ja: 'シリーズに大文字の短いコードを付けてください（例：ZX）。' } });
      else if ([...BUILTIN_SERIES_IDS, ...doc.series.map((s) => s.id)].includes(series.id)) out.push({ where: w, what: { en: `Series ${series.id} already exists. Pick it from the list.`, ja: `シリーズ${series.id}はすでにあります。一覧から選んでください。` } });
      if (!series.name.trim()) out.push({ where: w, what: { en: 'Enter the series name.', ja: 'シリーズ名を入力してください。' } });
      if (!series.rule.en.trim() || !series.rule.ja.trim()) out.push({ where: w, what: { en: 'Describe how to recognize the series, in English and Japanese.', ja: 'シリーズの見分け方を英語と日本語で入力してください。' } });
    }
    return out;
  }, [machine, series, doc, existingIds, mode]);

  const setConfig = (i: number, c: Config) => set({ configs: configs.map((x, j) => (j === i ? c : x)) });
  const seriesValue = series ? '__new' : draft.series;
  const allSeries = [...SERIES.map((s) => ({ id: s.id as string, name: s.name })), ...doc.series.filter((s) => !SERIES.some((x) => x.id === s.id)).map((s) => ({ id: s.id, name: s.name }))];

  const startWith = (d: MachineRecord) => {
    setDraft(d);
    setTab(0);
    setStarted(true);
  };

  const copyPrompt = async (lang: 'en' | 'ja') => {
    try {
      await navigator.clipboard.writeText(importPrompt(lang));
      setCopied(lang);
    } catch {
      setCopied(null);
    }
  };

  const doImport = () => {
    const res = readImport(pasted);
    if ('error' in res) return setImportMsg(tr(res.error));
    setImportMsg(null);
    const known = [...BUILTIN_SERIES_IDS, ...doc.series.map((s) => s.id)];
    if (res.draft.series && !known.includes(res.draft.series)) {
      setSeries({ id: res.draft.series, name: res.draft.series, family: familyOf(res.draft.configs), rule: empty() });
    } else setSeries(null);
    startWith(res.draft);
  };

  // ---------- start panel (new machines only)
  if (!started) {
    return (
      <div className="ed-start">
        <section className="card ed-start-card">
          <h3>{t('Copy a similar machine', '似た機種をコピー')}</h3>
          <p className="ed-muted">{t('Most new models are close to an existing one. Copy it, then change what differs.', '新機種の多くは既存機種に近い構成です。コピーしてから、違うところを変えてください。')}</p>
          <label className="ed-input">
            <span>{t('Machine to copy', 'コピーする機種')}</span>
            <select value={copyId} onChange={(e) => setCopyId(e.target.value)}>
              {MODELS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </label>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => startWith(copyOf(copyId))}>
            {t('Copy and start', 'コピーして始める')}
          </button>
        </section>
        <section className="card ed-start-card">
          <h3>{t('Import from Claude or Copilot', 'ClaudeまたはCopilotから取り込む')}</h3>
          <ol className="ed-steps">
            <li>{t('Copy the prompt.', 'プロンプトをコピーします。')}</li>
            <li>{t('In Claude or Copilot, attach the catalog pages for this machine, paste the prompt and send.', 'ClaudeまたはCopilotで、この機種のカタログのページを添付し、プロンプトを貼り付けて送信します。')}</li>
            <li>{t('Copy the whole answer and paste it below.', '回答全体をコピーして、下に貼り付けます。')}</li>
          </ol>
          <div className="ed-btns">
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => copyPrompt('ja')}>
              {copied === 'ja' ? t('Copied (Japanese)', 'コピーしました（日本語）') : t('Copy prompt (Japanese)', 'プロンプトをコピー（日本語）')}
            </button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => copyPrompt('en')}>
              {copied === 'en' ? t('Copied (English)', 'コピーしました（英語）') : t('Copy prompt (English)', 'プロンプトをコピー（英語）')}
            </button>
          </div>
          <details className="ed-more">
            <summary>{t('Show the prompt', 'プロンプトを表示')}</summary>
            <textarea className="ed-prompt" readOnly rows={10} value={importPrompt(t('en', 'ja') as 'en' | 'ja')} />
          </details>
          <label className="ed-input">
            <span>{t('Paste the answer here', 'ここに回答を貼り付け')}</span>
            <textarea rows={5} value={pasted} onChange={(e) => setPasted(e.target.value)} />
          </label>
          {importMsg && <p className="ed-error">{importMsg}</p>}
          <button type="button" className="btn btn-primary btn-sm" disabled={!pasted.trim()} onClick={doImport}>
            {t('Fill in the form', 'フォームに入力する')}
          </button>
        </section>
        <section className="card ed-start-card">
          <h3>{t('Start blank', '白紙から始める')}</h3>
          <p className="ed-muted">{t('For a machine unlike any on the site.', 'サイトにない構成の機種向け。')}</p>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => startWith(blankMachine())}>
            {t('Start blank', '白紙から始める')}
          </button>
        </section>
      </div>
    );
  }

  const config = configs[active];
  const drawSpec = (() => {
    try {
      return config ? specFromConfig(machine.configs[active] ?? config) : null;
    } catch {
      return null;
    }
  })();

  return (
    <div className="ed-grid">
      <div className="ed-form">
        {mode === 'new' && (
          <p className="ed-muted ed-restart">
            {t('Filled in from a copy or an import? Check every section against the catalog.', 'コピーや取り込みで入力した場合も、すべての項目をカタログと照らし合わせてください。')}{' '}
            <button type="button" className="ed-link" onClick={() => setStarted(false)}>
              {t('Start over', '最初からやり直す')}
            </button>
          </p>
        )}

        <section className="card ed-sec">
          <h3>
            <span className="ed-num-badge">1</span>
            {t('Name and series', '機種名とシリーズ')}
          </h3>
          <div className="ed-row2">
            <label className="ed-input">
              <span>{t('Machine name', '機種名')}</span>
              <input value={draft.name} onChange={(e) => set({ name: e.target.value })} placeholder="WY-200V" disabled={mode === 'edit'} />
              {mode === 'edit' && <small className="ed-hint">{t('A machine keeps its name. To rename, add it as a new machine and delete this one.', '機種名は変更できません。変更する場合は新しい機種として追加し、この機種を削除してください。')}</small>}
            </label>
            <label className="ed-input">
              <span>{t('Series', 'シリーズ')}</span>
              <select
                value={seriesValue}
                onChange={(e) => {
                  if (e.target.value === '__new') {
                    setSeries({ id: '', name: '', family: familyOf(configs), rule: empty() });
                    set({ series: '' });
                  } else {
                    setSeries(null);
                    set({ series: e.target.value });
                  }
                }}
              >
                <option value="">{t('Choose…', '選択…')}</option>
                {allSeries.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
                {mode === 'new' && <option value="__new">{t('New series…', '新しいシリーズ…')}</option>}
              </select>
            </label>
          </div>
          {series && (
            <div className="ed-newseries">
              <div className="ed-row2">
                <label className="ed-input">
                  <span>{t('Series code (capital letters, e.g. ZX)', 'シリーズコード（大文字、例：ZX）')}</span>
                  <input
                    value={series.id}
                    onChange={(e) => {
                      const id = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);
                      setSeries({ ...series, id, name: series.name || id });
                      set({ series: id });
                    }}
                  />
                </label>
                <label className="ed-input">
                  <span>{t('Series name as written (e.g. NT-Flex)', '表記どおりのシリーズ名（例：NT-Flex）')}</span>
                  <input value={series.name} onChange={(e) => setSeries({ ...series, name: e.target.value })} />
                </label>
              </div>
              <TextPair label={t('How to recognize this series', 'このシリーズの見分け方')} value={series.rule} onChange={(rule) => setSeries({ ...series, rule })} multiline />
            </div>
          )}
          <p className="ed-muted">
            {t('Family (from the layout): ', '機種群（構成から判定）：')}
            <strong>{{ one: t('One turret', '1タレット機'), two: t('Two turrets', '2タレット機'), three: t('Three turrets', '3タレット機'), atc: t('Tool spindle (ATC)', 'ATC型複合加工機') }[machine.family]}</strong>
          </p>
        </section>

        <section className="card ed-sec">
          <h3>
            <span className="ed-num-badge">2</span>
            {t('Layout', '構成')}
          </h3>
          <p className="ed-muted">{t('One layout for the standard machine, and one more for each version the catalog shows (sub spindle, tailstock…). The drawing updates as you go.', '標準機の構成を1つ。カタログにほかの仕様（又兵衛付き、テールストック仕様など）があれば、仕様ごとに1つずつ追加します。図は入力に合わせて変わります。')}</p>
          <div className="ed-tabs" role="tablist">
            {configs.map((c, i) => (
              <button key={i} type="button" role="tab" aria-selected={i === active} onClick={() => setTab(i)}>
                {tr(c.label) || t(`Layout ${i + 1}`, `構成${i + 1}`)}
              </button>
            ))}
            {configs.length < 6 && (
              <button
                type="button"
                className="ed-tab-add"
                onClick={() => {
                  const base = clone(configs[active]);
                  const keys = new Set(configs.map((c) => c.key));
                  let n = configs.length + 1;
                  while (keys.has(`layout-${n}`)) n++;
                  set({ configs: [...configs, { ...base, key: `layout-${n}`, label: { en: '', ja: '' }, optional: true }] });
                  setTab(configs.length);
                }}
              >
                {t('+ Add a version', '＋ 仕様を追加')}
              </button>
            )}
          </div>
          {config && <LayoutEditor key={active} config={config} onChange={(c) => setConfig(active, c)} />}
          {configs.length > 1 && (
            <button
              type="button"
              className="ed-link ed-danger"
              onClick={() => {
                set({ configs: configs.filter((_, j) => j !== active) });
                setTab(Math.max(0, active - 1));
              }}
            >
              {t('Remove this layout', 'この構成を削除')}
            </button>
          )}
        </section>

        <section className="card ed-sec">
          <h3>
            <span className="ed-num-badge">3</span>
            {t('Sizes', 'サイズ')}
          </h3>
          <p className="ed-muted">{t('Used by Find a machine and Compare. Leave a box empty if the catalog does not give it.', '「機種を探す」と「比較」で使います。カタログにない値は空欄のままにしてください。')}</p>
          <div className="ed-sizes">
            <NumberInput label={t('Max turning diameter', '最大加工径')} value={draft.spec?.maxDia} onChange={(v) => set({ spec: { ...(draft.spec ?? { maxDia: null, maxLen: null, bar: null, src: 'cat' }), maxDia: v } })} />
            <NumberInput label={t('Max turning length', '最大加工長')} value={draft.spec?.maxLen} onChange={(v) => set({ spec: { ...(draft.spec ?? { maxDia: null, maxLen: null, bar: null, src: 'cat' }), maxLen: v } })} />
            <NumberInput label={t('Bar capacity', '棒材径')} value={draft.spec?.bar} onChange={(v) => set({ spec: { ...(draft.spec ?? { maxDia: null, maxLen: null, bar: null, src: 'cat' }), bar: v } })} />
            <NumberInput label={t('Largest optional bar', 'オプションの最大棒材径')} value={draft.spec?.barOp} onChange={(v) => set({ spec: { ...(draft.spec ?? { maxDia: null, maxLen: null, bar: null, src: 'cat' }), barOp: v ?? undefined } })} />
            <label className="ed-input ed-num">
              <span>{t('Chuck', 'チャック')}</span>
              <input value={draft.spec?.chuck ?? ''} placeholder={'8"'} onChange={(e) => set({ spec: { ...(draft.spec ?? { maxDia: null, maxLen: null, bar: null, src: 'cat' }), chuck: e.target.value } })} />
            </label>
          </div>
          <Choice label={t('Sizes come from', 'サイズの出典')} value={draft.spec?.src ?? 'cat'} options={[{ v: 'cat', label: t('Catalog', 'カタログ') }, { v: 'web', label: t('Web page', 'Webページ') }]} onChange={(src) => set({ spec: { ...(draft.spec ?? { maxDia: null, maxLen: null, bar: null, src: 'cat' }), src } })} />
        </section>

        <section className="card ed-sec">
          <h3>
            <span className="ed-num-badge">4</span>
            {t('Description', '説明')}
          </h3>
          <TextPair label={t('Short description', '短い説明')} hint={t('One sentence on the layout, as on the machine page.', '機種ページに表示する、構成を説明する1文。')} value={draft.summary} onChange={(summary) => set({ summary })} multiline />
          <TextPair label={t('Memory hook', '覚え方')} hint={t('A short way to remember the layout.', '構成を覚えるための短い一言。')} value={draft.remember} onChange={(remember) => set({ remember })} multiline />
          <TextPair label={t('New model note (optional)', '新機種の注記（任意）')} hint={t('e.g. "Announced Mar 2027". Shows a NEW badge.', '例：「2027年3月発表」。NEWマークが付きます。')} value={draft.isNew} onChange={(isNew) => set({ isNew })} />
          <details className="ed-more">
            <summary>{t('Official tagline (optional)', '公式キャッチコピー（任意）')}</summary>
            <TextPair label={t('Tagline, as published', '公式サイトの表記どおり')} value={{ en: draft.tagline ?? '', ja: draft.taglineJa ?? '' }} onChange={(v) => set({ tagline: v.en, taglineJa: v.ja })} />
          </details>
        </section>

        <section className="card ed-sec">
          <h3>
            <span className="ed-num-badge">5</span>
            {t('Options and sources', 'オプションと出典')}
          </h3>
          <h4 className="ed-sub">{t('Options that change the layout (optional)', '構成に関わるオプション（任意）')}</h4>
          {(draft.options ?? []).map((o, i) => (
            <div key={i} className="ed-option">
              <TextPair label={t(`Option ${i + 1}`, `オプション${i + 1}`)} value={o.name} onChange={(name) => set({ options: (draft.options ?? []).map((x, j) => (j === i ? { ...x, name } : x)) })} />
              <div className="ed-option-foot">
                <Choice label={t('Level', '区分')} value={o.level} options={[{ v: 'std', label: t('Standard', '標準') }, { v: 'op', label: t('Option', 'オプション') }]} onChange={(level) => set({ options: (draft.options ?? []).map((x, j) => (j === i ? { ...x, level } : x)) })} />
                <button type="button" className="ed-link" onClick={() => set({ options: (draft.options ?? []).filter((_, j) => j !== i) })}>
                  {t('Remove', '削除')}
                </button>
              </div>
            </div>
          ))}
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => set({ options: [...(draft.options ?? []), { name: empty(), level: 'op' }] })}>
            {t('+ Add an option', '＋ オプションを追加')}
          </button>

          <h4 className="ed-sub">{t('Sources', '出典')}</h4>
          {draft.sources.map((s, i) => (
            <div key={i} className="ed-option">
              <TextPair label={t(`Source ${i + 1}`, `出典${i + 1}`)} hint={i === 0 ? t('e.g. General Catalog E0701 p.12', '例：総合カタログ E0701 p.12') : undefined} value={s.label} onChange={(label) => set({ sources: draft.sources.map((x, j) => (j === i ? { ...x, label } : x)) })} />
              <div className="ed-option-foot">
                <label className="ed-input ed-grow">
                  <span>{t('Link (optional)', 'リンク（任意）')}</span>
                  <input value={s.url ?? ''} placeholder="https://www.nakamura-tome.com/…" onChange={(e) => set({ sources: draft.sources.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)) })} />
                </label>
                {draft.sources.length > 1 && (
                  <button type="button" className="ed-link" onClick={() => set({ sources: draft.sources.filter((_, j) => j !== i) })}>
                    {t('Remove', '削除')}
                  </button>
                )}
              </div>
            </div>
          ))}
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => set({ sources: [...draft.sources, { label: empty() }] })}>
            {t('+ Add a source', '＋ 出典を追加')}
          </button>
        </section>

        <section className="card ed-sec ed-publish">
          <h3>
            <span className="ed-num-badge">6</span>
            {t('Publish', '公開')}
          </h3>
          {problems.length > 0 ? (
            <div className="ed-problems" role="status">
              <strong>{t(`${problems.length} thing${problems.length === 1 ? '' : 's'} to fix before publishing:`, `公開する前に直す項目が${problems.length}件あります：`)}</strong>
              <ul>
                {problems.slice(0, 12).map((p, i) => (
                  <li key={i}>
                    <b>{tr(p.where)}</b> — {tr(p.what)}
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="ed-ok">{t('Ready to publish. Check the drawing against the catalog one last time.', '公開できます。最後にもう一度、図とカタログを見比べてください。')}</p>
          )}
          {serverProblems && serverProblems.length > 0 && (
            <div className="ed-problems">
              <strong>{t('The server found:', 'サーバーで見つかった問題：')}</strong>
              <ul>
                {serverProblems.slice(0, 12).map((p, i) => (
                  <li key={i}>
                    <b>{tr(p.where)}</b> — {tr(p.what)}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="ed-row2">
            <label className="ed-input">
              <span>{t('Your name', 'あなたの名前')}</span>
              <input value={by} onChange={(e) => setBy(e.target.value)} />
            </label>
            <label className="ed-input">
              <span>{t('What changed (optional)', '変更内容（任意）')}</span>
              <input value={note} onChange={(e) => setNote(e.target.value)} placeholder={mode === 'new' ? t(`Added ${machine.name || 'a machine'}`, `${machine.name || '機種'}を追加`) : t(`Edited ${machine.name}`, `${machine.name}を編集`)} />
            </label>
          </div>
          <div className="ed-btns">
            <button
              type="button"
              className="btn btn-primary"
              disabled={busy || problems.length > 0 || !by.trim()}
              onClick={() => onPublish({ machine, series: series ? { ...series, name: series.name.trim(), family: machine.family } : null }, by.trim(), note.trim() || (mode === 'new' ? `Added ${machine.name}` : `Edited ${machine.name}`))}
            >
              {busy ? t('Publishing…', '公開中…') : t('Publish to the site', 'サイトに公開')}
            </button>
            <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={busy}>
              {t('Cancel', 'キャンセル')}
            </button>
          </div>
          <p className="ed-muted">{t('It goes live for everyone within about a minute. You can undo it from History.', '1分ほどで全員のサイトに反映されます。「履歴」から元に戻せます。')}</p>
        </section>
      </div>

      <aside className="ed-preview">
        <div className="card ed-preview-card">
          <p className="ed-preview-title">{t('Drawing', '図')}</p>
          {configs.length > 1 && (
            <div className="ed-tabs ed-tabs-sm">
              {configs.map((c, i) => (
                <button key={i} type="button" aria-selected={i === active} onClick={() => setTab(i)}>
                  {tr(c.label) || t(`Layout ${i + 1}`, `構成${i + 1}`)}
                </button>
              ))}
            </div>
          )}
          <DrawingGuard key={JSON.stringify(machine.configs[active] ?? null)}>
            {drawSpec ? (
              <MachineDiagram spec={drawSpec} title={{ name: machine.name || t('New machine', '新しい機種'), sub: tr(machine.configs[active]?.label ?? { en: '', ja: '' }) }} label={machine.name} />
            ) : (
              <p className="ed-muted">{t('Add a turret to see the drawing.', 'タレットを追加すると図が表示されます。')}</p>
            )}
          </DrawingGuard>
          <p className="ed-preview-sum">{tr(machine.summary) || <span className="ed-muted">{t('The short description shows here.', 'ここに短い説明が表示されます。')}</span>}</p>
          <p className="ed-muted ed-preview-tip">{t('Compare with the catalog picture: sides are as seen from the front, left is the L-spindle side.', 'カタログの図と見比べてください。左右は正面から見た向きで、左がL側主軸側です。')}</p>
        </div>
      </aside>
    </div>
  );
}
