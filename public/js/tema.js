/* ==========================================================
   Copy's Place - Estilo de la pagina
   Hay dos: el moderno (cartoon 2D) y el retro (dibujos animados de los anos 20),
   que usa la misma base y la decora. El retro es secreto: se desbloquea con el
   codigo Konami o con 5 toques rapidos a la mascota (?retro en la direccion
   tambien sirve) y entonces aparece un interruptor en Apariencia.
   Las temporadas solo viven en el estilo moderno.
   ========================================================== */
(function () {
  "use strict";
  var CP = window.CP, root = document.documentElement;
  var FAV = { modern: "assets/favicon.svg", retro: "assets/favicon-retro.svg" };
  var META = { modern: null, retro: { light: "#efe3c4", dark: "#17120e" } };
  var unlocked = CP.store.get("cp-unlocked") === "1" || root.dataset.tema === "retro";
  var row = CP.$("#retro-switch"), tog = CP.$("#retro-toggle");

  function cur() { return root.dataset.tema === "retro" ? "retro" : "modern"; }
  function reflect() {
    if (row) row.hidden = !unlocked;
    if (tog) tog.setAttribute("aria-checked", String(cur() === "retro"));
    var ic = document.querySelector('link[rel="icon"]');
    if (ic) ic.setAttribute("href", FAV[cur()]);
    var tm = document.querySelector('meta[name="theme-color"]');
    var m = META[cur()];
    if (tm && m) tm.setAttribute("content", root.dataset.theme === "dark" ? m.dark : m.light);
  }
  function apply(id, origin) {
    if (id === cur()) return;
    var seasonal = root.hasAttribute("data-season-auto") && CP.store.get("cp-season-off") !== "1";
    (id === "modern" ? Promise.resolve() : CP.css("retro")).then(function () {
      CP.transition(function () {
        root.dataset.tema = id;
        CP.store.set("cp-tema", id);
        if (id === "retro") root.removeAttribute("data-season");
        CP.paintMeta();
        reflect();
      }, origin, "curtain");
      if (id === "retro" && CP.ach) CP.ach.unlock("classic");
      setTimeout(function () { if (CP.movePill) CP.movePill(); }, 200);
      if (seasonal && id === "modern") setTimeout(function () { location.reload(); }, 700);   // las decoraciones de temporada se montan al cargar
    });
  }
  function unlock(origin) {
    var first = !unlocked;
    unlocked = true;
    CP.store.set("cp-unlocked", "1");
    reflect();
    if (first) {
      apply("retro", origin);
      CP.toast("¡Encontraste el secreto! Estilo años 20 desbloqueado. Puedes alternarlo desde el menú, en Apariencia.", 5200);
    } else {
      apply(cur() === "retro" ? "modern" : "retro", origin);
    }
  }
  CP.tema = { get: cur, set: apply, unlock: unlock, isUnlocked: function () { return unlocked; } };

  reflect();
  if (tog) tog.addEventListener("click", function () { apply(cur() === "retro" ? "modern" : "retro", tog); });
  new MutationObserver(reflect).observe(root, { attributes: true, attributeFilter: ["data-theme"] });

  /* Codigo Konami */
  var code = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"], pos = 0;
  document.addEventListener("keydown", function (e) {
    var t = e.target && e.target.tagName;
    if (t === "INPUT" || t === "TEXTAREA") return;
    var k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    pos = k === code[pos] ? pos + 1 : (k === code[0] ? 1 : 0);
    if (pos === code.length) { pos = 0; unlock(CP.$("#theme-btn")); }
  });
  /* 5 toques rapidos a la mascota (pet.js avisa con "cp:pet") */
  var taps = [];
  document.addEventListener("cp:pet", function (e) {
    var now = Date.now();
    taps = taps.filter(function (t) { return now - t < 2500; });
    taps.push(now);
    if (taps.length >= 5) { taps = []; unlock((e.detail && e.detail.el) || CP.$("#theme-btn")); }
  });
})();
