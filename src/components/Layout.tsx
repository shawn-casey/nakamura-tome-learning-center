import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, Link } from "react-router-dom";
import logo from "../assets/nt-logo.png";

const NAV = [
  { to: "/basics", label: "Basics" },
  { to: "/lineup", label: "Lineup" },
  { to: "/options", label: "Options" },
  { to: "/names", label: "Model names" },
  { to: "/practice", label: "Practice" },
];

const SITE = "https://www.nakamura-tome.com/";

// Add ?embed to the page address (before the #) to drop the logo row and footer,
// so the Learning Center can sit inside a nakamura-tome.com page under the site's own header.
function isEmbedded(): boolean {
  try {
    return new URLSearchParams(window.location.search).has("embed");
  } catch {
    return false;
  }
}

export default function Layout() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const [embedded] = useState(isEmbedded);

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
              aria-label="Nakamura-Tome Learning Center home"
            >
              <img
                src={logo}
                alt="Nakamura-Tome"
                className="brand-logo"
                width={196}
                height={31}
              />
              <span className="brand-sep" />
              <span className="brand-sub">Learning Center</span>
            </Link>
            <a
              href={SITE}
              className="head-link"
              target="_blank"
              rel="noreferrer"
            >
              nakamura-tome.com
            </a>
            <button
              className="nav-toggle"
              aria-expanded={open}
              onClick={() => setOpen((o) => !o)}
            >
              Menu
            </button>
          </div>
        </header>
      )}
      <nav className={`nav${open ? " open" : ""}`} aria-label="Learning Center">
        <div className="wrap nav-inner">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              className={({ isActive }) => (isActive ? "active" : "")}
              onClick={() => setOpen(false)}
            >
              {n.label}
            </NavLink>
          ))}
        </div>
      </nav>
      <main key={pathname} className="page-enter">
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
                Learning Center: machine layouts, turrets and axes for the
                current lineup.
              </p>
            </div>
            <div>
              <h4>Learn</h4>
              <ul>
                {NAV.slice(0, 4).map((n) => (
                  <li key={n.to}>
                    <Link to={n.to}>{n.label}</Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h4>Practice</h4>
              <ul>
                <li>
                  <Link to="/practice/pick">Name the machine</Link>
                </li>
                <li>
                  <Link to="/practice/type">Name from memory</Link>
                </li>
                <li>
                  <Link to="/practice/build">Build the layout</Link>
                </li>
                <li>
                  <Link to="/practice/hunt">Feature questions</Link>
                </li>
              </ul>
            </div>
            <div>
              <h4>Nakamura-Tome</h4>
              <ul>
                <li>
                  <a href={SITE} target="_blank" rel="noreferrer">
                    nakamura-tome.com
                  </a>
                </li>
                <li>
                  <a
                    href={`${SITE}products/machines/`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Machine tools
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </footer>
      )}
    </div>
  );
}
