import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

export default defineConfig({
  base: process.env.GITHUB_ACTIONS ? '/CitationGuard/' : '/',
  plugins: [react(), tailwindcss(), {
    name: 'citationguard-offline',
    apply: 'build',
    closeBundle() {
      const outDir = resolve('dist');
      const assets = readdirSync(outDir, { recursive: true, withFileTypes: true })
        .filter(item => item.isFile())
        .map(item => resolve(item.parentPath, item.name).slice(outDir.length + 1).replaceAll('\\', '/'))
        .filter(path => path !== 'offline.js').sort();
      const version = createHash('sha256').update(readFileSync(resolve(outDir, 'index.html'))).digest('hex').slice(0, 16);
      writeFileSync(resolve(outDir, 'offline.js'), `
const shell = 'citationguard-shell-${version}';
const urls = ${JSON.stringify(assets)}.map(path => new URL(path, self.registration.scope).href);
const home = new URL('index.html', self.registration.scope).href;
self.addEventListener('install', event => {
  event.waitUntil(caches.open(shell).then(cache => cache.addAll(urls.map(url => new Request(url, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('citationguard-shell-') && key !== shell)
    .map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const navigation = request.mode === 'navigate' && request.url.startsWith(self.registration.scope);
  if (!navigation && !urls.includes(request.url)) return;
  event.respondWith(caches.open(shell).then(async cache => {
    const stored = await cache.match(navigation ? home : request.url, { ignoreVary: true });
    return stored ?? fetch(request);
  }));
});
`);
    },
  }],
  worker: {
    format: 'es',
  },
  server: {
    port: 5173,
  },
  build: {
    target: 'es2022',
    outDir: 'dist',
  },
});
