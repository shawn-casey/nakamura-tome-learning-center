import { useEffect, useState } from "react";
import { Outlet, useLocation, Link } from "react-router-dom";
import logo from "../assets/nt-logo.png";
import { setLang, t, useLang } from "../i18n";

interface Section {
  id: string;
  label: string;
  short?: string; // shorter label for phones
  to: string;
  match: string[]; // address prefixes that belong to this section
  pages: { to: string; label: string; match?: string[] }[];
}

// Six sections, always visible. Sections with several pages get a second row.
export const sections = (): Section[] => [
  {
    id: "machines",
    label: t("Machines", "機械"),
    to: "/basics",
    match: ["/basics", "/lineup", "/model/", "/options", "/names", "/gallery"],
    pages: [
      { to: "/basics", label: t("Basics", "図の読み方") },
      { to: "/lineup", label: t("Lineup", "機種一覧"), match: ["/lineup", "/model/"] },
      { to: "/options", label: t("Options", "オプション") },
      { to: "/names", label: t("Model names", "機種名の読み方") },
    ],
  },
  { id: "cutting", label: t("Cutting", "加工"), to: "/cutting", match: ["/cutting"], pages: [] },
  { id: "software", label: t("Software", "ソフトウェア"), short: t("Software", "ソフト"), to: "/software", match: ["/software"], pages: [] },
  { id: "find", label: t("Find a machine", "機種選定"), to: "/find", match: ["/find"], pages: [] },
  {
    id: "sales",
    label: t("Sales tools", "営業ツール"),
    to: "/sales/compare",
    match: ["/sales"],
    pages: [
      { to: "/sales/compare", label: t("Compare", "比較") },
      { to: "/sales/pitch", label: t("Machine intros", "機種紹介文") },
      { to: "/sales/news", label: t("New launches", "新製品") },
    ],
  },
  {
    id: "practice",
    label: t("Practice", "練習"),
    to: "/practice",
    match: ["/practice", "/progress"],
    pages: [
      { to: "/practice", label: t("Practice", "練習問題") },
      { to: "/progress", label: t("Your progress", "学習の進み具合") },
    ],
  },
];

const inSection = (path: string, prefixes: string[]) => prefixes.some((p) => path === p || path.startsWith(p.endsWith("/") ? p : `${p}/`) || (p.endsWith("/") && path.startsWith(p)));

const SITE_EN = "https://www.nakamura-tome.com/";
const SITE_JA = "https://www.nakamura-tome.co.jp/";
// The Protona course is its own site; it links back here the same way.
const protonaTraining = () =>
  t("https://nt-protona-training.vercel.app/?lang=en", "https://nt-protona-training.vercel.app/?lang=ja");

// Add ?embed to the page address (before the #) to drop the logo row and footer,
// so the Learning Center can sit inside a nakamura-tome.com page under the site's own header.
// Add ?lang=en (or ?lang=ja) to open in a given language; otherwise Japanese, or the last choice.
function isEmbedded(): boolean {
  try {
    return new URLSearchParams(window.location.search).has("embed");
  } catch {
    return false;
  }
}

/** 日本語 | English. Each label is written in its own language, so it reads the same whichever one is on. */
function LangSwitch({ className = "" }: { className?: string }) {
  const lang = useLang();
  return (
    <div className={`lang-switch ${className}`} role="group" aria-label="Language / 言語">
      <button type="button" lang="ja" aria-pressed={lang === "ja"} onClick={() => setLang("ja")}>
        日本語
      </button>
      <button type="button" lang="en" aria-pressed={lang === "en"} onClick={() => setLang("en")}>
        English
      </button>
    </div>
  );
}

