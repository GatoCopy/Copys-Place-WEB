/* Copy's Place — sección «Ruta»: ahora / próximo / hecho, versiones y encuesta «Tú decides» (D1) */
(function () {
  "use strict";
  var CP = window.CP, S = window.SITE; if (!CP || !S) return;
  var esc = CP.esc, icon = CP.icon;
  CP.registerType("ruta", function (sec, body) {
    var R = S.ruta || {}, P = R.poll;
    function bars(a) { return (a || []).map(function (x) { return '<li><span>' + esc(x.t) + '</span><div class="rt-bar" role="progressbar" aria-valuenow="' + x.p + '" aria-valuemin="0" aria-valuemax="100"><i style="--w:' + x.p + '%"></i></div><b>' + x.p + '%</b></li>'; }).join(""); }
    body.innerHTML =
      '<div class="rt-grid reveal">' +
      '<article class="card rt-card"><h3>' + icon("bolt") + 'Ahora</h3><ul class="rt-list">' + bars(R.now) + '</ul></article>' +
      '<article class="card rt-card"><h3>' + icon("flag") + 'Después</h3><ul class="rt-list">' + bars(R.next) + '</ul></article>' +
      '<article class="card rt-card"><h3>' + icon("check_circle") + 'Hecho</h3><ul class="rt-done">' + (R.done || []).map(function (d) { return "<li>" + esc(d) + "</li>"; }).join("") + '</ul></article>' +
      "</div>";
    var vers = R.versions || [];
    if (vers.length) {
      body.insertAdjacentHTML("afterbegin",
        '<div class="pop-wrap reveal" id="ver-wrap"><button class="btn btn-tonal rip pop-btn" type="button" aria-expanded="false" aria-controls="ver-pop">' + icon("schedule") +
        '<span>Versiones de la página</span>' + icon("expand_more", "pop-chev") + "</button>" +
        '<div class="pop" id="ver-pop" hidden><ol class="ver-list">' + vers.map(function (v) {
          return '<li class="' + (v.now ? "is-now" : "") + '"><span class="rt-vbadge">' + esc(v.v) + "</span><div><b>" + esc(v.name) + (v.now ? ' <em>actual</em>' : "") + "</b><small>" +
            esc(v.when || "") + " · " + esc((v.items && v.items[0] && v.items[0][1]) || "") + "</small></div></li>";
        }).join("") + "</ol></div></div>");
      var wrap = body.querySelector("#ver-wrap"), btn = wrap.querySelector(".pop-btn"), pop = wrap.querySelector(".pop");
      var tm = 0;
      function set(open) {
        clearTimeout(tm); btn.setAttribute("aria-expanded", String(open));
        if (open) { pop.hidden = false; requestAnimationFrame(function () { pop.classList.add("on"); }); }
        else { pop.classList.remove("on"); tm = setTimeout(function () { pop.hidden = true; }, CP.reduceMotion ? 0 : 220); }
      }
      btn.addEventListener("click", function () { set(btn.getAttribute("aria-expanded") !== "true"); });
      if (window.matchMedia("(hover: hover)").matches) {
        wrap.addEventListener("mouseenter", function () { set(true); });
        wrap.addEventListener("mouseleave", function () { set(false); });
      }
      document.addEventListener("click", function (e) { if (!wrap.contains(e.target)) set(false); });
      document.addEventListener("keydown", function (e) { if (e.key === "Escape") set(false); });
    }
  });
})();
