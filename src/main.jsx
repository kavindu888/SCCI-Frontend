import './zodConfig' // SEC-R1: first, before any schema is built (keeps the CSP free of 'unsafe-eval')
import { readInitialTheme } from '@/lib/theme';
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

// Initialize theme immediately to prevent any flicker (Light is the default)
const savedTheme = readInitialTheme();
document.documentElement.classList.remove('dark', 'light');
document.documentElement.classList.add(savedTheme);

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
