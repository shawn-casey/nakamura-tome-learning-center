import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/barlow-condensed/latin-700.css';
import '@fontsource/ibm-plex-mono/latin-500.css';
import '@fontsource/ibm-plex-mono/latin-600.css';
import './styles/global.css';
import './styles/diagram.css';
import App from './App';
import { applyDocumentLang } from './i18n';
import { loadLive } from './lib/live';

applyDocumentLang();

// Machines added on the Edit machines page are merged in before anything is drawn.
void loadLive().finally(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
});
