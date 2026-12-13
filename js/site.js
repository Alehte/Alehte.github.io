/* lehtestudios — küçük süsleme betiği. Sayfa bu dosya olmadan da eksiksiz okunur.
   1) Giriş: ateş böceği başlığın üstünden geçer, ışığı ızgarayı, başlığı ve telefonu aydınlatır.
      Sonra fareyi (ya da dokunulan yeri) yavaşça izler, boşta kalınca başlığın çevresinde dolaşır.
   2) Oyunlar: ekranın ortasına gelen oyun etkin olur; sabit telefonun ekranı ve sahnenin ışık rengi ona döner.
   Hareketi azalt açıksa ateş böceği sabit durur, hiçbir şey canlanmaz. */
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- 1) ateş böceği ---------- */
  // Performans: her karede yalnızca birkaç öğenin transform'u değişir (ekran kartında birleştirilir).
  // Maske ya da gradyan her karede yeniden çizilmez; ölçüler yalnızca boyut değişince alınır.
  var hero = document.querySelector(".hero");
  var title = document.querySelector(".title");
  if (hero && title) {
    var swarm = hero.querySelector(".firefly");
    var fly = swarm.querySelector(".fly");
    var glow = hero.querySelector(".firefly-light");
    var trail = Array.prototype.slice.call(swarm.querySelectorAll(".trail"));
    var gSpot = hero.querySelector(".spot-grid"), gIn = gSpot && gSpot.firstElementChild;
    var tSpot = title.querySelector(".spot-title"), tIn = tSpot && tSpot.firstElementChild;
    var phone = hero.querySelector(".hero-phone");
    var hole = hero.querySelector(".shade-hole");
    var R = 220, Rt = 231, Rp = 308, tOff = { x: 0, y: 0 }, pOff = { x: 0, y: 0, w: 0, h: 0 }, sw = 0, sh = 0;
    var box = { x: 0, y: 0, w: 0, h: 0 }, heroRect = { left: 0, top: 0 };
    var x = -80, y = 0, tx = 0, ty = 0, history = [];
    var mode = "intro", t0 = 0, last = 0, running = false, visible = true;
    var finePointer = window.matchMedia("(pointer: fine)").matches;

    function measure() {
      var h = hero.getBoundingClientRect();
      var r = title.getBoundingClientRect();
      box = { x: r.left - h.left, y: r.top - h.top, w: r.width, h: r.height };
      tOff = { x: box.x, y: box.y };
      R = Math.max(150, Math.min(300, window.innerWidth * .22));
      Rt = R * 1.05; Rp = R * 1.4;
      hero.style.setProperty("--R", R + "px");
      hero.style.setProperty("--hw", h.width + "px");
      hero.style.setProperty("--hh", h.height + "px");
      title.style.setProperty("--tw", r.width + "px");
      if (phone && hole) {
        var p = phone.getBoundingClientRect();
        pOff = { x: p.left - h.left, y: p.top - h.top, w: p.width, h: p.height };
        sw = 2 * (p.width + Rp); sh = 2 * (p.height + Rp);
        hero.style.setProperty("--Rp", Rp + "px");
        hero.style.setProperty("--sw", sw + "px");
        hero.style.setProperty("--sh", sh + "px");
      }
    }

    // başlığa göre noktalar (0-1 oranında)
    function at(px, py) { return [box.x + box.w * px, box.y + box.h * py]; }
    function restPoint() { return at(.93, .62); }

    // giriş uçuşu: soldan girer, iki satırın üstünden kıvrılarak geçer, "Together"ın sonunda durur
    function introPath() {
      return [
        [-60, box.y + box.h * 1.4],
        at(.04, .8), at(.3, .28), at(.55, .1), at(.62, .4),
        at(.38, .72), at(.62, .9), restPoint()
      ];
    }
    function catmull(p, t) {
      var n = p.length - 1, f = t * n, i = Math.min(Math.floor(f), n - 1), u = f - i;
      var p0 = p[Math.max(i - 1, 0)], p1 = p[i], p2 = p[i + 1], p3 = p[Math.min(i + 2, n)];
      function c(a, b, c2, d) {
        return .5 * ((2 * b) + (-a + c2) * u + (2 * a - 5 * b + 4 * c2 - d) * u * u + (-a + 3 * b - 3 * c2 + d) * u * u * u);
      }
      return [c(p0[0], p1[0], p2[0], p3[0]), c(p0[1], p1[1], p2[1], p3[1])];
    }
    function ease(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
    function tr(a, b) { return "translate3d(" + a.toFixed(1) + "px," + b.toFixed(1) + "px,0)"; }
    function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

    function paint() {
      var t = tr(x, y);
      fly.style.transform = t;
      glow.style.transform = t;
      if (gSpot) {
        var gx = x - R, gy = y - R;
        gSpot.style.transform = tr(gx, gy); gIn.style.transform = tr(-gx, -gy);
      }
      if (tSpot) {
        var sx = x - tOff.x - Rt, sy = y - tOff.y - Rt;
        tSpot.style.transform = tr(sx, sy); tIn.style.transform = tr(-sx, -sy);
      }
      if (hole && sw) {
        var cx = clamp(x - pOff.x, -Rp, pOff.w + Rp), cy = clamp(y - pOff.y, -Rp, pOff.h + Rp);
        hole.style.transform = tr(cx - sw / 2, cy - sh / 2);
      }
      for (var k = 0; k < trail.length; k++) {
        var p = history[(k + 1) * 2];
        if (!p) { trail[k].style.opacity = 0; continue; }
        trail[k].style.transform = tr(p[0], p[1]) + " scale(" + (1 - k / trail.length).toFixed(2) + ")";
        trail[k].style.opacity = ((1 - k / trail.length) * .55).toFixed(2);
      }
    }

    var INTRO = 3400;
    function frame(now) {
      if (!running) return;
      if (!t0) t0 = now;
      var dt = last ? Math.min((now - last) / 1000, .05) : 1 / 60;
      last = now;
      var t = (now - t0) / 1000;

      if (mode === "intro") {
        var k = Math.min((now - t0) / INTRO, 1);
        var p = catmull(introPath(), ease(k));
        x = p[0]; y = p[1];
        if (k >= 1) { mode = "wander"; }
      } else {
        if (mode === "wander") {
          var c = restPoint();
          // başlığın çevresinde yavaş, düzensiz bir dolaşma
          tx = box.x + box.w * (.5 + .42 * Math.sin(t * .23) * Math.cos(t * .09));
          ty = box.y + box.h * (.5 + .45 * Math.sin(t * .31 + 1.3));
          tx = tx * .85 + c[0] * .15;
        }
        // kare hızından bağımsız yumuşatma: fareyi sıkı, boşta yavaş izler
        var e = 1 - Math.exp(-dt * (mode === "follow" ? 16 : 1.4));
        x += (tx - x) * e;
        y += (ty - y) * e;
        if (mode === "wander") { x += Math.sin(t * 2.7) * .3; y += Math.cos(t * 2.1) * .3; }
      }

      history.unshift([x, y]);
      if (history.length > trail.length * 2 + 2) history.pop();
      paint();
      requestAnimationFrame(frame);
    }

    function start() {
      if (running || !visible || document.hidden) return;
      running = true; last = 0;
      requestAnimationFrame(frame);
    }
    function stop() { running = false; }

    var idleTimer = 0;
    function onPointer(ev) {
      if (mode === "intro") return;
      // ölçü her olayda alınmaz; sayfa kaydırması için yalnızca hero'nun konumu okunur
      heroRect = hero.getBoundingClientRect();
      tx = ev.clientX - heroRect.left; ty = ev.clientY - heroRect.top;
      mode = "follow";
      clearTimeout(idleTimer);
      idleTimer = setTimeout(function () { mode = "wander"; }, 2200);
    }

    function init() {
      measure();
      swarm.classList.add("is-on");
      glow.parentNode.classList.add("is-on");
      if (reduce) {
        var r = restPoint(); x = r[0]; y = r[1];
        trail.forEach(function (el) { el.style.display = "none"; });
        paint();
        window.addEventListener("resize", function () { measure(); var r2 = restPoint(); x = r2[0]; y = r2[1]; paint(); });
        return;
      }
      var s = introPath()[0]; x = s[0]; y = s[1];
      paint();
      if (finePointer) hero.addEventListener("pointermove", onPointer, { passive: true });
      hero.addEventListener("pointerdown", onPointer, { passive: true });
      var rz = 0;
      window.addEventListener("resize", function () { clearTimeout(rz); rz = setTimeout(measure, 120); });
      if ("IntersectionObserver" in window) {
        new IntersectionObserver(function (en) {
          visible = en[0].isIntersecting;
          if (visible) { start(); } else { stop(); }
        }).observe(hero);
      }
      document.addEventListener("visibilitychange", function () {
        if (document.hidden) { stop(); } else { start(); }
      });
      start();
    }

    // yazı tipi yüklenince başlığın ölçüsü değişir; ölçmeden önce bekle
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(init);
    } else {
      init();
    }
  }

  /* ---------- 2) oyunlar sahnesi ---------- */
  var sec = document.querySelector(".games-sec");
  if (sec && "IntersectionObserver" in window) {
    var games = Array.prototype.slice.call(sec.querySelectorAll(".game"));
    var shots = Array.prototype.slice.call(sec.querySelectorAll(".stage-phone img"));
    var colors = games.map(function (g) { return getComputedStyle(g).getPropertyValue("--game").trim(); });

    function activate(i) {
      games.forEach(function (g, j) { g.classList.toggle("is-active", i === j); });
      shots.forEach(function (s, j) { s.classList.toggle("is-on", i === j); });
      if (colors[i]) sec.style.setProperty("--active", colors[i]);
    }
    activate(0);
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) activate(games.indexOf(en.target));
      });
    }, { rootMargin: "-48% 0px -48% 0px" });
    games.forEach(function (g) { io.observe(g); });
  }
})();
