/* LiveCoder Service Worker — 离线可用 */
var CACHE = 'livecoder-v11';
var ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './monaco/vs/loader.js',
  './monaco/vs/nls.messages.zh-cn.js',
  './monaco/vs/editor/editor.main.js',
  './monaco/vs/editor/editor.main.css',
  './monaco/vs/base/worker/workerMain.js',
  './monaco/vs/base/browser/ui/codicons/codicon/codicon.ttf',
  './monaco/vs/basic-languages/html/html.js',
  './monaco/vs/basic-languages/css/css.js',
  './monaco/vs/basic-languages/javascript/javascript.js',
  './monaco/vs/basic-languages/typescript/typescript.js'
];

self.addEventListener('install', function(e){
  e.waitUntil(
    caches.open(CACHE).then(function(cache){
      return cache.addAll(ASSETS).catch(function(){});
    }).then(function(){ return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function(e){
  e.waitUntil(
    caches.keys().then(function(keys){
      return Promise.all(keys.map(function(k){
        if(k !== CACHE) return caches.delete(k);
      }));
    }).then(function(){ return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function(e){
  if(e.request.method !== 'GET') return;
  var url = new URL(e.request.url);
  if(url.origin !== self.location.origin) return;

  // 核心资源 + 本地 Monaco：缓存优先（离线可用），后台更新
  var rel = url.pathname.replace(/^\//,'');
  if(ASSETS.indexOf(rel) >= 0 || rel.indexOf('monaco/') === 0 || url.pathname === '/' || url.pathname === ''){
    e.respondWith(
      caches.match(e.request).then(function(cached){
        var fetchPromise = fetch(e.request).then(function(res){
          if(res && res.ok){
            var copy = res.clone();
            caches.open(CACHE).then(function(c){ c.put(e.request, copy); });
          }
          return res;
        }).catch(function(){ return cached; });
        return cached || fetchPromise;
      })
    );
    return;
  }

  // 其他同源资源：网络优先，失败回退缓存
  e.respondWith(
    fetch(e.request).then(function(res){
      if(res && res.ok){
        var copy = res.clone();
        caches.open(CACHE).then(function(c){ c.put(e.request, copy); });
      }
      return res;
    }).catch(function(){ return caches.match(e.request); })
  );
});
