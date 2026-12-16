import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

function PlaceholderApp(): JSX.Element {
  return <main>Study Planner</main>;
}

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    <StrictMode>
      <PlaceholderApp />
    </StrictMode>,
  );
}
