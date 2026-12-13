/* lehtestudios — küçük süsleme betiği. Sayfa bu dosya olmadan da eksiksiz okunur.
   1) Giriş: ateş böceği başlığın üstünden geçer, ışığı ızgarayı, başlığı ve telefonu aydınlatır.
      Sonra fareyi (ya da dokunulan yeri) yavaşça izler, boşta kalınca başlığın çevresinde dolaşır.
   2) Oyunlar: ekranın ortasına gelen oyun etkin olur; sabit telefonun ekranı ve sahnenin ışık rengi ona döner.
   Hareketi azalt açıksa ateş böceği sabit durur, hiçbir şey canlanmaz. */
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- 1) ateş böceği ---------- */
  var hero = document.querySelector(".hero");
  var title = document.querySelector(".title");
  if (hero && title) {
    var swarm = hero.querySelector(".firefly");
    var fly = swarm.querySelector(".fly");
    var glow = swarm.querySelector(".firefly-light");
    var trail = Array.prototype.slice.call(swarm.querySelectorAll(".trail"));
    var lit = Array.prototype.slice.call(hero.querySelectorAll("[data-light]"));
    var offs = [], box = { x: 0, y: 0, w: 0, h: 0 }, heroH = 0, heroW = 0;
    var x = -80, y = 0, tx = 0, ty = 0, history = [];
    var mode = "intro", t0 = 0, pointerAt = 0, running = false, visible = true;
    var finePointer = window.matchMedia("(pointer: fine)").matches;

    function measure() {
      var h = hero.getBoundingClientRect();
      heroW = h.width; heroH = h.height;
      offs = lit.map(function (el) {
        var r = el.getBoundingClientRect();
        return { x: r.left - h.left, y: r.top - h.top };
      });
      var r = title.getBoundingClientRect();
      box = { x: r.left - h.left, y: r.top - h.top, w: r.width, h: r.height };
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

    function paint(scale) {
      var tr = "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0)";
      fly.style.transform = tr;
      glow.style.transform = tr;
      for (var i = 0; i < lit.length; i++) {
        lit[i].style.setProperty("--lx", (x - offs[i].x).toFixed(1) + "px");
        lit[i].style.setProperty("--ly", (y - offs[i].y).toFixed(1) + "px");
      }
      for (var k = 0; k < trail.length; k++) {
        var p = history[(k + 1) * 3];
        if (!p) { trail[k].style.opacity = 0; continue; }
        trail[k].style.transform = "translate3d(" + p[0].toFixed(1) + "px," + p[1].toFixed(1) + "px,0) scale(" + (1 - k / trail.length).toFixed(2) + ")";
        trail[k].style.opacity = ((1 - k / trail.length) * .55).toFixed(2);
      }
    }

    var INTRO = 3400;
    function frame(now) {
      if (!running) return;
      if (!t0) t0 = now;
      var t = (now - t0) / 1000;

      if (mode === "intro") {
        var k = Math.min((now - t0) / INTRO, 1);
        var p = catmull(introPath(), ease(k));
        x = p[0]; y = p[1];
        if (k >= 1) { mode = "wander"; }
      } else {
        if (mode === "follow" && now - pointerAt > 2200) mode = "wander";
        if (mode === "wander") {
          var c = restPoint();
          // başlığın çevresinde yavaş, düzensiz bir dolaşma
          tx = box.x + box.w * (.5 + .42 * Math.sin(t * .23) * Math.cos(t * .09));
          ty = box.y + box.h * (.5 + .45 * Math.sin(t * .31 + 1.3));
          tx = tx * .85 + c[0] * .15;
        }
        var e = mode === "follow" ? .07 : .02;
        x += (tx - x) * e + Math.sin(t * 2.7) * .35;
        y += (ty - y) * e + Math.cos(t * 2.1) * .35;
      }

      history.unshift([x, y]);
      if (history.length > trail.length * 3 + 3) history.pop();
      paint(1);
      requestAnimationFrame(frame);
    }

    function start() {
      if (running || !visible || document.hidden) return;
      running = true;
      requestAnimationFrame(frame);
    }
    function stop() { running = false; }

    function onPointer(ev) {
      if (mode === "intro") return;
      var h = hero.getBoundingClientRect();
      tx = ev.clientX - h.left; ty = ev.clientY - h.top;
      pointerAt = performance.now();
      mode = "follow";
    }

    function init() {
      measure();
      swarm.classList.add("is-on");
      if (reduce) {
        var r = restPoint(); x = r[0]; y = r[1];
        trail.forEach(function (el) { el.style.display = "none"; });
        paint(1);
        window.addEventListener("resize", function () { measure(); var r2 = restPoint(); x = r2[0]; y = r2[1]; paint(1); });
        return;
      }
      var s = introPath()[0]; x = s[0]; y = s[1];
      paint(1);
      if (finePointer) hero.addEventListener("pointermove", onPointer);
      hero.addEventListener("pointerdown", onPointer);
      window.addEventListener("resize", measure);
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
