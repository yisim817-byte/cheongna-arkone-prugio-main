/* ARK-1224-A1RENEW 정보판 3종(도면 · 가격 · 옵션). 금액은 price.js 한 파일에서만 읽는다.
   <div data-board data-kind="apt|ot|both" data-type="103B" [data-area] [data-calc]> */
(function () {
  "use strict";
  var phone = matchMedia("(max-width:767.98px)").matches;
  var P = window.ARK_PRICE;
  var $ = function (s, r) { return r.querySelector(s); };
  function won(n) { return n.toLocaleString("ko-KR") + "원"; }
  function short(n) {
    var e = Math.floor(n / 1e8), m = Math.floor((n % 1e8) / 1e4), w = n % 1e4;
    return [e && e + "억", m && m.toLocaleString("ko-KR") + "만", w && w.toLocaleString("ko-KR")].filter(Boolean).join(" ");
  }
  function name(k, t) { return k === "apt" ? t.replace(/^(\d+)(.)$/, "$1㎡$2") : t; }
  // 공급금액표 한 행 = 한 호실
  function rows(k, t) {
    var out = [];
    P[k][t].price.forEach(function (g) {
      var m = g[0].match(/^(.+)동 (\d+)호$/);
      m[1].split("·").forEach(function (d) { g[1].forEach(function (r) { out.push({ unit: d + "동 " + m[2] + "호", floor: r[0], total: r[1] }); }); });
    });
    return out;
  }
  function range(k, t) {
    var a = rows(k, t).map(function (r) { return r.total; });
    return [Math.min.apply(0, a), Math.max.apply(0, a)];
  }
  // 옵션 합계: 앞선 선택에 딸린 품목은 조건이 맞을 때만 더한다. 발코니 비확장이면 옵션을 고를 수 없다.
  function open(c, p) { return !c || (c[0] === "!" ? !(c.slice(1) in p) : c in p); }
  function total(k, t, p, ext) {
    if (k === "apt" && !ext) return 0;
    return P[k][t].opt.reduce(function (s, o) {
      var a = o[0] in p && o[1][p[o[0]]];
      return a && open(a[2], p) ? s + a[1] : s;
    }, k === "apt" ? P[k][t].ext : 0);
  }
  window.ARK_COST = { rows: rows, range: range, total: total, short: short, won: won };

  var BASIS = {
    apt: { price: "입주자모집공고(2026.10.22) 6~20쪽", note: "※ 입주자모집공고(2026.10.22) 기준 · 동 · 층 · 호별로 다릅니다 · 발코니 확장비 별도",
      opt: "입주자모집공고(2026.10.22) 62쪽 · 64~76쪽 · VAT 포함", area: "입주자모집공고(2026.10.22) 5쪽 · 단위 ㎡",
      plan: (phone ? "" : "공식 ") + "홈페이지 평면정보를 옮긴 것으로 실제와 다를 수 있으며, 입주자모집공고문과 모델하우스가 우선합니다.",
      redraw: "분양 안내 자료의 평면을 다시 그린 안내용 이미지입니다. 실제와 다를 수 있으며 입주자모집공고문과 모델하우스가 우선합니다." },
    ot: { price: "분양광고(2026.11.20)", note: "※ 분양광고(2026.11.20) 기준 · 부가세 포함 · 옵션 별도", opt: "분양광고(2026.11.20) 선택품목", area: "분양광고(2026.11.20) 공급대상표 · 단위 ㎡",
      plan: "평면 이미지는 모델하우스 안내 화면을 촬영 · 보정한 참고용으로 실제와 다를 수 있으며, 공고문과 모델하우스가 우선합니다." }
  };
  var MODE = { apt: [["ext", "확장 기본형"], ["base", "비확장형"]], ot: [["basic", "기본형"], ["option", "옵션형"]] };
  function src(k, t, m) { return k === "apt" ? "/renew/plan/" + t.toLowerCase() + "-" + m + ".webp" : "/ot/plans/ot-" + t.toLowerCase() + "-" + m + ".webp"; }
  function redraw(t) { return t === "84C" || t === "103A"; }

  function mount(el) {
    var kinds = el.dataset.kind === "both" ? ["apt", "ot"] : [el.dataset.kind], calc = "calc" in el.dataset;
    var h = location.hash.slice(1).toUpperCase(), kind = kinds[0], type, mode, picks = {}, ext = true;
    kinds.forEach(function (k) { if (P[k][h]) { kind = k; type = h; } });
    type = type || (P[kind][el.dataset.type] ? el.dataset.type : Object.keys(P[kind])[0]);
    mode = MODE[kind][0][0];
    var types = function () { return Object.keys(P[kind]); };

    function frame() {
      el.innerHTML =
        (kinds.length > 1 ? '<div class="bd__k" role="group" aria-label="상품 선택">' + kinds.map(function (k) {
          return '<button type="button" data-k="' + k + '" aria-pressed="' + (k === kind) + '">' + (k === "apt" ? "아파트" : "오피스텔") + "</button>"; }).join("") + "</div>" : "") +
        '<div class="bd__t" role="tablist" aria-label="타입 선택">' + types().map(function (t) {
          return '<button type="button" role="tab" data-t="' + t + '">' + name(kind, t) + "</button>"; }).join("") + "</div>" +
        '<section class="pl pl--plan" id="plan"><div class="pl__h"><h3></h3><div class="pl__m" role="group" aria-label="평면 종류"></div></div>' +
        '<div class="pl__rail" tabindex="0" role="group" aria-label="타입별 평면, 옆으로 넘기기">' + types().map(function (t, i) {
          return '<button type="button" data-plan="' + t + '" aria-label="' + name(kind, t) + ' 평면 크게 보기"><img alt="청라 아크원 푸르지오 ' + (kind === "ot" ? "오피스텔 " : "") + name(kind, t) + ' 평면도" loading="lazy" decoding="async"></button>'; }).join("") +
        '</div><p class="pl__n" data-n></p></section>' +
        '<section class="pl pl--price" id="price"></section><section class="pl pl--opt" id="option"></section>' +
        ("area" in el.dataset ? '<section class="pl pl--area" id="area"></section>' : "");
      rail().addEventListener("scroll", sync, { passive: true });
    }
    var rail = function () { return $(".pl__rail", el); };
    var lock = 0;
    function sync() { // 도면을 옆으로 넘기면 타입 탭도 따라간다
      if (Date.now() < lock) return;
      clearTimeout(sync.t);
      sync.t = setTimeout(function () {
        var t = types()[Math.round(rail().scrollLeft / rail().clientWidth)];
        if (t && t !== type) { type = t; picks = {}; paint(); }
      }, 90);
    }
    function paint(jump) {
      var x = P[kind][type], b = BASIS[kind], r = range(kind, type), n = name(kind, type), noBase = kind === "apt" && redraw(type);
      el.querySelectorAll("[data-t]").forEach(function (t) { var on = t.dataset.t === type; t.setAttribute("aria-selected", String(on)); t.tabIndex = on ? 0 : -1; });
      var bar = $(".bd__t", el), cur = $('[aria-selected="true"]', bar);
      function center() { bar.scrollLeft = cur.offsetLeft - (bar.clientWidth - cur.offsetWidth) / 2; }
      center(); if (document.fonts) document.fonts.ready.then(center); // 글꼴이 늦게 오면 탭 폭이 달라진다
      // 도면판
      $(".pl--plan h3", el).innerHTML = n + " <small>전용 " + x.area + "㎡ · " + x.units + (kind === "apt" ? "세대" : "실") + "</small>";
      $(".pl__m", el).innerHTML = MODE[kind].filter(function (m) { return !(noBase && m[0] === "base"); }).map(function (m) {
        return '<button type="button" data-m="' + m[0] + '" aria-pressed="' + (m[0] === mode || noBase) + '">' + m[1] + "</button>"; }).join("");
      el.querySelectorAll("[data-plan]").forEach(function (p) {
        var t = p.dataset.plan, s = src(kind, t, kind === "apt" && redraw(t) ? "ext" : mode), i = $("img", p);
        if (i.getAttribute("src") !== s) i.src = s;
      });
      $("[data-n]", el).textContent = "※ " + (noBase ? b.redraw : b.plan);
      if (jump) { lock = Date.now() + 300; rail().scrollLeft = types().indexOf(type) * rail().clientWidth; }
      // 가격판
      $(".pl--price", el).innerHTML = "<h3>" + n + " 공급금액</h3>" +
        '<button type="button" class="pl__big" data-floors-open><span>최저</span><strong>' + short(r[0]) + '<small>원</small></strong><span>최고</span><strong>' + short(r[1]) + "<small>원</small></strong></button>" +
        '<button type="button" class="btn btn--on" data-floors-open>층별 금액</button><p class="pl__n">기준 ' + b.price + "<br>" + b.note + "</p>";
      opt(x, b, n);
      var a = $(".pl--area", el);
      if (a) a.innerHTML = "<h3>" + n + " 면적</h3><dl>" + P.areaKeys[kind].map(function (k, i) { return "<div><dt>" + k + "</dt><dd>" + x.areas[i] + "</dd></div>"; }).join("") +
        "<div><dt>라인</dt><dd>" + x.line + '</dd></div></dl><p class="pl__n">기준 ' + b.area + "</p>";
    }
    function row(o, i, a, off, on) {
      var label = o[0] + (a[0] ? " <small>" + a[0] + "</small>" : ""), v = a[1] ? won(a[1]) : "무상";
      return calc ? '<label class="or' + (off ? " is-off" : "") + '"><input type="checkbox" data-o="' + o[0] + '" data-i="' + i + '"' + (on ? " checked" : "") + (off ? " disabled" : "") + "><span>" + label + "</span><b>" + v + "</b></label>"
        : '<div class="or"><span>' + label + "</span><b>" + v + "</b></div>";
    }
    function opt(x, b, n) {
      var box = $(".pl--opt", el), h = "<h3>" + n + " 옵션 금액</h3>", list = [];
      var extRow = kind === "apt" ? (calc ? '<label class="or or--ext"><input type="checkbox" data-ext' + (ext ? " checked" : "") + "><span>발코니 확장</span><b>" + won(x.ext) + "</b></label>"
        : '<div class="or or--ext"><span>발코니 확장</span><b>' + won(x.ext) + "</b></div>") : "";
      x.opt.forEach(function (o) { o[1].forEach(function (a, i) {
        list.push(row(o, i, a, (kind === "apt" && !ext) || !open(a[2], picks), picks[o[0]] === i)); }); });
      box.innerHTML = h + (calc ? '<p class="sum" aria-live="polite"><span>선택한 옵션 합계</span><strong>' + won(total(kind, type, picks, ext)) + "</strong></p>" + extRow +
        (kind === "apt" && !ext ? '<p class="pl__n">발코니 비확장 시 추가선택품목은 선택할 수 없습니다</p>' : "") + list.join("")
        : extRow + list.slice(0, kind === "apt" ? 3 : 4).join("") + '<button type="button" class="btn btn--ln" data-opt-open>유상옵션 가격표</button>') +
        '<p class="pl__n">기준 ' + b.opt + (kind === "apt" ? " · 발코니 확장 계약금 10% · 잔금 90%" : " · 부가세 포함") + "</p>";
    }
    function floors(from) {
      var all = rows(kind, type), units = all.map(function (r) { return r.unit; }).filter(function (u, i, a) { return a.indexOf(u) === i; });
      var box = document.createElement("div");
      box.innerHTML = '<label class="fl__s">동 · 호<select>' + units.map(function (u) { return "<option>" + u + "</option>"; }).join("") + '</select></label><div class="fl"></div><p class="pl__n">기준 ' + BASIS[kind].price + "<br>" + BASIS[kind].note + "</p>";
      var s = $("select", box), draw = function () {
        $(".fl", box).innerHTML = all.filter(function (r) { return r.unit === s.value; }).sort(function (a, c) { return c.floor - a.floor; })
          .map(function (r) { return "<div><span>" + r.floor + "층</span><b>" + short(r.total) + "원</b></div>"; }).join("");
      };
      s.addEventListener("change", draw); draw();
      window.RN.full(name(kind, type) + " 층별 공급금액", box, from);
    }
    function setKind(k) { kind = k; type = types()[0]; mode = MODE[k][0][0]; picks = {}; ext = true; frame(); paint(true); }
    el.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      var d = b.dataset;
      if (d.k && d.k !== kind) { setKind(d.k); $('[data-k="' + d.k + '"]', el).focus({ preventScroll: true }); }
      else if (d.t) { type = d.t; picks = {}; ext = true; paint(true); }
      else if (d.m) { mode = d.m; paint(); $('[data-m="' + mode + '"]', el).focus({ preventScroll: true }); }
      else if (d.plan) window.RN.zoom($("img", b).src, name(kind, d.plan) + " 평면", b);
      else if ("floorsOpen" in d) floors(b);
      else if ("optOpen" in d) {
        var x = P[kind][type], bs = BASIS[kind];
        window.RN.full(name(kind, type) + " 옵션 가격표", '<div class="pl--opt">' + (kind === "apt" ? '<div class="or or--ext"><span>발코니 확장</span><b>' + won(x.ext) + "</b></div>" : "") +
          x.opt.map(function (o) { return o[1].map(function (a, i) { return row(o, i, a); }).join(""); }).join("") + '<p class="pl__n">기준 ' + bs.opt + "<br>※ 품목 · 금액 · 납부 시기는 변동될 수 있으며 계약 때 확인해 주세요.</p></div>", b);
      }
    });
    el.addEventListener("keydown", function (e) {
      if (!e.target.dataset.t || !/^Arrow(Left|Right)$/.test(e.key)) return;
      e.preventDefault();
      var l = types(); type = l[(l.indexOf(type) + (e.key === "ArrowRight" ? 1 : l.length - 1)) % l.length]; picks = {}; paint(true);
      $('[data-t="' + type + '"]', el).focus({ preventScroll: true });
    });
    el.addEventListener("change", function (e) {
      var d = e.target.dataset;
      if ("ext" in d) { ext = e.target.checked; if (!ext) picks = {}; }
      else if (d.o) {
        if (e.target.checked) picks[d.o] = +d.i; else delete picks[d.o];
        for (var n = -1; n !== Object.keys(picks).length;) { // 앞선 선택이 풀리면 딸린 선택도 푼다
          n = Object.keys(picks).length;
          P[kind][type].opt.forEach(function (o) { if (o[0] in picks && !open(o[1][picks[o[0]]][2], picks)) delete picks[o[0]]; });
        }
      } else return;
      opt(P[kind][type], BASIS[kind], name(kind, type));
      var f = $("ext" in d ? "[data-ext]" : '[data-o="' + CSS.escape(d.o) + '"][data-i="' + d.i + '"]', el); if (f) f.focus({ preventScroll: true });
    });
    addEventListener("resize", function () { lock = Date.now() + 300; rail().scrollLeft = types().indexOf(type) * rail().clientWidth; });
    addEventListener("hashchange", function () {
      var v = location.hash.slice(1).toUpperCase(), k = kinds.filter(function (q) { return P[q][v]; })[0];
      if (k) { if (k !== kind) setKind(k); type = v; paint(true); }
    });
    frame(); paint(true);
    if (phone && P[kind][h]) el.scrollIntoView(); // 첫 화면의 타입 상세에서 온 때
    if (/^#(plan|price|option|area)$/.test(location.hash)) $(location.hash, el).scrollIntoView();
  }
  if (typeof document !== "undefined") document.querySelectorAll("[data-board]").forEach(mount);
})();
