import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
// Fire-and-forget background ping to warm up backend on cold start (detached from React hydration)
const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:8000/api/v1";
const healthCheckUrl = API_BASE.replace(/\/api\/v1\/?$/, "") + "/api/v1/healthcheck";

try {
  fetch(healthCheckUrl, {
    method: "GET",
    keepalive: true,
    mode: "cors",
  }).catch(() => {
    // Ignore error - background warm-up only
  });
} catch (_) {
  // Ignore
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
