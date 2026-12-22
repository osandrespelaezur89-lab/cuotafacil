/* CuotaFácil: permite abrir la app sin internet.
   Guarda solo la página de la app; nunca lee, guarda ni envía los datos del negocio.
   Con internet siempre se usa la versión publicada. La copia guardada se usa
   si no hay conexión, si tarda más de ESPERA o si el servidor falla.
   Para publicar una versión nueva basta con cambiar index.html. */
var CACHE='cuotafacil-app';
var ESPERA=4000;
var RAIZ=new URL('./',self.location).href;

function esApp(texto){return texto.indexOf("var APP_VERSION='")>-1&&/<\/html>\s*$/.test(texto);}

/* Descarga la app y renueva la copia. No guarda páginas de error ni descargas a medias. */
function descargar(){
  return fetch(RAIZ,{cache:'no-cache',credentials:'same-origin'}).then(function(r){
    if(!r.ok)throw new Error('HTTP '+r.status);
    return r.text().then(function(t){
      if(!esApp(t))throw new Error('La respuesta no es la app');
      var nueva=function(){return new Response(t,{headers:{'Content-Type':'text/html; charset=utf-8'}});};
      return caches.open(CACHE).then(function(c){return c.put(RAIZ,nueva());}).catch(function(){}).then(nueva);
    });
  });
}
function guardada(){return caches.open(CACHE).then(function(c){return c.match(RAIZ);});}

self.addEventListener('install',function(e){
  e.waitUntil(descargar().then(function(){return self.skipWaiting();}));
});
self.addEventListener('activate',function(e){e.waitUntil(self.clients.claim());});

self.addEventListener('fetch',function(e){
  if(e.request.mode!=='navigate'||e.request.method!=='GET')return;
  var u=new URL(e.request.url),dir=u.origin+u.pathname;
  if(dir!==RAIZ&&dir!==RAIZ+'index.html')return;
  var red=descargar();
  e.waitUntil(red.catch(function(){}));
  e.respondWith(new Promise(function(ok){
    var reloj=setTimeout(function(){guardada().then(function(r){if(r)ok(r);}).catch(function(){});},ESPERA);
    red.then(function(r){clearTimeout(reloj);ok(r);},function(){
      clearTimeout(reloj);
      guardada().catch(function(){}).then(function(r){ok(r||fetch(e.request));});
    });
  }));
});
