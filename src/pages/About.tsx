import { Link } from 'react-router-dom';
import { MODELS } from '../data/models';
import { CALLS, DATA_AS_OF } from '../data/notes';
import { t, tr } from '../i18n';

export default function About() {
  return (
    <div className="wrap" style={{ paddingBottom: 72 }}>
      <div className="page-head">
        <h1>{t('About this data', 'データについて')}</h1>
        <p className="lead">
          {t(
            `Layouts for ${MODELS.length} machines, checked against three sources. Where they disagreed, the call is written down below so it can be reviewed and changed in one place.`,
            `${MODELS.length}機種の構成を、3種類の資料と照合しています。資料どうしが食い違う箇所は判断内容を下に記録し、1か所で見直し・変更できるようにしています。`,
          )}
        </p>
      </div>

      <div className="notes-grid">
        <div className="card note-card">
          <h3>{t('Sources', '出典')}</h3>
          <dl>
            <dt>{t('Base reference', '基本資料')}</dt>
            <dd>
              {t(
                'Nakamura-Tome General Catalog E0701 (December 2024): spec tables, Y-axis travels and option marks.',
                '中村留 総合カタログ E0701（2024年12月）：仕様表、Y軸ストローク、オプション表記。',
              )}
            </dd>
            <dt>{t('Current lineup', '現行機種')}</dt>
            <dd>
              {t(
                `nakamura-tome.com and nakamura-tome.co.jp machine lists (${DATA_AS_OF.en}), product pages and new-machine announcements (RX-50, WT-100V, WT-150V, NT-Flex+).`,
                `nakamura-tome.com と nakamura-tome.co.jp の機種一覧（${DATA_AS_OF.ja}時点）、製品ページ、新機種の発表（RX-50、WT-100V、WT-150V、NT-Flex+）。`,
              )}
            </dd>
            <dt>{t('Team conventions', 'チーム内の決まり')}</dt>
            <dd>{t('Channel numbering, star/cross notation, B1 / B2 / X3 names and the S / W naming.', '系統番号、星形／十字の表記、B1／B2／X3の呼び方、S／Wの名付け方。')}</dd>
            <dt>{t('Distributor sheets', '販売店資料')}</dt>
            <dd>
              {t(
                'Methods Machine Tools spec pages, used to confirm axis names (for example X3 on the JX-50, B1 on the NTJ-100).',
                'Methods Machine Tools社の仕様ページ。軸名の確認に使用（例：JX-50のX3、NTJ-100のB1）。',
              )}
            </dd>
          </dl>
        </div>
        <div className="card note-card">
          <h3>{t('Not covered yet', '未対応の内容')}</h3>
          <dl>
            <dt>{t('Specs', '仕様')}</dt>
            <dd>{t('Bar capacity, strokes, speeds and sizes are left out on purpose. This tool is about layout.', 'バー加工径、ストローク、回転数、寸法はあえて載せていません。このサイトの目的は構成の理解です。')}</dd>
            <dt>{t('Older machines', '旧機種')}</dt>
            <dd>
              {t(
                'Models no longer on the website (WT-150II, NTY³-150, TW-8, Super NTX…) are not in the lineup.',
                '現在サイトに掲載されていない機種（WT-150II、NTY³-150、TW-8、Super NTXなど）は機種一覧に含めていません。',
              )}
            </dd>
            <dt>{t('Program sync', 'プログラムの同期')}</dt>
            <dd>{t('CH1/CH2 program sync with wait codes (M800 / M801) would make a good next module.', '待ち合わせMコード（M800／M801）によるCH1／CH2の同期は、次の学習テーマの候補です。')}</dd>
            <dt>{t('Updating', '更新方法')}</dt>
            <dd>
              {t(
                <>
                  Every machine lives in <code>src/data/models.ts</code>. Add or edit one entry and every page, filter and quiz picks it up.
                </>,
                <>
                  全機種のデータは<code>src/data/models.ts</code>にあります。1件を追加・編集すれば、すべてのページ、絞り込み、練習問題に反映されます。
                </>,
              )}
            </dd>
          </dl>
        </div>
      </div>

      <section className="section" style={{ paddingBottom: 0 }}>
        <div className="section-head">
          <h2>{t(`Judgment calls (${CALLS.length})`, `判断の記録（${CALLS.length}件）`)}</h2>
          <p>{t('Each one names the decision and the reason. Overturn any of them by editing the data file.', 'それぞれ判断内容と理由を記載しています。データファイルを編集すれば、どれでも変更できます。')}</p>
        </div>
        <div className="notes-grid">
          {CALLS.map((c) => (
            <div key={c.id} className="card note-card">
              <h3>{tr(c.title)}</h3>
              <dl>
                <dt>{t('Decision', '判断')}</dt>
                <dd>{tr(c.decision)}</dd>
                <dt>{t('Why', '理由')}</dt>
                <dd>{tr(c.why)}</dd>
                {MODELS.some((m) => m.calls?.includes(c.id)) && (
                  <>
                    <dt>{t('Affects', '対象機種')}</dt>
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
