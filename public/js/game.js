/* ==========================================================
   Copy's Place — Nueve Vidas (plataformas)
   Un plataformero lateral con el gato: corre, salta, recoge peces y ovillos,
   pisa ratones, esquiva aspiradoras y charcos (¡el agua!), rebota en pepinos
   y llega a la camita al final de cada nivel. Nueve vidas.
   Controles: ← → / A D mover · Espacio ↑ W saltar (mantén = más alto) · P pausa · R reiniciar nivel.
   En móvil: botones en pantalla.
   - Moderna: dibujo suave con los colores de la paleta activa (Material).
   - Clásica: el mismo juego en píxeles de verdad.
   BASE: los niveles son texto (ver LEVELS más abajo) para dibujar encima: añade niveles, enemigos o
   tiles nuevos tocando solo ese mapa y las funciones draw*.
   El juego va por su cuenta (window.CatRunner); si existe CP, guarda el récord y da logros.
   ========================================================== */
(function () {
  "use strict";
  /* ---------- Mapas de los niveles ---------- */
var L1 = [
"................................................................................................",
"................................................................................................",
"......................................ffff......................................................",
"......................................====......................................................",
"..................................................................o.............................",
"............f...................................................................................",
"............B..........fffff..ff.................................BBB...fff......................",
".............................====...............................................................",
"..P...ffff........m.................u.........c....ww.......v..................mfff.m.......>...",
"########################...############################################...######################",
"########################...############################################...######################"
];
var L2 = [
"........................................................................................................",
"........................................................................................................",
".............................................fff.........................of.............................",
".............................................===........................====............................",
"........................................................................................................",
".................o......................................................................................",
"...........fff..===............BB...fff........................................fffffffffff..............",
"...........===.........................................====..................................===........",
"..P..ffff.............m....m........ww.....u........c.......v...ww....u.........m...m...m...........>...",
"####################..##################...#################################...##################..#####",
"####################..##################...#################################...##################..#####"
];
var L3 = [
"................................................................................................................",
"................................................................................................................",
".................................o..................................................ffff........................",
"................................===.................................................====........................",
"........................ff......................................................................................",
"........................==...................................f..................................................",
".....................==..................................f..===..f..............................................",
"..................==....................................===.....===.............................................",
"..P..fff..m...v...............u.........c..ww...m...m...................v.....m...u.........ww...fffffff....>...",
"######################################################..###########...###################..#####################",
"######################################################..###########...###################..#####################"
];

  var W = 320, H = 176, TS = 16, ROWS = 11, MAXLIVES = 9;
  var root = document.documentElement;

  /* ---------- Niveles (texto): # suelo · = plataforma · B caja de cartón · P inicio · f pez · o ovillo (vida extra)
     m ratón · v aspiradora · w charco · u pepino (trampolín) · c rascador (punto de control) · > camita (meta) ---------- */
  var LEVELS = [
    { name: "El jardín", theme: "day", map: L1 },
    { name: "Los tejados", theme: "dusk", map: L2 },
    { name: "Azotea de noche", theme: "night", map: L3 }
  ];

  /* Los niveles viven en js/levels.js (window.NV_LEVELS); aquí queda una copia mínima por si no carga. */
  if (window.NV_LEVELS && window.NV_LEVELS.length) LEVELS = window.NV_LEVELS;

  function cs(name, fb) { var v = getComputedStyle(root).getPropertyValue(name).trim(); return v || fb; }
  function isClassic() { return true; }   // Nueve Vidas es siempre pixel art de 8 bits
  /* Paleta fija de 8 bits (el gato conserva su naranja) */
  function palette() {
    return { bg: "#fbeedd", ink: "#2a1a38", soft: "#d8c2b8", fur: "#f0994a", stripe: "#c26a22", line: "#3a2112", ear: "#f7bfa0", muz: "#ffe8d0", nose: "#c2566b",
      collar: "#d9473f", bell: "#f4c542", a: "#c2561a", b: "#5a8f29", c: "#7a5a8a", box: "#c9955c", boxl: "#dcae78", boxd: "#8a5b33" };
  }

  function mount(host, opt) {
    opt = opt || {};
    var canvas = document.createElement("canvas");
    canvas.className = "cr-canvas";
    canvas.setAttribute("aria-label", "Nueve Vidas, juego de plataformas: muévete con las flechas, salta con Espacio, recoge peces y llega a la camita");
    canvas.setAttribute("role", "img");
    host.appendChild(canvas);
    var pad = null;
    if (opt.pad !== false && (opt.pad === true || (window.matchMedia && matchMedia("(pointer: coarse)").matches))) {
      pad = document.createElement("div"); pad.className = "cr-pad";
      pad.innerHTML = '<div class="cr-dir"><button type="button" data-k="l" aria-label="Izquierda">&#9664;</button><button type="button" data-k="r" aria-label="Derecha">&#9654;</button></div><button type="button" class="cr-jump" data-k="j" aria-label="Saltar">SALTAR</button>';
      host.appendChild(pad);
    }
    var ctx = canvas.getContext("2d");
    var P = palette(), classic = isClassic(), K = 1, running = false, raf = 0, last = 0, acc = 0, destroyed = false;

    /* ---------- Estado ---------- */
    var state = "title";            // title | play | dead | win | end
    var li = 0, map = [], COLS = 0, mice = [], vacs = [], items = [], pads = [], posts = [], goal = null, bumps = {};
    var p = { x: 0, y: 0, w: 12, h: 13, vx: 0, vy: 0, face: 1, ground: false, air: true, coyote: 0, buf: 0, inv: 0, anim: 0 };
    var cat = p;                    // el dibujo del gato lee cat.air
    var keys = { l: false, r: false, j: false };
    var lives = MAXLIVES, fishN = 0, fishTotal = 0, score = 0, hi = opt.hi || 0, newHi = false, frame = 0, tFrames = 0;
    var cam = 0, camT = 0, spawn = { x: 0, y: 0 }, intro = 0, paused = false, flash = 0, shake = 0, deadAt = 0, pops = [], dust = [];
    var stars = [], clouds = [];

    function size() {
      classic = isClassic();
      var aw = host.clientWidth || 600, ah = opt.availH ? opt.availH() : 99999, sc = opt.getScale ? opt.getScale() : 0;
      var w;
      if (sc > 0) w = W * sc;
      else if (aw >= W * 2) w = W * Math.max(1, Math.min(4, Math.floor(aw / W), Math.floor(ah / H) || 1));
      else if (aw >= W) w = Math.min(aw, Math.floor(ah / H * W) || aw);
      else w = Math.max(240, aw);
      var dpr = Math.min(window.devicePixelRatio || 1, window.innerWidth < 700 ? 1.5 : 2);   // móvil: menos píxeles
      K = classic ? 1 : (w / W) * dpr;
      canvas.width = Math.round(W * K); canvas.height = Math.round(H * K);
      canvas.style.width = w + "px"; canvas.style.height = Math.round(w * H / W) + "px";
      canvas.style.imageRendering = classic ? "pixelated" : "auto";
      ctx.imageSmoothingEnabled = !classic;
      P = palette();
    }

    function loadLevel(i, keepStats) {
      li = i; var def = LEVELS[li];
      map = def.map.map(function (r) { return r.split(""); });
      COLS = map[0].length; mice = []; vacs = []; items = []; pads = []; posts = []; goal = null; bumps = {}; pops = []; dust = [];
      fishTotal = 0;
      for (var r = 0; r < ROWS; r++) for (var c = 0; c < COLS; c++) {
        var ch = map[r][c], x = c * TS, y = r * TS;
        if (ch === "P") { spawn = { x: x + 2, y: y + TS - p.h }; ch = "."; }
        else if (ch === "f") { items.push({ t: "fish", x: x + 3, y: y + 5, w: 9, h: 6, ph: c, got: false }); fishTotal++; ch = "."; }
        else if (ch === "o") { items.push({ t: "yarn", x: x + 2, y: y + 2, w: 12, h: 12, ph: c, got: false }); ch = "."; }
        else if (ch === "m") { mice.push({ x: x + 2, y: y + TS - 9, w: 12, h: 9, dir: -1, alive: true, sq: 0 }); ch = "."; }
        else if (ch === "v") { vacs.push({ x: x, y: y + TS - 14, w: 18, h: 14, dir: -1 }); ch = "."; }
        else if (ch === "u") { pads.push({ x: x + 2, y: y + 6, w: 12, h: 10, sq: 0 }); ch = "."; }
        else if (ch === "c") { posts.push({ x: x + 2, y: y - 8, w: 12, h: 24, on: false, rg: 0 }); ch = "."; }
        else if (ch === ">") { goal = { x: x - 4, y: y + 2, w: 24, h: 14 }; ch = "."; }
        map[r][c] = ch;
      }
      p.x = spawn.x; p.y = spawn.y; p.vx = p.vy = 0; p.face = 1; p.inv = 0; p.coyote = 0; p.buf = 0; p.anim = 0;
      cam = camT = 0; intro = 110; tFrames = 0; flash = 0; shake = 0;
      if (!keepStats) { fishN = 0; }
      stars = []; for (var s = 0; s < 40; s++) stars.push({ x: Math.random() * W, y: 4 + Math.random() * 90, t: Math.random() * 6 });
      clouds = []; for (var k = 0; k < 6; k++) clouds.push({ x: Math.random() * 520, y: 10 + Math.random() * 46, s: 0.8 + Math.random() * 0.8 });
    }
    function snd(n) { if (opt.sfx) opt.sfx(n); }
    function summary() { return { li: li, id: LEVELS[li].id || ("n" + li), name: LEVELS[li].name, fish: fishN, fishTotal: fishTotal, score: Math.floor(score), time: tFrames / 60, par: LEVELS[li].par || 0, lives: lives, hi: hi, last: li + 1 >= LEVELS.length }; }
    function newGame() { lives = MAXLIVES; score = 0; fishN = 0; newHi = false; loadLevel(0, false); state = "play"; }

    /* ---------- Entrada ---------- */
    function pressJump() {
      if (opt.external && state !== "play") return;
      if (state === "title") { newGame(); return; }
      if (state === "dead") { if (performance.now() - deadAt > 500) newGame(); return; }
      if (state === "win") { if (performance.now() - deadAt > 400) nextLevel(); return; }
      if (state === "end") { if (performance.now() - deadAt > 600) { state = "title"; loadLevel(0, false); } return; }
      p.buf = 7; keys.j = true;
    }
    function nextLevel() {
      if (li + 1 < LEVELS.length) { loadLevel(li + 1, true); state = "play"; }
      else { state = "end"; deadAt = performance.now(); finishRun(); if (opt.onEnd) opt.onEnd(summary()); }
    }
    function finishRun() {
      var s = Math.floor(score);
      if (s > hi) { hi = s; newHi = true; if (opt.onHi) opt.onHi(hi); }
      if (opt.onScore) opt.onScore(s);
    }
    var KMAP = { ArrowLeft: "l", a: "l", A: "l", ArrowRight: "r", d: "r", D: "r" };
    function onKey(e) {
      if (!opt.isOpen || !opt.isOpen()) return;
      var k = e.key;
      if (KMAP[k]) { e.preventDefault(); keys[KMAP[k]] = true; if (state === "title") pressJump(); }
      else if (k === " " || k === "ArrowUp" || k === "w" || k === "W") { e.preventDefault(); if (!e.repeat) pressJump(); }
      else if (k === "Escape" && opt.external) { if (opt.onPause) opt.onPause(); }
      else if (k === "p" || k === "P") { if (opt.external) { if (state === "play" && opt.onPause) opt.onPause(); } else if (state === "play") { paused = !paused; if (!paused) last = performance.now(); } }
      else if (k === "r" || k === "R") { if (state === "play") { lives = Math.max(1, lives); loseLife("reiniciar"); } }
    }
    function onKeyUp(e) {
      var k = e.key;
      if (KMAP[k]) keys[KMAP[k]] = false;
      else if (k === " " || k === "ArrowUp" || k === "w" || k === "W") keys.j = false;
    }
    document.addEventListener("keydown", onKey);
    document.addEventListener("keyup", onKeyUp);
    canvas.addEventListener("pointerdown", function (e) { e.preventDefault(); if (state !== "play") pressJump(); else if (!pad) pressJump(); });
    function padDown(e) { var b = e.target.closest("button[data-k]"); if (!b) return; e.preventDefault(); var k = b.dataset.k; if (k === "j") pressJump(); else keys[k] = true; b.classList.add("on"); }
    function padUp(e) { if (!pad) return; pad.querySelectorAll("button").forEach(function (b) { b.classList.remove("on"); }); keys.l = keys.r = keys.j = false; }
    if (pad) { pad.addEventListener("pointerdown", padDown); window.addEventListener("pointerup", padUp); window.addEventListener("pointercancel", padUp); }

    /* ---------- Física ---------- */
    function tileAt(c, r) { if (r < 0) return "."; if (r >= ROWS) return "."; if (c < 0 || c >= COLS) return "#"; return map[r][c]; }
    function solid(ch) { return ch === "#" || ch === "B" || ch === "b"; }
    function moveX(e, dx) {
      e.x += dx;
      var c0 = Math.floor(e.x / TS), c1 = Math.floor((e.x + e.w - 1) / TS), r0 = Math.floor(e.y / TS), r1 = Math.floor((e.y + e.h - 1) / TS);
      for (var r = r0; r <= r1; r++) for (var c = c0; c <= c1; c++) if (solid(tileAt(c, r))) {
        if (dx > 0) e.x = c * TS - e.w; else if (dx < 0) e.x = (c + 1) * TS;
        e.vx = 0; return true;
      }
      return false;
    }
    function moveY(e, dy) {
      var oldBottom = e.y + e.h; e.y += dy;
      var c0 = Math.floor(e.x / TS), c1 = Math.floor((e.x + e.w - 1) / TS), r0 = Math.floor(e.y / TS), r1 = Math.floor((e.y + e.h - 1) / TS);
      for (var r = r0; r <= r1; r++) for (var c = c0; c <= c1; c++) {
        var ch = tileAt(c, r);
        if (solid(ch)) {
          if (dy > 0) { e.y = r * TS - e.h; e.vy = 0; e.ground = true; }
          else if (dy < 0) { e.y = (r + 1) * TS; e.vy = 0; if (e === p && ch === "B") bumpBox(c, r); else if (e === p) bumps[c + "," + r] = 6; }
          return;
        } else if (ch === "=" && dy > 0 && oldBottom <= r * TS + 0.01) { e.y = r * TS - e.h; e.vy = 0; e.ground = true; return; }
      }
    }
    function bumpBox(c, r) {
      map[r][c] = "b"; bumps[c + "," + r] = 8;
      snd("fish"); fishN++; score += 10; pop(c * TS + 4, r * TS - 4, "+10"); burst(c * TS + 8, r * TS, 5);
    }
    function pop(x, y, t) { pops.push({ x: x, y: y, t: t, l: 44 }); }
    function burst(x, y, n) { for (var i = 0; i < n; i++) dust.push({ x: x, y: y, vx: (Math.random() - 0.5) * 1.6, vy: -0.4 - Math.random() * 1.1, l: 16 + Math.random() * 10 }); }
    function over(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; }

    function loseLife(why, knock) {
      if (state !== "play") return;
      lives--; shake = opt.reduceFx ? 0 : 10; snd(lives <= 0 ? "dead" : "hurt");
      if (lives <= 0) { state = "dead"; deadAt = performance.now(); finishRun(); if (opt.onDead) opt.onDead(summary()); return; }
      if (knock) { p.vy = -4.4; p.vx = -p.face * 1.6; p.inv = 100; }
      else {
        var cp = null; posts.forEach(function (q) { if (q.on) cp = q; });
        if (cp) { p.x = cp.x; p.y = cp.y + cp.h - p.h; } else { p.x = spawn.x; p.y = spawn.y; }
        p.vx = p.vy = 0; p.inv = 90; camT = Math.max(0, p.x - W * 0.4); flash = 10;
      }
    }

    function mobWalk(m, spd) {
      var ahead = m.dir > 0 ? m.x + m.w + 1 : m.x - 1, cx = Math.floor(ahead / TS);
      var rMid = Math.floor((m.y + m.h / 2) / TS), rFoot = Math.floor((m.y + m.h + 1) / TS);
      var wall = solid(tileAt(cx, rMid)), floor = solid(tileAt(cx, rFoot)) || tileAt(cx, rFoot) === "=";
      if (wall || !floor) m.dir = -m.dir; else m.x += m.dir * spd;
    }

    function step() {
      if (paused || state !== "play") { frame++; if (flash > 0) flash--; return; }
      frame++; tFrames++;
      if (intro > 0) intro--;
      if (flash > 0) flash--; if (shake > 0) shake--;
      /* movimiento horizontal */
      var dir = (keys.r ? 1 : 0) - (keys.l ? 1 : 0), MAXV = 1.8;
      if (dir) { p.vx += dir * (p.ground ? 0.28 : 0.2); p.face = dir; } else p.vx *= p.ground ? 0.78 : 0.94;
      p.vx = Math.max(-MAXV, Math.min(MAXV, p.vx));
      if (Math.abs(p.vx) < 0.02) p.vx = 0;
      moveX(p, p.vx);
      /* salto con «coyote time» y memoria de pulsación */
      if (p.ground) p.coyote = 6; else if (p.coyote > 0) p.coyote--;
      if (p.buf > 0) p.buf--;
      if (p.buf > 0 && p.coyote > 0) { p.vy = -6.4; p.coyote = 0; p.buf = 0; p.ground = false; burst(p.x + 6, p.y + p.h, 3); snd("jump"); }
      if (!keys.j && p.vy < -2.4) p.vy = -2.4;                  // salto corto si sueltas pronto
      p.vy = Math.min(6.6, p.vy + 0.36);
      p.ground = false; moveY(p, p.vy);
      p.air = !p.ground;
      if (p.ground && Math.abs(p.vx) > 0.3) { p.anim += Math.abs(p.vx) * 1.5; if ((frame & 7) === 0) burst(p.x + 3, p.y + p.h, 1); }
      if (p.inv > 0) p.inv--;
      /* se cae al vacío */
      if (p.y > ROWS * TS + 24) { pop(p.x, ROWS * TS - 20, "¡Cuidado!"); loseLife("caída"); if (state !== "play") return; }
      /* charcos: el agua, ¡puaj! */
      var c0 = Math.floor(p.x / TS), c1 = Math.floor((p.x + p.w - 1) / TS), rb = Math.floor((p.y + p.h - 1) / TS);
      for (var c = c0; c <= c1; c++) if (tileAt(c, rb) === "w" && p.y + p.h > rb * TS + 8) { if (p.inv <= 0) { pop(p.x, p.y - 6, "¡Agua!"); loseLife("agua", true); } }
      /* objetos */
      items.forEach(function (it) {
        it.ph += 0.1; if (it.got || !over(p, it)) return;
        it.got = true;
        snd(it.t === "fish" ? "fish" : "life");
        if (it.t === "fish") { fishN++; score += 10; pop(it.x, it.y, "+10"); burst(it.x + 4, it.y + 3, 3); }
        else { score += 50; if (lives < MAXLIVES) { lives++; pop(it.x - 6, it.y, "+1 vida"); } else pop(it.x - 6, it.y, "+50"); burst(it.x + 6, it.y + 6, 6); }
      });
      /* pepinos: ¡susto! */
      pads.forEach(function (q) {
        if (q.sq > 0) q.sq--;
        if (over(p, q) && p.vy >= -1) { p.vy = -9; p.ground = false; q.sq = 12; snd("spring"); pop(q.x - 4, q.y - 8, "¡MIAU!"); burst(q.x + 6, q.y, 4); }
      });
      posts.forEach(function (q) { if (q.rg > 0) q.rg--; if (!q.on && over(p, q)) { posts.forEach(function (o) { o.on = false; }); q.on = true; q.rg = 40; snd("check"); pop(q.x - 8, q.y - 4, "Guardado"); } });
      /* enemigos */
      mice.forEach(function (m) {
        if (!m.alive) { if (m.sq > 0) m.sq--; return; }
        mobWalk(m, 0.42);
        if (!over(p, m)) return;
        if (p.vy > 0.4 && (p.y + p.h) - m.y < 9) { m.alive = false; m.sq = 20; snd("stomp"); p.vy = keys.j ? -5.8 : -4.2; score += 20; pop(m.x, m.y - 6, "+20"); burst(m.x + 6, m.y + 4, 5); }
        else if (p.inv <= 0) loseLife("ratón", true);
      });
      vacs.forEach(function (v) { mobWalk(v, 0.3); if (over(p, v) && p.inv <= 0) { pop(p.x, p.y - 6, "¡Ruidoso!"); loseLife("aspiradora", true); } });
      if (state !== "play") return;
      /* meta */
      if (goal && over(p, goal)) {
        state = "win"; deadAt = performance.now(); var bonus = 100 + Math.max(0, 40 - Math.floor(tFrames / 60)) * 5; score += bonus; flash = opt.reduceFx ? 0 : 16; snd("win"); finishRun(); if (opt.onWin) opt.onWin(summary());
        if (opt.onTick) opt.onTick(Math.floor(score));
      }
      /* partículas y cámara */
      dust.forEach(function (d) { d.x += d.vx; d.y += d.vy; d.vy += 0.03; d.l--; });
      dust = dust.filter(function (d) { return d.l > 0; });
      pops.forEach(function (q) { q.y -= 0.45; q.l--; });
      pops = pops.filter(function (q) { return q.l > 0; });
      camT = Math.max(0, Math.min(COLS * TS - W, p.x + p.w / 2 - W * 0.42 + p.face * 18));
      cam += (camT - cam) * 0.12;
    }
    function loop(t) {
      raf = 0;
      if (destroyed) return;
      if (running && !document.hidden) {
        acc += Math.min(64, t - last); last = t;
        while (acc >= 1000 / 60) { acc -= 1000 / 60; step(); }
      } else last = t;
      draw();
      if (running) raf = requestAnimationFrame(loop);
    }

    /* ---------- Dibujo ---------- */
    function mix(c1, c2, t) {
      function p(c) { var m = /^#?([0-9a-f]{6})$/i.exec(c.trim()); if (!m) return null; var n = parseInt(m[1], 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
      var a = p(c1), b = p(c2); if (!a || !b) return t > 0.5 ? c2 : c1;
      return "rgb(" + a.map(function (v, i) { return Math.round(v + (b[i] - v) * t); }).join(",") + ")";
    }
    function R(x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); }
    function rr(x, y, w, h, r, fill, stroke, lw) {
      ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h);
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) { ctx.lineWidth = lw || 1.4; ctx.strokeStyle = stroke; ctx.stroke(); }
    }

    function drawCatPixel(x, y, f, pose) {
      // (x, y) = esquina inferior izquierda de las patas; 20×16 píxeles
      x = Math.round(x); y = Math.round(y);
      var L = P.line, F = P.fur, S = P.stripe;
      var top = y - 16;
      if (pose === "duck") {
        R(x + 1, top + 8, 17, 8, L); R(x + 2, top + 9, 15, 6, F);                    // cuerpo agachado
        R(x + 15, top + 6, 6, 7, L); R(x + 16, top + 7, 4, 5, F);                    // cabeza
        R(x + 15, top + 4, 2, 2, L); R(x + 19, top + 4, 2, 2, L); R(x + 16, top + 5, 1, 1, P.ear);
        R(x + 18, top + 8, 1, 1, L); R(x + 20, top + 10, 1, 1, P.nose);
        R(x + 5, top + 10, 2, 1, S); R(x + 10, top + 10, 2, 1, S);
        R(x + 13, top + 11, 2, 2, P.collar);
        R(x - 2 + ((f >> 2) & 1), top + 9, 4, 3, L); R(x - 1 + ((f >> 2) & 1), top + 10, 3, 1, F);
        R(x + 3 + ((f >> 2) & 1) * 2, top + 15, 3, 1, L); R(x + 12 - ((f >> 2) & 1) * 2, top + 15, 3, 1, L);
        return;
      }
      var w = (f >> 2) & 1;
      // cola
      R(x - 1, top + 4 - w, 2, 7 + w, L); R(x, top + 3 - w, 2, 2, L); R(x, top + 5 - w, 1, 5 + w, F);
      // cuerpo
      R(x + 2, top + 5, 13, 8, L); R(x + 3, top + 6, 11, 6, F);
      R(x + 5, top + 6, 1, 3, S); R(x + 8, top + 6, 1, 4, S); R(x + 11, top + 6, 1, 3, S);
      // cabeza + orejas
      R(x + 12, top + 2, 8, 8, L); R(x + 13, top + 3, 6, 6, F);
      R(x + 12, top, 3, 3, L); R(x + 17, top, 3, 3, L); R(x + 13, top + 1, 1, 1, P.ear); R(x + 18, top + 1, 1, 1, P.ear);
      R(x + 17, top + 5, 1, 2, L); R(x + 19, top + 7, 2, 1, L); R(x + 19, top + 6, 1, 1, P.nose);
      R(x + 16, top + 8, 4, 2, P.muz);
      // collar con cascabel
      R(x + 12, top + 9, 4, 2, P.collar); R(x + 13, top + 11, 2, 2, P.bell);
      // patas
      var air = cat.air;
      if (air) { R(x + 12, top + 13, 3, 3, L); R(x + 13, top + 13, 1, 2, F); R(x + 15, top + 12, 3, 2, L); R(x + 2, top + 13, 3, 3, L); R(x + 0, top + 12, 3, 2, L); }
      else if (w) { R(x + 12, top + 13, 3, 3, L); R(x + 13, top + 13, 1, 2, F); R(x + 3, top + 13, 3, 2, L); R(x + 4, top + 13, 1, 1, F); }
      else { R(x + 3, top + 13, 3, 3, L); R(x + 4, top + 13, 1, 2, F); R(x + 11, top + 13, 3, 2, L); R(x + 12, top + 13, 1, 1, F); }
    }
    function drawCatSoft(x, y, f, pose) {
      var w = (f >> 3) & 1, L = P.line, lw = 1.5;
      ctx.lineJoin = "round"; ctx.lineCap = "round";
      var top = y - 16;
      if (pose === "duck") {
        ctx.beginPath(); ctx.moveTo(x + 1, top + 12); ctx.quadraticCurveTo(x - 4, top + 5 + w * 2, x + 1, top + 4); ctx.lineWidth = 3.4; ctx.strokeStyle = L; ctx.stroke();
        ctx.lineWidth = 2; ctx.strokeStyle = P.fur; ctx.stroke();
        rr(x + 1, top + 8, 17, 8, 4, P.fur, L, lw);
        ctx.beginPath(); ctx.ellipse(x + 17, top + 11, 4.6, 4.2, 0, 0, 6.3); ctx.fillStyle = P.fur; ctx.fill(); ctx.strokeStyle = L; ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x + 14.5, top + 8.5); ctx.lineTo(x + 15.5, top + 5.5); ctx.lineTo(x + 18, top + 7.5); ctx.fillStyle = P.fur; ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(x + 18.5, top + 10.5, 0.9, 0, 6.3); ctx.fillStyle = L; ctx.fill();
        ctx.beginPath(); ctx.arc(x + 21, top + 12, 0.8, 0, 6.3); ctx.fillStyle = P.nose; ctx.fill();
        rr(x + 12.5, top + 12, 3, 2, 1, P.collar);
        return;
      }
      // cola
      ctx.beginPath(); ctx.moveTo(x + 2, top + 10); ctx.quadraticCurveTo(x - 6, top + 8, x - 3, top + 1 + w * 3); ctx.lineWidth = 4; ctx.strokeStyle = L; ctx.stroke();
      ctx.lineWidth = 2.4; ctx.strokeStyle = P.fur; ctx.stroke();
      // patas
      ctx.lineWidth = 3.6; ctx.strokeStyle = L;
      var air = cat.air, a = air ? 5 : (w ? 4 : -2), b = air ? -5 : (w ? -3 : 3);
      ctx.beginPath(); ctx.moveTo(x + 13, top + 11); ctx.lineTo(x + 13 + a, y - 1); ctx.moveTo(x + 5, top + 11); ctx.lineTo(x + 5 + b, y - 1); ctx.stroke();
      ctx.lineWidth = 2; ctx.strokeStyle = P.muz;
      ctx.beginPath(); ctx.moveTo(x + 13, top + 11); ctx.lineTo(x + 13 + a, y - 1); ctx.moveTo(x + 5, top + 11); ctx.lineTo(x + 5 + b, y - 1); ctx.stroke();
      // cuerpo
      ctx.beginPath(); ctx.ellipse(x + 9, top + 9, 8, 5.4, 0, 0, 6.3); ctx.fillStyle = P.fur; ctx.fill(); ctx.lineWidth = lw; ctx.strokeStyle = L; ctx.stroke();
      ctx.strokeStyle = P.stripe; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x + 5, top + 5); ctx.lineTo(x + 6, top + 8); ctx.moveTo(x + 9, top + 4.4); ctx.lineTo(x + 9.5, top + 8); ctx.stroke();
      // cabeza
      ctx.beginPath(); ctx.moveTo(x + 13, top + 4.5); ctx.lineTo(x + 13.8, top - 1); ctx.lineTo(x + 17, top + 2); ctx.moveTo(x + 18, top + 2); ctx.lineTo(x + 21, top - 1); ctx.lineTo(x + 21.5, top + 4.5);
      ctx.fillStyle = P.fur; ctx.fill(); ctx.lineWidth = lw; ctx.strokeStyle = L; ctx.stroke();
      ctx.beginPath(); ctx.ellipse(x + 17.2, top + 6, 5.4, 4.8, 0, 0, 6.3); ctx.fillStyle = P.fur; ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(x + 19, top + 7.8, 2.6, 1.9, 0, 0, 6.3); ctx.fillStyle = P.muz; ctx.fill();
      ctx.beginPath(); ctx.arc(x + 17.6, top + 5, 1.2, 0, 6.3); ctx.fillStyle = L; ctx.fill();
      ctx.beginPath(); ctx.arc(x + 17.9, top + 4.6, 0.4, 0, 6.3); ctx.fillStyle = "#fff"; ctx.fill();
      ctx.beginPath(); ctx.arc(x + 20.3, top + 6.8, 0.8, 0, 6.3); ctx.fillStyle = P.nose; ctx.fill();
      // collar y cascabel
      ctx.beginPath(); ctx.moveTo(x + 12.4, top + 9); ctx.quadraticCurveTo(x + 15, top + 11.4, x + 17.6, top + 9.6); ctx.lineWidth = 2.2; ctx.strokeStyle = P.collar; ctx.stroke();
      ctx.beginPath(); ctx.arc(x + 15, top + 11.7, 1.5, 0, 6.3); ctx.fillStyle = P.bell; ctx.fill(); ctx.lineWidth = 0.7; ctx.strokeStyle = L; ctx.stroke();
    }
    function drawFish(f) {
      var x = Math.round(f.x), y = Math.round(f.y + Math.sin(f.ph) * 1.6);
      if (classic) { R(x + 2, y + 1, 6, 3, P.line); R(x + 3, y + 2, 4, 1, P.a); R(x, y, 2, 5, P.line); R(x + 1, y + 1, 1, 3, P.a); R(x + 6, y + 2, 1, 1, P.bg); }
      else {
        ctx.beginPath(); ctx.ellipse(x + 5, y + 2.6, 3.8, 2.3, 0, 0, 6.3); ctx.fillStyle = P.a; ctx.fill(); ctx.lineWidth = 0.9; ctx.strokeStyle = P.line; ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x + 1.6, y + 2.6); ctx.lineTo(x - 1.4, y); ctx.lineTo(x - 1.4, y + 5.2); ctx.closePath(); ctx.fillStyle = P.a; ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(x + 7, y + 2.1, 0.55, 0, 6.3); ctx.fillStyle = P.bg; ctx.fill();
      }
    }
    function drawYarn(x, y, ph) {
      var cx = Math.round(x + 6), cy = Math.round(y + 6 + Math.sin(ph) * 1);
      if (classic) { R(cx - 5, cy - 4, 10, 8, P.line); R(cx - 4, cy - 5, 8, 10, P.line); R(cx - 4, cy - 4, 8, 8, P.collar); R(cx - 2, cy - 3, 1, 6, P.muz); R(cx + 1, cy - 3, 1, 5, P.muz); R(cx - 4, cy, 8, 1, P.muz); }
      else {
        ctx.beginPath(); ctx.arc(cx, cy, 5.6, 0, 6.3); ctx.fillStyle = P.collar; ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = P.line; ctx.stroke();
        ctx.strokeStyle = P.muz; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.arc(cx, cy, 3.6, 0.4, 2.6); ctx.moveTo(cx - 4, cy + 1); ctx.quadraticCurveTo(cx, cy - 4, cx + 4, cy + 2); ctx.stroke();
      }
    }
    function drawMouse(m) {
      var x = Math.round(m.x), y = Math.round(m.y), w = (frame >> 3) & 1, g = mix(P.soft, P.ink, 0.35);
      if (!m.alive) { if (m.sq <= 0) return; if (classic) { R(x, y + 7, 12, 2, P.line); R(x + 1, y + 7, 10, 1, g); } else { ctx.beginPath(); ctx.ellipse(x + 6, y + 8, 6.5, 1.6, 0, 0, 6.3); ctx.fillStyle = g; ctx.fill(); } return; }
      ctx.save(); if (m.dir > 0) { ctx.translate(x + 6, 0); ctx.scale(-1, 1); ctx.translate(-(x + 6), 0); }
      if (classic) { R(x, y + 3, 11, 6, P.line); R(x + 1, y + 4, 9, 4, g); R(x - 1, y + 2, 3, 4, P.line); R(x, y + 3, 1, 2, P.ear); R(x + 10, y + 5, 2, 2, P.line); R(x + 9, y + 5, 1, 1, P.nose); R(x + 11, y + 6, 1, 1, P.line); R(x + 8, y + 5, 1, 1, P.line); R(x + 8, y + 8 + w, 2, 1, P.line); }
      else {
        ctx.beginPath(); ctx.moveTo(x + 11, y + 7); ctx.quadraticCurveTo(x + 15, y + 4 + w * 2, x + 14, y + 8); ctx.lineWidth = 1; ctx.strokeStyle = P.nose; ctx.stroke();
        ctx.beginPath(); ctx.ellipse(x + 6, y + 6, 6, 3.6, 0, 0, 6.3); ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = P.line; ctx.stroke();
        ctx.beginPath(); ctx.arc(x + 2.4, y + 3.6, 2, 0, 6.3); ctx.fillStyle = P.ear; ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(x + 1, y + 6.4, 0.7, 0, 6.3); ctx.fillStyle = P.nose; ctx.fill();
        ctx.beginPath(); ctx.arc(x + 3.2, y + 5.4, 0.6, 0, 6.3); ctx.fillStyle = P.line; ctx.fill();
      }
      ctx.restore();
    }
    function drawVac(v) {
      var x = Math.round(v.x), y = Math.round(v.y), w = (frame >> 2) & 1;
      ctx.save(); if (v.dir > 0) { ctx.translate(x + 9, 0); ctx.scale(-1, 1); ctx.translate(-(x + 9), 0); }
      if (classic) { R(x + 2, y + 2, 15, 9, P.line); R(x + 3, y + 3, 13, 7, P.c); R(x + 3, y + 3, 13, 2, P.a); R(x, y + 8, 4, 4, P.line); R(x + 1, y + 9, 2, 2, P.soft); R(x + 4, y + 11, 4, 3, P.line); R(x + 13, y + 11, 4, 3, P.line); R(x - 2, y + 4 + w, 3, 1, P.soft); }
      else {
        rr(x + 2, y + 1, 15, 9.5, 3, P.c, P.line, 1.1); rr(x + 2.6, y + 1.6, 13.8, 3.2, 2, P.a);
        ctx.beginPath(); ctx.moveTo(x + 2, y + 7); ctx.quadraticCurveTo(x - 3, y + 7, x - 2, y + 11); ctx.lineWidth = 2.2; ctx.strokeStyle = P.line; ctx.stroke();
        ctx.beginPath(); ctx.arc(x + 6, y + 11.5, 2.4, 0, 6.3); ctx.arc(x + 14, y + 11.5, 2.4, 0, 6.3); ctx.fillStyle = P.line; ctx.fill();
        ctx.beginPath(); ctx.arc(x + 12, y + 6, 1.2, 0, 6.3); ctx.fillStyle = P.bell; ctx.fill();
        ctx.fillStyle = P.soft; ctx.globalAlpha = 0.6; ctx.fillRect(x - 5 - w, y + 7, 2, 1); ctx.globalAlpha = 1;
      }
      ctx.restore();
    }
    function drawCuke(q) {
      var x = Math.round(q.x), y = Math.round(q.y), sq = q.sq > 0 ? 3 : 0, G = "#5aa84a", Gd = "#2f6b2c";
      if (classic) { R(x, y + 3 + sq, 12, 6, P.line); R(x + 1, y + 4 + sq, 10, 4, G); R(x + 3, y + 5 + sq, 1, 1, Gd); R(x + 7, y + 6 + sq, 1, 1, Gd); }
      else { ctx.beginPath(); ctx.ellipse(x + 6, y + 6 + sq / 2, 6.4, 3.8 - sq / 3, 0, 0, 6.3); ctx.fillStyle = G; ctx.fill(); ctx.lineWidth = 1.1; ctx.strokeStyle = P.line; ctx.stroke(); ctx.fillStyle = Gd; ctx.fillRect(x + 3, y + 5, 1, 1); ctx.fillRect(x + 7, y + 7, 1, 1); }
    }
    function drawPost(q) {
      var x = Math.round(q.x), y = Math.round(q.y), sw = q.rg > 0 ? Math.sin(q.rg) * 1.5 : 0;
      if (classic) { R(x + 4, y + 2, 4, 22, P.line); R(x + 5, y + 3, 2, 20, P.box); R(x, y + 20, 12, 4, P.line); R(x + 1, y + 21, 10, 2, P.boxd); R(x + 5, y + 8, 2, 8, P.boxl); if (q.on) R(x + 8, y - 2, 4, 3, P.bell); }
      else { rr(x + 4, y + 2, 4, 22, 1, P.box, P.line, 1); rr(x, y + 20, 12, 4, 1.5, P.boxd, P.line, 1); ctx.fillStyle = P.boxl; ctx.fillRect(x + 4.6, y + 8, 2.8, 8); ctx.beginPath(); ctx.arc(x + 6 + sw, y + 1, 2.4, 0, 6.3); ctx.fillStyle = q.on ? P.bell : P.soft; ctx.fill(); ctx.lineWidth = 0.8; ctx.strokeStyle = P.line; ctx.stroke(); }
    }
    function drawBed(g) {
      var x = Math.round(g.x), y = Math.round(g.y);
      if (classic) { R(x, y + 6, 24, 10, P.line); R(x + 1, y + 7, 22, 8, P.collar); R(x + 3, y + 5, 18, 3, P.muz); R(x + 3, y + 5, 18, 1, P.line); }
      else { rr(x, y + 5, 24, 11, 5, P.collar, P.line, 1.2); rr(x + 3, y + 3, 18, 6, 3, P.muz, P.line, 1); ctx.fillStyle = P.bell; ctx.beginPath(); ctx.arc(x + 12, y + 12, 1.4, 0, 6.3); ctx.fill(); }
    }
    function drawBoxTile(x, y, empty, b) {
      y -= b || 0;
      if (classic) { R(x, y, 16, 16, P.boxd); R(x + 1, y + 1, 14, 14, empty ? mix(P.box, P.bg, 0.35) : P.box); if (!empty) { R(x + 1, y + 1, 14, 2, P.boxl); R(x + 7, y + 1, 2, 14, P.boxl); R(x + 5, y + 6, 6, 1, P.boxd); } }
      else {
        rr(x + 0.6, y + 0.6, 14.8, 14.8, 2.2, empty ? mix(P.box, P.bg, 0.4) : P.box, P.line, 1.3);
        if (!empty) { ctx.fillStyle = P.boxl; ctx.fillRect(x + 6.4, y + 1.4, 3.2, 13.2); ctx.strokeStyle = P.boxd; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(x + 2.5, y + 5.5); ctx.lineTo(x + 13.5, y + 5.5); ctx.stroke();
          ctx.fillStyle = P.line; [[5, 10], [8, 9], [11, 10], [8, 12.4]].forEach(function (d) { ctx.beginPath(); ctx.arc(x + d[0], y + d[1], d[0] === 8 && d[1] === 12.4 ? 1.8 : 1, 0, 6.3); ctx.fill(); }); }   // huella de pata
      }
    }
    function drawWater(x, y) {
      var wv = Math.sin(frame / 12 + x) * 1.2;
      if (classic) { R(x, y + 8, 16, 8, P.line); R(x, y + 9, 16, 7, "#3d8fd1"); R(x + 2, y + 10, 4, 1, "#9bd3f7"); R(x + 9, y + 12, 4, 1, "#9bd3f7"); }
      else { ctx.beginPath(); ctx.moveTo(x, y + 16); ctx.lineTo(x, y + 9); ctx.quadraticCurveTo(x + 4, y + 7 + wv, x + 8, y + 9); ctx.quadraticCurveTo(x + 12, y + 11 - wv, x + 16, y + 9); ctx.lineTo(x + 16, y + 16); ctx.fillStyle = "#3d8fd1"; ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = P.line; ctx.stroke(); ctx.fillStyle = "#9bd3f7"; ctx.fillRect(x + 3, y + 11, 3, 1); ctx.fillRect(x + 10, y + 13, 3, 1); }
    }
    function drawGround(x, y, c, r) {
      var up = solid(tileAt(c, r - 1)), l = solid(tileAt(c - 1, r)), rt = solid(tileAt(c + 1, r));
      ctx.fillStyle = P.boxd; ctx.fillRect(x, y, TS + 0.5, TS + 0.5);
      if (!up) { ctx.fillStyle = P.b; ctx.fillRect(x, y, TS + 0.5, 5); ctx.fillStyle = mix(P.b, P.bg, 0.3); ctx.fillRect(x, y, TS + 0.5, 1.5); }
      else if (((c * 7 + r * 3) & 3) === 0) { ctx.fillStyle = P.box; ctx.fillRect(x + 4, y + 6, 3, 2); }
      ctx.fillStyle = P.line;
      if (!up) ctx.fillRect(x, y, TS + 0.5, 1.2);
      if (!l) ctx.fillRect(x, y, 1.2, TS);
      if (!rt) ctx.fillRect(x + TS - 1.2, y, 1.2, TS);
    }
    function drawPlank(x, y) {
      if (classic) { R(x, y, 16, 5, P.line); R(x, y + 1, 16, 3, P.box); R(x + 3, y + 1, 1, 3, P.boxd); R(x + 11, y + 1, 1, 3, P.boxd); }
      else { rr(x, y + 0.5, 16, 5, 1.6, P.box, P.line, 1.1); ctx.fillStyle = P.boxd; ctx.fillRect(x + 3, y + 2, 1, 2.4); ctx.fillRect(x + 11, y + 2, 1, 2.4); }
    }
    function theme() { return LEVELS[li] ? LEVELS[li].theme : "day"; }
    function drawBackdrop() {
      var th = theme(), night = th === "night", dusk = th === "dusk";
      var bg = night ? mix(P.bg, P.ink, 0.82) : dusk ? mix(P.bg, P.a, 0.16) : P.bg;
      ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
      if (night) {
        stars.forEach(function (s) { ctx.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(s.t + frame / 45)); ctx.fillStyle = P.bell; ctx.fillRect(Math.round((s.x - cam * 0.05 + W) % W), Math.round(s.y), 1, 1); });
        ctx.globalAlpha = 1; ctx.fillStyle = P.muz;
        if (classic) { R(250, 16, 14, 14, P.muz); R(254, 14, 6, 2, P.muz); R(254, 30, 6, 2, P.muz); R(256, 16, 8, 14, bg); R(258, 18, 4, 10, P.muz); } else { ctx.beginPath(); ctx.arc(262, 26, 11, 0, 6.3); ctx.fill(); ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(268, 22, 10, 0, 6.3); ctx.fill(); }
      } else {
        ctx.fillStyle = dusk ? P.a : P.bell; ctx.globalAlpha = dusk ? 0.55 : 0.8;
        if (classic) R(248, dusk ? 62 : 16, 18, 18, dusk ? P.a : P.bell); else { ctx.beginPath(); ctx.arc(262, dusk ? 78 : 26, 11, 0, 6.3); ctx.fill(); }
        ctx.globalAlpha = 1;
      }
      ctx.globalAlpha = night ? 0.25 : 0.5; ctx.fillStyle = P.soft;
      clouds.forEach(function (c) {
        var cx = ((c.x - cam * 0.25 * c.s) % 540 + 540) % 540 - 60;
        if (classic) { R(cx, c.y, 22, 4, P.soft); R(cx + 4, c.y - 3, 12, 3, P.soft); } else { ctx.beginPath(); ctx.ellipse(cx + 11, c.y, 12, 3.4, 0, 0, 6.3); ctx.ellipse(cx + 8, c.y - 3, 7, 4, 0, 0, 6.3); ctx.fill(); }
      });
      ctx.globalAlpha = 1;
      // colinas / tejados con paralaje
      var hill = mix(night ? P.ink : P.b, bg, night ? 0.45 : 0.72), hill2 = mix(night ? P.ink : P.b, bg, night ? 0.6 : 0.55), base = 9 * TS;
      [[0.5, 46, hill, 130], [0.7, 30, hill2, 90]].forEach(function (L) {
        var off = cam * L[0];
        ctx.fillStyle = L[2];
        if (th === "dusk" || night) {   // siluetas de tejados
          for (var x = -((off) % L[3]) - L[3]; x < W + L[3]; x += L[3]) { var hh = 14 + ((Math.floor((x + off) / L[3]) * 37) & 15); ctx.fillRect(x + 6, base - hh - L[1] * 0.2, L[3] - 14, hh + L[1] * 0.2 + 2); ctx.beginPath(); ctx.moveTo(x + 2, base - hh - L[1] * 0.2); ctx.lineTo(x + L[3] / 2, base - hh - L[1] * 0.2 - 12); ctx.lineTo(x + L[3] - 2, base - hh - L[1] * 0.2); ctx.fill(); }
        } else if (classic) { for (var q = 0; q < W; q += 4) { var hy = Math.round(Math.sin((q + off) / L[3] * 3.1) * 8 + L[1] * 0.6); ctx.fillRect(q, base - hy, 4, hy + 2); } }
        else { ctx.beginPath(); ctx.moveTo(0, base + 2); for (var q2 = 0; q2 <= W; q2 += 8) ctx.lineTo(q2, base - (Math.sin((q2 + off) / L[3] * 3.1) * 8 + L[1] * 0.6)); ctx.lineTo(W, base + 2); ctx.fill(); }
      });
    }
    function drawCat() {
      var blink = p.inv > 0 && (frame >> 2) % 2 === 0;
      if (blink) return;
      var x = Math.round(p.x - 4), y = Math.round(p.y + p.h);
      var f = Math.floor(p.anim) * 2;
      ctx.save();
      if (p.face < 0) { ctx.translate(Math.round(p.x + p.w / 2), 0); ctx.scale(-1, 1); ctx.translate(-Math.round(p.x + p.w / 2), 0); }
      if (classic) drawCatPixel(x, y, f, "run"); else drawCatSoft(x, y, f, "run");
      ctx.restore();
    }
    function draw() {
      ctx.setTransform(K, 0, 0, K, 0, 0);
      var sx = shake > 0 ? Math.round((Math.random() - 0.5) * 3) : 0;
      drawBackdrop();
      ctx.save(); ctx.translate(-Math.round(cam) + sx, 0);
      var c0 = Math.max(0, Math.floor(cam / TS) - 1), c1 = Math.min(COLS - 1, Math.ceil((cam + W) / TS) + 1);
      for (var r = 0; r < ROWS; r++) for (var c = c0; c <= c1; c++) {
        var ch = map[r][c]; if (ch === ".") continue;
        var x = c * TS, y = r * TS, bp = bumps[c + "," + r];
        if (ch === "#") drawGround(x, y, c, r);
        else if (ch === "=") drawPlank(x, y);
        else if (ch === "B") drawBoxTile(x, y, false, bp ? Math.sin(bp / 8 * 3.1) * 4 : 0);
        else if (ch === "b") drawBoxTile(x, y, true, bp ? Math.sin(bp / 8 * 3.1) * 4 : 0);
        else if (ch === "w") drawWater(x, y);
      }
      for (var k in bumps) if (--bumps[k] <= 0) delete bumps[k];
      if (goal) drawBed(goal);
      posts.forEach(drawPost); pads.forEach(drawCuke);
      items.forEach(function (it) { if (it.got) return; if (it.t === "fish") drawFish({ x: it.x, y: it.y, ph: it.ph }); else drawYarn(it.x, it.y, it.ph); });
      mice.forEach(drawMouse); vacs.forEach(drawVac);
      ctx.globalAlpha = 0.6; dust.forEach(function (d) { R(d.x, d.y, 1.6, 1.6, P.soft); }); ctx.globalAlpha = 1;
      drawCat();
      if (state === "win" && goal) { ctx.fillStyle = P.ink; ctx.font = classic ? '5px "Press Start 2P", monospace' : '700 7px "Outfit", system-ui, sans-serif'; ctx.textAlign = "left"; ctx.textBaseline = "alphabetic"; ctx.fillText("z Z z", goal.x + 12, goal.y - 4 - ((frame >> 3) & 3)); }
      ctx.font = classic ? '5px "Press Start 2P", monospace' : '700 8px "Outfit", system-ui, sans-serif'; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
      pops.forEach(function (q) { ctx.globalAlpha = Math.min(1, q.l / 20); ctx.fillStyle = P.a; ctx.fillText(q.t, q.x + 6, q.y); ctx.globalAlpha = 1; });
      ctx.restore();
      if (opt.debug) drawDebug();
      if (flash > 0) { ctx.globalAlpha = flash / 30; ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
      drawHud();
    }
    function drawHud() {
      var fg = (LEVELS[li] && theme() === "night") ? mix(P.ink, P.bg, 1) : P.ink;
      ctx.textBaseline = "top";
      ctx.font = classic ? '6px "Press Start 2P", monospace' : '700 9px "Outfit", system-ui, sans-serif';
      var night = theme() === "night" && state !== "title"; fg = night ? "#fff4e6" : "#2a1a14";
      var hudText = function (t, x, y) { if (!classic) { ctx.lineWidth = 2.2; ctx.lineJoin = "round"; ctx.strokeStyle = night ? "rgba(10,6,24,.6)" : "rgba(255,255,255,.75)"; ctx.strokeText(t, x, y); } ctx.fillText(t, x, y); };
      ctx.fillStyle = fg;
      if (state !== "title") {
        ctx.textAlign = "left";
        for (var i = 0; i < Math.min(lives, MAXLIVES); i++) { var hx = 8 + i * 8; if (classic) { R(hx, 8, 6, 5, P.collar); R(hx + 1, 6, 1, 2, P.collar); R(hx + 4, 6, 1, 2, P.collar); } else { ctx.fillStyle = P.collar; ctx.beginPath(); ctx.moveTo(hx, 10); ctx.lineTo(hx + 0.6, 6.5); ctx.lineTo(hx + 2.6, 8.4); ctx.lineTo(hx + 4.4, 8.4); ctx.lineTo(hx + 6.4, 6.5); ctx.lineTo(hx + 7, 10); ctx.quadraticCurveTo(hx + 3.5, 14.5, hx, 10); ctx.fill(); } }
        ctx.fillStyle = fg; drawFish({ x: 8, y: 17, ph: 0 }); hudText("x" + fishN, 22, 17);
        ctx.textAlign = "right"; hudText(String(Math.floor(score)).padStart(5, "0"), W - 8, 8);
        if (hi) { ctx.globalAlpha = 0.7; hudText("HI " + String(hi).padStart(5, "0"), W - 8, 19); ctx.globalAlpha = 1; }
      }
      ctx.textAlign = "center"; ctx.fillStyle = fg;
      var big = classic ? '9px "Press Start 2P", monospace' : '700 15px "Outfit", system-ui, sans-serif', small = classic ? '6px "Press Start 2P", monospace' : '500 9px "Outfit", system-ui, sans-serif';
      function box(t1, t2, t3) {
        ctx.globalAlpha = 0.86; ctx.fillStyle = night ? P.ink : P.bg; ctx.fillRect(40, 46, W - 80, 78); ctx.globalAlpha = 1;
        ctx.strokeStyle = fg; ctx.lineWidth = classic ? 2 : 1.4; ctx.strokeRect(40.5, 46.5, W - 81, 77);
        ctx.fillStyle = fg; ctx.font = big; ctx.fillText(t1, W / 2, 56); ctx.font = small; ctx.fillText(t2, W / 2, 80); if (t3) ctx.fillText(t3, W / 2, 96);
      }
      if (opt.external && (paused || state !== "play")) { /* la interfaz HTML se encarga */ }
      else if (paused) box(classic ? "PAUSA" : "En pausa", classic ? "P: SEGUIR" : "Pulsa P para seguir");
      else if (state === "title") box("NUEVE VIDAS", classic ? "ESPACIO: JUGAR" : "Pulsa Espacio o toca para empezar", "LLEGA A LA CAMITA");
      else if (state === "dead") box(classic ? "GAME OVER" : (newHi ? "¡Nuevo récord!" : "Se acabaron las vidas"), (classic ? "PUNTOS " : "Puntos: ") + Math.floor(score), classic ? "ESPACIO: OTRA VEZ" : "Espacio o toque para volver a empezar");
      else if (state === "win") box(classic ? "NIVEL COMPLETO" : "¡Nivel completo!", (classic ? "PECES " : "Peces: ") + fishN + (classic ? "  PUNTOS " : "   Puntos: ") + Math.floor(score), classic ? "ESPACIO: SEGUIR" : "Espacio o toque para seguir");
      else if (state === "end") box(classic ? "FIN DE LA DEMO" : "¡Has terminado la demo!", (classic ? "PUNTOS " : "Puntos: ") + Math.floor(score) + (newHi ? (classic ? " RECORD" : " · ¡récord!") : ""), classic ? "MAS NIVELES PRONTO" : "Habrá más niveles pronto");
      else if (intro > 0) { ctx.globalAlpha = Math.min(1, intro / 30); ctx.font = big; ctx.fillStyle = fg; ctx.fillText((classic ? "NIVEL " : "Nivel ") + (li + 1) + " · " + LEVELS[li].name, W / 2, 62); ctx.globalAlpha = 1; }
    }

    function drawDebug() {
      ctx.save(); ctx.translate(-Math.round(cam), 0); ctx.lineWidth = 1; ctx.strokeStyle = "rgba(255,0,0,.9)";
      ctx.strokeRect(p.x + .5, p.y + .5, p.w - 1, p.h - 1);
      mice.concat(vacs).forEach(function (m) { ctx.strokeStyle = "rgba(255,0,255,.9)"; ctx.strokeRect(m.x + .5, m.y + .5, m.w - 1, m.h - 1); });
      ctx.strokeStyle = "rgba(0,0,0,.2)"; for (var c = 0; c < COLS; c++) { ctx.beginPath(); ctx.moveTo(c * TS + .5, 0); ctx.lineTo(c * TS + .5, H); ctx.stroke(); }
      ctx.restore(); ctx.fillStyle = "#000"; ctx.font = '5px "Press Start 2P", monospace'; ctx.textAlign = "left"; ctx.fillText("x" + Math.round(p.x) + " y" + Math.round(p.y) + " " + state, 3, H - 4);
    }
    size(); loadLevel(0, false); state = "title"; draw();
    var ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(function () { size(); draw(); }) : null;
    if (ro) ro.observe(host);
    var mo = new MutationObserver(function () { size(); draw(); });
    mo.observe(root, { attributes: true, attributeFilter: ["data-skin", "data-theme", "data-mpal", "data-pal", "data-season"] });
    function onVis() { if (!document.hidden) last = performance.now(); }
    document.addEventListener("visibilitychange", onVis);
    function go() { if (!raf && !destroyed) raf = requestAnimationFrame(loop); }

    return {
      start: function () { size(); running = true; last = performance.now(); go(); },
      pause: function () { running = false; keys.l = keys.r = keys.j = false; },
      resume: function () { running = true; last = performance.now(); go(); },
      hardReset: function () { running = false; paused = false; state = "title"; loadLevel(0, false); size(); draw(); },
      jump: pressJump,
      begin: function (i) { if (i >= 0 && i < LEVELS.length) { lives = MAXLIVES; score = 0; fishN = 0; newHi = false; paused = false; loadLevel(i, false); state = "play"; running = true; last = performance.now(); acc = 0; go(); } },
      retry: function () { lives = MAXLIVES; score = 0; fishN = 0; paused = false; loadLevel(li, false); state = "play"; running = true; last = performance.now(); acc = 0; go(); },
      next: function () { paused = false; nextLevel(); last = performance.now(); },
      setPaused: function (v) { paused = !!v; if (!v) last = performance.now(); keys.l = keys.r = keys.j = false; },
      resize: function () { size(); draw(); },
      levelCount: function () { return LEVELS.length; },
      press: function (k, down) { if (k === "j") { if (down) pressJump(); else keys.j = false; } else keys[k] = !!down; },
      getHi: function () { return hi; },
      _dbg: function () { return { state: state, p: p, fishN: fishN, lives: lives, li: li, score: score, map: map, COLS: COLS, mice: mice, vacs: vacs, setKeys: function (k) { keys = k; }, press: pressJump, tile: tileAt, goal: goal }; },
      destroy: function () {
        destroyed = true; running = false; cancelAnimationFrame(raf);
        document.removeEventListener("keydown", onKey); document.removeEventListener("keyup", onKeyUp); document.removeEventListener("visibilitychange", onVis);
        window.removeEventListener("pointerup", padUp); window.removeEventListener("pointercancel", padUp);
        if (ro) ro.disconnect(); mo.disconnect(); canvas.remove(); if (pad) pad.remove();
      }
    };
  }
  window.CatRunner = { mount: mount };

})();
