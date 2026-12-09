import './zodConfig' // SEC-R1: first, before any schema is built (keeps the CSP free of 'unsafe-eval')
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

// Initialize theme immediately to prevent any flicker (Dark is default)
const savedTheme = localStorage.getItem('scci_theme') === 'light' ? 'light' : 'dark';
document.documentElement.classList.remove('dark', 'light');
document.documentElement.classList.add(savedTheme);

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
