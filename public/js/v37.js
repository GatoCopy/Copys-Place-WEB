/* ==========================================================
   Copy's Place 3.7 (pre-lanzamiento) — pequeños extras
   - Interruptor de tema: estado accesible sincronizado.
   - Color de énfasis libre (y acento sobre las temporadas).
   - Intensidad de las temporadas.
   - Correo para mensajes importantes (si hay uno en content.js).
   - Ctrl+K abre el buscador del menú.
   - Brillo suave que sigue al cursor en tarjetas (solo escritorio).
   ========================================================== */
(function () {
  "use strict";
  var CP = window.CP, S = window.SITE || {}, root = document.documentElement;
  if (!CP) return;
  var $ = CP.$, $$ = CP.$$;

  /* ---------- Interruptor de tema ---------- */
  var tp = $("#theme-btn");
  function syncTheme() {
    if (!tp) return;
    var dark = root.dataset.theme === "dark";
    tp.setAttribute("aria-checked", String(dark));
    tp.setAttribute("aria-label", dark ? "Tema oscuro activado" : "Tema claro activado");
  }
  syncTheme();

  /* ---------- Color de énfasis libre ---------- */
  var PROPS = ["--primary", "--on-primary", "--primary-container", "--on-primary-container",
    "--secondary", "--on-secondary", "--secondary-container", "--on-secondary-container",
    "--tertiary", "--on-tertiary", "--tertiary-container", "--on-tertiary-container"];
  function hexToHsl(hex) {
    var n = parseInt(hex.slice(1), 16), r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
    var mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, h = 0, s = 0, d = mx - mn;
    if (d) {
      s = d / (1 - Math.abs(2 * l - 1));
      h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
      h = (h * 60 + 360) % 360;
    }
    return [h, s];
  }
  function hsl(h, s, l) { return "hsl(" + Math.round(((h % 360) + 360) % 360) + " " + Math.round(Math.max(0, Math.min(1, s)) * 100) + "% " + Math.round(l * 100) + "%)"; }
  function tokens(hex, dark) {
    var hs = hexToHsl(hex), h = hs[0], s = Math.max(0.3, Math.min(0.85, hs[1])), t = {};
    if (dark) {
      t["--primary"] = hsl(h, s * 0.9, 0.76); t["--on-primary"] = hsl(h, s, 0.16);
      t["--primary-container"] = hsl(h, s * 0.7, 0.27); t["--on-primary-container"] = hsl(h, s, 0.9);
      t["--secondary"] = hsl(h, s * 0.3, 0.72); t["--on-secondary"] = hsl(h, s * 0.3, 0.17);
      t["--secondary-container"] = hsl(h, s * 0.25, 0.28); t["--on-secondary-container"] = hsl(h, s * 0.3, 0.89);
      t["--tertiary"] = hsl(h + 60, s * 0.55, 0.74); t["--on-tertiary"] = hsl(h + 60, s * 0.5, 0.17);
      t["--tertiary-container"] = hsl(h + 60, s * 0.45, 0.28); t["--on-tertiary-container"] = hsl(h + 60, s * 0.5, 0.9);
    } else {
      t["--primary"] = hsl(h, s, 0.38); t["--on-primary"] = "#ffffff";
      t["--primary-container"] = hsl(h, s * 0.85, 0.9); t["--on-primary-container"] = hsl(h, s, 0.14);
      t["--secondary"] = hsl(h, s * 0.3, 0.38); t["--on-secondary"] = "#ffffff";
      t["--secondary-container"] = hsl(h, s * 0.3, 0.9); t["--on-secondary-container"] = hsl(h, s * 0.4, 0.14);
      t["--tertiary"] = hsl(h + 60, s * 0.55, 0.36); t["--on-tertiary"] = "#ffffff";
      t["--tertiary-container"] = hsl(h + 60, s * 0.5, 0.9); t["--on-tertiary-container"] = hsl(h + 60, s * 0.6, 0.14);
    }
    return t;
  }
  function clearAccent() { PROPS.forEach(function (p) { root.style.removeProperty(p); }); }
  function applyAccent() {
    var hex = CP.store.get("cp-accent");
    if (root.dataset.mpal !== "libre" || !/^#[0-9a-f]{6}$/i.test(hex || "")) { clearAccent(); return; }
    var t = tokens(hex, root.dataset.theme === "dark"), inSeason = root.hasAttribute("data-season");
    PROPS.forEach(function (p, i) {
      if (inSeason && i >= 4) root.style.removeProperty(p);   // en temporada solo cambian los acentos principales
      else root.style.setProperty(p, t[p]);
    });
    var tc = $('meta[name="theme-color"]');
    if (CP.paintMeta) CP.paintMeta();
    void tc;
  }
  var dots = $(".mp-dots");
  if (dots && !$(".mp-dot.custom", dots)) {
    var lab = document.createElement("label");
    lab.className = "mp-dot custom"; lab.title = "Color libre"; lab.setAttribute("aria-label", "Elegir un color libre");
    lab.innerHTML = '<input type="color" aria-label="Elegir un color de énfasis" value="' + (CP.store.get("cp-accent") || "#e07a1f") + '">' + CP.icon("palette");
    dots.appendChild(lab);
    var inp = $("input", lab);
    inp.addEventListener("input", function () {
      CP.store.set("cp-accent", inp.value); CP.store.set("cp-mpal", "libre");
      root.setAttribute("data-mpal", "libre");
      $$(".mp-dot", dots).forEach(function (b) { b.setAttribute("aria-pressed", "false"); });
      applyAccent(); lab.classList.add("on"); lab.style.setProperty("--c", inp.value);
      if (CP.ach) CP.ach.unlock("palette");
    });
    if (root.dataset.mpal === "libre") { lab.classList.add("on"); lab.style.setProperty("--c", inp.value); }
  }
  var mo = new MutationObserver(function () { syncTheme(); applyAccent(); var l = $(".mp-dot.custom"); if (l && root.dataset.mpal !== "libre") l.classList.remove("on"); });
  mo.observe(root, { attributes: true, attributeFilter: ["data-theme", "data-mpal", "data-season"] });
  applyAccent();

  /* ---------- Intensidad de las temporadas ---------- */
  var fxRow = $("#fx-row"), fxSeg = $("#pn-fx");
  if (fxRow && fxSeg) {
    if (root.hasAttribute("data-season-auto") || root.hasAttribute("data-season")) fxRow.hidden = false;
    var paintFx = function () {
      var v = root.dataset.fx || "normal";
      $$("button", fxSeg).forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.fx === v)); });
    };
    paintFx();
    fxSeg.addEventListener("click", function (e) {
      var b = e.target.closest("button[data-fx]"); if (!b) return;
      if (b.dataset.fx === "normal") root.removeAttribute("data-fx"); else root.dataset.fx = b.dataset.fx;
      CP.store.set("cp-fx", b.dataset.fx);
      paintFx();
      if (CP.rebuildSeason) CP.rebuildSeason();
    });
  }

  /* ---------- Correo para mensajes importantes ---------- */
  function mailCard() {
    var c = S.contact || {}, grid = $(".mail-grid");
    if (!grid || !c.email || $(".mail-alt")) return;
    var d = document.createElement("div");
    d.className = "card mail-alt reveal";
    var href = "mailto:" + encodeURIComponent(c.email).replace(/%40/g, "@") + (c.subject ? "?subject=" + encodeURIComponent(c.subject) : "");
    d.innerHTML = '<p><b>¿Algo importante o privado?</b>Para eso es mejor el correo: te respondo por ahí.</p>' +
      '<a class="btn btn-tonal rip" href="' + href + '">' + CP.icon("mail") + "Escribir por correo</a>";
    grid.parentNode.insertBefore(d, grid.nextSibling);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mailCard); else mailCard();

  /* ---------- Ctrl+K: buscar en el sitio ---------- */
  document.addEventListener("keydown", function (e) {
    if ((e.ctrlKey || e.metaKey) && (e.key === "k" || e.key === "K")) {
      e.preventDefault();
      if (CP.panel) CP.panel.open();
      setTimeout(function () { var q = $("#pn-q"); if (q) q.focus(); }, 380);
    }
  });

  /* ---------- Brillo que sigue al cursor ---------- */
  if (window.matchMedia && matchMedia("(hover: hover) and (pointer: fine)").matches) {
    var pend = null, ticking = false;
    document.addEventListener("pointermove", function (e) {
      if (root.classList.contains("lite") || root.classList.contains("calm") || root.dataset.skin === "classic") return;
      var el = e.target.closest && e.target.closest(".card, .strip-card");
      if (!el) return;
      pend = { el: el, x: e.clientX, y: e.clientY };
      if (ticking) return; ticking = true;
      requestAnimationFrame(function () {
        ticking = false; if (!pend) return;
        var r = pend.el.getBoundingClientRect();
        pend.el.style.setProperty("--mx", (pend.x - r.left) + "px"); pend.el.style.setProperty("--my", (pend.y - r.top) + "px");
      });
    }, { passive: true });
  }
})();
