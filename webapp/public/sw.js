// 以前このURLで動いていたオフラインアプリの後始末。
// 古い画面がキャッシュから表示され続けないよう、キャッシュを消して登録を解除する。
// 端末内に保存された写真データ（IndexedDB）には触れない。
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) await caches.delete(key);
    await self.registration.unregister();
    for (const client of await self.clients.matchAll({ type: 'window' })) client.navigate(client.url);
  })());
});
