import { StrictMode } from 'react';
import { hydrateRoot, createRoot } from 'react-dom/client';
import './styles.css';
import App from './App.jsx';

const root = document.getElementById('root');
const app = <StrictMode><App /></StrictMode>;

// The built page already contains its HTML (see scripts/prerender.js); in dev it doesn't.
if (root.firstElementChild) hydrateRoot(root, app);
else createRoot(root).render(app);
