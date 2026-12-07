/* Nueve Vidas - interfaz del juego: menus, niveles, opciones, sonido, mando y progreso.
   El motor esta en /js/game.js (CatRunner.mount) y los niveles en /js/levels.js (NV_LEVELS). */
(function () {
  "use strict";
  var LV = window.NV_LEVELS || [], $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- Progreso y opciones (localStorage con respaldo) ---------- */
  var KEY = "nv-save-1", save = { done: {}, hi: 0, opts: { scale: 0, sfx: true, music: false, vol: 70, pad: "auto", calm: false, debug: false } };
  try { var raw = JSON.parse(localStorage.getItem(KEY) || "null"); if (raw) { save.done = raw.done || {}; save.hi = raw.hi || 0; Object.keys(raw.opts || {}).forEach(function (k) { save.opts[k] = raw.opts[k]; }); } } catch (e) {}
  if (/[?&]debug/.test(location.search)) save.opts.debug = true;
  function persist() {
    try { localStorage.setItem(KEY, JSON.stringify(save)); localStorage.setItem("cp-runner-hi", String(save.hi)); } catch (e) {}
  }
  var O = save.opts;
  function isDone(i) { return !!save.done[LV[i].id]; }
  function unlocked(i) { return i === 0 || isDone(i - 1) || /[?&]debug/.test(location.search); }
  function firstOpen() { for (var i = 0; i < LV.length; i++) if (!isDone(i)) return i; return 0; }

  /* ---------- Sonido (ondas cuadradas con WebAudio) ---------- */
  var AC = null, master = null, musicOn = false, musicTimer = 0, step = 0, nextT = 0, mood = "alegre", musicGain = null;
  function audio() {
    if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); master = AC.createGain(); master.connect(AC.destination); musicGain = AC.createGain(); musicGain.connect(master); } catch (e) { return null; } }
    if (AC.state === "suspended") AC.resume();
    master.gain.value = (O.vol / 100) * 0.5; musicGain.gain.value = 0.35;
    return AC;
  }
  function tone(f, d, type, v, to, at, dest) {
    var a = audio(); if (!a) return; at = at || a.currentTime;
    var o = a.createOscillator(), g = a.createGain(); o.type = type || "square"; o.frequency.setValueAtTime(f, at);
    if (to) o.frequency.exponentialRampToValueAtTime(to, at + d);
    g.gain.setValueAtTime(v == null ? 0.5 : v, at); g.gain.exponentialRampToValueAtTime(0.001, at + d);
    o.connect(g); g.connect(dest || master); o.start(at); o.stop(at + d + 0.02);
  }
  var SFX = { jump: [[330, .09, "square", .5, 700]], fish: [[988, .05], [1319, .09]], life: [[523, .08], [659, .08], [784, .08], [1047, .18]], hurt: [[220, .18, "sawtooth", .5, 70]], dead: [[392, .16], [330, .16], [262, .16], [196, .45]], spring: [[200, .22, "square", .5, 900]], stomp: [[160, .09, "square", .6, 60]], check: [[660, .08], [880, .14]], win: [[523, .1], [659, .1], [784, .1], [1047, .1], [784, .08], [1047, .35]], ui: [[620, .04, "square", .35]], ok: [[880, .07, "square", .4]] };
  function sfx(n) {
    if (!O.sfx || !SFX[n]) return;
    var a = audio(); if (!a) return; var t = a.currentTime;
    SFX[n].forEach(function (s, i) { var acc = 0; for (var k = 0; k < i; k++) acc += SFX[n][k][1]; tone(s[0], s[1], s[2], s[3], s[4], t + acc); });
  }
  var SCALE = [0, 2, 4, 7, 9, 12], MOODS = {
    alegre: { bpm: 150, root: 60, lead: [0, 2, 4, 2, 5, 4, 2, 0, 1, 3, 4, 3, 5, 4, 3, 1], bass: [0, 0, 3, 3] },
    ocaso: { bpm: 112, root: 57, lead: [0, 3, 2, 0, 4, 3, 2, 1, 0, 2, 3, 5, 4, 3, 2, 0], bass: [0, 2, 3, 2] },
    noche: { bpm: 96, root: 55, lead: [0, 0, 3, 0, 2, 0, 4, 2, 0, 1, 2, 1, 3, 2, 1, 0], bass: [0, 3, 2, 3] }
  };
  function mtof(n) { return 440 * Math.pow(2, (n - 69) / 12); }
  function sched() {
    var a = audio(); if (!a || !musicOn) return; var M = MOODS[mood] || MOODS.alegre, dur = 60 / M.bpm / 2;
    while (nextT < a.currentTime + 0.25) {
      var i = step % 16, n = M.root + SCALE[M.lead[i] % SCALE.length] + (i % 8 === 7 ? 12 : 0);
      tone(mtof(n), dur * 0.9, "square", 0.22, 0, nextT, musicGain);
      if (i % 4 === 0) tone(mtof(M.root - 12 + SCALE[M.bass[(i / 4) | 0]]), dur * 3.4, "triangle", 0.5, 0, nextT, musicGain);
      nextT += dur; step++;
    }
  }
  function music(on, m) {
    if (m) mood = m;
    var want = on && O.music; if (want === musicOn) return; musicOn = want;
    if (want) { var a = audio(); if (!a) return; nextT = a.currentTime + 0.05; step = 0; musicTimer = setInterval(sched, 80); sched(); }
    else { clearInterval(musicTimer); }
  }

  /* ---------- Pantallas ---------- */
  var screens = $$(".screen"), cur = "title", stack = [], playing = false, inst = null, curLevel = 0;
  function say(t) { $("#live").textContent = ""; setTimeout(function () { $("#live").textContent = t; }, 30); }
  function show(id, noStack) {
    if (!noStack && cur !== id) stack.push(cur);
    cur = id; playing = id === "play";
    screens.forEach(function (s) { s.hidden = s.id !== "s-" + id; });
    $("#btn-pause").hidden = !playing; $("#back").hidden = playing;
    $("#top-title").textContent = id === "play" ? (LV[curLevel] ? "NIVEL " + (curLevel + 1) + " - " + LV[curLevel].name.toUpperCase() : "") : "NUEVE VIDAS";
    if (id === "levels") buildLevels(); if (id === "title") stats(); if (id === "options") syncOpts();
    if (id !== "play") { music(true, "alegre"); var f = $("#s-" + id + " .menu button, #s-" + id + " .lvl:not([disabled]), #s-" + id + " .btn, #s-" + id + " input, #s-" + id + " select"); if (f) f.focus({ preventScroll: true }); window.scrollTo(0, 0); }
    if (inst && id !== "play") inst.pause && 0;
  }
  function back() { show(stack.pop() || "title", true); }
  function stats() {
    var d = 0; LV.forEach(function (l, i) { if (isDone(i)) d++; });
    $("#hi").textContent = save.hi; $("#done").textContent = d; $("#total").textContent = LV.length;
    $("#b-continue").textContent = d && d < LV.length ? "CONTINUAR" : d ? "JUGAR DE NUEVO" : "JUGAR";
  }
  function buildLevels() {
    var box = $("#levels"); box.innerHTML = "";
    LV.forEach(function (l, i) {
      var d = save.done[l.id], st = d ? d.stars : 0, lock = !unlocked(i);
      var b = document.createElement("button"); b.type = "button"; b.className = "lvl"; b.disabled = lock;
      b.setAttribute("aria-label", "Nivel " + (i + 1) + ", " + l.name + (lock ? ", bloqueado" : d ? ", " + st + " de 3 estrellas" : ""));
      b.innerHTML = '<span class="n">' + (i + 1) + '</span><span>' + l.name.toUpperCase() + '</span><span class="sw ' + l.theme + '"></span><span class="st" aria-hidden="true">' + [0, 1, 2].map(function (k) { return k < st ? "*" : "<s>*</s>"; }).join("") + '</span><span class="bs">' + (d ? "MEJOR " + d.best : lock ? "&nbsp;" : "SIN JUGAR") + "</span>";
      b.addEventListener("click", function () { sfx("ok"); start(i); });
      box.appendChild(b);
    });
  }

  /* ---------- Opciones ---------- */
  function syncOpts() {
    $("#o-scale").value = O.scale; $("#o-sfx").checked = O.sfx; $("#o-music").checked = O.music; $("#o-vol").value = O.vol; $("#o-pad").value = O.pad; $("#o-calm").checked = O.calm; $("#o-debug").checked = O.debug;
  }
  function applyOpts() {
    document.body.classList.toggle("calm", !!O.calm);
    var pad = O.pad === "on" || (O.pad === "auto" && window.matchMedia("(pointer: coarse)").matches);
    $("#pad").hidden = !pad;
    if (audio() && master) master.gain.value = (O.vol / 100) * 0.5;
    if (inst) { inst.resize(); }
  }
  $("#opts").addEventListener("change", function (e) {
    O.scale = +$("#o-scale").value; O.sfx = $("#o-sfx").checked; O.music = $("#o-music").checked; O.vol = +$("#o-vol").value; O.pad = $("#o-pad").value; O.calm = $("#o-calm").checked; O.debug = $("#o-debug").checked;
    persist(); applyOpts(); music(O.music, "alegre"); if (!O.music) { musicOn = true; music(false); } sfx("ok");
  });
  $("#o-reset").addEventListener("click", function () {
    veil({ title: "BORRAR PROGRESO", body: "Se borran niveles, estrellas y puntajes. No se puede deshacer.", buttons: [{ label: "CANCELAR", fn: closeVeil }, { label: "BORRAR", cls: "danger", fn: function () { save.done = {}; save.hi = 0; persist(); closeVeil(); say("Progreso borrado"); } }] });
  });

  /* ---------- Velo (pausa, resultados, confirmaciones) ---------- */
  var veilBtns = [];
  function veil(o) {
    $("#v-title").textContent = o.title; $("#v-body").innerHTML = ""; $("#v-body").appendChild(o.node || document.createTextNode(o.body || ""));
    var st = $("#v-stars"); st.innerHTML = ""; if (o.stars != null) { for (var i = 0; i < 3; i++) { var s = document.createElement("span"); s.textContent = "*"; if (i < o.stars) { s.className = "on"; s.style.animationDelay = (i * 0.35) + "s"; } st.appendChild(s); } }
    var m = $("#v-menu"); m.innerHTML = ""; veilBtns = o.buttons || [];
    veilBtns.forEach(function (b) { var e = document.createElement("button"); e.type = "button"; e.className = "btn " + (b.cls || ""); e.textContent = b.label; e.addEventListener("click", function () { sfx("ui"); b.fn(); }); m.appendChild(e); });
    $("#veil").hidden = false; document.body.style.overflow = "hidden"; say(o.title + ". " + (o.body || ""));
    var f = m.querySelector("button:not(.danger)") || m.querySelector("button"); if (f) f.focus();
  }
  function closeVeil() { $("#veil").hidden = true; document.body.style.overflow = ""; }

  /* ---------- Partida ---------- */
  var fmt = function (s) { return Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0"); };
  function ensure() {
    if (inst) return inst;
    inst = window.CatRunner.mount($("#stage"), {
      external: true, pad: false, hi: save.hi, debug: O.debug, reduceFx: O.calm,
      isOpen: function () { return playing && $("#veil").hidden; },
      getScale: function () { return O.scale; },
      availH: function () { return Math.max(176, window.innerHeight - 150 - (!$("#pad").hidden ? 110 : 0)); },
      sfx: sfx,
      onHi: function (h) { if (h > save.hi) { save.hi = h; persist(); } },
      onWin: onWin, onDead: onDead, onPause: pauseMenu
    });
    return inst;
  }
  function start(i) {
    curLevel = i; closeVeil(); var g = ensure();
    var def = LV[i]; show("play");
    g.resize(); g.begin(i); music(true, def.music || "alegre"); say("Nivel " + (i + 1) + ". " + def.name + ". " + (def.intro || ""));
    $("#stage canvas").focus && 0;
  }
  function onWin(s) {
    var i = curLevel, st = 1 + (s.fishTotal && s.fish >= s.fishTotal ? 1 : 0) + (s.par && s.time <= s.par ? 1 : 0), old = save.done[s.id];
    save.done[s.id] = { stars: Math.max(st, old ? old.stars : 0), best: Math.max(s.score, old ? old.best : 0), time: old ? Math.min(old.time, s.time) : s.time };
    var tot = 0; Object.keys(save.done).forEach(function (k) { tot += save.done[k].best; }); if (tot > save.hi) save.hi = tot; persist();
    var next = i + 1 < LV.length, b = [];
    if (next) b.push({ label: "SIGUIENTE NIVEL", cls: "big", fn: function () { start(i + 1); } });
    b.push({ label: "REPETIR", fn: function () { start(i); } }, { label: "NIVELES", fn: function () { closeVeil(); stack = ["title"]; show("levels", true); } });
    var n = document.createElement("div");
    n.innerHTML = "PECES <b>" + s.fish + "/" + s.fishTotal + "</b><br>TIEMPO <b>" + fmt(s.time) + "</b>" + (s.par ? " (META " + fmt(s.par) + ")" : "") + "<br>PUNTOS <b>" + s.score + "</b>" + (!next ? "<br><br>FIN DE LA DEMO. HABRA MAS NIVELES." : "");
    setTimeout(function () { veil({ title: "NIVEL COMPLETO", node: n, stars: st, buttons: b }); }, 700);
  }
  function onDead(s) {
    setTimeout(function () {
      veil({ title: "SE ACABARON LAS VIDAS", body: "Puntos: " + s.score, buttons: [{ label: "REINTENTAR", cls: "big", fn: function () { start(curLevel); } }, { label: "NIVELES", fn: function () { closeVeil(); stack = ["title"]; show("levels", true); } }] });
    }, 500);
  }
  function pauseMenu() {
    if (!playing || !$("#veil").hidden || !inst) return;
    inst.setPaused(true); music(false);
    veil({ title: "PAUSA", body: LV[curLevel].name, buttons: [
      { label: "CONTINUAR", cls: "big", fn: function () { closeVeil(); inst.setPaused(false); music(true, LV[curLevel].music); } },
      { label: "REINICIAR NIVEL", fn: function () { start(curLevel); } },
      { label: "OPCIONES", fn: function () { closeVeil(); inst.setPaused(false); inst.setPaused(true); stack.push("play"); show("options", true); stack = ["play"]; } },
      { label: "SALIR AL MENU", fn: function () { closeVeil(); stack = []; show("title", true); } }] });
  }

  /* ---------- Botones tactiles ---------- */
  $("#pad").addEventListener("pointerdown", function (e) { var b = e.target.closest("button[data-k]"); if (!b || !inst) return; e.preventDefault(); b.setPointerCapture && b.setPointerCapture(e.pointerId); b.classList.add("on"); inst.press(b.dataset.k, true); });
  function padUp(e) { var b = e.target.closest && e.target.closest("button[data-k]"); if (!b || !inst) return; b.classList.remove("on"); inst.press(b.dataset.k, false); }
  $("#pad").addEventListener("pointerup", padUp); $("#pad").addEventListener("pointercancel", padUp); $("#pad").addEventListener("lostpointercapture", padUp);
  $("#pad").addEventListener("contextmenu", function (e) { e.preventDefault(); });

  /* ---------- Navegacion ---------- */
  document.addEventListener("click", function (e) {
    var g = e.target.closest("[data-go]"), bk = e.target.closest("[data-back]"); audio();
    if (g) { sfx("ok"); var t = g.dataset.go; if (t === "continue") start(firstOpen()); else if (t === "title") { stack = []; show("title", true); } else show(t); }
    if (bk) { sfx("ui"); back(); }
  });
  $("#btn-pause").addEventListener("click", pauseMenu);
  document.addEventListener("keydown", function (e) {
    if (e.target && /^(SELECT|INPUT)$/.test(e.target.tagName) && e.target.type !== "checkbox" && /Arrow/.test(e.key)) { if (e.target.tagName === "SELECT" || e.target.type === "range") return; }
    var inMenu = !playing || !$("#veil").hidden;
    if (e.key === "Escape" && !$("#veil").hidden && veilBtns.length && $("#v-title").textContent === "PAUSA") { e.preventDefault(); veilBtns[0].fn(); return; }
    if (e.key === "Escape" && !playing && $("#veil").hidden && cur !== "title") { back(); return; }
    if (inMenu && /^Arrow(Up|Down|Left|Right)$/.test(e.key)) {
      var root = !$("#veil").hidden ? $("#veil") : $("#s-" + cur), items = $$("button:not([disabled]), a.btn, select, input", root).filter(function (x) { return x.offsetParent !== null; });
      if (!items.length) return; var i = items.indexOf(document.activeElement), d = /Up|Left/.test(e.key) ? -1 : 1;
      if (cur === "levels" && /Left|Right/.test(e.key) || !/Left|Right/.test(e.key) || cur !== "levels") { if (document.activeElement && document.activeElement.type === "range" && /Left|Right/.test(e.key)) return; e.preventDefault(); items[(i + d + items.length) % items.length].focus(); sfx("ui"); }
    }
  });
  document.addEventListener("visibilitychange", function () { if (document.hidden && playing) pauseMenu(); });
  window.addEventListener("blur", function () { if (playing) pauseMenu(); });
  window.addEventListener("resize", function () { if (inst) inst.resize(); });
  window.addEventListener("pointerdown", audio, { once: true });

  /* ---------- Mando (Gamepad API basico) ---------- */
  var gpPrev = {};
  function gpLoop() {
    var pads = navigator.getGamepads ? navigator.getGamepads() : [], gp = null;
    for (var i = 0; i < pads.length; i++) if (pads[i]) { gp = pads[i]; break; }
    if (gp) {
      var ax = gp.axes[0] || 0, B = function (n) { return gp.buttons[n] && gp.buttons[n].pressed; };
      var L = B(14) || ax < -0.4, R = B(15) || ax > 0.4, A = B(0) || B(1), S = B(9), U = B(12) || (gp.axes[1] || 0) < -0.5, D = B(13) || (gp.axes[1] || 0) > 0.5;
      if (playing && $("#veil").hidden && inst) { inst.press("l", L); inst.press("r", R); if (A && !gpPrev.A) inst.press("j", true); if (!A && gpPrev.A) inst.press("j", false); if (S && !gpPrev.S) pauseMenu(); }
      else {
        var root = !$("#veil").hidden ? $("#veil") : $("#s-" + cur), items = $$("button:not([disabled]), a.btn, select, input", root).filter(function (x) { return x.offsetParent !== null; }), k = items.indexOf(document.activeElement);
        if (D && !gpPrev.D && items.length) items[(k + 1) % items.length].focus(); if (U && !gpPrev.U && items.length) items[(k - 1 + items.length) % items.length].focus();
        if (A && !gpPrev.A && document.activeElement && document.activeElement.click) document.activeElement.click();
      }
      gpPrev = { A: A, S: S, U: U, D: D };
    }
    requestAnimationFrame(gpLoop);
  }
  window.addEventListener("gamepadconnected", function () { say("Mando conectado"); });
  if (navigator.getGamepads) requestAnimationFrame(gpLoop);

  /* ---------- Decoracion: estrellas de fondo y gato de la portada ---------- */
  (function () {
    var box = $(".stars"), n = window.innerWidth < 700 ? 22 : 48, f = document.createDocumentFragment();
    for (var i = 0; i < n; i++) { var s = document.createElement("i"); s.style.left = Math.random() * 100 + "%"; s.style.top = Math.random() * 100 + "%"; s.style.animationDelay = (Math.random() * 1.6).toFixed(2) + "s"; if (i % 5 === 0) { s.style.width = s.style.height = "8px"; } f.appendChild(s); }
    box.appendChild(f);
    var c = $("#title-cat").getContext("2d"), R = function (col, x, y, w, h) { c.fillStyle = col; c.fillRect(x, y, w, h); };
    var K = "#3a2112", F = "#f0994a", D = "#c26a22", W = "#ffe8d0", P = "#f7bfa0";
    R(K, 5, 1, 5, 5); R(K, 22, 1, 5, 5); R(K, 4, 4, 24, 14); R(K, 7, 16, 18, 8); R(K, 25, 14, 6, 4); R(K, 28, 10, 3, 6);
    R(F, 6, 2, 3, 4); R(F, 23, 2, 3, 4); R(P, 7, 3, 1, 2); R(P, 24, 3, 1, 2);
    R(F, 5, 5, 22, 12); R(F, 8, 17, 16, 6); R(F, 25, 15, 5, 2); R(F, 28, 11, 2, 5); R(D, 14, 5, 1, 3); R(D, 17, 5, 1, 3); R(D, 11, 6, 1, 2); R(D, 20, 6, 1, 2); R(D, 9, 19, 1, 3); R(D, 22, 19, 1, 3);
    R(K, 10, 9, 3, 4); R(K, 19, 9, 3, 4); R("#fff", 11, 9, 1, 1); R("#fff", 20, 9, 1, 1);
    R(W, 13, 12, 6, 4); R("#c2566b", 15, 12, 2, 1); R(K, 14, 14, 1, 1); R(K, 17, 14, 1, 1);
    R("#d9473f", 9, 17, 14, 2); R("#f4c542", 15, 19, 2, 2); R(W, 9, 22, 5, 2); R(W, 18, 22, 5, 2);
  })();

  /* ---------- Arranque ---------- */
  if (!window.CatRunner || !LV.length) { $("#main").innerHTML = '<p class="h">NO SE PUDO CARGAR EL JUEGO</p><a class="btn" href="/">VOLVER AL SITIO</a>'; return; }
  $("#total").textContent = LV.length; applyOpts(); show("title", true);
  if (window.matchMedia("(pointer: coarse)").matches) $("#pad").hidden = O.pad === "off";
  if (/[?&]level=(\d+)/.test(location.search)) start(Math.max(0, Math.min(LV.length - 1, +RegExp.$1 - 1)));
})();
