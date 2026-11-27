import { Link } from 'react-router-dom';
import CatcherMap, { CatcherKey } from '../components/CatcherMap';
import { MODELS } from '../data/models';
import { CATCHERS, CATCHER_INFO, INCOMPATIBLE, TAILSTOCK_TYPES, type CatcherKind } from '../data/options';
import { FAMILIES } from '../data/series';

const KINDS = Object.keys(CATCHER_INFO) as CatcherKind[];

export default function Options() {
  const withCatchers = MODELS.filter((m) => CATCHERS[m.id]);
  const without = MODELS.filter((m) => !CATCHERS[m.id]);

  return (
    <div className="wrap" style={{ paddingBottom: 72 }}>
      <div className="page-head">
        <h1>Options that change the layout</h1>
        <p className="lead">
          Parts catchers and tailstocks, from the Options Guide Ver.4.0 (Feb 2024). The small drawings use the catalog pictograms:
          blue spindles, grey turrets, and a tag where each catcher sits.
        </p>
      </div>

      <section>
        <div className="section-head">
          <h2>Parts catchers</h2>
          <p>Six ways to get a finished part out of the machine. Which ones fit depends on where the turrets are.</p>
        </div>
        <div className="kinds">
          <dl className="kind-list">
            {KINDS.map((k) => (
              <div key={k} className="kind-row">
                <dt>
                  <CatcherKey kind={k} />
                  {CATCHER_INFO[k].name}
                </dt>
                <dd>{CATCHER_INFO[k].what}</dd>
              </div>
            ))}
          </dl>
          <div className="aside-note">
            <h4>Can't be fitted together</h4>
            <ul>
              {INCOMPATIBLE.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </div>
        </div>

        {FAMILIES.map((f) => {
          const ms = withCatchers.filter((m) => m.family === f.id);
          if (!ms.length) return null;
          return (
            <div key={f.id} className="catcher-group">
              <h3>{f.name}</h3>
              <div className="catcher-grid">
                {ms.map((m) => {
                  const set = CATCHERS[m.id];
                  return (
                    <Link key={m.id} to={`/model/${m.id}`} className="catcher-fig">
                      <CatcherMap config={m.configs[0]} items={set.items} label={`${m.name} parts catchers`} />
                      <div className="catcher-fig-name">
                        <strong>{m.name}</strong>
                        {set.predecessor && <span className="muted small">from {set.guideName}</span>}
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        })}
        <p className="muted small" style={{ marginTop: 20 }}>
          Not in the Options Guide: {without.map((m) => m.name).join(', ')}. Machines marked “from …” show the options of the
          machine they replace.
        </p>
      </section>

      <section className="section" style={{ paddingBottom: 0 }}>
        <div className="section-head">
          <h2>Tailstocks</h2>
          <p>A tailstock supports long parts with a center. How it moves is what differs.</p>
        </div>
        <dl className="kind-list">
          {TAILSTOCK_TYPES.map((t) => (
            <div key={t.name} className="kind-row">
              <dt>{t.name}</dt>
              <dd>
                {t.what}
                <div className="muted small" style={{ marginTop: 4 }}>
                  {t.models}
                </div>
              </dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
