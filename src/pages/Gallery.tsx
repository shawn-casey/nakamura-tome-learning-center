import MachineDiagram, { specFromConfig } from '../components/MachineDiagram';
import { MODELS } from '../data/models';
import { FAMILY_BY_ID } from '../data/series';
import { tr } from '../i18n';

/** Every layout in every spec, for checking the drawings. Not linked in the nav. */
export default function Gallery() {
  return (
    <div className="wrap section">
      <h1>Diagram gallery</h1>
      <p className="lead" style={{ marginTop: 12 }}>
        Every configuration of every machine, drawn by the same engine.
      </p>
      <div className="model-grid" style={{ marginTop: 32, gridTemplateColumns: 'repeat(auto-fill, minmax(min(380px, 100%), 1fr))' }}>
        {MODELS.flatMap((m) =>
          m.configs.map((c) => (
            <figure key={m.id + c.key} className="card" style={{ margin: 0, padding: 10 }}>
              <MachineDiagram
                spec={specFromConfig(c)}
                title={{ name: m.name, sub: `${tr(FAMILY_BY_ID[m.family].name)} · ${tr(c.label)}` }}
              />
              <figcaption style={{ padding: '8px 4px 0', fontWeight: 600 }}>
                {m.name} — {tr(c.label)}
              </figcaption>
            </figure>
          )),
        )}
      </div>
      <h2 style={{ marginTop: 48 }}>Mini + blueprint</h2>
      <div className="model-grid" style={{ marginTop: 16 }}>
        {MODELS.map((m) => (
          <div key={m.id} className="card" style={{ padding: 8 }}>
            <MachineDiagram spec={specFromConfig(m.configs[0])} variant="mini" />
            <div style={{ height: 8 }} />
            <MachineDiagram spec={specFromConfig(m.configs[0])} variant="mini" theme="blueprint" />
          </div>
        ))}
      </div>
    </div>
  );
}
