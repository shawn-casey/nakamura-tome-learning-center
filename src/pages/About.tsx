import { Link } from 'react-router-dom';
import { MODELS } from '../data/models';
import { CALLS, DATA_AS_OF } from '../data/notes';

export default function About() {
  return (
    <div className="wrap" style={{ paddingBottom: 72 }}>
      <div className="page-head">
        <h1>About this data</h1>
        <p className="lead">
          Layouts for {MODELS.length} machines, checked against three sources. Where they disagreed, the call is written down below so
          it can be reviewed and changed in one place.
        </p>
      </div>

      <div className="notes-grid">
        <div className="card note-card">
          <h3>Sources</h3>
          <dl>
            <dt>Base reference</dt>
            <dd>Nakamura-Tome General Catalog E0701 (December 2024): spec tables, Y-axis travels and option marks.</dd>
            <dt>Current lineup</dt>
            <dd>
              nakamura-tome.com and nakamura-tome.co.jp machine lists ({DATA_AS_OF}), product pages and new-machine announcements (RX-50,
              WT-100V, WT-150V, NT-Flex+).
            </dd>
            <dt>Team conventions</dt>
            <dd>Channel numbering, star/cross notation, B1 / B2 / X3 names and the S / W naming.</dd>
            <dt>Distributor sheets</dt>
            <dd>Methods Machine Tools spec pages, used to confirm axis names (for example X3 on the JX-50, B1 on the NTJ-100).</dd>
          </dl>
        </div>
        <div className="card note-card">
          <h3>Not covered yet</h3>
          <dl>
            <dt>Specs</dt>
            <dd>Bar capacity, strokes, speeds and sizes are left out on purpose. This tool is about layout.</dd>
            <dt>Older machines</dt>
            <dd>Models no longer on the website (WT-150II, NTY³-150, TW-8, Super NTX…) are not in the lineup.</dd>
            <dt>Program sync</dt>
            <dd>CH1/CH2 program sync with wait codes (M800 / M801) would make a good next module.</dd>
            <dt>Updating</dt>
            <dd>
              Every machine lives in <code>src/data/models.ts</code>. Add or edit one entry and every page, filter and quiz picks it up.
            </dd>
          </dl>
        </div>
      </div>

      <section className="section" style={{ paddingBottom: 0 }}>
        <div className="section-head">
          <h2>Judgment calls ({CALLS.length})</h2>
          <p>Each one names the decision and the reason. Overturn any of them by editing the data file.</p>
        </div>
        <div className="notes-grid">
          {CALLS.map((c) => (
            <div key={c.id} className="card note-card">
              <h3>{c.title}</h3>
              <dl>
                <dt>Decision</dt>
                <dd>{c.decision}</dd>
                <dt>Why</dt>
                <dd>{c.why}</dd>
                {MODELS.some((m) => m.calls?.includes(c.id)) && (
                  <>
                    <dt>Affects</dt>
                    <dd className="link-list">
                      {MODELS.filter((m) => m.calls?.includes(c.id)).map((m) => (
                        <Link key={m.id} to={`/model/${m.id}`}>
                          <span className="pill">{m.name}</span>
                        </Link>
                      ))}
                    </dd>
                  </>
                )}
              </dl>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
