import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/fraunces';
import '@fontsource-variable/inter';
import '@fontsource-variable/jetbrains-mono';
import '../i18n';
import '../theme/tokens.css';
import '../theme/light.css';
import '../theme/dark.css';
import '../theme/fonts.css';
import '../theme/global.css';
import '../theme/motion.css';
import { App } from './App';
import { ErrorBoundary } from './ErrorBoundary';

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    <StrictMode>
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    </StrictMode>,
  );
}
