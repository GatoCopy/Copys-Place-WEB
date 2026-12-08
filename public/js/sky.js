/* ==========================================================
   Copy's Place — Cielo (día/noche)
   Crea la capa #sky: sol con rayos y nubes de día; luna con ondas,
   estrellas y estrella fugaz de noche. Los estilos viven en css/sky.css.
   ========================================================== */
(function () {
  "use strict";
  var root = document.documentElement;
  if (document.getElementById("sky")) return;
  var small = window.matchMedia("(max-width: 700px)").matches || root.classList.contains("lite");

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function shadows(n, tint) {
    var out = [], cols = tint || ["#ffffff", "#fff4d6", "#dbe6ff", "#ffe0f0"];
    for (var i = 0; i < n; i++) out.push(rnd(0, 100).toFixed(1) + "vw " + rnd(0, 78).toFixed(1) + "vh 0 0 " + cols[(Math.random() * cols.length) | 0]);
    return out.join(",");
  }

  var sky = document.createElement("div");
  sky.id = "sky"; sky.setAttribute("aria-hidden", "true");

  var clouds = small ? 2 : 4, c = "";
  var spec = [[11, 1.2, 150, 0.85], [24, 0.8, 190, 0.6], [6, 1.5, 230, 0.5], [34, 0.9, 170, 0.55]];
  for (var i = 0; i < clouds; i++) {
    var s = spec[i];
    c += '<i class="sk-cloud c' + (i + 1) + '" style="--y:' + s[0] + 'vh;--s:' + s[1] + ';--d:' + s[2] + 's;--o:' + s[3] + ';--dl:-' + ((i * 47) % s[2]) + 's;--x:' + (i * 27 % 90) + 'vw"></i>';
  }

  var HILLS = '<i class="sk-hills"><b class="h1"></b><b class="h2"></b></i>';
  var SPARK = '';
  for (var q = 0; q < (small ? 4 : 7); q++) SPARK += '<i class="sk-spark" style="--x:' + ((q * 37 + 9) % 92) + 'vw;--y:' + ((q * 23 + 6) % 46) + 'vh;--s:' + (10 + (q % 3) * 6) + 'px;--dl:-' + q * 0.9 + 's"></i>';

  sky.innerHTML =
    '<div class="sk-d"><i class="g"></i>' +
      '<i class="sk-sun"><b class="rays"></b><b class="rays b"></b><b class="disc"></b></i>' +
      '<i class="sk-rainbow"></i>' + c + HILLS +
    '</div>' +
    '<div class="sk-n"><i class="g"></i>' +
      '<i class="sk-stars s1"></i><i class="sk-stars s2"></i><i class="sk-stars s3"></i><i class="sk-shoot"></i>' +
      '<i class="sk-moon"><b class="rip r1"></b><b class="rip r2"></b><b class="rip r3"></b><b class="disc"></b></i>' +
      '<i class="sk-cloud c1" style="--y:16vh;--s:1.3;--d:200s;--dl:-60s;--x:20vw"></i>' + SPARK + HILLS +
    '</div>' +
    /* Capa de pelicula antigua (solo se muestra en el estilo retro) */
    '<div class="sk-x sk-film"><i class="grain"></i><i class="vig"></i><i class="scr"></i></div>';
  document.body.insertBefore(sky, document.body.firstChild);

  var n1 = small ? 38 : 90, n2 = small ? 10 : 26, n3 = small ? 0 : 40;
  sky.querySelector(".s1").style.boxShadow = shadows(n1);
  sky.querySelector(".s2").style.boxShadow = shadows(n2, ["#ffffff", "#fff0c8", "#cfe0ff"]);
  if (n3) sky.querySelector(".s3").style.boxShadow = shadows(n3);

  /* Se pausa en pestañas ocultas (ahorra batería) */
  document.addEventListener("visibilitychange", function () { sky.classList.toggle("sk-pause", document.hidden); });

  /* El sol y la luna se alejan un poco al hacer scroll (solo con puntero fino) */
  if (!small && window.matchMedia("(pointer: fine)").matches && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    var tick = false;
    window.addEventListener("scroll", function () {
      if (tick) return; tick = true;
      requestAnimationFrame(function () { tick = false; sky.style.setProperty("--sy", Math.min(window.scrollY, 900)); });
    }, { passive: true });
  }
})();
