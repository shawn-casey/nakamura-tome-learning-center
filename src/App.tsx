import type { ReactNode } from 'react';
import { HashRouter, MemoryRouter, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import { useLang } from './i18n';
import About from './pages/About';
import Basics from './pages/Basics';
import Gallery from './pages/Gallery';
import Home from './pages/Home';
import Lineup from './pages/Lineup';
import ModelPage from './pages/ModelPage';
import Options from './pages/Options';
import Names from './pages/Names';
import Cutting from './pages/Cutting';
import Software from './pages/Software';
import Finder from './pages/Finder';
import Sales from './pages/Sales';
import SpecAdmin from './pages/SpecAdmin';
import Progress from './pages/Progress';
import { PracticeHub, PracticeSession } from './pages/practice/Practice';

// Hash routing so the built site works from any static host, shared folder or
// USB stick (file://). Some previews (chat file viewers, mail and Teams
// previews) load the page with no real address (about:srcdoc), where hash
// routing can't build URLs; there it falls back to in-memory navigation.
function addressUsable(): boolean {
  try {
    const { origin, href } = window.location;
    new URL('/', origin !== 'null' ? origin : href);
    return true;
  } catch {
    return false;
  }
}

function Router({ children }: { children: ReactNode }) {
  return addressUsable() ? <HashRouter>{children}</HashRouter> : <MemoryRouter>{children}</MemoryRouter>;
}

export default function App() {
  // Keyed by language: switching remounts every page so all text is read again.
  // The address (hash) stays, so you stay on the same page.
  const lang = useLang();
  return (
    <Router>
      <Routes key={lang}>
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/basics" element={<Basics />} />
          <Route path="/lineup" element={<Lineup />} />
          <Route path="/model/:id" element={<ModelPage />} />
          <Route path="/options" element={<Options />} />
          <Route path="/names" element={<Names />} />
          <Route path="/cutting" element={<Cutting />} />
          <Route path="/software" element={<Software />} />
          <Route path="/find" element={<Finder />} />
          <Route path="/sales" element={<Sales />} />
          <Route path="/sales/:tab" element={<Sales />} />
          <Route path="/specs/update" element={<SpecAdmin />} />
          <Route path="/progress" element={<Progress />} />
          <Route path="/practice" element={<PracticeHub />} />
          <Route path="/practice/:mode" element={<PracticeSession />} />
          <Route path="/about" element={<About />} />
          <Route path="/gallery" element={<Gallery />} />
          <Route path="*" element={<Home />} />
        </Route>
      </Routes>
    </Router>
  );
}
