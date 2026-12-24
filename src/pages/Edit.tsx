// Edit machines: add a new machine or change one, behind the editor password.
// Saved on the server (see worker/index.ts); every visitor gets the change on their next visit.
import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { MODELS } from '../data/models';
import { t } from '../i18n';
import { applyLive, builtinModels, builtinSpec, isBuiltin, liveDoc } from '../lib/live';
import { recordOf, type LiveDoc, type MachineRecord, type Problem } from '../lib/machineCheck';
import { getSession, getVersions, login, logout, publish, rememberBy, rollback, savedBy, type Session, type VersionInfo } from './edit/api';
import { blankMachine, clearDraft } from './edit/draft';
import MachineForm, { type FormResult } from './edit/MachineForm';
import '../styles/edit.css';

type Status = 'original' | 'edited' | 'added' | 'hidden';

interface Pending {
  kind: 'delete' | 'restore' | 'hide' | 'show' | 'rollback';
  id?: string;
  name: string;
  v?: number;
}

const fmtTime = (iso: string) => {
  try {
    return new Date(iso).toLocaleString(t('en-GB', 'ja-JP'), { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  } catch {
    return iso;
  }
};

function HowTo() {
  return (
    <details className="card ed-howto">
      <summary>{t('How this works', '使い方')}</summary>
      <ol className="ed-steps">
        <li>{t('Click "Add a machine". Copy a similar machine, import from Claude or Copilot, or start blank.', '「機種を追加」をクリック。似た機種をコピーするか、ClaudeまたはCopilotから取り込むか、白紙から始めます。')}</li>
        <li>
          {t(
            'To import: copy the prompt, then in Claude or Copilot attach the catalog pages for the machine, paste the prompt and send. Copy the whole answer back into the box.',
            '取り込む場合：プロンプトをコピーし、ClaudeまたはCopilotでその機種のカタログのページを添付して、プロンプトを貼り付けて送信します。回答全体をコピーして、入力欄に貼り付けます。',
          )}
        </li>
        <li>{t('Check the drawing against the catalog picture. Sides are as seen from the front: left is the L-spindle side. AI can get sides wrong.', '図をカタログの図と見比べます。左右は正面から見た向きで、左がL側主軸側です。AIは左右を間違えることがあります。')}</li>
        <li>{t('Fix anything listed under Publish, enter your name and click "Publish to the site". Everyone sees it within about a minute.', '「公開」に表示された項目を直し、名前を入力して「サイトに公開」をクリックします。1分ほどで全員に反映されます。')}</li>
        <li>{t('Made a mistake? Open History and roll back to the version before it.', '間違えた場合は、「履歴」を開いて、その前の版に戻します。')}</li>
        <li>{t('Offline copy (USB): "Download offline copy" gives one file that includes the machines added here.', 'オフライン版（USB用）：「オフライン版をダウンロード」で、ここで追加した機種を含む1つのファイルを取得できます。')}</li>
        <li>
          {t(
            'Changing the password: in GitHub, update the secret EDITOR_PASSWORD (Settings → Secrets and variables → Actions), then run the Deploy workflow (Actions → Deploy → Run workflow). Everyone is logged out.',
            'パスワードの変更：GitHubでシークレット EDITOR_PASSWORD を更新し（Settings → Secrets and variables → Actions）、Deployワークフローを実行します（Actions → Deploy → Run workflow）。全員がログアウトされます。',
          )}
        </li>
      </ol>
    </details>
  );
}

function Login({ onDone }: { onDone: () => void }) {
  const [pw, setPw] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="card ed-login"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        const r = await login(pw);
        setBusy(false);
        if (r === 'ok') onDone();
        else setMsg(r === 'wrong' ? t('That password is not right.', 'パスワードが違います。') : r === 'off' ? t('Editing is not switched on yet.', '編集機能はまだ有効になっていません。') : t('Could not reach the server. Try again.', 'サーバーに接続できませんでした。もう一度お試しください。'));
      }}
    >
      <h2>{t('Editor login', '編集者ログイン')}</h2>
      <p className="ed-muted">{t('Ask the person who manages the site for the editor password.', '編集用パスワードは、サイトの管理者に確認してください。')}</p>
      <label className="ed-input">
        <span>{t('Editor password', '編集用パスワード')}</span>
        <input type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} autoFocus />
      </label>
      {msg && <p className="ed-error">{msg}</p>}
      <button type="submit" className="btn btn-primary" disabled={busy || !pw}>
        {busy ? t('Checking…', '確認中…') : t('Log in', 'ログイン')}
      </button>
    </form>
  );
}

