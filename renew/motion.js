/* ARK-1229-A1MOTION 홈 전용 스크롤 모션. 등록 · 상담 코드는 건드리지 않는다. */
(function () {
  "use strict";
  var D = document, R = D.documentElement, B = D.body, mo = R.classList.contains("mo");
  function $(s) { return D.querySelector(s); }
  function all(s, r) { return Array.prototype.slice.call((r || D).querySelectorAll(s)); }
  function cl(n) { return Math.max(0, Math.min(1, n)); }
  var pc = matchMedia("(min-width:1025px)");

  // 영상: 화면 폭에 맞는 파일 하나만 받고, 보일 때만 재생한다.
  all("video[data-pc]").forEach(function (v) {
    if (!pc.matches && v.dataset.mp) v.poster = v.dataset.mp;
    if (!mo) return;
    v.muted = true;
    new IntersectionObserver(function (e) {
      if (!e[0].isIntersecting) return v.pause();
      if (!v.src) v.src = pc.matches ? v.dataset.pc : v.dataset.mo;
      var p = v.play(); if (p) p.catch(function () {});
    }, { rootMargin: "20% 0px" }).observe(v);
  });
  if (!mo) return;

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

  // 지도: 글이 바뀌면 카메라가 옮겨 간다.
  var mp = $(".mp"), svg = $(".mp__m"), steps = all(".mp__l article"), cam = null, goal;
  function view(a) { return a.dataset.v.split(",").map(Number); }
  goal = view(steps[0]);
  function draw() {
    var W = svg.clientWidth, H = svg.clientHeight, wide = pc.matches;
    if (!W || !H) return;
    var uw = wide ? W * .6 : W, uh = wide ? H * .82 : H * .46;      // 글 상자를 뺀 자리
    var cx = wide ? W * .67 : W / 2, cy = wide ? H * .53 : 96 + (H * .54 - 96) / 2;
    var k = cam[2] / Math.min(uw * 1.15, uh * 1.25);
    svg.setAttribute("viewBox", [cam[0] - cx * k, cam[1] - cy * k, W * k, H * k].map(function (n) { return n.toFixed(2); }).join(" "));
    svg.style.setProperty("--k", k.toFixed(4));
  }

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
        if (mp.dataset.on !== a.dataset.s) mp.dataset.on = a.dataset.s;
        goal = view(a);
      }
    }
    if (!cam) { cam = goal.slice(); cam[2] *= 2.2; draw(); }
    var d = 0;
    cam = cam.map(function (c, i) { d += Math.abs(goal[i] - c); return c + (goal[i] - c) * .07; });
    if (d > .4) draw();
    requestAnimationFrame(frame);
  }
  function mark() { dirty = true; }
  addEventListener("scroll", mark, { passive: true });
  addEventListener("resize", function () { mark(); if (cam) draw(); });
  addEventListener("load", mark);
  frame();
})();
