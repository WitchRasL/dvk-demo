import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router';
import App from './App.jsx';
import './styles/index.css';

// Runtime navigation replaces the entry page metadata, including on utility screens.
if (import.meta.env.VITE_DEMO === 'showroom') {
  document.head.querySelectorAll('link[rel="canonical"],meta[name="keywords"],meta[name="description"]').forEach(node => node.remove());
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <HashRouter>
      <App />
    </HashRouter>
  </StrictMode>,
);