export default function Edit() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [session, setSession] = useState<Session | null>(null);
  const [doc, setDoc] = useState<LiveDoc>(liveDoc());
  const [versions, setVersions] = useState<VersionInfo[]>([]);
  const [loadError, setLoadError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useState<{ text: string; link?: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [serverProblems, setServerProblems] = useState<Problem[] | null>(null);
  const [pending, setPending] = useState<Pending | null>(null);
  const [by, setBy] = useState(savedBy());

  const refresh = async () => {
    const s = await getSession();
    setSession(s);
    if (s.state !== 'editor') return;
    const v = await getVersions();
    if (v === 'login') return setSession({ state: 'login' });
    if (v === 'error') return setLoadError(true);
    setLoadError(false);
    setVersions(v.versions);
    setDoc(v.current);
    applyLive(v.current);
  };

  useEffect(() => {
    void refresh();
  }, []);

  // routes: /edit, /edit/new, /edit/m/<id>
  const parts = pathname.replace(/^\/edit\/?/, '').split('/').filter(Boolean);
  const view: { kind: 'list' } | { kind: 'new' } | { kind: 'edit'; id: string } = parts[0] === 'new' ? { kind: 'new' } : parts[0] === 'm' && parts[1] ? { kind: 'edit', id: parts[1] } : { kind: 'list' };

  const rows = useMemo(() => {
    const out: { id: string; name: string; series: string; status: Status }[] = [];
    for (const m of builtinModels()) {
      const status: Status = doc.hidden.includes(m.id) ? 'hidden' : doc.machines[m.id] ? 'edited' : 'original';
      out.push({ id: m.id, name: doc.machines[m.id]?.name ?? m.name, series: m.series, status });
    }
    for (const r of Object.values(doc.machines)) if (!isBuiltin(r.id)) out.push({ id: r.id, name: r.name, series: r.series, status: 'added' });
    const order = new Map(MODELS.map((m, i) => [m.id, i]));
    return out.sort((a, b) => (order.get(a.id) ?? 999) - (order.get(b.id) ?? 999));
  }, [doc]);

  const existingIds = rows.map((r) => r.id);
  const recordFor = (id: string): MachineRecord | null => {
    if (doc.machines[id]) return JSON.parse(JSON.stringify(doc.machines[id])) as MachineRecord;
    const m = builtinModels().find((x) => x.id === id);
    return m ? recordOf(m, builtinSpec(id)) : null;
  };
  const copyOf = (id: string): MachineRecord => {
    const r = recordFor(id) ?? blankMachine();
    return { ...r, id: '', name: '', plainName: '', aliases: undefined, isNew: undefined, tagline: undefined, taglineJa: undefined, calls: undefined, sources: [{ label: { en: '', ja: '' } }] };
  };

  const save = async (next: LiveDoc, note: string, whoBy: string, after?: { text: string; link?: string }) => {
    setBusy(true);
    setError(null);
    setServerProblems(null);
    rememberBy(whoBy);
    setBy(whoBy);
    const res = await publish(versions[0]?.v ?? 0, next, whoBy, note);
    setBusy(false);
    if (res.ok) {
      setDoc(res.doc);
      applyLive(res.doc);
      setVersions((v) => [res.version, ...v].slice(0, 30));
      clearDraft();
      setPending(null);
      setFlash(after ?? { text: t('Published.', '公開しました。') });
      navigate('/edit');
      window.scrollTo({ top: 0 });
      return true;
    }
    if (res.reason === 'invalid') setServerProblems(res.problems);
    else if (res.reason === 'stale') setError(t('Someone else published a change a moment ago. Your draft is kept: reload the page, then publish again.', '少し前にほかの人が変更を公開しました。下書きは残っています。ページを再読み込みしてから、もう一度公開してください。'));
    else if (res.reason === 'login') setSession({ state: 'login' });
    else setError(t('Could not reach the server. Your draft is kept; try again.', 'サーバーに接続できませんでした。下書きは残っています。もう一度お試しください。'));
    return false;
  };

  const onPublish = async (r: FormResult, whoBy: string, note: string) => {
    const m = r.machine;
    const next: LiveDoc = { ...doc, machines: { ...doc.machines, [m.id]: m }, series: r.series ? [...doc.series, r.series] : doc.series };
    await save(next, note, whoBy, { text: t(`${m.name} is published.`, `${m.name}を公開しました。`), link: `/model/${m.id}` });
  };

  const confirmPending = async () => {
    if (!pending || !by.trim()) return;
    const who = by.trim();
    if (pending.kind === 'rollback') {
      setBusy(true);
      const note = pending.v ? t(`Rolled back to version ${pending.v}`, `第${pending.v}版に戻しました`) : t('Back to the built-in lineup', '初期データに戻しました');
      const res = await rollback(pending.v ?? 0, who, note);
      setBusy(false);
      rememberBy(who);
      if (res.ok) {
        setDoc(res.doc);
        applyLive(res.doc);
        setVersions((v) => [res.version, ...v].slice(0, 30));
        setPending(null);
        setFlash({ text: pending.v ? t(`Rolled back to version ${pending.v}.`, `第${pending.v}版に戻しました。`) : t('Back to the built-in lineup.', '初期データの機種一覧に戻しました。') });
      } else if (res.reason === 'login') setSession({ state: 'login' });
      else setError(t('Could not roll back. Try again.', '元に戻せませんでした。もう一度お試しください。'));
      return;
    }
    const id = pending.id!;
    const machines = { ...doc.machines };
    let hidden = [...doc.hidden];
    let text = '';
    if (pending.kind === 'delete' || pending.kind === 'restore') {
      delete machines[id];
      text = pending.kind === 'delete' ? t(`${pending.name} is deleted.`, `${pending.name}を削除しました。`) : t(`${pending.name} is back to the original.`, `${pending.name}を初期データに戻しました。`);
    } else if (pending.kind === 'hide') {
      hidden = [...hidden, id];
      text = t(`${pending.name} is hidden.`, `${pending.name}を非表示にしました。`);
    } else {
      hidden = hidden.filter((h) => h !== id);
      text = t(`${pending.name} is back on the site.`, `${pending.name}をサイトに戻しました。`);
    }
    const series = doc.series.filter((s) => Object.values(machines).some((m) => m.series === s.id));
    const note = { delete: `Deleted ${pending.name}`, restore: `Restored ${pending.name}`, hide: `Hid ${pending.name}`, show: `Showed ${pending.name}` }[pending.kind];
    await save({ ...doc, machines, hidden, series }, note, who, { text });
  };

  // ---------- not logged in / not available
  if (!session) return <div className="wrap ed-page"><p className="ed-muted">{t('Loading…', '読み込み中…')}</p></div>;

  const head = (
    <div className="page-head ed-head">
      <div>
        <h1>{t('Edit machines', '機種の編集')}</h1>
        <p className="lead">{t('Add a new machine or fix one. The drawing, lineup, Find a machine, Compare and the practice questions all update from it.', '新しい機種を追加したり、既存の機種を直したりできます。図・機種一覧・機種を探す・比較・練習問題に反映されます。')}</p>
      </div>
      {session.state === 'editor' && (
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={async () => {
            await logout();
            setSession({ state: 'login' });
          }}
        >
          {t('Log out', 'ログアウト')}
        </button>
      )}
    </div>
  );

  if (session.state === 'unavailable')
    return (
      <div className="wrap ed-page">
        {head}
        <div className="card ed-note">{t('Editing works on the live site only (not in the offline copy or a local preview).', '編集はオンラインのサイトでのみ使えます（オフライン版やローカルのプレビューでは使えません）。')}</div>
      </div>
    );
  if (session.state === 'off')
    return (
      <div className="wrap ed-page">
        {head}
        <div className="card ed-note">
          <strong>{t('Editing is not switched on yet.', '編集機能はまだ有効になっていません。')}</strong>
          <p>{t('In GitHub, add the secret EDITOR_PASSWORD (Settings → Secrets and variables → Actions), then run the Deploy workflow (Actions → Deploy → Run workflow).', 'GitHubでシークレット EDITOR_PASSWORD を追加し（Settings → Secrets and variables → Actions）、Deployワークフローを実行してください（Actions → Deploy → Run workflow）。')}</p>
        </div>
      </div>
    );
  if (session.state === 'login')
    return (
      <div className="wrap ed-page">
        {head}
        <Login onDone={() => void refresh()} />
      </div>
    );

  // ---------- form
  if (view.kind !== 'list') {
    const initial = view.kind === 'new' ? blankMachine() : recordFor(view.id);
    if (!initial)
      return (
        <div className="wrap ed-page">
          {head}
          <p>{t('That machine is not on the site.', 'その機種はサイトにありません。')}</p>
          <Link to="/edit">{t('← All machines', '← 機種一覧')}</Link>
        </div>
      );
    return (
      <div className="wrap ed-page">
        <Link to="/edit" className="ed-back" onClick={() => clearDraft()}>
          {t('← All machines', '← 機種一覧')}
        </Link>
        <h1 className="ed-title">{view.kind === 'new' ? t('Add a machine', '機種を追加') : t(`Edit ${initial.name}`, `${initial.name}を編集`)}</h1>
        {error && <p className="ed-error ed-banner">{error}</p>}
        <MachineForm
          key={view.kind === 'new' ? 'new' : view.id}
          mode={view.kind === 'new' ? 'new' : 'edit'}
          initial={initial}
          doc={doc}
          existingIds={existingIds}
          busy={busy}
          serverProblems={serverProblems}
          copyOf={copyOf}
          defaultBy={by}
          onPublish={onPublish}
          onCancel={() => {
            clearDraft();
            navigate('/edit');
          }}
        />
      </div>
    );
  }

  // ---------- list
  const STATUS: Record<Status, string> = {
    original: t('Original', '初期データ'),
    edited: t('Edited', '編集済み'),
    added: t('Added', '追加'),
    hidden: t('Hidden', '非表示'),
  };
  return (
    <div className="wrap ed-page">
      {head}
      {flash && (
        <p className="ed-flash" role="status">
          {flash.text}{' '}
          {flash.link && <Link to={flash.link}>{t('Open its page', '機種ページを開く')}</Link>}{' '}
          {t('Other people see it within about a minute.', 'ほかの人には1分ほどで反映されます。')}
        </p>
      )}
      {error && <p className="ed-error ed-banner">{error}</p>}
      {loadError && <p className="ed-error ed-banner">{t('Could not load the saved machines. Reload the page.', '保存された機種を読み込めませんでした。ページを再読み込みしてください。')}</p>}

      {pending && (
        <div className="card ed-confirm" role="dialog" aria-label={t('Confirm', '確認')}>
          <p>
            <strong>
              {pending.kind === 'delete' && t(`Delete ${pending.name}?`, `${pending.name}を削除しますか？`)}
              {pending.kind === 'restore' && t(`Undo all edits to ${pending.name}?`, `${pending.name}の編集をすべて取り消しますか？`)}
              {pending.kind === 'hide' && t(`Hide ${pending.name} from the site?`, `${pending.name}をサイトで非表示にしますか？`)}
              {pending.kind === 'show' && t(`Put ${pending.name} back on the site?`, `${pending.name}をサイトに戻しますか？`)}
              {pending.kind === 'rollback' && (pending.v ? t(`Roll back to version ${pending.v}?`, `第${pending.v}版に戻しますか？`) : t('Go back to the built-in lineup? Every machine added or edited here is taken off.', '初期データの機種一覧に戻しますか？ここで追加・編集した機種はすべて外れます。'))}
            </strong>{' '}
            {t('You can undo this from History.', 'これは「履歴」から元に戻せます。')}
          </p>
          <div className="ed-row2">
            <label className="ed-input">
              <span>{t('Your name', 'あなたの名前')}</span>
              <input value={by} onChange={(e) => setBy(e.target.value)} />
            </label>
          </div>
          <div className="ed-btns">
            <button type="button" className="btn btn-primary btn-sm" disabled={busy || !by.trim()} onClick={() => void confirmPending()}>
              {busy ? t('Saving…', '保存中…') : t('Yes, do it', '実行する')}
            </button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setPending(null)} disabled={busy}>
              {t('Cancel', 'キャンセル')}
            </button>
          </div>
        </div>
      )}

      <div className="ed-list-head">
        <Link to="/edit/new" className="btn btn-primary" onClick={() => clearDraft()}>
          {t('+ Add a machine', '＋ 機種を追加')}
        </Link>
        <a href="/download/offline" className="btn btn-secondary btn-sm">
          {t('Download offline copy', 'オフライン版をダウンロード')}
        </a>
      </div>

      <HowTo />

      <table className="ed-table">
        <thead>
          <tr>
            <th>{t('Machine', '機種')}</th>
            <th>{t('Series', 'シリーズ')}</th>
            <th>{t('Status', '状態')}</th>
            <th aria-label={t('Actions', '操作')} />
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className={r.status === 'hidden' ? 'is-hidden' : undefined}>
              <td>{r.status === 'hidden' ? r.name : <Link to={`/model/${r.id}`}>{r.name}</Link>}</td>
              <td>{r.series}</td>
              <td>
                <span className={`ed-status ed-status-${r.status}`}>{STATUS[r.status]}</span>
              </td>
              <td>
                <div className="ed-actions">
                  {r.status !== 'hidden' && (
                    <Link to={`/edit/m/${r.id}`} onClick={() => clearDraft()}>
                      {t('Edit', '編集')}
                    </Link>
                  )}
                  {r.status === 'added' && (
                    <button type="button" className="ed-link ed-danger" onClick={() => setPending({ kind: 'delete', id: r.id, name: r.name })}>
                      {t('Delete', '削除')}
                    </button>
                  )}
                  {r.status === 'edited' && (
                    <button type="button" className="ed-link" onClick={() => setPending({ kind: 'restore', id: r.id, name: r.name })}>
                      {t('Undo edits', '編集を取り消す')}
                    </button>
                  )}
                  {(r.status === 'original' || r.status === 'edited') && (
                    <button type="button" className="ed-link" onClick={() => setPending({ kind: 'hide', id: r.id, name: r.name })}>
                      {t('Hide', '非表示')}
                    </button>
                  )}
                  {r.status === 'hidden' && (
                    <button type="button" className="ed-link" onClick={() => setPending({ kind: 'show', id: r.id, name: r.name })}>
                      {t('Show again', '再表示')}
                    </button>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <section className="ed-history">
        <h2>{t('History', '履歴')}</h2>
        {versions.length === 0 ? (
          <p className="ed-muted">{t('Nothing published yet. The site shows the built-in lineup.', 'まだ何も公開されていません。サイトには初期データの機種一覧が表示されています。')}</p>
        ) : (
          <ol className="ed-versions">
            {versions.map((v, i) => (
              <li key={v.v}>
                <span className="ed-v">{t(`Version ${v.v}`, `第${v.v}版`)}</span>
                <span>{fmtTime(v.at)}</span>
                <span>{v.by}</span>
                <span className="ed-v-note">{v.note}</span>
                {i === 0 ? (
                  <em className="ed-muted">{t('On the site now', '現在の版')}</em>
                ) : (
                  <button type="button" className="ed-link" onClick={() => setPending({ kind: 'rollback', v: v.v, name: '' })}>
                    {t('Roll back to this', 'この版に戻す')}
                  </button>
                )}
              </li>
            ))}
            <li className="ed-builtin">
              <span className="ed-v">{t('Built-in', '初期データ')}</span>
              <span className="ed-v-note">{t('The lineup as built into the site, with nothing added here.', 'サイトに組み込まれた機種一覧（ここでの追加なし）。')}</span>
              <button type="button" className="ed-link" onClick={() => setPending({ kind: 'rollback', v: 0, name: '' })}>
                {t('Go back to this', 'これに戻す')}
              </button>
            </li>
          </ol>
        )}
        <p className="ed-muted">{t(`Last published: ${doc.updated ? `${fmtTime(doc.updated)} by ${doc.by}` : 'never'}`, `最終公開：${doc.updated ? `${fmtTime(doc.updated)}（${doc.by}）` : 'なし'}`)}</p>
      </section>
    </div>
  );
}
