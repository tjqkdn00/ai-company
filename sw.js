const V = 'aico-v106';
const SHELL = ['./', 'index.html', 'studio.html', 'manifest.webmanifest', 'studio.webmanifest', 'studio2-192.png', 'icon.svg', 'icon-16.png', 'icon-32.png', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && k !== 'st-img').map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.hostname.endsWith('google.com') || u.hostname.endsWith('googleusercontent.com')) return;
  // 화면(HTML)은 항상 최신 우선: 3초 안에 못 받으면 저장본으로
  if (u.origin === location.origin && (e.request.mode === 'navigate' || /\/([\w-]+\.html)?$/.test(u.pathname))) {
    const page = /\.html$/.test(u.pathname) ? u.pathname.split('/').pop() : 'index.html';
    e.respondWith(caches.open(V).then(async c => {
      const hit = await c.match(page);
      const net = fetch(new Request(u.origin + u.pathname, { cache: 'no-cache' })).then(r => { if (r.ok) c.put(page, r.clone()); return r; });
      const timeout = new Promise(res => setTimeout(() => res(hit), 3000));
      try { return (await Promise.race([net, timeout])) || await net; } catch (er) { return hit || Response.error(); }
    }));
    return;
  }
  e.respondWith(caches.open(V).then(async c => {
    const hit = await c.match(e.request, { ignoreSearch: u.origin === location.origin });
    const net = fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok || r.type === 'opaque') c.put(e.request, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  }));
});
self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (er) { d = { body: e.data ? e.data.text() : '' }; }
  const jobs = [self.registration.showNotification(d.title || '벨라지니 사무실', { body: d.body || '', tag: d.tag ? d.tag + '-' + Date.now() : undefined, renotify: !!d.tag, data: { url: d.url || './' }, icon: 'icon-192.png', badge: 'icon-192.png' })];
  if (typeof d.badge === 'number' && self.navigator && self.navigator.setAppBadge) jobs.push(d.badge > 0 ? self.navigator.setAppBadge(d.badge) : self.navigator.clearAppBadge());
  e.waitUntil(Promise.all(jobs).catch(() => {}));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || './', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) { if (c.url.startsWith(self.registration.scope) && 'focus' in c) { c.navigate(url).catch(() => {}); return c.focus(); } }
    return self.clients.openWindow(url);
  }));
});
