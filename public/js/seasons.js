/* ==========================================================
   Copy's Place — Efectos de temporada (solo versión moderna)
   La temporada la decide data/calendar.js (atributo data-season en <html>).
   Aquí se construyen los efectos: murciélagos y arañas (Halloween), nieve
   y lucecitas (Navidad), globos y confeti (cumpleaños), corazones
   (San Valentín), arcoíris (Orgullo), fuegos artificiales (Año Nuevo),
   peces y huellitas (Día del Gato), el aviso y el switch para apagarlo. Los colores y animaciones están en
   css/seasons.css.
   ========================================================== */
(function () {
  "use strict";
  var CP = window.CP, C = window.CALENDAR, root = document.documentElement;
  if (!C || !root.getAttribute("data-season-auto")) return;   // hoy no hay temporada

  var season = root.getAttribute("data-season-auto");
  var copy = C.copy[season];
  var $ = CP.$;
  var built = null, fwTimer = 0;

  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html) e.innerHTML = html;
    return e;
  }
  function sym(id, cls) {
    return '<svg class="' + (cls || "icon") + '" aria-hidden="true"><use href="#' + id + '"/></svg>';
  }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function isClassic() { return root.dataset.skin === "classic"; }

  /* ---------- Confeti (canvas ligero) ---------- */
  var cvs = null, ctx = null, parts = [], raf = 0;
  function sizeCanvas() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    cvs.width = innerWidth * dpr; cvs.height = innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function loop() {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    parts = parts.filter(function (p) { return p.life < p.max && p.y < innerHeight + 30; });
    parts.forEach(function (p) {
      p.vy += p.g === undefined ? 0.26 : p.g; p.vx *= p.drag || 0.99; p.vy *= p.drag || 0.992;
      p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.life++;
      ctx.globalAlpha = p.life > p.max - 40 ? Math.max((p.max - p.life) / 40, 0) : 1;
      ctx.fillStyle = p.c;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      if (p.round) { ctx.beginPath(); ctx.arc(0, 0, p.w / 2, 0, 6.283); ctx.fill(); }
      else ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    });
    if (parts.length) raf = requestAnimationFrame(loop);
    else { raf = 0; cvs.remove(); cvs = null; window.removeEventListener("resize", sizeCanvas); }
  }
  function ensureCanvas() {
    if (cvs) return;
    cvs = el("canvas", "confetti-canvas");
    cvs.setAttribute("aria-hidden", "true");
    document.body.appendChild(cvs);
    ctx = cvs.getContext("2d");
    sizeCanvas();
    window.addEventListener("resize", sizeCanvas);
  }
  function palette() {
    if (copy && copy.colors) return copy.colors;
    var cs = getComputedStyle(root);
    return ["--sx1", "--sx2", "--sx3"].map(function (v) { return cs.getPropertyValue(v).trim(); }).concat(["#ffffff", "#ffd24a"]);
  }
  /* Fuego artificial: una explosión redonda de chispas */
  CP.firework = function (x, y) {
    if (CP.reduceMotion || isClassic()) return;
    ensureCanvas();
    var cols = palette(), c = cols[Math.floor(Math.random() * cols.length)], n = CP.lite ? 18 : 34, i;
    for (i = 0; i < n; i++) {
      var a = (i / n) * 6.283 + rnd(-0.08, 0.08), sp = rnd(2.2, 6.2);
      parts.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, w: rnd(2.5, 4), h: 3, rot: 0, vr: 0,
        c: i % 7 === 0 ? "#ffffff" : c, life: 0, max: rnd(70, 105), round: true, g: 0.07, drag: 0.965 });
    }
    if (!raf) raf = requestAnimationFrame(loop);
  };
  CP.confetti = function (x, y, n, spread) {
    if (CP.reduceMotion || isClassic()) return;
    ensureCanvas();
    var cols = palette();
    n = Math.ceil(n * (CP.lite ? 0.375 : 0.75));
    for (var i = 0; i < n; i++) {
      var a = -Math.PI / 2 + (Math.random() - 0.5) * (spread || 1.3) * Math.PI;
      var sp = rnd(7, 15);
      parts.push({
        x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        w: rnd(6, 11), h: rnd(4, 7), rot: rnd(0, 6.28), vr: rnd(-0.35, 0.35),
        c: cols[i % cols.length], life: 0, max: rnd(150, 250), round: Math.random() < 0.3
      });
    }
    if (!raf) raf = requestAnimationFrame(loop);
  };

  /* ---------- Construcción por temporada ---------- */
  function Q(n) { var k = { low: 0.5, high: 1.35 }[root.dataset.fx] || 1; return Math.max(1, Math.round(n * k)); }   // intensidad elegida
  function buildHero(layer) {
    var hero = $(".hero");
    if (!hero) return;
    // huellitas → iconos de la temporada
    var icons = {
      halloween: ["s-bat", "s-ghost", "s-pumpkin", "s-spider", "s-bat", "s-pumpkin"],
      xmas: ["i-ac_unit", "s-tree", "i-star", "s-gift", "i-ac_unit", "i-stars"],
      birthday: ["s-balloon", "i-cake", "i-celebration", "s-balloon", "i-star", "i-stars"],
      valentine: ["s-heart", "i-star", "s-heart", "s-gift", "s-heart", "i-stars"],
      pride: ["s-heart", "s-rainbow", "i-star", "s-heart", "s-rainbow", "i-stars"],
      newyear: ["s-sparkle", "i-celebration", "i-stars", "s-sparkle", "i-star", "s-gift"],
      memorial: ["i-nightlight", "i-star", "s-heart", "i-nightlight", "i-stars", "i-star"],
      catday: ["s-fish", "s-crown", "i-pets", "s-fish", "i-pets", "i-star"],
      dogday: ["i-pets", "i-star", "i-pets", "s-heart", "i-pets", "i-stars"],
      anniversary: ["s-balloon", "i-cake", "i-celebration", "s-balloon", "i-star", "i-stars"],
      launch: ["s-sparkle", "i-celebration", "i-stars", "s-sparkle", "i-star", "s-gift"]
    }[season];
    var paws = $(".paws", hero);
    if (paws && icons) {
      var sp = paws.cloneNode(true);
      sp.classList.add("season-paws");
      CP.$$("svg use", sp).forEach(function (u, i) { u.setAttribute("href", "#" + icons[i % icons.length]); });
      paws.after(sp);
      layer.push(sp);
    }
    // chip de temporada
    var chip = $(".hero-copy > .chip", hero);
    if (chip) {
      var sc = el("span", "chip tonal static rise season-chip", sym(copy.chipIcon) + copy.chip);
      sc.style.setProperty("--d", 0);
      chip.before(sc);
      layer.push(sc);
    }
    // telarañas y niebla
    if (season === "halloween") {
      var h = el("div", "season-hero",
        '<div class="web l">' + sym("s-web", "") + '</div><div class="web r">' + sym("s-web", "") + '</div>' +
        '<div class="fog"></div><div class="fog b"></div>');
      hero.prepend(h);
      layer.push(h);
    }
  }


  /* ---------- Escenografia de temporada: siluetas planas, estaticas (no cuestan nada) ---------- */
  var HB = '<path class="a" d="M0 150Q200 86 430 138T830 118T1200 140V220H0Z"/><path class="b" d="M0 192Q300 140 610 186T1200 168V220H0Z"/>';
  function gift(x, y, w, c, r) { return '<g transform="translate(' + x + ' ' + y + ')"><rect width="' + w + '" height="' + w + '" rx="4" fill="' + c + '"/><rect x="' + (w / 2 - 4) + '" width="8" height="' + w + '" fill="' + r + '"/><rect y="' + (w / 2 - 4) + '" width="' + w + '" height="8" fill="' + r + '"/></g>'; }
  function tree(x, y, h, c) { return '<g transform="translate(' + x + ' ' + y + ')" fill="' + c + '"><path d="M0 -' + h + 'L' + h * 0.34 + ' -' + h * 0.5 + 'H-' + h * 0.34 + 'Z"/><path d="M0 -' + h * 0.72 + 'L' + h * 0.44 + ' -' + h * 0.18 + 'H-' + h * 0.44 + 'Z"/><rect x="-5" y="-' + h * 0.18 + '" width="10" height="' + h * 0.18 + '" fill="#6b3f22"/></g>'; }
  function heart(x, y, s, c) { return '<path transform="translate(' + x + ' ' + y + ') scale(' + s + ')" fill="' + c + '" d="M0 8C-14-4-6-16 0-8 6-16 14-4 0 8Z"/>'; }
  function cat(x, y, s) { return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')" fill="#2a1a3a"><ellipse cx="0" cy="-14" rx="16" ry="14"/><circle cx="0" cy="-36" r="11"/><path d="M-10 -42L-8 -54L-1 -45ZM10 -42L8 -54L1 -45Z"/><path d="M14 -10Q40 -12 34 -34" fill="none" stroke="#2a1a3a" stroke-width="5" stroke-linecap="round"/></g>'; }
  var SCENE = {
    xmas: function () { return HB + tree(150, 190, 90, "#1f6b4a") + tree(235, 196, 60, "#2a8159") + tree(1010, 188, 100, "#1f6b4a") + tree(1100, 196, 64, "#2a8159") +
      '<g transform="translate(860 176)"><circle cy="-8" r="22" fill="#fff"/><circle cy="-38" r="15" fill="#fff"/><circle cx="-5" cy="-41" r="2" fill="#222"/><circle cx="5" cy="-41" r="2" fill="#222"/><path d="M0 -37L14 -34L0 -32Z" fill="#ff8a2a"/><rect x="-16" y="-27" width="32" height="5" fill="#d8283e"/><path d="M-12 -51h24l-4 -12h-16Z" fill="#35254a"/></g>' + gift(420, 176, 26, "#d8283e", "#ffd24a") + gift(452, 184, 18, "#2a8159", "#fff") + cat(436, 176, 0.7) + '<path transform="translate(436 128) scale(.7)" d="M-10 -4Q0 -20 12 -4Z" fill="#d8283e"/>'; },
    halloween: function () { return HB + '<g fill="#2a1646"><path d="M1040 200V120l-10 -30 14 14 4 -34 6 32 16 -22 -8 28 22 -8 -22 20v80Z"/></g>' +
      '<g fill="#8c86ad"><path d="M170 200v-46q0-16 16-16t16 16v46Z"/><path d="M270 204v-36q0-14 14-14t14 14v36Z"/><path d="M700 204v-40q0-14 14-14t14 14v40Z"/></g>' +
      '<g fill="#ff8a1f"><ellipse cx="450" cy="188" rx="26" ry="22"/><ellipse cx="860" cy="192" rx="20" ry="17"/></g><g fill="#4a7a2a"><rect x="447" y="162" width="6" height="8"/><rect x="858" y="171" width="5" height="7"/></g><g fill="#2a1646"><path d="M440 184l5 -7 5 7ZM455 184l5 -7 5 7Z" transform="translate(-6 0)"/></g>' + cat(200, 154, 0.8); },
    newyear: function () { var b = "", i, x = 0, hs = [80, 130, 60, 150, 100, 70, 140, 90, 120, 60, 110, 150, 80, 100]; for (i = 0; i < hs.length; i++) { var w = 70 + (i * 13) % 40; b += '<rect x="' + x + '" y="' + (220 - hs[i]) + '" width="' + w + '" height="' + hs[i] + '" fill="' + (i % 2 ? "#1d2257" : "#141a46") + '"/>'; for (var k = 0; k < 4; k++) b += '<rect x="' + (x + 10 + (k % 2) * 24) + '" y="' + (220 - hs[i] + 14 + Math.floor(k / 2) * 26) + '" width="8" height="12" fill="#ffd24a" opacity="' + (k % 3 ? 0.9 : 0.35) + '"/>'; x += w + 6; } return b; },
    birthday: function () { return HB + gift(120, 170, 40, "#e5334f", "#ffd24a") + gift(172, 182, 28, "#12a38e", "#fff") + gift(930, 168, 44, "#ffa800", "#e5334f") + gift(990, 184, 26, "#7a5cff", "#ffe9a3") +
      '<g transform="translate(640 168)"><rect x="-34" y="0" width="68" height="30" rx="6" fill="#ffd3d6"/><rect x="-34" y="-8" width="68" height="14" rx="6" fill="#e5334f"/><rect x="-3" y="-30" width="6" height="22" fill="#12a38e"/><path d="M0 -42q-7 8 0 12q7 -4 0 -12Z" fill="#ffa800"/></g>'; },
    valentine: function () { return HB + heart(160, 188, 2.2, "#e5334f") + heart(250, 196, 1.4, "#ff8da1") + heart(560, 190, 1.8, "#ff8da1") + heart(930, 186, 2.6, "#e5334f") + heart(1040, 196, 1.5, "#ffd3d6"); },
    pride: function () { var cs = ["#e40303", "#ff8c00", "#ffed00", "#008026", "#24a0ff", "#a742c9"], r = "", i; for (i = 0; i < 6; i++) r += '<circle cx="880" cy="250" r="' + (230 - i * 20) + '" fill="none" stroke="' + cs[i] + '" stroke-width="20"/>'; return r + HB; },
    catday: function () { return HB + cat(180, 180, 1) + cat(930, 186, 0.8) + '<path transform="translate(560 196) scale(1.2)" fill="#ff8a2a" d="M0 0q16 -16 34 0q-16 14 -34 0ZM34 0l10 -9v18Z"/>'; },
    dogday: function () { return HB + '<g transform="translate(900 190)"><rect x="-46" y="-50" width="92" height="52" fill="#c9783a"/><path d="M-56 -48L0 -92L56 -48Z" fill="#9c4f22"/><path d="M-16 2v-30q0 -16 16 -16t16 16v30Z" fill="#2a1a3a"/></g><g transform="translate(240 192) rotate(-14)" fill="#fff3d0"><rect x="-24" y="-5" width="48" height="10" rx="4"/><circle cx="-26" cy="-6" r="7"/><circle cx="-26" cy="6" r="7"/><circle cx="26" cy="-6" r="7"/><circle cx="26" cy="6" r="7"/></g>'; },
    memorial: function () { return HB + '<g transform="translate(600 196)"><rect x="-12" y="-40" width="24" height="40" rx="3" fill="#e9e3d0"/><path d="M0 -76q-12 16 0 28q12 -12 0 -28Z" fill="#ffd36a"/></g>' + '<circle cx="600" cy="-148" r="0"/>'; }
  };
  SCENE.anniversary = SCENE.birthday; SCENE.launch = SCENE.birthday;
  function buildScene() {
    var f = SCENE[season]; if (!f || root.getAttribute("data-tema") === "retro") return;
    var d = el("div", "", '<svg viewBox="0 0 1200 220" preserveAspectRatio="xMidYMax slice" focusable="false">' + f() + "</svg>");
    d.id = "season-scene"; d.setAttribute("aria-hidden", "true"); var sk = document.getElementById("sky"); if (sk) sk.after(d); else document.body.prepend(d); built.push(d);
  }

  function build() {
    if (built) return;
    built = [];
    var fx = el("div"); fx.id = "season-fx"; fx.setAttribute("aria-hidden", "true");
    var top = el("div"); top.id = "season-top"; top.setAttribute("aria-hidden", "true");
    document.body.append(fx, top);
    built.push(fx, top);
    var motion = !CP.reduceMotion, lite = !!CP.lite, i;   // en modo ligero hay menos piezas animadas

    if (season === "halloween") {
      if (motion) {
        [[14, 34, 22, -4], [32, 26, 28, -13], [22, 40, 19, -9]].slice(0, lite ? 1 : 2).forEach(function (b) {
          var d = el("div", "bat", sym("s-bat", ""));
          d.style.cssText = "--y:" + b[0] + "%;--s:" + b[1] + "px;--t:" + b[2] + "s;--d:" + b[3] + "s";
          fx.appendChild(d);
        });
      }
      [[7, 110, 4.6], [90, 150, 5.4]].forEach(function (s) {
        var d = el("div", "spider", sym("s-spider", ""));
        d.style.cssText = "--x:" + s[0] + "%;--len:" + s[1] + "px;--t:" + s[2] + "s";
        top.appendChild(d);
      });
    }

    if (season === "xmas") {
      if (motion) {
        var n = Q(lite ? 8 : innerWidth < 600 ? 18 : 34);
        for (i = 0; i < n; i++) {
          var f = el("i", "flake"), t = rnd(12, 24), s = rnd(3, 6.5);
          f.style.cssText = "--x:" + rnd(0, 100).toFixed(1) + "%;--s:" + s.toFixed(1) + "px;--o:" + rnd(0.3, 0.68).toFixed(2) +
            ";--t:" + t.toFixed(1) + "s;--d:-" + (Math.random() * t).toFixed(1) + "s;--dx:" + rnd(-80, 80).toFixed(0) + "px";
          fx.appendChild(f);
        }
      }
      var lights = el("div", "lights");
      var cols = ["#ff4d4d", "#ffd24a", "#4fe08a", "#4da6ff"];
      var count = Math.ceil(innerWidth / (lite ? 64 : 42));
      for (i = 0; i < count; i++) {
        var b = el("i");
        b.style.cssText = "--c:" + cols[i % cols.length] + ";--d:" + ((i % 5) * 0.45).toFixed(2) + "s";
        lights.appendChild(b);
      }
      $("#appbar").appendChild(lights);
      built.push(lights);
    }

    if ((season === "birthday" || season === "anniversary") && motion) {
      var cv = ["var(--sx1)", "var(--sx2)", "var(--sx3)"];
      [8, 28, 50, 72, 90].filter(function (x, k) { return !lite || k % 2 === 0; }).forEach(function (x, k) {
        var bl = el("div", "balloon", sym("s-balloon", ""));
        var t = rnd(21, 34);
        bl.style.cssText = "--x:" + x + "%;--s:" + rnd(54, 74).toFixed(0) + "px;--c:" + cv[k % 3] + ";--t:" + t.toFixed(1) + "s;--d:-" + (Math.random() * t).toFixed(1) + "s";
        fx.appendChild(bl);
      });
    }

    if (season === "valentine" || season === "pride") {
      var hc = season === "pride" ? ["#e40303", "#ff8c00", "#ffed00", "#008026", "#24a0ff", "#a742c9"] : ["var(--sx1)", "var(--sx2)", "var(--sx3)"];
      if (motion) for (i = 0; i < Q(lite ? 5 : 13); i++) {
        var hf = el("div", "heartfly", sym("s-heart", "")), ht = rnd(15, 29);
        hf.style.cssText = "--x:" + rnd(2, 96).toFixed(1) + "%;--s:" + rnd(14, 34).toFixed(0) + "px;--c:" + hc[i % hc.length] +
          ";--t:" + ht.toFixed(1) + "s;--d:-" + (Math.random() * ht).toFixed(1) + "s";
        fx.appendChild(hf);
      }
    }

    if (season === "newyear" || season === "launch") {
      var sc = ["var(--sx1)", "var(--sx2)", "var(--sx3)", "#ffffff"];
      for (i = 0; i < Q(lite ? 5 : 12); i++) {
        var sp = el("i", "spark");
        sp.style.cssText = "--x:" + rnd(2, 96).toFixed(1) + "%;--y:" + rnd(8, 88).toFixed(1) + "%;--s:" + rnd(8, 20).toFixed(0) + "px;--c:" + sc[i % sc.length] + ";--d:" + rnd(0, 2.6).toFixed(2) + "s";
        fx.appendChild(sp);
      }
      if (motion) {
        var go = function () {
          if (!document.hidden) CP.firework(rnd(0.12, 0.88) * innerWidth, rnd(0.14, 0.5) * innerHeight);
          fwTimer = setTimeout(go, rnd(2800, 5000));
        };
        fwTimer = setTimeout(go, 1800);
      }
    }

    if (season === "memorial" && motion) {          // luciérnagas: luces pequeñas y lentas
      for (i = 0; i < Q(16); i++) {
        var ff = el("i", "firefly"), fT = rnd(12, 22);
        ff.style.cssText = "--x:" + rnd(3, 97).toFixed(1) + "%;--y:" + rnd(25, 95).toFixed(1) + "%;--s:" + rnd(3, 6).toFixed(1) +
          "px;--t:" + fT.toFixed(1) + "s;--d:-" + (Math.random() * fT).toFixed(1) + "s;--dx:" + rnd(-60, 60).toFixed(0) + "px";
        fx.appendChild(ff);
      }
    }

    if (season === "dogday" && motion) {
      var dc = ["var(--sx1)", "var(--sx2)", "var(--sx3)"];
      for (i = 0; i < Q(9); i++) {
        var dp = el("div", "heartfly", sym(i % 4 === 3 ? "s-heart" : "i-pets", "")), dt = rnd(17, 32);
        dp.style.cssText = "--x:" + rnd(2, 96).toFixed(1) + "%;--s:" + rnd(18, 36).toFixed(0) + "px;--c:" + dc[i % 3] +
          ";--t:" + dt.toFixed(1) + "s;--d:-" + (Math.random() * dt).toFixed(1) + "s";
        fx.appendChild(dp);
      }
    }

    if (season === "catday" && motion) {
      [[18, 30, 24, -2], [42, 24, 30, -12], [64, 34, 21, -7]].forEach(function (b) {
        var d = el("div", "fish", sym("s-fish", ""));
        d.style.cssText = "--y:" + b[0] + "%;--s:" + b[1] + "px;--t:" + b[2] + "s;--d:" + b[3] + "s";
        fx.appendChild(d);
      });
      var pc = ["var(--sx1)", "var(--sx2)", "var(--sx3)"];
      for (i = 0; i < 9; i++) {
        var pw = el("div", "heartfly", sym("i-pets", "")), pt = rnd(14, 24);
        pw.style.cssText = "--x:" + rnd(2, 96).toFixed(1) + "%;--s:" + rnd(18, 34).toFixed(0) + "px;--c:" + pc[i % 3] +
          ";--t:" + pt.toFixed(1) + "s;--d:-" + (Math.random() * pt).toFixed(1) + "s";
        fx.appendChild(pw);
      }
    }

    buildScene();
    buildHero(built);
    showBanner();
  }

  function teardown() {
    clearTimeout(fwTimer);
    (built || []).forEach(function (n) { n.remove(); });
    built = null;
    var b = $(".season-banner"); if (b) b.remove();
  }

  /* ---------- Aviso de temporada ---------- */
  function showBanner() {
    /* El aviso sale una sola vez al día por temporada (y no si el panel está abierto) */
    var now = new Date(), day = now.getFullYear() + "-" + (now.getMonth() + 1) + "-" + now.getDate();
    var key = "cp-banner-" + season;
    if (CP.store.get(key) === day && !C.preview) return;
    var info = copy.banner(C.now, C.daysTo);
    var b = el("div", "season-banner");
    b.setAttribute("role", "status");
    b.innerHTML = '<span class="sb-ico">' + sym(copy.bannerIcon, "") + '</span>' +
      '<div class="sb-body"><strong></strong><p></p><div class="sb-actions"></div></div>' +
      '<button class="icon-btn rip" type="button" aria-label="Cerrar aviso">' + CP.icon("close") + "</button>";
    b.querySelector("strong").textContent = info.title;
    b.querySelector("p").textContent = info.text;
    var acts = b.querySelector(".sb-actions");
    if (info.confetti) {
      var cb = el("button", "btn btn-filled rip", CP.icon("celebration") + "¡Confeti!");
      cb.type = "button";
      cb.addEventListener("click", function () {
        CP.confetti(innerWidth * 0.2, innerHeight, 90, 1.1);
        CP.confetti(innerWidth * 0.8, innerHeight, 90, 1.1);
        if (CP.reduceMotion) CP.toast("¡Gracias por pasar!");
      });
      acts.appendChild(cb);
    }
    if (info.link) {
      var a = el("a", "btn btn-tonal rip", CP.icon("forum") + info.link.label);
      a.href = info.link.url;
      a.addEventListener("click", function () { close(); });
      acts.appendChild(a);
    }
    if (!acts.children.length) acts.remove();
    document.body.appendChild(b);

    var timer;
    function close() {
      clearTimeout(timer);
      b.classList.remove("show");
      CP.store.set(key, day);
      setTimeout(function () { b.remove(); }, 700);
    }
    b.querySelector(".icon-btn").addEventListener("click", close);
    function arm() { clearTimeout(timer); timer = setTimeout(close, info.stay || (info.confetti ? 18000 : 11000)); }
    b.addEventListener("pointerenter", function () { clearTimeout(timer); });
    b.addEventListener("pointerleave", arm);
    b.addEventListener("focusin", function () { clearTimeout(timer); });
    setTimeout(function () {
      if (document.body.classList.contains("drawer-open")) { b.remove(); return; }
      b.classList.add("show"); arm();
    }, 1400);

    if (info.confetti) {
      setTimeout(function () {
        CP.confetti(innerWidth * 0.12, innerHeight, 80, 1.0);
        CP.confetti(innerWidth * 0.88, innerHeight, 80, 1.0);
      }, 1500);
    }
  }

  /* ---------- Switch para apagar la decoración ---------- */
  var sw = $("#season-switch"), tog = $("#season-toggle"), lbl = $("#season-label");
  function showing() { return !!root.getAttribute("data-season"); }
  function reflect() { tog.setAttribute("aria-checked", String(showing())); }
  if (sw && tog) {
    sw.hidden = false;
    var names = { halloween: "Halloween", xmas: "Navidad", birthday: "cumpleaños", valentine: "San Valentín", pride: "Orgullo", newyear: "Año Nuevo", catday: "Día del Gato", dogday: "Día del Perro", anniversary: "aniversario", launch: "lanzamiento", memorial: "Día de recuerdo" };
    lbl.textContent = "Decoración de " + names[season];
    reflect();
    tog.addEventListener("click", function () {
      if (showing()) {
        root.removeAttribute("data-season");
        teardown();
        CP.store.set("cp-season-off", "1");
      } else {
        root.setAttribute("data-season", season);
        CP.store.set("cp-season-off", "0");
        build();
      }
      reflect();
      if (season === "dogday") setTimeout(function () { location.reload(); }, 250);   // el perro reemplaza al gato al cargar
    });
  }

  if (showing()) build();
  /* Al cambiar el modo ligero se reconstruye la decoración con más o menos piezas */
  CP.rebuildSeason = function () { if (!showing() || !built) return; teardown(); build(); };

  /* Las lucecitas se recalculan al cambiar el ancho de la ventana */
  var rt;
  window.addEventListener("resize", function () {
    if (season !== "xmas" || !showing()) return;
    clearTimeout(rt);
    rt = setTimeout(function () { teardown(); build(); }, 300);
  });
})();
