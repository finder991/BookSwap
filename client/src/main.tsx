import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from '@/app/App';
import '@/app/styles/index.css';

const container = document.getElementById('root');
if (!container) throw new Error('Кореневий елемент #root не знайдено');

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
