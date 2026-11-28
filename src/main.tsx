import React, { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import App from './App.tsx';
import './index.css';
import './lib/api.ts';
import { testConnection } from './lib/firebase.ts';
import ErrorBoundary from './components/ErrorBoundary.tsx';

// Tier 1 Google Maps Platform Quota & Auth Failure Detection
(window as any).gm_authFailure = () => {
  window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
};
const origConsoleError = console.error;
console.error = (...args: unknown[]) => {
  origConsoleError.apply(console, args);
  const msg = args.map((a) => String(a)).join(' ');
  if (msg.includes('OverQuotaMapError') || msg.includes('QuotaExceededError')) {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  }
};

// Initialize connectivity test
testConnection();

// Register Service Worker for Lock-Screen & Background Notifications
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').then(async (registration) => {
      console.log('SW registered: ', registration);
      try {
        if ('periodicSync' in registration) {
          const status = await (navigator as any).permissions.query({ name: 'periodic-background-sync' });
          if (status.state === 'granted') {
            await (registration as any).periodicSync.register('sanctuary-prayer-alarm-check', {
              minInterval: 15 * 60 * 1000,
            });
          }
        }
        if ('sync' in registration) {
          await (registration as any).sync.register('sanctuary-alarm-sync');
        }
      } catch {}
    }).catch(registrationError => {
      console.log('SW registration failed: ', registrationError);
    });
  });

  const triggerDueAlarmCheck = () => {
    navigator.serviceWorker.ready.then((registration) => {
      registration.active?.postMessage({ type: 'CHECK_DUE_ALARMS' });
    }).catch(() => {});
  };
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') triggerDueAlarmCheck();
  });
  window.addEventListener('focus', triggerDueAlarmCheck);
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <HashRouter>
        <App />
      </HashRouter>
    </ErrorBoundary>
  </StrictMode>,
);
