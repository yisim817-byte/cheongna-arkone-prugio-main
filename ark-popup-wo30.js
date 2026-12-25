/* 첫 화면 팝업(본사 사이트). ARK-1225-OWNFINAL: 진행 중인 이벤트만 한 줄에 3장까지. 기간은 아래 CARDS 표에서만 바꾼다. */
(function () {
  "use strict";
  if (window.__akpWO30) return;
  window.__akpWO30 = 1;

  function path() {
    var p = location.pathname.replace(/\/index\.html$/, "/").replace(/\.html$/, "");
    if (p.length > 1 && p.charAt(p.length - 1) === "/") p = p.slice(0, -1);
    return p || "/";
  }
  if (/^\/(register|visit|privacy|admin|fcfs)(\/|$)/.test(path())) return;

  try {
    var until = Number(localStorage.getItem("akp_wo30_hide_until") || 0);
    if (until && Date.now() < until) return;
  } catch (e) {}
  function skipped() {
    try { return !!sessionStorage.getItem("akp_wo30_skip"); } catch (e) { return false; }
  }
  if (skipped()) return;

  // 날짜는 한국시간(미리보기·로컬은 ?lv1date=YYYY-MM-DD).
  function today() {
    var h = location.hostname;
    if (h === "localhost" || h === "127.0.0.1" || /\.vercel\.app$/.test(h)) {
      var q = new URLSearchParams(location.search).get("lv1date");
      if (q && /^\d{4}-\d{2}-\d{2}$/.test(q)) return q;
    }
    var k = new Date(Date.now() + 9 * 3600e3);
    return k.toISOString().slice(0, 10);
  }
  var D = today();
  // <html data-apt-all="1"> 이면 선착순 카드를 내린다(plan-open-bar.js 와 같은 스위치)
  var APT_ALL = document.documentElement.getAttribute("data-apt-all") === "1";
  var TEL = "1833-3872";
  var cards = [];
  var CURVES = '<g fill="none" stroke="#fff" stroke-width="5" opacity=".1"><path d="M-10 118C40 84 96 76 210 92"/><path d="M-10 132C46 98 100 90 210 106"/></g>';
  var GIFT_ART =
    '<svg class="g-art" viewBox="0 0 200 128" aria-hidden="true">' +
    '<defs><clipPath id="g-cp"><rect x="0" y="4" width="168" height="108" rx="10"/></clipPath>' +
    '<linearGradient id="g-cupg" x1="0" x2="1"><stop offset="0" stop-color="#e9ecec"/><stop offset=".45" stop-color="#fff"/><stop offset="1" stop-color="#d9dddd"/></linearGradient></defs>' +
    '<ellipse cx="96" cy="120" rx="92" ry="5" fill="rgba(13,44,37,.13)"/>' +
    '<rect x="0" y="4" width="168" height="108" rx="10" fill="rgb(21,66,55)"/>' +
    '<g clip-path="url(#g-cp)" fill="none" stroke="rgb(126,206,182)" stroke-width="5" opacity=".2">' +
    '<path d="M-10 118C40 84 96 76 180 92"/><path d="M-10 132C46 98 100 90 180 106"/><path d="M-10 146C52 112 104 104 180 120"/></g>' +
    // 작은 카드는 글자 하한(11px) 때문에 한 줄이 컵에 가려지므로 두 줄로 나눈다(CSS 가 한쪽만 보인다).
    '<text class="g-cc1" x="14" y="52" fill="rgb(241,234,216)" font-size="12" font-weight="800" letter-spacing=".5">COFFEE COUPON</text>' +
    '<text class="g-cc2" fill="rgb(241,234,216)" font-weight="800"><tspan x="13" y="36">COFFEE </tspan><tspan x="13" y="52">COUPON</tspan></text>' +
    '<text x="13" y="74" fill="#fff" font-size="19" font-weight="800" letter-spacing="-.4">커피 쿠폰</text>' +
    '<path d="M122 42h62l-6.5 80a5 5 0 0 1-5 4.5h-39a5 5 0 0 1-5-4.5z" fill="url(#g-cupg)"/>' +
    '<rect x="117" y="30" width="72" height="13" rx="4" fill="#f4f5f5" stroke="#d3d8d8"/>' +
    '<ellipse cx="153" cy="30" rx="36" ry="8" fill="#fbfbfb" stroke="#d3d8d8"/>' +
    '<ellipse cx="153" cy="30" rx="29" ry="5.4" fill="#3b2418"/>' +
    '<ellipse cx="146" cy="29" rx="10" ry="1.6" fill="#6b4630" opacity=".8"/></svg>';
  // ARK-1225: 카드마다 보이는 기간(한국시간 날짜, 양 끝 포함)을 적는다. 지나면 스스로 내려간다. 한 번에 3장까지.
  var CARDS = [
    { key: "gift", title: "방문예약 고객 사은품 증정", art: GIFT_ART, item: "스타벅스 커피 쿠폰", cut: "이미지컷", sub: "방문고객등록 후 모델하우스 방문",
      txt: ["받으신 문자를 보여주시면 쿠폰 발송", "지급 조건 문의 " + '<b class="g-tel">' + TEL + "</b>"], go: "방문예약", href: "/visit" },
    { key: "apt", to: "2026-12-26", off: APT_ALL, title: "아파트 선착순 계약", color: "#C3395A", big: ["12.26(토)"], small: "선착순 계약 예정", item: '84㎡A · B · C · D · <b class="g-tel">103㎡A</b>',
      cut: "일정 · 대상은 사업주체 공지에 따릅니다", sub: "103㎡B는 지금 계약 가능", txt: ["선착순은 참여 고객등록 후 안내", "고객등록은 계약이 아닙니다"], go: "선착순 참여 고객등록", href: "/fcfs" },
    { key: "ev", to: "2026-12-27", title: "모델하우스 행사", color: "rgb(21,66,55)", big: ["12.27(일)"], item: "경품 추첨 14시 · 16시", go: "방문예약", href: "/visit" },
    { key: "c1", from: "2026-12-27", to: "2026-12-31", title: "계약 고객 사은품", color: "#32555B", big: ["12.27(일)", "~12.31(목)"], item: "텀블러 + 코스트코 회원권",
      sub: "기간 내 신규 계약 · 정계약 시 증정", go: "관심고객등록", href: "/register" },
    { key: "c2", from: "2027-01-01", to: "2027-01-03", title: "계약 고객 사은품", color: "#32555B", big: ["1.1(금)", "~1.3(일)"], item: "금쌀 + 코스트코 회원권",
      sub: "기간 내 신규 계약 · 정계약 시 증정", go: "관심고객등록", href: "/register" }
  ];
  function art(c) {
    var two = c.big.length > 1, y = two ? 50 : c.small ? 60 : 68;
    return '<svg class="g-art g-art--p" viewBox="0 0 200 128" role="img" aria-label="' + c.big.join("") + (c.small ? " " + c.small : "") + '"><defs><clipPath id="g-c-' + c.key + '"><rect x="0" y="4" width="200" height="108" rx="10"/></clipPath></defs>' +
      '<rect x="0" y="4" width="200" height="108" rx="10" fill="' + c.color + '"/><g clip-path="url(#g-c-' + c.key + ')">' + CURVES + '</g>' +
      c.big.map(function (b, i) { return '<text x="100" y="' + (y + i * 36) + '" text-anchor="middle" fill="#fff" font-size="32" font-weight="800" letter-spacing="-.6">' + b + '</text>'; }).join("") +
      (c.small ? '<text x="100" y="88" text-anchor="middle" fill="#fff" class="g-sm" font-weight="700" opacity=".92">' + c.small + '</text>' : "") + '</svg>';
  }
  CARDS.forEach(function (c) {
    if (c.off || (c.from && D < c.from) || (c.to && D > c.to) || cards.length === 3) return;
    var id = "akp-" + c.key + "-t";
    cards.push(
      '<div class="card gift g-' + c.key + '" role="group" aria-labelledby="' + id + '"><div class="g-in">' +
      '<p class="g-name">청라 아크원 푸르지오</p>' +
      '<p class="g-title" id="' + id + '">' + c.title + '</p>' + (c.art || art(c)) +
      '<p class="g-item">' + c.item + '</p>' + (c.cut ? '<p class="g-cut">' + c.cut + '</p>' : "") +
      (c.sub ? '<hr class="g-line"><p class="g-sub">' + c.sub + '</p>' : "") +
      (c.txt ? '<p class="g-txt"><span>' + c.txt.join("</span><span>") + '</span></p>' : "") +
      '<a class="g-go" href="' + c.href + '">' + c.go + '</a></div></div>'
    );
  });
  if (!cards.length) return;

  if (!document.querySelector('link[data-akp-css]')) {
    var link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "/ark-popup-wo30.css?v=20261225";
    link.setAttribute("data-akp-css", "1");
    document.head.appendChild(link);
  }

  var root, bg, lastFocus = null, opened = false;

  function nodes() {
    return Array.prototype.filter.call(root.querySelectorAll("button, a, input"), function (e) { return e.getClientRects().length; });
  }
  function close() {
    if (!opened) return;
    opened = false;
    if (root) root.remove();
    if (bg) bg.remove();
    document.documentElement.classList.remove("akp-open");
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  window.ArkPopupWO30 = { close: close };

  function kstEndOfDay() {
    var d = new Date(Date.now() + 9 * 3600000);
    return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 15, 0, 0);
  }
  function open() {
    if (opened || skipped() || document.getElementById("akp-wo30")) return;
    opened = true;
    lastFocus = document.activeElement;
    bg = document.createElement("div");
    bg.className = "akp-bg";
    bg.addEventListener("click", function () { finish(false); });
    root = document.createElement("div");
    root.id = "akp-wo30";
    root.className = "akp";
    root.setAttribute("role", "dialog");
    root.setAttribute("aria-modal", "true");
    root.setAttribute("aria-label", "청라 아크원 푸르지오 안내");
    root.innerHTML =
      '<div class="akp-stage"><button type="button" class="akp-x" data-akp-act="close" aria-label="팝업 닫기"><span></span></button>' +
      '<ul class="akp-list" data-n="' + cards.length + '">' + cards.map(function (html) { return "<li>" + html + "</li>"; }).join("") + "</ul>" +
      '<button type="button" class="g-today" data-akp-act="today">오늘 하루 보지 않기</button>' +
      '<p class="akp-note">※ 이벤트는 주최 측 진행 사항으로 대상 · 조건 · 기간이 변경되거나 조기 종료될 수 있습니다.</p></div>';
    document.body.appendChild(bg);
    document.body.appendChild(root);
    document.documentElement.classList.add("akp-open");
    var closeBtn = root.querySelector(".akp-x");
    function finish(today) {
      if (today) {
        try { localStorage.setItem("akp_wo30_hide_until", String(kstEndOfDay())); } catch (e) {}
      }
      close();
    }
    root.addEventListener("click", function (e) {
      if (e.target === root) { finish(false); return; }
      var act = e.target.closest && e.target.closest("[data-akp-act]");
      if (act) finish(act.getAttribute("data-akp-act") === "today");
    });
    root.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { e.preventDefault(); finish(false); return; }
      if (e.key === "Tab") root.classList.add("akp-kbd");
      if (e.key !== "Tab") return;
      var f = nodes();
      if (!f.length) return;
      var i = f.indexOf(document.activeElement);
      if (e.shiftKey && (i <= 0)) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && (i === f.length - 1 || i < 0)) { e.preventDefault(); f[0].focus(); }
    });
    // 열릴 때 초점은 닫기로 옮기되, 마우스·터치 사용자에게 초점 테두리는 보이지 않게 한다.
    try { closeBtn.focus({ focusVisible: false }); } catch (e) { closeBtn.focus(); }
  }
  setTimeout(open, 1200);
})();