export default function Layout() {
  const { pathname } = useLocation();
  const [embedded] = useState(isEmbedded);
  const NAV = sections();
  const current = NAV.find((s) => inSection(pathname, s.match));
  const site = t(SITE_EN, SITE_JA);
  const siteLabel = t("nakamura-tome.com", "nakamura-tome.co.jp");

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [pathname]);

  return (
    <div className={embedded ? "is-embedded" : undefined}>
      {!embedded && (
        <header className="site-header">
          <div className="wrap head-row">
            <Link
              to="/"
              className="brand"
              aria-label={t("Nakamura-Tome Learning Center home", "中村留 ラーニングセンター トップ")}
            >
              <img
                src={logo}
                alt="Nakamura-Tome"
                className="brand-logo"
                width={196}
                height={31}
              />
              <span className="brand-sep" />
              <span className="brand-sub">{t("Learning Center", "ラーニングセンター")}</span>
            </Link>
            <LangSwitch />
            <a href={protonaTraining()} className="head-link-plain" target="_blank" rel="noreferrer">
              {t("Protona Training", "Protonaトレーニング")}
            </a>
            <a href={site} className="head-link" target="_blank" rel="noreferrer">
              {siteLabel}
            </a>
          </div>
        </header>
      )}
      <div className="nav-stack">
        <nav className="nav" aria-label={t("Learning Center", "ラーニングセンター")}>
          <div className="wrap nav-inner">
            {NAV.map((n) => (
              <Link key={n.id} to={n.to} className={current?.id === n.id ? "active" : ""} aria-current={current?.id === n.id ? "page" : undefined}>
                {n.short ? (
                  <>
                    <span className="lbl-long">{n.label}</span>
                    <span className="lbl-short">{n.short}</span>
                  </>
                ) : (
                  n.label
                )}
              </Link>
            ))}
            {embedded && <LangSwitch className="lang-switch--nav" />}
          </div>
        </nav>
        {current && current.pages.length > 1 && (
          <nav className="subnav" aria-label={current.label}>
            <div className="wrap subnav-inner">
              {current.pages.map((p) => {
                const on = inSection(pathname, p.match ?? [p.to]);
                return (
                  <Link key={p.to} to={p.to} className={on ? "active" : ""} aria-current={on ? "page" : undefined}>
                    {p.label}
                  </Link>
                );
              })}
            </div>
          </nav>
        )}
      </div>
      {/* the Edit pages (/edit, /edit/new, /edit/m/…) are one page, so a draft or message survives moving between them */}
      <main key={pathname.startsWith("/edit") ? "/edit" : pathname} className="page-enter">
        <Outlet />
      </main>
      {!embedded && (
        <footer className="site-footer">
          <div className="wrap foot-grid">
            <div className="foot-brand">
              <img
                src={logo}
                alt="Nakamura-Tome"
                className="brand-logo"
                width={196}
                height={31}
              />
              <p>
                {t(
                  "Learning Center: machine layouts, turrets and axes for the current lineup.",
                  "ラーニングセンター：現行機種の機械構成（タレット・主軸・軸）を学ぶためのサイトです。",
                )}
              </p>
            </div>
            <div>
              <h4>{t("Learn", "学ぶ")}</h4>
              <ul>
                {NAV.slice(0, 5).map((n) => (
                  <li key={n.id}>
                    <Link to={n.to}>{n.label}</Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h4>{t("Practice", "練習問題")}</h4>
              <ul>
                <li>
                  <Link to="/practice/pick">{t("Name the machine", "機種を選ぶ")}</Link>
                </li>
                <li>
                  <Link to="/practice/type">{t("Name from memory", "機種名を答える")}</Link>
                </li>
                <li>
                  <Link to="/practice/build">{t("Build the layout", "構成を組み立てる")}</Link>
                </li>
                <li>
                  <Link to="/practice/hunt">{t("Feature questions", "特徴クイズ")}</Link>
                </li>
              </ul>
            </div>
            <div>
              <h4>{t("Nakamura-Tome", "中村留精密工業")}</h4>
              <ul>
                <li>
                  <a href={SITE_JA} target="_blank" rel="noreferrer">
                    nakamura-tome.co.jp
                  </a>
                </li>
                <li>
                  <a href={SITE_EN} target="_blank" rel="noreferrer">
                    nakamura-tome.com
                  </a>
                </li>
                <li>
                  <a href={`${SITE_EN}products/machines/`} target="_blank" rel="noreferrer">
                    {t("Machine tools", "製品情報（英語）")}
                  </a>
                </li>
                <li>
                  <a href={protonaTraining()} target="_blank" rel="noreferrer">
                    {t("Protona Training", "Protonaトレーニング")}
                  </a>
                </li>
                {/* the editor needs the live site; an offline copy (file://) leaves the link out */}
                {location.protocol.startsWith("http") && (
                  <li>
                    <Link to="/edit">{t("Edit machines (staff)", "機種の編集（社内用）")}</Link>
                  </li>
                )}
              </ul>
            </div>
          </div>
        </footer>
      )}
    </div>
  );
}
