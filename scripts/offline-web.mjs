import { createHash } from 'node:crypto';
import { readFile, readdir, writeFile } from 'node:fs/promises';

const files = (await readdir('dist', { recursive: true, withFileTypes: true }))
  .filter((entry) => entry.isFile() && entry.name !== 'sw.js')
  .map((entry) => `${entry.parentPath}/${entry.name}`).sort();
const hash = createHash('sha256');
for (const file of files) hash.update(file).update(await readFile(file));
const paths = files.map((file) => '/' + file.slice(5).split('/').map(encodeURIComponent).join('/'));
await writeFile('dist/sw.js', `
const name = ${JSON.stringify('lifeos-shell-' + hash.digest('hex').slice(0, 16))};
const assets = ${JSON.stringify(paths)};
self.addEventListener('install', event => {
  event.waitUntil(caches.open(name).then(cache => cache.addAll(assets)));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(key => key.startsWith('lifeos-shell-') && key !== name)
      .map(key => caches.delete(key))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;
  if (event.request.mode === 'navigate') {
    event.respondWith(fetch(event.request).catch(() => caches.open(name).then(cache => cache.match('/index.html'))));
    return;
  }
  if (assets.includes(new URL(event.request.url).pathname)) {
    event.respondWith(caches.open(name).then(cache => cache.match(event.request)).then(response => response || fetch(event.request)));
  }
});
`);
