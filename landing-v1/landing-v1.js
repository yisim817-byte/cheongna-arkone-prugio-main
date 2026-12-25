/* landing-v1.js — 청라 아크원 푸르지오 메인 랜딩 v1 (작업지시서 33, 20261129 · ARK-1222-WEBFIX 20261222)
   · 이 파일은 고치지 말고 그대로 복사합니다. 문구·날짜를 바꿀 때는 새 작업지시서로만 바꿉니다.
   · 하는 일: 기준일·D-day, 날짜별 문구 전환(data-lv1-on / data-lv1-hi), 타입 탭, 등장 모션,
     우측 챕터 내비, 고정 요소(챕터 내비·모바일 하단바)를 body 로 옮기기, 버튼 클릭 측정.
   · 정적 사이트: <div id="lv1"> 가 있으면 문서가 준비될 때 스스로 시작합니다.
   · React 사이트: data-lv1-host 안에 있으면 스스로 시작하지 않습니다. 컴포넌트가 LV1.init / LV1.destroy 를 부릅니다. */
(function () {
  "use strict";
  if (window.LV1) return;
  var VER = "20261222";
  var FCFS = "2026-12-26";
  var ASSET = "/landing-v1/img/";
  var T = {
    "84A": { u: "248세대", a: "84.9443㎡", l: "3·5호 · 남동·남서", s: "판상형", p: "8억 3,780만~9억 2,070만원", on: ["3", "5"] },
    "84B": { u: "124세대", a: "84.9210㎡", l: "4호 · 남동", s: "타워형", p: "8억 5,880만~9억 50만원", on: ["4"] },
    "84C": { u: "124세대", a: "84.8592㎡", l: "6호 · 북서", s: "판상형", p: "8억 4,200만~9억 880만원", on: ["6"], img: "plan_84c.jpg", w: 1600, h: 1000 },
    "84D": { u: "124세대", a: "84.9540㎡", l: "7호 · 북동", s: "타워형", p: "8억 4,720만~9억 520만원", on: ["7"] },
    "103A": { u: "124세대", a: "103.8518㎡", l: "2호 · 북동", s: "모델하우스에서 확인", p: "11억 1,680만~11억 7,100만원", on: ["2"], img: "plan_103a.jpg", w: 1600, h: 1000 }
  };
  var CHAPTERS = ["now", "b103", "fcfs", "officetel", "retail", "compare", "why", "visit"];
  /* 사이트 헤더·히어로에 남아 있는 옛 구간 링크(#location 등)를 랜딩 챕터로 잇는다. 그 id 가 문서에 없을 때만 쓴다. */
  var ALIAS = { overview: "now", "om-overview": "now", products: "now", plans: "fcfs", location: "why", brand: "why", history: "why", premium: "premium", consult: "visit", inquiry: "visit", contact: "visit", faq: "visit" };
  function resolve(href) {
    var m = String(href || "").match(/^(?:\/)?#([\w-]+)$/);
    if (!m) return null;
    if (/^lv1-/.test(m[1])) return document.getElementById(m[1]);
    if (document.getElementById(m[1]) || !ALIAS[m[1]]) return null;
    return document.getElementById("lv1-" + ALIAS[m[1]]);
  }
  var DARK = { b103: 1, officetel: 1, retail: 1, why: 1 };
  var html = document.documentElement;
  var live = [];

  /* 한국시간 오늘(YYYY-MM-DD). 미리보기·로컬에서만 ?lv1date=2026-12-08 로 바꿔 볼 수 있다. */
  function today() {
    var h = location.hostname;
    if (location.protocol === "file:" || h === "localhost" || h === "127.0.0.1" || /\.vercel\.app$/.test(h)) {
      var q = new URLSearchParams(location.search).get("lv1date");
      if (q && /^\d{4}-\d{2}-\d{2}$/.test(q)) return q;
    }
    var k = new Date(Date.now() + 9 * 3600e3);
    return k.getUTCFullYear() + "-" + pad(k.getUTCMonth() + 1) + "-" + pad(k.getUTCDate());
  }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function inRange(spec, d) {
    var p = String(spec).split("~");
    var from = (p[0] || "").trim(), to = (p.length > 1 ? p[1] : p[0] || "").trim();
    return (!from || d >= from) && (!to || d <= to);
  }
  function days(a, b) {
    var x = a.split("-"), y = b.split("-");
    return Math.round((Date.UTC(+y[0], y[1] - 1, +y[2]) - Date.UTC(+x[0], x[1] - 1, +x[2])) / 864e5);
  }
  function all(scope, sel) { return Array.prototype.slice.call(scope.querySelectorAll(sel)); }

  function lineGrid(on) {
    var cells = [["6", "blank", "7"], ["5", "core", "1"], ["4", "3", "2"]];
    var h = '<div class="lv1-linegrid" aria-label="층 내 라인 위치">';
    cells.forEach(function (r) {
      r.forEach(function (c) {
        if (c === "blank") h += '<div class="lv1-blank"></div>';
        else if (c === "core") h += '<div class="lv1-core">코어</div>';
        else h += on.indexOf(c) > -1 ? '<div class="lv1-on">' + c + "호</div>" : "<div>" + c + "호</div>";
      });
    });
    return h + "</div>";
  }

  function init(root) {
    root = root || document.getElementById("lv1");
    if (!root || root.__lv1) return root && root.__lv1;
    var st = { root: root, io: [], off: [], moved: [], portal: null };
    root.__lv1 = st;
    live.push(st);
    html.classList.add("lv1-js", "lv1-on");
    var d = today();
    root.setAttribute("data-lv1-today", d);
    var APT = html.getAttribute("data-apt-all") === "1" ? "all" : d <= FCFS ? "fcfs" : "consult";

    /* 고정 요소를 body 로 옮긴다(사이트의 transform·overflow 영향을 받지 않게) */
    var portal = document.createElement("div");
    portal.className = "lv1 lv1-portal";
    portal.setAttribute("data-v", root.getAttribute("data-v") || "hq");
    portal.setAttribute("data-visit", root.getAttribute("data-visit") || "0");
    all(root, ".lv1-cnav, .lv1-mbar").forEach(function (n) {
      st.moved.push({ n: n, p: n.parentNode, s: n.nextSibling });
      portal.appendChild(n);
    });
    document.body.appendChild(portal);
    st.portal = portal;
    var scopes = [root, portal];

    /* 날짜별 문구 · 강조 */
    scopes.forEach(function (sc) {
      all(sc, "[data-lv1-on]").forEach(function (e) { e.classList.toggle("lv1-off", !inRange(e.getAttribute("data-lv1-on"), d)); });
      all(sc, "[data-lv1-hi]").forEach(function (e) { e.classList.toggle("lv1-hi", inRange(e.getAttribute("data-lv1-hi"), d)); });
      // ARK-1222-WEBFIX 3절 스위치: <html data-apt-all="1"> 이면 선착순(fcfs) 요소를 내리고 그 뒤(post) 요소를 올린다.
      all(sc, "[data-lv1-apt]").forEach(function (e) {
        var off = (e.getAttribute("data-lv1-apt") === "fcfs") !== (APT === "fcfs") || (e.hasAttribute("data-lv1-on") && !inRange(e.getAttribute("data-lv1-on"), d));
        e.classList.toggle("lv1-off", off);
      });
    });
    var stamp = root.querySelector("#lv1-stamp");
    if (stamp) { var p = d.split("-"); stamp.textContent = p[0] + "." + (+p[1]) + "." + (+p[2]); }
    var dd = days(d, FCFS);
    scopes.forEach(function (sc) {
      all(sc, ".lv1-dday").forEach(function (e) {
        if (dd > 0) { e.textContent = "D-" + dd; e.classList.remove("lv1-off"); }
        else if (dd === 0) { e.textContent = "D-DAY"; e.classList.remove("lv1-off"); }
        else e.classList.add("lv1-off");
      });
    });

    /* 타입 탭 */
    var tabs = all(root, ".lv1-tab");
    function pick(k, focus) {
      var t = T[k];
      if (!t) return;
      tabs.forEach(function (b) {
        var on = b.getAttribute("data-t") === k;
        b.setAttribute("aria-selected", on ? "true" : "false");
        b.tabIndex = on ? 0 : -1;
        if (on && focus) b.focus();
      });
      var q = function (id) { return root.querySelector("#lv1-" + id); };
      if (!q("pT")) return;
      q("pT").innerHTML = k + "<small>㎡ 타입</small>";
      q("pU").textContent = t.u;
      q("pA").textContent = t.a;
      q("pL").textContent = t.l;
      q("pS").textContent = t.s;
      q("pP").textContent = t.p;
      q("pPlan").innerHTML = t.img
        ? '<img src="' + ASSET + t.img + "?v=" + VER + '" width="' + t.w + '" height="' + t.h + '" decoding="async" alt="' + k + ' 평면 안내도(재작도)">'
        : '<div class="lv1-plan-empty">' + lineGrid(t.on) + "<p>" + k + " 평면은 모델하우스에서 확인하실 수 있습니다.<br>층 내 위치 · 라인 " + t.on.join("·") + "호</p></div>";
    }
    tabs.forEach(function (b, i) {
      on(b, "click", function () { pick(b.getAttribute("data-t")); });
      on(b, "keydown", function (e) {
        var n = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : -9;
        if (n === -9) return;
        e.preventDefault();
        var b2 = tabs[(n + tabs.length) % tabs.length];
        pick(b2.getAttribute("data-t"), true);
      });
    });
    var sel = tabs.filter(function (b) { return b.getAttribute("aria-selected") === "true"; })[0];
    pick(sel ? sel.getAttribute("data-t") : "84A");

    /* 등장 · 사진 움직임 */
    var reveal = all(root, ".lv1-reveal, .lv1-kb");
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("lv1-in"); io.unobserve(e.target); } });
      }, { threshold: 0.15 });
      reveal.forEach(function (el) { io.observe(el); });
      st.io.push(io);
    } else reveal.forEach(function (el) { el.classList.add("lv1-in"); });

    /* 우측 챕터 내비 */
    var nav = portal.querySelector(".lv1-cnav");
    if (nav && "IntersectionObserver" in window) {
      var links = all(nav, 'a[href^="#lv1-"]');
      var io2 = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (!e.isIntersecting) return;
          var id = e.target.id.replace(/^lv1-/, "");
          links.forEach(function (a) { a.classList.toggle("lv1-on", a.getAttribute("href") === "#lv1-" + id); });
          nav.classList.toggle("lv1-on-dark", !!DARK[id]);
        });
      }, { rootMargin: "-45% 0px -50% 0px" });
      CHAPTERS.forEach(function (id) { var el = root.querySelector("#lv1-" + id); if (el) io2.observe(el); });
      st.io.push(io2);
      var now = root.querySelector("#lv1-now");
      var onScroll = function () {
        if (!now) return;
        var r = now.getBoundingClientRect();
        var end = root.getBoundingClientRect().bottom;
        nav.classList.toggle("lv1-show", r.top < window.innerHeight * 0.6 && end > window.innerHeight * 0.4);
      };
      on(document, "scroll", onScroll, { passive: true, capture: true });
      on(window, "resize", onScroll, { passive: true });
      onScroll();
    }

    /* 같은 페이지 챕터 이동 · 클릭 측정 */
    var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    scopes.forEach(function (sc) {
      on(sc, "click", function (e) {
        var a = e.target && e.target.closest ? e.target.closest("a") : null;
        if (!a || !sc.contains(a)) return;
        var href = a.getAttribute("href") || "";
        var sec = a.closest("[id^='lv1-']");
        var name = sc === portal ? (a.closest(".lv1-mbar") ? "mbar" : "cnav") : sec ? sec.id.replace(/^lv1-/, "") : "";
        try {
          var ev = { event: "lv1_cta", lv1_section: name, lv1_href: href, lv1_variant: root.getAttribute("data-v") };
          if (window.dataLayer && window.dataLayer.push) window.dataLayer.push(ev);
          if (typeof window.gtag === "function") window.gtag("event", "lv1_cta", { lv1_section: name, lv1_href: href });
        } catch (x) { /* 측정 실패는 무시 */ }
      });
    });
    /* 같은 페이지 이동: 랜딩 챕터 + 옛 구간 링크(사이트 헤더·히어로 포함) */
    function jump(tgt, smooth) {
      var y = tgt.getBoundingClientRect().top + window.pageYOffset - headOffset(portal);
      window.scrollTo({ top: Math.max(0, Math.round(y)), behavior: smooth && !reduced ? "smooth" : "auto" });
    }
    on(document, "click", function (e) {
      var a = e.target && e.target.closest ? e.target.closest("a[href]") : null;
      if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
      var href = a.getAttribute("href");
      if (a.classList.contains("om-hero__scroll")) return; /* 공식 장면 엔진이 직접 처리 */
      if (href.charAt(0) === "/" && location.pathname !== "/") return;
      var tgt = resolve(href);
      if (!tgt) return;
      e.preventDefault();
      jump(tgt, true);
    }, true);
    if (location.hash) { var h0 = resolve(location.hash); if (h0) setTimeout(function () { jump(h0, false); }, 60); }
    root.setAttribute("data-lv1-ready", "1");
    return st;

    function on(t, ev, fn, opt) { t.addEventListener(ev, fn, opt || false); st.off.push(function () { t.removeEventListener(ev, fn, opt || false); }); }
  }

  /* 사이트 위쪽에 고정된 띠·헤더 높이(챕터로 이동할 때 그만큼 내려서 멈춘다) */
  function headOffset(portal) {
    var max = 0, xs = [8, window.innerWidth / 2, window.innerWidth - 8];
    for (var y = 1; y < Math.min(320, window.innerHeight * 0.45); y += 6) {
      var hit = false;
      for (var i = 0; i < xs.length && !hit; i++) {
        var el = document.elementFromPoint(xs[i], y);
        for (var n = el; n && n !== document.body && n !== document.documentElement; n = n.parentElement) {
          if (n === portal) break;
          var pos = getComputedStyle(n).position;
          if (pos === "fixed" || pos === "sticky") { hit = true; break; }
        }
      }
      if (hit) max = y; else if (max) break;
    }
    return max ? max + 12 : 0;
  }

  function destroy(root) {
    root = root || document.getElementById("lv1");
    var st = root && root.__lv1;
    if (!st) return;
    st.io.forEach(function (o) { o.disconnect(); });
    st.off.forEach(function (f) { f(); });
    st.moved.reverse().forEach(function (m) { if (m.p && m.p.isConnected) m.p.insertBefore(m.n, m.s && m.s.parentNode === m.p ? m.s : null); });
    if (st.portal && st.portal.parentNode) st.portal.parentNode.removeChild(st.portal);
    delete root.__lv1;
    root.removeAttribute("data-lv1-ready");
    live = live.filter(function (x) { return x !== st; });
    if (!live.length) html.classList.remove("lv1-js", "lv1-on");
  }

  window.LV1 = { version: VER, init: init, destroy: destroy, today: today, resolve: resolve, headOffset: function () { return headOffset(document.querySelector(".lv1-portal")); } };

  function auto() {
    var r = document.getElementById("lv1");
    if (r && !(r.closest && r.closest("[data-lv1-host]"))) init(r);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", auto);
  else auto();
})();
