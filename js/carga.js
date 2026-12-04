// Pantalla de carga: un orbe de manchas (MorphOrb, pasado de React a JavaScript sin librerias) y el nombre.
// Funciona como la de Juventud Digital: se ve desde el primer pintado, espera a que la pagina este lista de
// verdad (evento load y el retrato listo para reproducirse sin cortes) y, como mucho 7 s despues, el orbe se
// recoge y vuela al logo de arriba a la izquierda mientras el fondo se desvanece. La portada arranca su
// entrada en ese momento (window.__carga), asi el retrato ya no empieza antes de haberse descargado.
// Es un script clasico, sin modulo, para que corra antes que main.js.
(function () {
  var d = document.documentElement;
  var root = document.querySelector('.loader');
  var ok, fin = new Promise(function (r) { ok = r; });
  window.__carga = fin;

  // Retrato: version ligera en movil y, si el navegador avisa de que no lo reproduce con fluidez
  // (VP9 con transparencia decodificado por software en un movil viejo), se queda la imagen fija.
  var video = document.querySelector('.hero-video');
  var movil = matchMedia('(max-width: 760px) and (orientation: portrait), (max-aspect-ratio: 4/5)').matches;
  var videoListo = Promise.resolve();
  if (video) {
    if (movil && video.dataset.srcM) video.src = video.dataset.srcM;
    var mc = navigator.mediaCapabilities;
    var fluido = mc && mc.decodingInfo ? mc.decodingInfo({ type: 'file', video: { contentType: 'video/webm; codecs="vp09.00.10.08"', width: movil ? 450 : 720, height: movil ? 800 : 1280, bitrate: movil ? 700000 : 1500000, framerate: 24 } })
      .then(function (r) { return r.supported && r.smooth; }).catch(function () { return true; }) : Promise.resolve(true);
    videoListo = fluido.then(function (s) {
      if (!s) { video.dataset.lento = '1'; return; }
      video.preload = 'auto';
      if (video.readyState >= 4) return;
      return new Promise(function (r) {
        video.addEventListener('canplaythrough', r, { once: true });
        video.addEventListener('error', r, { once: true });
      });
    });
  }

  if (!root || d.classList.contains('quick')) { ok(); return; }
  // desde aqui el JS manda: se apaga el seguro de CSS (la carga se ocultaba sola a los 9 s)
  root.style.animation = 'none';
  d.classList.add('cargando');
  root.classList.add('ld-on');
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var t0 = performance.now();

  // ---------- Orbe (MorphOrb) ----------
  var N = 16;
  var mix = function (a, b, t) { return a + (b - a) * t; };
  var trail = function (put, i0, n, path, head, span, r, taper) {
    var step = span / (n - 1);
    for (var j = 0; j < n; j++) {
      var k = j / (n - 1), a = path(head - step * j), b = path(head - step * (j + 1)), rr = r * (1 - taper * k);
      put(i0 + j, a[0], a[1], rr, (1.5 - 1.1 * k) * Math.min(1, Math.hypot(a[0] - b[0], a[1] - b[1]) / (rr * 1.77)));
    }
  };
  var ring = function (s) { return [0.4 * Math.cos(s), 0.4 * Math.sin(s)]; };
  var eight = function (s) { var q = 1 + Math.pow(Math.sin(s), 2); return [(0.52 * Math.cos(s)) / q, (0.52 * Math.sin(s) * Math.cos(s)) / q]; };
  var FORMAS = [
    function eclipse(t, e, put) { put(0, 0, 0, 0.15, 0.85); trail(put, 1, 15, ring, t * 1.3, mix(1.4, 4.6, e), 0.11, 0.15); },
    function infinito(t, e, put) { var sp = mix(0.5, 1.5, e); trail(put, 0, 8, eight, t, sp, 0.12, 0.4); trail(put, 8, 8, eight, t + Math.PI, sp, 0.12, 0.4); },
    function atomo(t, e, put) {
      put(0, 0, 0, 0.14, 0.9);
      for (var k = 0; k < 3; k++) (function (k) {
        var c = Math.cos(k * Math.PI / 3), s = Math.sin(k * Math.PI / 3);
        var orb = function (a) { return [0.46 * Math.cos(a) * c - 0.16 * Math.sin(a) * s, 0.46 * Math.cos(a) * s + 0.16 * Math.sin(a) * c]; };
        trail(put, 1 + k * 5, 5, orb, t * (1.5 + 0.25 * k) + k * 2.1, mix(0.35, 0.9, e), 0.08, 0.3);
      })(k);
    },
  ];
  // estados del orbe: mientras carga piensa; al terminar se recoge con un pulso (success)
  var EST = { piensa: [1.6, 1, 1.1, 0, 0.15], listo: [0.3, 0, 1.25, 0.8, 0] }; // velocidad, energia, ganancia, recogida, reaccion
  // rampa de color construida alrededor del azul del nombre (#2b5bff): brillo, cuerpo, caliente, nucleo
  var COL = [0.106, 0.165, 0.62, 0.169, 0.357, 1, 0.478, 0.663, 1, 0.925, 0.953, 1];

  var cv = root.querySelector('.ld-orb');
  // en modo ligero (televisores, equipos justos) el orbe va con el disco CSS de reserva
  var gl = cv && !reduce && !document.documentElement.classList.contains('ligero') && cv.getContext('webgl', { premultipliedAlpha: true, antialias: false });
  var pinta = null, raf = 0;
  if (gl) {
    var VERT = 'attribute vec2 a;varying vec2 v;void main(){v=a;gl_Position=vec4(a,0.0,1.0);}';
    var FRAG = 'precision mediump float;varying vec2 v;uniform vec4 uB[16];uniform vec3 uC[4];uniform float uT,uGrain,uGlow;' +
      'float field(vec2 p){float f=0.0;for(int i=0;i<16;i++){vec2 q=p-uB[i].xy;f+=uB[i].w*exp(-dot(q,q)/(uB[i].z*uB[i].z));}return f;}' +
      'vec3 ramp(float x){vec3 c=mix(uC[0],uC[1],smoothstep(0.35,0.75,x));c=mix(c,uC[2],smoothstep(0.75,1.15,x));return mix(c,uC[3],smoothstep(1.15,1.7,x));}' +
      'void main(){float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233))+uT)*43758.5453)-0.5;float f=field(v)*(1.0+n*uGrain);' +
      'float a=smoothstep(mix(0.3,0.02,uGlow),0.55,f);gl_FragColor=vec4(ramp(f)*a,a)*smoothstep(1.0,0.85,length(v));}';
    var prog = gl.createProgram();
    [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]].forEach(function (p) {
      var s = gl.createShader(p[0]); gl.shaderSource(s, p[1]); gl.compileShader(s); gl.attachShader(prog, s);
    });
    gl.bindAttribLocation(prog, 0, 'a');
    gl.linkProgram(prog);
    if (gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      var uB = gl.getUniformLocation(prog, 'uB[0]'), uC = gl.getUniformLocation(prog, 'uC[0]');
      var uT = gl.getUniformLocation(prog, 'uT'), uGr = gl.getUniformLocation(prog, 'uGrain'), uGl = gl.getUniformLocation(prog, 'uGlow');
      gl.uniform3fv(uC, new Float32Array(COL));
      gl.uniform1f(uGr, 0.25);
      gl.uniform1f(uGl, 0.7);
      pinta = function (b, T) {
        gl.viewport(0, 0, cv.width, cv.height);
        gl.uniform4fv(uB, b);
        gl.uniform1f(uT, T % 1);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      };
    }
  }
  if (!pinta) root.classList.add('ld-sin-gl'); // sin WebGL: un disco con degradado en CSS

  var estado = 'piensa';
  if (pinta) {
    var tgt = new Float32Array(N * 4), cur = new Float32Array(N * 4), vel = new Float32Array(N * 4), out = new Float32Array(N * 4);
    var P = EST.piensa.slice(), ph = 0, pulso = 0, primero = true, last = t0;
    var mx = 9, my = 9, sx = 9, sy = 9;
    var put = function (i, x, y, r, w) { tgt[i * 4] = x; tgt[i * 4 + 1] = y; tgt[i * 4 + 2] = r; tgt[i * 4 + 3] = w; };
    var mueve = function (e) {
      var b = cv.getBoundingClientRect();
      mx = ((e.clientX - b.left) / b.width) * 2 - 1;
      my = 1 - ((e.clientY - b.top) / b.height) * 2;
    };
    addEventListener('pointermove', mueve);
    var cuadro = function (now) {
      raf = requestAnimationFrame(cuadro);
      var dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      var ease = function (r) { return primero ? 1 : 1 - Math.exp(-dt * r); };
      var E = EST[estado];
      for (var k = 0; k < 5; k++) P[k] += (E[k] - P[k]) * ease(5);
      pulso *= Math.exp(-dt * 3);
      ph += dt * P[0];
      tgt.fill(0);
      // cambia de forma cada 1,3 s: los muelles funden una en otra
      FORMAS[Math.max(0, Math.floor((now - t0) / 1300)) % FORMAS.length](ph, P[1], put);
      for (var i = 0; i < N * 4; i++) {
        if (primero) cur[i] = tgt[i];
        var kk = 90 + 70 * ((i >> 2) / N);
        vel[i] += (kk * (tgt[i] - cur[i]) - 1.3 * Math.sqrt(kk) * vel[i]) * dt;
        cur[i] += vel[i] * dt;
      }
      var total = 0;
      for (i = 0; i < N; i++) total += Math.max(0, cur[i * 4 + 3]);
      var lv = 0.5 + 0.5 * Math.sin(now / 500);
      var squash = mix(1, Math.min(1, 2.2 / Math.max(total, 0.001)), P[3]);
      var sc = 1 + P[4] * lv * 0.22 + pulso * 0.2, gain = (P[2] + P[4] * lv * 0.35 + pulso * 0.5) * squash;
      sx += (mx - sx) * ease(8);
      sy += (my - sy) * ease(8);
      var pull = 0.35 * Math.max(0, 1 - Math.hypot(sx, sy) / 2.2);
      for (i = 0; i < N; i++) {
        var j = i * 4, x = cur[j] * (1 - P[3]) * sc, y = cur[j + 1] * (1 - P[3]) * sc, dx = sx - x, dy = sy - y;
        var f = pull * Math.exp(-(dx * dx + dy * dy) / 0.6);
        out[j] = x + dx * f;
        out[j + 1] = y + dy * f;
        out[j + 2] = Math.max(0.001, cur[j + 2] * sc * (1 + P[3] * 0.4));
        out[j + 3] = Math.max(0, cur[j + 3]) * gain;
      }
      primero = false;
      // resolucion de pantalla hasta 1,5x: el orbe es suave y no gana nada con mas pixeles
      var px = Math.round(cv.clientWidth * Math.min(devicePixelRatio, 1.5));
      if (px && cv.width !== px) cv.width = cv.height = px;
      pinta(out, now / 1000);
    };
    raf = requestAnimationFrame(cuadro);
  }

  // ---------- Espera ----------
  var MIN = 1400, MAX = 7000;
  var cargada = new Promise(function (r) { document.readyState === 'complete' ? r() : addEventListener('load', r, { once: true }); });
  var minimo = new Promise(function (r) { setTimeout(r, MIN); });
  var tope = new Promise(function (r) { setTimeout(r, MAX); });
  Promise.race([Promise.all([cargada, videoListo, minimo, document.fonts ? document.fonts.ready : 0]), tope]).then(salir);

  // ---------- Salida: el orbe se recoge y vuela al logo ----------
  function salir() {
    estado = 'listo';
    pulso = 1;
    var DUR = reduce ? 200 : 900;
    var logo = document.querySelector('.top .brand img');
    var o = cv && cv.getBoundingClientRect();
    var l = logo && logo.getBoundingClientRect();
    setTimeout(function () {
      root.classList.add('ld-off');
      // la portada entra por debajo mientras el fondo se va (window.__carga)
      d.classList.remove('cargando');
      ok();
      if (cv && o && l && l.width && !reduce && cv.animate) {
        var dx = l.left + l.width / 2 - (o.left + o.width / 2), dy = l.top + l.height / 2 - (o.top + o.height / 2);
        var s = (l.width * 2.2) / o.width;
        cv.animate([
          { transform: 'translate(0,0) scale(1)', opacity: 1 },
          { transform: 'translate(' + dx * 0.25 + 'px,' + dy * 0.75 + 'px) scale(' + (0.5 + s * 0.5) + ')', opacity: 1, offset: 0.5 },
          { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + s + ')', opacity: 0 },
        ], { duration: DUR, easing: 'cubic-bezier(0.49, -0.01, 0.09, 1)', fill: 'forwards' });
      }
      setTimeout(function () {
        cancelAnimationFrame(raf);
        removeEventListener('pointermove', mueve);
        root.remove();
        var x = gl && gl.getExtension('WEBGL_lose_context');
        if (x) x.loseContext();
      }, DUR + 450);
    }, reduce ? 0 : 380);
  }
})();
