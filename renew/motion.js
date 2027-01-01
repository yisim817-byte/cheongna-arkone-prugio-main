/* ARK-1229-A1MOTION 홈 전용 스크롤 모션. 등록 · 상담 코드는 건드리지 않는다. */
(function () {
  "use strict";
  // 휴대폰 폭은 새 모바일 화면(/m)이 대신한다. 화면이 넓어지면 그때 시작한다.
  var phone = matchMedia("(max-width:767.98px)");
  if (!phone.matches) return start();
  phone.addEventListener("change", function go() { if (!phone.matches) { phone.removeEventListener("change", go); start(); } });
  function start() {
  var D = document, R = D.documentElement, B = D.body, mo = R.classList.contains("mo");
  function $(s) { return D.querySelector(s); }
  function all(s, r) { return Array.prototype.slice.call((r || D).querySelectorAll(s)); }
  function cl(n) { return Math.max(0, Math.min(1, n)); }
  var pc = matchMedia("(min-width:1025px)");

  // 영상: 화면 폭에 맞는 파일 하나만 받고, 보일 때만 재생한다.
  all("video[data-pc]").forEach(function (v) {
    if (!v.poster && v.dataset.poster) v.poster = v.dataset.poster;
    if (!pc.matches && v.dataset.mp) v.poster = v.dataset.mp;
    if (!mo) return;
    v.muted = true;
    new IntersectionObserver(function (e) {
      if (!e[0].isIntersecting) return v.pause();
      if (!v.src) v.src = pc.matches ? v.dataset.pc : v.dataset.mo;
      var p = v.play(); if (p) p.catch(function () {});
    }, { rootMargin: "20% 0px" }).observe(v);
  });
  // 지도 이름표(ARK-1231): SVG 글자는 휴대폰 강제 다크 모드에서 테두리가 하얗게 뒤집혀 안 읽힌다.
  // 같은 글자를 어두운 바탕의 HTML 이름표로 옮기고, 화면 밖으로 나가거나 서로 겹치지 않는 자리에만 둔다.
  var mp = $(".mp"), svg = $(".mp__m"), steps = all(".mp__l article"), cam = null, goal, tags = [];
  function view(a) { return (!pc.matches && a.dataset.m || a.dataset.v).split(",").map(Number); }
  goal = mo ? view(steps[0]) : [832, 560, 1150];
  (function () {
    var box = D.createElement("div"), by = {};
    box.className = "mp__t"; box.setAttribute("aria-hidden", "true");
    all("text", svg).forEach(function (t) {
      var x = +t.getAttribute("x"), y = +t.getAttribute("y"), id = x + "," + y, g = t.closest("[data-k]"), e;
      if (by[id]) { e = D.createElement("small"); e.textContent = t.textContent; by[id].appendChild(e); return; }
      e = by[id] = D.createElement("span"); e.textContent = t.textContent; box.appendChild(e);
      var ring = !!t.closest(".m-ct"), home = !!t.closest(".m-n");
      if (home) e.className = "is-home"; if (ring) e.className = "is-ring";
      tags.push({ e: e, x: home ? 760 : x, y: home ? 748 : y, k: g ? g.dataset.k : "", home: home, ring: ring, dot: !!t.closest(".m-s"), dx: 0, dy: 0 });
    });
    svg.parentNode.insertBefore(box, svg.nextSibling);
    mp.classList.add("has-t");
  })();
  function room() {                                                // 휴대폰: 고지 띠와 글 상자 사이의 빈자리
    var card = $(".mp__l article[data-s=\"" + mp.dataset.on + "\"]>div"), H = svg.clientHeight;
    var y0 = $(".mp__o").getBoundingClientRect().bottom - svg.getBoundingClientRect().top + 6;
    return [Math.max(8, y0), H - (parseFloat(getComputedStyle(card.parentNode).paddingBottom) || 0) - card.offsetHeight - 6];
  }
  var gap = null;
  function lens(c) {                                               // 카메라 → 화면 좌표
    var W = svg.clientWidth, H = svg.clientHeight, wide = pc.matches;
    if (!W || !H) return null;
    if (!gap) gap = mo && !wide ? room() : [0, H];
    var uw = wide && mo ? W * .6 : W, uh = !mo ? H * .8 : wide ? H * .82 : Math.max(120, gap[1] - gap[0]);      // 글 상자를 뺀 자리
    var cx = wide && mo ? W * .67 : W / 2, cy = !mo || wide ? H * .53 : (gap[0] + gap[1]) / 2;
    var k = c[2] / Math.min(uw * 1.15, uh * 1.25);
    return { W: W, H: H, k: k, x: c[0] - cx * k, y: c[1] - cy * k };
  }
  function place() {                                               // 도착할 화면 기준으로 자리를 정한다
    gap = null;
    var L = lens(goal), now = mo ? mp.dataset.on : "";
    if (!L) return;
    var wide = pc.matches, r = wide || !mo ? null : gap, note = $(".mp__o").getBoundingClientRect().bottom - svg.getBoundingClientRect().top;
    var x0 = mo && wide ? Math.max(40, L.W / 2 - 640) + 452 : 8, x1 = L.W - 8, y0 = wide ? 96 : r ? r[0] : Math.max(8, note + 6), low = wide ? L.H - 40 : r ? r[1] : L.H - 12;
    // 단지 이름을 먼저 놓는 순서와 지금 설명하는 곳을 먼저 놓는 순서 가운데, 중요한 이름표가 더 많이 남는 쪽을 쓴다.
    function trial(homeFirst) {
      var done = [], got = [], score = 0;
      function rank(t) { return t.home ? (homeFirst ? 0 : 2) : t.k && t.k === now ? 1 : t.ring ? 5 : t.dot ? 4 : 3; }
      tags.slice().sort(function (a, b) { return rank(a) - rank(b); }).forEach(function (t) {
        var w = t.e.offsetWidth, h = t.e.offsetHeight, px = (t.x - L.x) / L.k, py = (t.y - L.y) / L.k, g = t.dot ? 12 : 2, ok = null;
        var spots = t.home ? [[-w / 2, -h - 6], [-w - 14, 10], [14, 10]] : t.dot ? [[g, -h / 2], [-w - g, -h / 2], [-w / 2, g], [-w / 2, -h - g]] : [[-w / 2, -h / 2], [-w / 2, 4], [-w / 2, -h - 4], [-w * .7, -h / 2], [-w * .3, -h / 2], [4, -h / 2], [-w - 4, -h / 2]];
        if (px > x0 - 4 && px < x1 + 4 && py > y0 - 4 && py < low + 4) spots.some(function (s) {
          var x = Math.max(x0, Math.min(x1 - w, px + s[0])), y = Math.max(y0, Math.min(low - h, py + s[1]));
          if (Math.abs(x - px - s[0]) > w * .6 || Math.abs(y - py - s[1]) > h * 1.2) return false;
          if (dots.some(function (d) { return x < d[0] + 9 && x + w > d[0] - 9 && y < d[1] + 9 && y + h > d[1] - 9; })) return false;
          if (done.some(function (d) { return x < d[2] + 1 && x + w > d[0] - 1 && y < d[3] + 1 && y + h > d[1] - 1; })) return false;
          ok = [x - px, y - py]; done.push([x, y, x + w, y + h]); return true;
        });
        if (ok) score += t.home || (t.k && t.k === now) ? 100 : 1;
        got.push([t, ok]);
      });
      return { score: score, got: got };
    }
    tags.forEach(function (t) { t.e.classList.toggle("is-now", !!t.k && t.k === now); });
    var dots = tags.filter(function (t) { return t.dot; }).map(function (t) { return [(t.x - L.x) / L.k, (t.y - L.y) / L.k]; });
    var A = trial(true), B2 = trial(false);
    (B2.score > A.score ? B2 : A).got.forEach(function (g) {
      g[0].e.classList.toggle("is-off", !g[1]);
      if (g[1]) { g[0].dx = g[1][0]; g[0].dy = g[1][1]; }
    });
  }
  function draw() {
    var L = lens(cam || goal);
    if (!L) return;
    svg.setAttribute("viewBox", [L.x, L.y, L.W * L.k, L.H * L.k].map(function (n) { return n.toFixed(2); }).join(" "));
    svg.style.setProperty("--k", L.k.toFixed(4));
    tags.forEach(function (t) { t.e.style.transform = "translate(" + ((t.x - L.x) / L.k + t.dx).toFixed(1) + "px," + ((t.y - L.y) / L.k + t.dy).toFixed(1) + "px)"; });
  }
  if (D.fonts && D.fonts.ready) D.fonts.ready.then(function () { place(); draw(); });
  if (!mo) {
    place(); draw();
    addEventListener("resize", function () { place(); draw(); });
    return;
  }

  // 숫자 올리기 · 나타나기
  function count(b) {
    var raw = b.dataset.n, to = +raw, dec = (raw.split(".")[1] || "").length, t0 = performance.now();
    (function f(t) {
      var k = cl((t - t0) / 1600), v = to * (1 - Math.pow(1 - k, 4));
      b.textContent = v.toLocaleString("ko-KR", { minimumFractionDigits: dec, maximumFractionDigits: dec });
      if (k < 1) requestAnimationFrame(f);
    })(t0);
  }
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      e.target.classList.add("is-in");
      if (e.target.dataset.n) count(e.target);
    });
  }, { threshold: .2 });
  all("[data-r],[data-n],.sk dl").forEach(function (e) { io.observe(e); });

  // 7호선: 열차 한 대
  var l7 = $(".l7"), tr = $(".l7__t"), li = all("li", tr), car = D.createElement("i");
  car.className = "l7__r"; car.setAttribute("aria-hidden", "true"); $(".l7__w").insertBefore(car, tr);

  var hx = $(".hx"), dr = $(".dr"), mq = $(".mq"), gx = $(".gx__v"), tw = $(".tw"), par = all(".nb,.ph,.tn__s"), vh, dirty = true;
  function on(r) { return r.bottom > -80 && r.top < vh + 80; }
  function pass(r) { return cl(-r.top / Math.max(1, r.height - vh)); }                 // 고정 구간의 진행도
  function set(e, k, v) { e.style.setProperty(k, v.toFixed(4)); }
  function frame() {
    if (dirty) {
      dirty = false; vh = innerHeight;
      var r = hx.getBoundingClientRect();
      B.classList.toggle("is-top", r.bottom > 110);
      if (on(r)) set(hx, "--p", pass(r));
      r = dr.getBoundingClientRect();
      if (on(r)) set(dr, "--e", cl((vh * .75 - r.top) / (vh * 1.25)));
      r = tw.getBoundingClientRect();
      if (on(r)) set(tw, "--w", cl((pass(r) - .12) / .62));
      r = mq.getBoundingClientRect();
      if (on(r)) set(mq, "--m", cl((vh - r.top) / (vh + r.height)));
      r = gx.getBoundingClientRect();
      if (on(r)) set(gx, "--g", cl((vh * .9 - r.top) / (vh * .75)));
      par.forEach(function (e) { var q = e.getBoundingClientRect(); if (on(q)) set(e, "--b", cl((vh - q.top) / (vh + q.height))); });
      r = l7.getBoundingClientRect();
      if (on(r)) {
        var p = pass(r), last = li[li.length - 1].offsetLeft - li[0].offsetLeft, x = last * p;
        var shift = Math.max(0, Math.min(x - innerWidth * .3, tr.offsetWidth - innerWidth));
        tr.style.setProperty("--tx", -shift + "px");
        car.style.setProperty("--rx", x - shift - 34 + "px");
        li.forEach(function (e) { e.classList.toggle("is-on", e.offsetLeft - li[0].offsetLeft <= x + 20); });
      }
      r = mp.getBoundingClientRect();
      if (on(r)) {
        var a = steps[0];
        steps.forEach(function (s) { if (s.firstElementChild.getBoundingClientRect().top < vh * .86) a = s; });
        if (mp.dataset.on !== a.dataset.s) { mp.dataset.on = a.dataset.s; goal = view(a); place(); }
      }
    }
    if (!cam) { cam = goal.slice(); cam[2] *= 2.2; place(); draw(); }
    var d = 0;
    cam = cam.map(function (c, i) { d += Math.abs(goal[i] - c); return c + (goal[i] - c) * .07; });
    if (d > .4) draw();
    requestAnimationFrame(frame);
  }
  function mark() { dirty = true; }
  addEventListener("scroll", mark, { passive: true });
  addEventListener("resize", function () { mark(); place(); if (cam) draw(); });
  addEventListener("load", mark);
  frame();
  }
})();
