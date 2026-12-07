/* ==========================================================
   Copy's Place — El gato del inicio
   - Versión moderna: gato estilizado (SVG, ya está en index.html)
   - Versión clásica: el MISMO gato en pixel art (se dibuja aquí con código)
   Reacciones: los ojos siguen al cursor, la cabeza se inclina, las orejas se mueven,
   se dilatan las pupilas si te acercas, ronronea al mantener pulsado, se ríe al tocarlo,
   bosteza si te quedas quieto y se duerme si te vas. Todo con clases CSS (css/hero.css).
   ========================================================== */
(function () {
  "use strict";
  var CP = window.CP;
  var art = CP.$("#hero-art");
  var svgVec = CP.$("#hero-cat");
  var svgPx = CP.$("#hero-cat-px");
  if (!art || !svgVec) return;
  var root = document.documentElement;

  /* ---------- Gato pixel art: el MISMO dibujo, convertido a cuadritos ----------
     Las formas son las mismas rutas que el SVG vectorial del index.html (con su contorno);
     aquí se "rasterizan" sobre una cuadrícula: 1 píxel = 6 unidades del dibujo grande. */
  function buildPixelCat(svg) {
    /* Gato "de bloques" (como los de Minecraft): cabeza cuadrada, cuerpo de caja, patas rectas y
       cola recta. Se arma sobre una cuadricula de 48x52 pixeles. */
    var W = 48, H = 52;
    var CLS = { k: "line", f: "fur", s: "stripe", m: "muz", e: "ear", w: "eye", p: "pupil", n: "nose", c: "collar", b: "bell", h: "sh" };
    function grid() { var g = []; for (var y = 0; y < H; y++) g.push(new Array(W)); return g; }
    function put(g, x, y, c) { if (x >= 0 && y >= 0 && x < W && y < H) g[y][x] = c; }
    function rect(g, x0, y0, x1, y1, c) { for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) put(g, x, y, c); }
    function box(g, x0, y0, x1, y1, c) { rect(g, x0, y0, x1, y1, "k"); rect(g, x0 + 1, y0 + 1, x1 - 1, y1 - 1, c); }
    function emit(g) {
      var out = "";
      for (var y = 0; y < H; y++) {
        var x = 0;
        while (x < W) {
          var c = g[y][x];
          if (!c) { x++; continue; }
          var x0 = x;
          while (x < W && g[y][x] === c) x++;
          out += '<rect class="c-' + CLS[c] + '" x="' + x0 + '" y="' + y + '" width="' + (x - x0) + '" height="1"/>';
        }
      }
      return out;
    }

    /* Sombra */
    var gs = grid(); rect(gs, 8, 49, 39, 50, "h");

    /* Cola: recta y levantada, con anillos */
    var gt = grid();
    box(gt, 35, 22, 39, 44, "f");
    [26, 31, 36, 41].forEach(function (y) { rect(gt, 36, y, 38, y + 1, "s"); });

    /* Cuerpo: caja con collar y cuatro patas */
    var gb = grid();
    box(gb, 14, 36, 35, 47, "f");
    rect(gb, 15, 37, 34, 38, "c"); rect(gb, 23, 38, 26, 41, "b");
    rect(gb, 24, 39, 25, 40, "k");
    [18, 22, 27, 31].forEach(function (x) { rect(gb, x, 42, x + 1, 44, "s"); });
    box(gb, 14, 45, 21, 48, "m"); box(gb, 28, 45, 35, 48, "m");
    rect(gb, 22, 45, 27, 47, "f"); rect(gb, 22, 47, 27, 47, "k");

    /* Cabeza: cuadrada, orejas de bloque, ojos que se mueven con el cursor */
    var gh = grid();
    box(gh, 12, 9, 17, 16, "f"); box(gh, 32, 9, 37, 16, "f");
    rect(gh, 14, 11, 15, 14, "e"); rect(gh, 34, 11, 35, 14, "e");
    box(gh, 11, 14, 38, 35, "f");
    rect(gh, 24, 15, 25, 19, "s"); rect(gh, 19, 15, 20, 17, "s"); rect(gh, 29, 15, 30, 17, "s");
    rect(gh, 12, 22, 13, 24, "s"); rect(gh, 36, 22, 37, 24, "s");
    rect(gh, 19, 28, 30, 34, "m");
    rect(gh, 23, 28, 26, 29, "n");
    rect(gh, 24, 31, 25, 33, "k");
    rect(gh, 21, 33, 23, 33, "k"); rect(gh, 26, 33, 28, 33, "k");

    function eyeG(side, ox) {
      var oy = 21, ge = grid(), gp = grid(), gx = grid(), gz = grid();
      rect(ge, ox, oy, ox + 3, oy + 2, "w");
      rect(gp, ox + (side === "l" ? 2 : 0), oy, ox + (side === "l" ? 3 : 1), oy + 2, "p");
      rect(gx, ox, oy + 2, ox, oy + 2, "k"); rect(gx, ox + 1, oy + 1, ox + 2, oy + 1, "k"); rect(gx, ox + 3, oy + 2, ox + 3, oy + 2, "k");
      rect(gz, ox, oy + 1, ox + 3, oy + 1, "k");
      return '<g class="eye ' + side + '"><g class="open"><g class="sclera">' + emit(ge) + '</g><g class="pupil">' + emit(gp) + '</g></g>' +
        '<g class="happy">' + emit(gx) + '</g><g class="sleepy">' + emit(gz) + "</g></g>";
    }
    var go = grid(); rect(go, 22, 32, 27, 34, "p"); rect(go, 23, 34, 26, 34, "n");
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    svg.setAttribute("shape-rendering", "crispEdges");
    svg.innerHTML =
      '<g class="hc-shadow">' + emit(gs) + "</g>" +
      '<g class="hc-tail">' + emit(gt) + "</g>" +
      '<g class="hc-body">' + emit(gb) + "</g>" +
      '<g class="hc-head">' + emit(gh) + '<g class="hc-ear l"></g><g class="hc-ear r"></g>' + eyeG("l", 16) + eyeG("r", 30) +
      '<g class="mouth-smile"></g><g class="mouth-open">' + emit(go) + "</g></g>";
  }
  if (svgPx) buildPixelCat(svgPx);

  /* ---------- Ojos que siguen al cursor ---------- */
  var eyes = [];
  [svgVec, svgPx].forEach(function (svg) {
    if (!svg) return;
    var isPx = svg === svgPx;
    var max = parseFloat(svg.getAttribute("data-max")) || 6;
    CP.$$(".eye", svg).forEach(function (el) {
      eyes.push({ sclera: el.querySelector(".sclera"), pupil: el.querySelector(".pupil"), x: 0, y: 0, max: max, snap: isPx });
    });
  });

  var mouse = null, lastMove = 0, visible = true, running = false, glanceT = 0;
  var tilt = 0, near = false;

  function activeSvg() { return svgPx && svgPx.getBoundingClientRect().width > 0 ? svgPx : svgVec; }
  function glanceAround() {
    var r = activeSvg().getBoundingClientRect();
    mouse = { x: r.left + r.width / 2 + (Math.random() - 0.5) * 560, y: r.top + r.height / 2 + (Math.random() - 0.5) * 380 };
  }

  window.addEventListener("pointermove", function (e) {
    mouse = { x: e.clientX, y: e.clientY };
    lastMove = performance.now();
    wake();
    start();
  }, { passive: true });

  function frame() {
    running = false;
    if (!visible) return;
    var moving = false;

    eyes.forEach(function (eye) {
      var r = eye.sclera.getBoundingClientRect();
      if (!r.width) return;                   // ese gato está oculto (otra versión)
      var tx = 0, ty = 0;
      if (mouse && !art.classList.contains("is-sleep")) {
        var dx = mouse.x - (r.left + r.width / 2), dy = mouse.y - (r.top + r.height / 2);
        var d = Math.hypot(dx, dy) || 1, k = Math.min(d / 140, 1) * eye.max;
        tx = (dx / d) * k; ty = (dy / d) * k;
      }
      if (eye.snap) { eye.x = Math.round(tx); eye.y = Math.round(ty); }
      else {
        var ease = CP.reduceMotion ? 1 : 0.16;
        eye.x += (tx - eye.x) * ease; eye.y += (ty - eye.y) * ease;
        if (Math.abs(tx - eye.x) > 0.02 || Math.abs(ty - eye.y) > 0.02) moving = true;
      }
      eye.pupil.setAttribute("transform", "translate(" + eye.x.toFixed(2) + " " + eye.y.toFixed(2) + ")");
    });

    /* Cabeza inclinada hacia el cursor y pupilas dilatadas si está cerca */
    if (mouse) {
      var a = art.getBoundingClientRect();
      if (a.width) {
        var cx = a.left + a.width / 2, cy = a.top + a.height * 0.4;
        var nt = Math.max(-1, Math.min(1, (mouse.x - cx) / 420)) * 6;
        if (Math.abs(nt - tilt) > 0.15) { tilt = nt; art.style.setProperty("--tilt", tilt.toFixed(1) + "deg"); }
        var n = Math.hypot(mouse.x - cx, mouse.y - cy) < Math.max(150, a.width * 0.55);
        if (n !== near) { near = n; art.classList.toggle("is-near", n); }
      }
    }

    if (moving) start();
    else if (!CP.reduceMotion) {
      clearTimeout(glanceT);
      glanceT = setTimeout(function () {
        if (performance.now() - lastMove > 3000 && !art.classList.contains("is-sleep")) glanceAround();
        start();
      }, 2600 + Math.random() * 1800);
    }
  }
  function start() {
    if (running) return;
    running = true;
    requestAnimationFrame(frame);
  }
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (en) {
      visible = en[0].isIntersecting;
      if (visible) { start(); idle(); twitch(); }
    }).observe(art);
  }
  start();

  /* ---------- Estados con clases ---------- */
  var timers = {};
  function flag(cls, ms) {
    art.classList.add(cls);
    clearTimeout(timers[cls]);
    timers[cls] = setTimeout(function () { art.classList.remove(cls); }, ms);
  }
  function quiet() { return root.getAttribute("data-season") === "memorial"; }
  function syncQuiet() { art.classList.toggle("is-quiet", quiet()); }
  syncQuiet();

  /* Cambios de tema/temporada: se sorprende un momento */
  if ("MutationObserver" in window) {
    new MutationObserver(function (list) {
      syncQuiet();
      if (list.some(function (m) { return m.attributeName === "data-theme"; })) flag("is-wow", 900);
    }).observe(root, { attributes: true, attributeFilter: ["data-season", "data-theme"] });
  }

  /* Corazoncitos (vectoriales o pixel, según la versión) */
  var HEART = '<svg class="hv" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21C5 15 2 11.500 2 8a5 5 0 0 1 10-1 5 5 0 0 1 10 1c0 3.500-3 7-10 13z"/></svg>' +
    '<svg class="hp" viewBox="0 0 7 6" shape-rendering="crispEdges" aria-hidden="true"><rect x="1" width="2" height="1"/><rect x="4" width="2" height="1"/><rect y="1" width="7" height="2"/><rect x="1" y="3" width="5" height="1"/><rect x="2" y="4" width="3" height="1"/><rect x="3" y="5" width="1" height="1"/></svg>';
  function hearts(n) {
    if (quiet() || CP.reduceMotion) return;
    var live = art.querySelectorAll(".hc-heart").length;
    for (var i = 0; i < n && live + i < 8; i++) {
      var h = document.createElement("i");
      h.className = "hc-heart";
      h.style.setProperty("--x", 34 + Math.random() * 32 + "%");
      h.style.setProperty("--dx", Math.round(Math.random() * 90 - 45) + "px");
      h.style.animationDelay = i * 110 + "ms";
      h.innerHTML = HEART;
      h.addEventListener("animationend", function (e) { e.currentTarget.remove(); });
      art.appendChild(h);
    }
  }

  /* Orejas que se mueven solas de vez en cuando */
  var twT = 0;
  function twitch() {
    clearTimeout(twT);
    if (CP.reduceMotion) return;
    twT = setTimeout(function () {
      if (visible && !art.classList.contains("is-sleep")) {
        var ear = art.querySelector(".hc-ear." + (Math.random() < 0.5 ? "l" : "r"));
        if (ear) {
          ear.classList.remove("twitch"); void ear.getBoundingClientRect();
          ear.classList.add("twitch");
          setTimeout(function () { ear.classList.remove("twitch"); }, 600);
        }
      }
      twitch();
    }, 3500 + Math.random() * 5000);
  }
  twitch();

  /* Si te quedas quieto: bosteza, y después se duerme. Cualquier movimiento lo despierta. */
  var idleT = 0, sleepT = 0, lastAct = performance.now();
  function idle() {
    clearTimeout(idleT); clearTimeout(sleepT);
    if (CP.reduceMotion) return;
    idleT = setTimeout(function () {
      if (!visible || art.classList.contains("is-purr")) { idle(); return; }
      flag("is-yawn", 2600);
      sleepT = setTimeout(function () {
        if (visible) art.classList.add("is-sleep");
      }, 14000);
    }, quiet() ? 9000 : 16000);
  }
  function wake() {
    lastAct = performance.now();
    if (art.classList.contains("is-sleep")) { art.classList.remove("is-sleep"); flag("is-wow", 700); }
    if (art.classList.contains("is-yawn")) art.classList.remove("is-yawn");
    idle();
  }
  ["keydown", "scroll", "touchstart"].forEach(function (ev) { window.addEventListener(ev, wake, { passive: true }); });
  idle();

  /* ---------- Clic, toque y mantener pulsado ---------- */
  var DOG = art.dataset.species === "dog";
  var HELLO = DOG ? ["¡Guau!", "¡Guau, guau!", "¡Hola, humano!", "Jeje, ¡otra vez!", "¿Jugamos?", "¡Buen día!", "¡Eso, ahí!"] : ["¡Miau!", "¡Prrr…!", "¡Miiiau!", "Mrrp?", "¡Hola, humano!", "Más, por favor.", "¿Violín o chelo? Mrrp.", "Prrrrr…", "¡Eso, ahí!"];
  var SOFT = ["Prrr… aquí estoy.", "Hoy me quedo a tu lado.", "Mrrp. Tranquilo.", "Prrr…"];
  var n = 0, hopT, held = false, holdT = 0, heartT = 0;

  function endHold() {
    clearTimeout(holdT); clearInterval(heartT);
    if (art.classList.contains("is-purr")) { art.classList.remove("is-purr"); setTimeout(function () { held = false; }, 60); }
  }
  art.addEventListener("pointerdown", function (e) {
    if (e.button > 0) return;
    held = false;
    clearTimeout(holdT);
    holdT = setTimeout(function () {
      held = true;
      art.classList.add("is-purr");
      hearts(2);
      heartT = setInterval(function () { hearts(1); }, 420);
      if (navigator.vibrate && !CP.reduceMotion) { try { navigator.vibrate(18); } catch (er) {} }
    }, 450);
  });
  ["pointerup", "pointercancel", "pointerleave"].forEach(function (ev) { art.addEventListener(ev, endHold); });

  function reaction(e) {
    wake();
    if (held) return;                        // el ronroneo ya fue la reacción
    art.classList.remove("hop"); void art.offsetWidth; art.classList.add("hop");
    clearTimeout(hopT);
    hopT = setTimeout(function () { art.classList.remove("hop"); }, 700);
    flag("is-happy", quiet() ? 1100 : 1500);
    hearts(quiet() ? 0 : 3);
    var list = quiet() ? SOFT : HELLO;
    CP.toast(list[n++ % list.length], 1800);
    if (CP.pet && CP.pet.tick) CP.pet.tick();       // suma al contador global de caricias
  }
  art.addEventListener("click", reaction);
  art.addEventListener("keydown", function (e) {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); art.click(); }
  });
})();
