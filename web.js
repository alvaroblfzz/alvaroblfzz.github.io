(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var raton = matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ---------- Portada: una red que se escanea con el cursor ---------- */
  var hero = $('.hero'), lienzo = $('.red'), c = lienzo.getContext('2d'), estado = $('.escaneo');
  var PASO = 36, ALCANCE = 165, W, H, cols, filas, ox, oy, energia, tapa, servicios = [], cajas = [];
  var raton_ = null, ondas = [], vivo = false;
  var LISTA = ['22 ssh', '443 https', '80 http', '445 smb', '53 dns', '3389 rdp', '3306 mysql', '88 kerberos', '389 ldap', '8080 http-proxy', '5985 winrm', '21 ftp'];

  function azar(s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
  function medir() {
    var r = hero.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
    if (W === Math.round(r.width) && H === Math.round(r.height)) return;
    W = Math.round(r.width); H = Math.round(r.height);
    lienzo.width = W * d; lienzo.height = H * d; c.setTransform(d, 0, 0, d, 0, 0);
    cols = Math.ceil(W / PASO); filas = Math.ceil(H / PASO);
    ox = (W - (cols - 1) * PASO) / 2; oy = (H - (filas - 1) * PASO) / 2;
    energia = new Float32Array(cols * filas); tapa = new Uint8Array(cols * filas);
    cajas = $$('[data-evita]', hero).concat([estado]).map(function (e) {
      var q = e.getBoundingClientRect(); return [q.left - r.left, q.top - r.top, q.right - r.left, q.bottom - r.top];
    });
    var ruta = $('.ruta').getBoundingClientRect();
    if (getComputedStyle($('.ruta')).position === 'fixed') cajas.push([ruta.left, 0, ruta.right, H]);
    var libres = [], i, x, y, hueco = W < 640 ? 88 : 150;
    for (i = 0; i < tapa.length; i++) {
      x = ox + (i % cols) * PASO; y = oy + Math.floor(i / cols) * PASO;
      tapa[i] = cajas.some(function (q) { return x > q[0] - 14 && x < q[2] + 14 && y > q[1] - 14 && y < q[3] + 14; }) ? 1 : 0;
      var cabe = x > 26 && x < W - hueco && y > 24 && y < H - 24 && !cajas.some(function (q) { return x > q[0] - hueco && x < q[2] + 20 && y > q[1] - 16 && y < q[3] + 16; });
      if (cabe) libres.push(i);
    }
    var dado = azar(20261229), antes = servicios.filter(function (s) { return s.visto; }).length;
    servicios = [];
    for (i = libres.length - 1; i > 0; i--) { var j = Math.floor(dado() * (i + 1)), t = libres[i]; libres[i] = libres[j]; libres[j] = t; }
    libres.forEach(function (k) {
      if (servicios.length >= LISTA.length) return;
      x = ox + (k % cols) * PASO; y = oy + Math.floor(k / cols) * PASO;
      if (servicios.every(function (s) { return Math.abs(s.y - y) > 40 || Math.abs(s.x - x) > 170; }))
        servicios.push({ i: k, x: x, y: y, n: LISTA[servicios.length], visto: servicios.length < antes });
    });
    contar(); pintar();
  }
  function contar() {
    var v = servicios.filter(function (s) { return s.visto; }).length, n = servicios.length;
    if (!n) { estado.textContent = ''; return; }
    if (v === n) estado.innerHTML = 'Reconocimiento completo, <b>' + n + ' de ' + n + '</b>. Siguiente objetivo: <a href="#proyecto">Tenant 0</a>';
    else estado.innerHTML = (raton ? 'Mueve el cursor para escanear la red: ' : 'Toca el fondo para escanear la red: ') + '<b>' + v + ' de ' + n + '</b> servicios descubiertos';
  }
  function tapado(x, y) { return cajas.some(function (q) { return x > q[0] - 10 && x < q[2] + 10 && y > q[1] - 10 && y < q[3] + 10; }); }
  function pintar() {
    var ahora = performance.now(), sigue = false, i, x, y, e, d;
    c.clearRect(0, 0, W, H);
    ondas = ondas.filter(function (o) { return (ahora - o.t) * o.v < o.max; });
    if (ondas.length) sigue = true;
    for (i = 0; i < energia.length; i++) {
      if (tapa[i]) continue;
      x = ox + (i % cols) * PASO; y = oy + Math.floor(i / cols) * PASO; e = energia[i] * 0.93;
      if (raton_) { d = Math.hypot(x - raton_.x, y - raton_.y); if (d < ALCANCE) e = Math.max(e, Math.pow(1 - d / ALCANCE, 1.4)); }
      for (var k = 0; k < ondas.length; k++) {
        var o = ondas[k], rad = (ahora - o.t) * o.v; d = Math.abs(Math.hypot(x - o.x, y - o.y) - rad);
        if (d < 46) e = Math.max(e, (1 - d / 46) * (1 - rad / o.max) * 0.9);
      }
      energia[i] = e < 0.01 ? 0 : e; if (energia[i]) sigue = true;
      if (e > 0.22) { // malla encendida alrededor del cursor
        var dcha = (i + 1) % cols ? energia[i + 1] : 0, abajo = i + cols < energia.length ? energia[i + cols] : 0;
        c.lineWidth = 1;
        if (dcha > 0.22 && !tapa[i + 1]) { c.strokeStyle = 'rgba(255,106,61,' + Math.min(e, dcha) * 0.55 + ')'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + PASO, y); c.stroke(); }
        if (abajo > 0.22 && !tapa[i + cols]) { c.strokeStyle = 'rgba(255,106,61,' + Math.min(e, abajo) * 0.55 + ')'; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + PASO); c.stroke(); }
      }
      c.fillStyle = 'rgba(243,243,244,' + (0.2 + e * 0.8) + ')';
      c.beginPath(); c.arc(x, y, 1.15 + e * 1.7, 0, 7); c.fill();
    }
    c.font = '13px "JetBrains Mono", monospace'; c.textBaseline = 'middle';
    var nuevo = false;
    servicios.forEach(function (s) {
      if (!s.visto) {
        var cerca = raton_ && Math.hypot(s.x - raton_.x, s.y - raton_.y) < 78;
        ondas.forEach(function (o) { var r = (ahora - o.t) * o.v; if (o.busca && Math.hypot(s.x - o.x, s.y - o.y) < r) cerca = true; });
        if (cerca) { s.visto = true; s.t = ahora; nuevo = true; }
      }
      if (!s.visto) return;
      var a = s.t ? Math.min(1, (ahora - s.t) / 350) : 1; if (a < 1) sigue = true;
      c.strokeStyle = 'rgba(255,106,61,' + a + ')'; c.lineWidth = 1.5;
      c.beginPath(); c.arc(s.x, s.y, 7 + (1 - a) * 22, 0, 7); c.stroke();
      c.fillStyle = '#ff6a3d'; c.beginPath(); c.arc(s.x, s.y, 3, 0, 7); c.fill();
      var an = c.measureText(s.n).width; c.fillStyle = 'rgba(5,5,6,.85)'; c.fillRect(s.x + 11, s.y - 9, an + 8, 18);
      c.fillStyle = 'rgba(243,243,244,' + (0.55 + 0.4 * Math.max(energia[s.i], 1 - Math.min(1, (ahora - (s.t || 0)) / 2500))) + ')';
      c.fillText(s.n, s.x + 15, s.y + 0.5);
    });
    if (nuevo) contar();
    if (raton_ && !tapado(raton_.x, raton_.y) && !servicios.some(function (s) { return s.visto && raton_.x > s.x - 110 && raton_.x < s.x + 130 && Math.abs(raton_.y - 18 - s.y) < 24; })) {
      var col = Math.max(1, Math.round((raton_.x - ox) / PASO) + 1), fil = Math.max(0, Math.round((raton_.y - oy) / PASO));
      c.fillStyle = 'rgba(163,165,173,.95)'; c.font = '12px "JetBrains Mono", monospace';
      c.fillText('10.0.' + fil + '.' + col, Math.min(raton_.x + 18, W - 90), Math.max(14, raton_.y - 18));
    }
    vivo = sigue;
    if (sigue) requestAnimationFrame(pintar);
  }
  function despertar() { if (!vivo) { vivo = true; requestAnimationFrame(pintar); } }
  function punto(e) { var r = hero.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  if (raton) {
    hero.addEventListener('pointermove', function (e) { raton_ = punto(e); despertar(); });
    hero.addEventListener('pointerleave', function () { raton_ = null; despertar(); });
  }
  hero.addEventListener('pointerdown', function (e) {
    if (e.target.closest('a,button')) return;
    var p = punto(e); ondas.push({ x: p.x, y: p.y, t: performance.now(), v: quieto ? 9 : 0.55, max: 300, busca: true }); despertar();
  });
  medir();
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(function () { W = 0; medir(); });
  addEventListener('load', function () { W = 0; medir(); if (!quieto) { ondas.push({ x: W * 0.72, y: H * 0.42, t: performance.now(), v: 0.75, max: Math.max(W, H) }); despertar(); } });
  addEventListener('resize', medir);

  /* ---------- El nombre se descifra al pasar por encima ---------- */
  var nombre = $('.nombre'), TXT = nombre.textContent, SIG = '#$%&/<>=+*01{}[]', turno = 0;
  function descifrar() {
    if (quieto) return;
    var t0 = performance.now(), yo = ++turno;
    (function paso(t) {
      if (yo !== turno) return;
      var fijas = Math.floor((t - t0) / 45);
      nombre.textContent = TXT.split('').map(function (l, i) { return i < fijas || l === ' ' ? l : SIG[Math.floor(Math.random() * SIG.length)]; }).join('');
      if (fijas < TXT.length) requestAnimationFrame(paso); else nombre.textContent = TXT;
    })(t0);
  }
  if (raton) $('h1').addEventListener('pointerenter', descifrar);

  /* ---------- Punto de mira ---------- */
  var mira = $('.mira'), fijado = null;
  function apuntar(el) {
    if (el === fijado) return; fijado = el;
    if (!el) { mira.classList.remove('fija'); return; }
    var r = el.getBoundingClientRect(), b = document.body.getBoundingClientRect(), m = el.matches('.boton') ? 6 : 10;
    if (!mira.classList.contains('fija')) mira.style.transition = 'opacity .15s';
    mira.style.width = r.width + m * 2 + 'px'; mira.style.height = r.height + (el.matches('.lista>*') ? 0 : m * 2) + 'px';
    mira.style.transform = 'translate(' + (r.left - b.left - m) + 'px,' + (r.top - b.top - (el.matches('.lista>*') ? 0 : m)) + 'px)';
    mira.offsetWidth; mira.style.transition = ''; mira.classList.add('fija');
  }
  if (raton) {
    document.addEventListener('pointerover', function (e) { apuntar(e.target.closest ? e.target.closest('[data-mira]') : null); });
    document.documentElement.addEventListener('pointerleave', function () { apuntar(null); });
    addEventListener('resize', function () { apuntar(null); });
  }

  /* ---------- Fases ---------- */
  var fases = $('.fases'), pasos = $$('li', fases);
  function fase(n) {
    fases.style.setProperty('--n', n);
    pasos.forEach(function (p, i) { p.classList.toggle('activa', i === n); p.classList.toggle('hecha', i <= n); $('button', p).setAttribute('aria-pressed', i === n); });
  }
  pasos.forEach(function (p, i) {
    var b = $('button', p);
    ['pointerenter', 'focus', 'click'].forEach(function (ev) { b.addEventListener(ev, function () { fase(i); }); });
  });
  fase(0);

  /* ---------- Mapa de Tenant 0 ---------- */
  var plano = $('.plano'), ficha = $('.ficha'), tramos = $$('.tramos path'), ramas = $$('.ramas path');
  var MAQ = [
    { n: 'KALI', x: 6, y: 76, p: 0, t: 'Tu máquina de ataque. Solo ve una IP.', d: [['Red', 'Edge'], ['Objetivo', '10.50.0.1']] },
    { n: 'GW01', x: 24, y: 76, p: 1, t: 'Router y cortafuegos entre todas las redes. También monta el laboratorio y lleva el marcador.', d: [['Sistema', 'Ubuntu 24.04'], ['Flags', 'Fuera de alcance']] },
    { n: 'WEB01', x: 44, y: 46, p: 2, t: 'El servidor de hosting compartido. Las webs de los clientes son contenedores Docker.', d: [['Sistema', 'Ubuntu 24.04'], ['Red', 'DMZ'], ['Flags', '1']] },
    { n: 'KC-DASH01', x: 32, y: 13, p: 2, r: 0, t: 'Paneles de KronoCapital, el banco ficticio.', d: [['Sistema', 'Contenedor'], ['Red', 'Hosting'], ['Flags', '1']] },
    { n: 'MS-PORTAL01', x: 40, y: 13, p: 2, r: 1, t: 'Portal de clientes de Medisync, la aseguradora médica ficticia.', d: [['Sistema', 'Contenedor'], ['Red', 'Hosting'], ['Flags', '1']] },
    { n: 'MS-DB01', x: 48, y: 13, p: 2, r: 2, t: 'Base de datos de Medisync.', d: [['Sistema', 'Contenedor'], ['Red', 'Hosting'], ['Flags', '1']] },
    { n: 'AE-OPS01', x: 56, y: 13, p: 2, r: 3, t: 'Consola de operaciones de AetherIndustrial, la empresa industrial ficticia.', d: [['Sistema', 'Contenedor'], ['Red', 'Hosting'], ['Flags', '1']] },
    { n: 'FS01', x: 62, y: 70, p: 3, t: 'Servidor de archivos del dominio.', d: [['Sistema', 'Windows Server 2025'], ['Red', 'Servidores'], ['Flags', '2']] },
    { n: 'WS01', x: 79, y: 40, p: 4, t: 'Puesto de trabajo de un empleado.', d: [['Sistema', 'Windows 10'], ['Red', 'Usuarios'], ['Flags', '3']] },
    { n: 'DC01', x: 94, y: 20, p: 5, t: 'Controlador de dominio. Quien llega aquí, controla la red.', d: [['Sistema', 'Windows Server 2025'], ['Red', 'Servidores'], ['Flags', '3']] }
  ];
  function ver(m) {
    tramos.forEach(function (t, i) { t.classList.toggle('viva', i < m.p); });
    ramas.forEach(function (t, i) { t.classList.toggle('viva', i === m.r); });
    MAQ.forEach(function (o) { o.b.classList.toggle('activa', o === m); o.b.classList.toggle('viva', o === m || (o.r === undefined && o.p <= m.p)); });
    ficha.innerHTML = '<b>' + m.n + '</b><p>' + m.t + '</p><dl>' + m.d.map(function (f) { return '<div><dt>' + f[0] + '</dt><dd>' + f[1] + '</dd></div>'; }).join('') + '</dl>';
  }
  MAQ.forEach(function (m) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'nodo' + (m.r !== undefined ? ' mini' : '');
    b.style.left = m.x + '%'; b.style.top = m.y + '%'; b.innerHTML = '<span>' + m.n + '</span>'; b.setAttribute('aria-label', m.n);
    ['pointerenter', 'focus', 'click'].forEach(function (ev) { b.addEventListener(ev, function () { ver(m); }); });
    m.b = b; plano.appendChild(b);
  });
  ver(MAQ[2]);

  /* ---------- Línea de tiempo enlazada con las filas ---------- */
  ['sep 2025', 'ene 2026', 'may 2026', 'sep 2026', 'ene 2027', 'may 2027'].forEach(function (t, i) { var s = document.createElement('span'); s.style.setProperty('--m', i * 4); s.textContent = t; $('.anios').appendChild(s); });
  function marcarEtapa(id) { $$('.etapa').forEach(function (e) { e.classList.toggle('on', e.dataset.id === id); }); }
  $$('.historial article[data-id]').forEach(function (r) {
    r.addEventListener('pointerenter', function () { marcarEtapa(r.dataset.id); });
    r.addEventListener('pointerleave', function () { marcarEtapa(null); });
  });
  $$('.etapa').forEach(function (e) {
    var id = e.dataset.id, fila = $('#trayectoria article[data-id="' + id + '"]'), destino = fila || $({ tenant0: '#proyecto', 'websec-labs': '#websec-labs', umbral: '#umbral' }[id] || '#logros');
    e.addEventListener('pointerenter', function () { marcarEtapa(id); if (fila) apuntar(fila); });
    e.addEventListener('pointerleave', function () { marcarEtapa(null); });
    e.addEventListener('click', function () { destino.scrollIntoView({ block: fila ? 'center' : 'start' }); });
  });

  /* ---------- Competencias ---------- */
  if (!raton) $('#competencias .entrada').textContent = 'Toca cada una para ver para qué la uso.';
  $$('.grupos article').forEach(function (g) {
    var uso = $('.uso', g), base = uso.textContent, bs = $$('button', g);
    function poner(b) { bs.forEach(function (x) { x.classList.toggle('on', x === b); }); uso.textContent = b ? b.dataset.uso : base; uso.classList.toggle('on', !!b); }
    bs.forEach(function (b) { ['pointerenter', 'focus', 'click'].forEach(function (ev) { b.addEventListener(ev, function () { poner(b); }); }); });
    if (raton) g.addEventListener('pointerleave', function () { poner(null); });
  });

  /* ---------- Menú ---------- */
  var enl = $$('.ruta a'), sec = enl.map(function (e) { return $(e.getAttribute('href')); }), ruta = $('.ruta');
  function situar() {
    var n = 0; sec.forEach(function (q, i) { if (q.getBoundingClientRect().top <= innerHeight * 0.4) n = i; });
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) n = sec.length - 1;
    ruta.style.setProperty('--avance', n / (sec.length - 1));
    enl.forEach(function (e, i) {
      e.classList.toggle('pasada', i < n);
      if (i === n) { if (!e.hasAttribute('aria-current')) { e.setAttribute('aria-current', 'true'); if (ruta.scrollWidth > ruta.clientWidth) ruta.scrollLeft = e.offsetLeft - ruta.clientWidth / 2 + e.offsetWidth / 2; } }
      else e.removeAttribute('aria-current');
    });
  }
  addEventListener('scroll', situar, { passive: true }); addEventListener('resize', situar); situar();

  /* ---------- Imágenes y correo ---------- */
  var visor = $('.visor');
  $$('[data-img]').forEach(function (b) { b.addEventListener('click', function () { var i = $('img', visor); i.src = b.dataset.img; i.alt = b.dataset.alt; visor.showModal(); }); });
  visor.addEventListener('click', function () { visor.close(); });
  $$('[data-copiar]').forEach(function (b) {
    var t = b.textContent;
    b.addEventListener('click', function () {
      var ok = function () { b.textContent = 'Correo copiado'; setTimeout(function () { b.textContent = t; }, 1800); };
      if (navigator.clipboard) navigator.clipboard.writeText(b.dataset.copiar).then(ok, function () { location.href = 'mailto:' + b.dataset.copiar; });
      else location.href = 'mailto:' + b.dataset.copiar;
    });
  });
})();
