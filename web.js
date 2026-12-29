(function () {
  var raiz = document.documentElement;

  // Tema claro u oscuro, recordado en este navegador
  var boton = document.querySelector('.tema');
  function pintar() {
    var claro = raiz.dataset.tema === 'claro';
    boton.textContent = claro ? 'Tema oscuro' : 'Tema claro';
    boton.setAttribute('aria-pressed', String(claro));
  }
  boton.addEventListener('click', function () {
    raiz.dataset.tema = raiz.dataset.tema === 'claro' ? 'oscuro' : 'claro';
    try { localStorage.setItem('tema', raiz.dataset.tema); } catch (e) {}
    pintar();
  });
  pintar();

  // Años de la línea de tiempo
  var anios = document.querySelector('.anios');
  for (var a = 2018; a <= 2027; a++) {
    var s = document.createElement('span');
    s.style.setProperty('--m', (a - 2018) * 12);
    s.textContent = a;
    anios.appendChild(s);
  }

  // Sección actual en el menú
  var enlaces = [].slice.call(document.querySelectorAll('.barra nav a'));
  var secciones = enlaces.map(function (e) { return document.querySelector(e.getAttribute('href')); });
  function marcar() {
    var actual = -1, linea = innerHeight * 0.35;
    secciones.forEach(function (s, i) { if (s.getBoundingClientRect().top <= linea) actual = i; });
    if (innerHeight + scrollY >= document.body.scrollHeight - 4) actual = secciones.length - 1;
    enlaces.forEach(function (e, i) {
      if (i === actual) {
        if (!e.hasAttribute('aria-current')) {
          e.setAttribute('aria-current', 'true');
          var nav = e.parentNode;
          nav.scrollLeft = e.offsetLeft - nav.offsetLeft - nav.clientWidth / 2 + e.offsetWidth / 2;
        }
      } else e.removeAttribute('aria-current');
    });
  }
  addEventListener('scroll', marcar, { passive: true });
  addEventListener('resize', marcar);
  marcar();

  // Capturas ampliadas
  var visor = document.querySelector('.visor'), grande = visor.querySelector('img');
  document.querySelectorAll('.ampliar').forEach(function (b) {
    b.addEventListener('click', function () {
      var i = b.querySelector('img');
      grande.src = i.src; grande.alt = i.alt;
      visor.showModal();
    });
  });
  visor.addEventListener('click', function () { visor.close(); });
})();
