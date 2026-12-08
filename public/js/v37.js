/* ==========================================================
   Copy's Place 3.7 (pre-lanzamiento) — pequeños extras
   - Interruptor de tema: estado accesible sincronizado.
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

  new MutationObserver(syncTheme).observe(root, { attributes: true, attributeFilter: ["data-theme"] });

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
      if (root.classList.contains("lite") || root.classList.contains("calm") || root.dataset.tema === "retro") return;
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
