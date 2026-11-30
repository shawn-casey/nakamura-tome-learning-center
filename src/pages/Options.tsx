import { Link } from 'react-router-dom';
import CatcherMap, { CatcherKey } from '../components/CatcherMap';
import { MODELS } from '../data/models';
import { CATCHERS, CATCHER_INFO, INCOMPATIBLE, TAILSTOCK_TYPES, type CatcherKind } from '../data/options';
import { FAMILIES } from '../data/series';
import { joinList, t, tr } from '../i18n';

const KINDS = Object.keys(CATCHER_INFO) as CatcherKind[];

export default function Options() {
  const withCatchers = MODELS.filter((m) => CATCHERS[m.id]);
  const without = MODELS.filter((m) => !CATCHERS[m.id]);

  return (
    <div className="wrap" style={{ paddingBottom: 72 }}>
      <div className="page-head">
        <h1>{t('Options that change the layout', '構成が変わるオプション')}</h1>
        <p className="lead">
          {t(
            'Parts catchers and tailstocks, from the Options Guide Ver.4.0 (Feb 2024). The small drawings use the catalog pictograms: blue spindles, grey turrets, and a tag where each catcher sits.',
            'オプション説明書 Ver.4.0（2024年2月）をもとに、パーツキャッチャとテールストックをまとめました。小さな図はカタログのピクトグラムと同じく、主軸を青、タレットをグレーで描き、各パーツキャッチャの取付位置にタグを付けています。',
          )}
        </p>
      </div>

      <section>
        <div className="section-head">
          <h2>{t('Parts catchers', 'パーツキャッチャ')}</h2>
          <p>{t('Six ways to get a finished part out of the machine. Which ones fit depends on where the turrets are.', '完成品を機外へ排出する6種類の装置です。選べる種類は、タレットの配置によって決まります。')}</p>
        </div>
        <div className="kinds">
          <dl className="kind-list">
            {KINDS.map((k) => (
              <div key={k} className="kind-row">
                <dt>
                  <CatcherKey kind={k} />
                  {tr(CATCHER_INFO[k].name)}
                </dt>
                <dd>{tr(CATCHER_INFO[k].what)}</dd>
              </div>
            ))}
          </dl>
          <div className="aside-note">
            <h4>{t("Can't be fitted together", '併用できない組み合わせ')}</h4>
            <ul>
              {INCOMPATIBLE.map((x) => (
                <li key={x.en}>{tr(x)}</li>
              ))}
            </ul>
          </div>
        </div>

        {FAMILIES.map((f) => {
          const ms = withCatchers.filter((m) => m.family === f.id);
          if (!ms.length) return null;
          return (
            <div key={f.id} className="catcher-group">
              <h3>{tr(f.name)}</h3>
              <div className="catcher-grid">
                {ms.map((m) => {
                  const set = CATCHERS[m.id];
                  return (
                    <Link key={m.id} to={`/model/${m.id}`} className="catcher-fig">
                      <CatcherMap config={m.configs[0]} items={set.items} label={t(`${m.name} parts catchers`, `${m.name}のパーツキャッチャ`)} />
                      <div className="catcher-fig-name">
                        <strong>{m.name}</strong>
                        {set.predecessor && <span className="muted small">{t(`from ${set.guideName}`, `${set.guideName}の内容`)}</span>}
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        })}
        <p className="muted small" style={{ marginTop: 20 }}>
          {t(
            `Not in the Options Guide: ${without.map((m) => m.name).join(', ')}. Machines marked “from …” show the options of the machine they replace.`,
            `オプション説明書に記載のない機種：${joinList(without.map((m) => m.name))}。「〜の内容」と表示した機種は、前機種のオプションを示しています。`,
          )}
        </p>
      </section>

      <section className="section" style={{ paddingBottom: 0 }}>
        <div className="section-head">
          <h2>{t('Tailstocks', 'テールストック')}</h2>
          <p>{t('A tailstock supports long parts with a center. How it moves is what differs.', 'テールストックは長尺ワークを芯押しで支える装置です。種類による違いは移動方法です。')}</p>
        </div>
        <dl className="kind-list">
          {TAILSTOCK_TYPES.map((ts) => (
            <div key={ts.name.en} className="kind-row">
              <dt>{tr(ts.name)}</dt>
              <dd>
                {tr(ts.what)}
                <div className="muted small" style={{ marginTop: 4 }}>
                  {tr(ts.models)}
                </div>
              </dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
