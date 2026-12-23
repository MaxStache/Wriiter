import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { listenForErase } from './lib/storage';
import { TooltipProvider } from '@/components/ui/tooltip';
import './styles/globals.css';

const root = document.getElementById('root');
if (!root) throw new Error('#root is missing from index.html');

listenForErase();

createRoot(root).render(
  <StrictMode>
    <TooltipProvider>
      <App />
    </TooltipProvider>
  </StrictMode>,
);
