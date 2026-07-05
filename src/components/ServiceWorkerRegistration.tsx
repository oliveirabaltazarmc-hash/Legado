'use client';

import { useEffect } from 'react';

export function ServiceWorkerRegistration() {
  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/sw.js')
        .then((registration) => {
          console.log('Service Worker registado com sucesso:', registration.scope);

          // Force update: check for new SW immediately
          registration.update().catch(() => {});

          // When a new SW is waiting, force it to activate immediately
          if (registration.waiting) {
            registration.waiting.postMessage({ type: 'SKIP_WAITING' });
          }

          // Listen for new SW updates
          registration.addEventListener('updatefound', () => {
            const newWorker = registration.installing;
            if (newWorker) {
              newWorker.addEventListener('statechange', () => {
                if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                  // New SW available, force activate
                  newWorker.postMessage({ type: 'SKIP_WAITING' });
                }
              });
            }
          });
        })
        .catch((error) => {
          console.log('Registo do Service Worker falhou:', error);
        });

      // When SW takes control, reload to get fresh content
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        // SW changed — reload once to apply new cache
        window.location.reload();
      });

      // Clear all old caches on load (belt-and-suspenders)
      if ('caches' in window) {
        caches.keys().then((names) => {
          for (const name of names) {
            if (name !== 'legado-v12') {
              console.log('Deleting old cache on load:', name);
              caches.delete(name);
            }
          }
        });
      }
    }
  }, []);

  return null;
}
