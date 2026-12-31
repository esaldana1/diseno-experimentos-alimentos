// Pide la contraseña, descifra la página pedida en el navegador y la muestra.
var LibroPuerta = (function () {
  var SAL = 'o9KPZhGJXkAn/Yep3Yzcew==', VUELTAS = 600000, K = 'libro-doe-' + SAL.slice(0, 6);
  var b64 = function (s) { return Uint8Array.from(atob(s), function (c) { return c.charCodeAt(0); }); };
  function guardada() {
    try { return sessionStorage.getItem(K) || localStorage.getItem(K); } catch (e) { return window.__k; }
  }
  function guardar(k, recordar) {
    window.__k = k;
    try { sessionStorage.setItem(K, k); if (recordar) localStorage.setItem(K, k); } catch (e) {}
  }
  function olvidar() {
    try { sessionStorage.removeItem(K); localStorage.removeItem(K); } catch (e) {}
  }
  async function derivar(clave) {
    var limpia = clave.toLowerCase().replace(/[^a-z0-9]/g, '');
    var m = await crypto.subtle.importKey('raw', new TextEncoder().encode(limpia), 'PBKDF2', false, ['deriveBits']);
    var bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: b64(SAL), iterations: VUELTAS }, m, 256);
    return btoa(String.fromCharCode.apply(null, new Uint8Array(bits)));
  }
  async function leer(nombre) {
    var r = await fetch('p/' + nombre + '.bin');
    if (!r.ok) throw new Error('red');
    var d = new Uint8Array(await r.arrayBuffer());
    var k = await crypto.subtle.importKey('raw', b64(guardada()), 'AES-GCM', false, ['decrypt']);
    var z;
    try { z = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: d.slice(0, 12) }, k, d.slice(12)); }
    catch (e) { throw new Error('clave'); }
    return new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
  }
  async function abrir() {
    var nombre = location.pathname.split('/').pop().replace(/\.html$/, '') || 'index';
    var html = await leer(nombre);
    document.open(); document.write(html); document.close();
  }
  // Lleva a la sección del enlace cuando la página y las fórmulas ya están puestas.
  function ancla() {
    var ir = function () {
      var id = decodeURIComponent(location.hash.slice(1));
      var e = id && document.getElementById(id);
      if (e) e.scrollIntoView();
    };
    window.addEventListener('load', function () {
      ir();
      if (window.MathJax && MathJax.Hub) MathJax.Hub.Queue(ir);
    });
  }
  function pedir(texto) {
    var f = document.getElementById('f'), m = document.getElementById('m'), b = document.getElementById('b');
    f.hidden = false; m.textContent = texto || ''; document.getElementById('c').focus();
    f.onsubmit = async function (ev) {
      ev.preventDefault(); b.disabled = true; m.textContent = 'Abriendo…';
      try {
        guardar(await derivar(document.getElementById('c').value), document.getElementById('r').checked);
        await abrir();
      } catch (e) {
        b.disabled = false;
        if (e.message === 'clave') { olvidar(); m.textContent = 'La contraseña no es correcta.'; }
        else m.textContent = 'No se pudo cargar la página. Revise su conexión e intente de nuevo.';
      }
    };
  }
  if (document.getElementById('f')) {
    if (guardada()) abrir().catch(function (e) { if (e.message === 'clave') olvidar(); pedir(e.message === 'clave' ? '' : 'No se pudo cargar la página.'); });
    else pedir();
  }
  return { leer: leer, ancla: ancla };
})();
