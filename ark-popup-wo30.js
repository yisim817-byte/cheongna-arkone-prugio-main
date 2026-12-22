/* 작업지시서 30·31 · 첫 화면 팝업(본사·직원 공용). ARK-1222-WEBFIX: 사은품 → 아파트 → 오피스텔 → 상업시설 → 행사, 5장 같은 틀.
   직원 사이트는 <script data-phone data-visit data-register> 로 번호와 열려 있는 등록 방식만 바꾼다. */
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
  // 상단 오피스텔 배너를 누른 탭에서는 다시 띄우지 않는다(plan-open-bar.js 가 akp_wo30_skip 을 남긴다).
  function skipped() {
    try { return !!sessionStorage.getItem("akp_wo30_skip"); } catch (e) { return false; }
  }
  if (skipped()) return;

  // ARK-1222-WEBFIX: 5장 같은 틀(사은품 카드 기준). 문구는 지시서 4-2 원장만 쓴다. 날짜는 한국시간(미리보기·로컬은 ?lv1date=YYYY-MM-DD).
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
  // 3절 스위치: <html data-apt-all="1"> 이면 아파트 「지금 계약 가능」(src/lib/sales-state.ts 의 APT_ALL_TYPES_NOW 한 곳에서 켠다)
  var APT = document.documentElement.getAttribute("data-apt-all") === "1" ? "all" : D <= "2026-12-26" ? "fcfs" : "consult";
  var S = document.currentScript || document.querySelector("script[src*='ark-popup-wo30']");
  var STAFF = !!(S && S.getAttribute("data-phone"));
  var TEL = STAFF ? S.getAttribute("data-phone") : "1833-3872";
  var TELURL = "tel:" + TEL.replace(/\D/g, "");
  // 4-3: 버튼은 그 사이트에서 지금 열려 있는 방식. 본사는 온라인 전부, 직원은 data-visit / data-register 가 on 인 것만 온라인.
  var VISIT_ON = !STAFF || S.getAttribute("data-visit") === "on";
  var REG_ON = !STAFF || S.getAttribute("data-register") === "on";
  var V_GO = VISIT_ON ? "/visit" : TELURL, V_LB = VISIT_ON ? "방문고객등록" : "전화 방문예약";
  function regGo(product) { return REG_ON ? "/register?product=" + product : TELURL; }
  var cards = [];
  var CURVES = '<g fill="none" stroke="#fff" stroke-width="5" opacity=".1"><path d="M-10 118C40 84 96 76 210 92"/><path d="M-10 132C46 98 100 90 210 106"/></g>';
  // 그림 칸: 카드 가로 63% · 높이는 쿠폰 그림과 같음(같은 viewBox) · 상품 색 바탕 + 흰 글자 2줄
  function art(color, big, small, size) {
    return '<svg class="g-art g-art--p" viewBox="0 0 200 128" aria-hidden="true"><defs><clipPath id="g-c' + cards.length + '"><rect x="0" y="4" width="200" height="108" rx="10"/></clipPath></defs>' +
      '<rect x="0" y="4" width="200" height="108" rx="10" fill="' + color + '"/><g clip-path="url(#g-c' + cards.length + ')">' + CURVES + '</g>' +
      '<text x="100" y="60" text-anchor="middle" fill="#fff" font-size="' + (size || 30) + '" font-weight="800" letter-spacing="-.6">' + big + '</text>' +
      '<text x="100" y="86" text-anchor="middle" fill="#fff" font-size="13" font-weight="700" opacity=".92">' + small + '</text></svg>';
  }
  var GIFT_ART =
    '<svg class="g-art" viewBox="0 0 200 128" aria-hidden="true">' +
    '<defs><clipPath id="g-cp"><rect x="0" y="4" width="168" height="108" rx="10"/></clipPath>' +
    '<linearGradient id="g-cupg" x1="0" x2="1"><stop offset="0" stop-color="#e9ecec"/><stop offset=".45" stop-color="#fff"/><stop offset="1" stop-color="#d9dddd"/></linearGradient></defs>' +
    '<ellipse cx="96" cy="120" rx="92" ry="5" fill="rgba(13,44,37,.13)"/>' +
    '<rect x="0" y="4" width="168" height="108" rx="10" fill="rgb(21,66,55)"/>' +
    '<g clip-path="url(#g-cp)" fill="none" stroke="rgb(126,206,182)" stroke-width="5" opacity=".2">' +
    '<path d="M-10 118C40 84 96 76 180 92"/><path d="M-10 132C46 98 100 90 180 106"/><path d="M-10 146C52 112 104 104 180 120"/></g>' +
    '<text x="14" y="52" fill="rgb(241,234,216)" font-size="12" font-weight="800" letter-spacing=".5">COFFEE COUPON</text>' +
    '<text x="13" y="74" fill="#fff" font-size="19" font-weight="800" letter-spacing="-.4">커피 쿠폰</text>' +
    '<path d="M122 42h62l-6.5 80a5 5 0 0 1-5 4.5h-39a5 5 0 0 1-5-4.5z" fill="url(#g-cupg)"/>' +
    '<rect x="117" y="30" width="72" height="13" rx="4" fill="#f4f5f5" stroke="#d3d8d8"/>' +
    '<ellipse cx="153" cy="30" rx="36" ry="8" fill="#fbfbfb" stroke="#d3d8d8"/>' +
    '<ellipse cx="153" cy="30" rx="29" ry="5.4" fill="#3b2418"/>' +
    '<ellipse cx="146" cy="29" rx="10" ry="1.6" fill="#6b4630" opacity=".8"/></svg>';
  var CAL_ICON =
    '<svg class="g-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4M8 14h2M14 14h2M8 17.5h2"/></svg>';
  // o: [key, ②큰제목, ③그림, ④핵심, ⑤작은표기, ⑥소제목, [⑦-1, ⑦-2, ⑦-3], ⑧버튼, 연결]
  function card(o) {
    var id = "akp-" + o[0] + "-t";
    cards.push(
      '<div class="card gift g-' + o[0] + '" role="group" aria-labelledby="' + id + '"><div class="g-in">' +
      '<img class="g-logo" src="/resources/img/common/logotype.svg" alt="PRUGIO">' +
      '<p class="g-name">청라 아크원 푸르지오</p>' +
      '<p class="g-title" id="' + id + '">' + o[1] + '</p>' + o[2] +
      '<p class="g-item">' + o[3] + '</p><p class="g-cut">' + (o[4] || "&nbsp;") + '</p><hr class="g-line">' +
      '<p class="g-sub">' + o[5] + '</p>' +
      '<p class="g-txt"><span>' + o[6].join("</span><span>") + '</span></p>' +
      '<div class="g-btns"><button type="button" class="g-today" data-akp-act="today">오늘 하루 보지 않기</button>' +
      '<a class="g-go" href="' + o[8] + '">' + (o[8] === "/visit" || o[7] === "전화 방문예약" ? CAL_ICON : "") + o[7] + '</a></div></div></div>'
    );
  }
  if (STAFF) {
    card(["gift", "방문예약 고객 사은품 증정", GIFT_ART, "스타벅스 커피 쿠폰", "이미지컷", "방문예약 후 모델하우스 방문",
      ["방문 전 " + TEL + "로 방문예약해 주세요.", "방문하시면 담당자가 쿠폰을 안내해 드립니다.", "쿠폰 지급 조건은 " + TEL + "로 확인해 주세요."], V_LB, V_GO]);
  } else {
    card(["gift", "방문예약 고객 사은품 증정", GIFT_ART, "스타벅스 커피 쿠폰", "이미지컷", "방문고객등록 후 모델하우스 방문",
      ["방문고객등록 후 받으신 문자로 입장하세요.", "담당자에게 문자를 보여주시면 쿠폰을 보내드립니다.", "쿠폰 지급 조건은 " + TEL + "로 확인해 주세요."], "방문고객등록", "/visit"]);
  }
  if (APT === "fcfs") {
    card(["apt", "아파트 선착순 계약", art("#C3395A", '12.26<tspan font-size="20">(토)</tspan>', "선착순 계약 예정"), "84㎡A · B · C · D · 103㎡A", "일정 · 대상은 사업주체 공지에 따릅니다", "103㎡B는 지금 계약 가능",
      ["12.26(토) 선착순은 참여 고객등록 후 안내합니다.", "103㎡B 계약 가능한 동 · 호는 방문 상담 때 안내합니다.", "고객등록은 계약이 아니며 계약 순서를 정하지 않습니다."], STAFF ? (REG_ON ? "선착순 참여 고객등록" : "전화 상담") : "선착순 참여 고객등록", STAFF ? regGo("apt") : "/fcfs"]);
  } else {
    // 12.27~ 원장 문구. 스위치(전 타입)일 때는 ②·③ 작은 글자만 「지금 계약 가능」으로 바꾼다.
    card(["apt", APT === "all" ? "아파트 지금 계약 가능" : "아파트 계약 상담", art("#C3395A", "84㎡ · 103㎡", APT === "all" ? "지금 계약 가능" : "계약 상담", 27), "103㎡B 지금 계약 가능", "", "방문 상담 후 계약",
      ["계약 가능한 타입 · 동 · 호는 방문 상담 때 안내합니다.", "방문고객등록 후 받으신 문자로 입장하세요.", "공급금액은 입주자모집공고 기준입니다."], V_LB, V_GO]);
  }
  card(["ot", "오피스텔 지금 계약 가능", art("#32555B", "987실", "전용 105 · 121 · 136㎡"), "청약통장 없이 계약", "만 19세 이상", "방문 상담 후 계약",
    ["계약 가능한 타입 · 호실은 방문 상담 때 안내합니다.", "3개 동 · 최고 49층 · 전용 105㎡부터.", "공급금액은 분양광고 기준이며 호실별로 다릅니다."], V_LB, V_GO]);
  card(["cm", "상업시설 관심고객등록", art("#2A2760", "96개 점포", "아크원 43 · 피크원 53"), "청라 아크원 푸르지오 애비뉴", "근린생활시설 1~2층", "지금 계약 가능",
    ["전면 28m · 측면 20m 도로변, 1층 층고 6m.", "계약 가능한 점포는 등록 후 담당자가 안내합니다.", "점포별 조건은 상담 때 확인해 주세요."], REG_ON ? "상업시설 관심고객등록" : "전화 상담", regGo("commercial")]);
  var EV3 = "행사 내용은 현장 사정에 따라 바뀔 수 있습니다.";
  if (D <= "2026-12-25") {
    card(["ev", "12월 모델하우스 방문 행사", art("rgb(21,66,55)", '12.27<tspan font-size="20">(일)</tspan>', "경품 추첨 14시 · 16시"), "연말 감사 경품 추첨", "행사 일정은 예정입니다", "12.24 · 12.25 산타 방문",
      ["산타 방문은 사전예약제, 하루 100명입니다.", "12.25(금)까지 방문 고객 케이크 증정, 선착순입니다.", EV3], V_LB, V_GO]);
  } else if (D <= "2026-12-27") {
    card(["ev", "12월 모델하우스 방문 행사", art("rgb(21,66,55)", '12.27<tspan font-size="20">(일)</tspan>', "경품 추첨 14시 · 16시"), "연말 감사 경품 추첨", "행사 일정은 예정입니다", "12.27(일) 연말 경품 추첨",
      ["경품 추첨은 14시와 16시, 하루 두 번입니다.", "추첨 참여 방법은 현장에서 안내합니다.", EV3], V_LB, V_GO]);
  } else if (D <= "2027-01-03") {
    card(["ev", "1월 모델하우스 방문 행사", art("rgb(21,66,55)", '1.2<tspan font-size="17">(토)</tspan> · 1.3<tspan font-size="17">(일)</tspan>', "신년 타로점", 25), "1.3(일) 경품 추첨", "행사 일정은 예정입니다", "어린이 미술학교",
      ["미술학교는 1.6 · 1.9 · 1.13 · 1.16, 6~10세 대상입니다.", "회당 40명입니다. 참여 방법은 현장에서 안내합니다.", EV3], V_LB, V_GO]);
  }
  if (!cards.length) return;

  if (!document.querySelector('link[data-akp-css]')) {
    var link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "/ark-popup-wo30.css?v=20261222p1";
    link.setAttribute("data-akp-css", "1");
    document.head.appendChild(link);
  }

  var root, bg, lastFocus = null, opened = false;

  function nodes() {
    return Array.prototype.slice.call(root.querySelectorAll("button, a, input"));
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
    var dots = cards.map(function (_, i) { return '<button type="button" data-dot="' + i + '" aria-label="' + (i + 1) + '번 카드"></button>'; }).join("");
    root.innerHTML =
      '<div class="akp-stage"><button type="button" class="akp-x" data-akp-act="close" aria-label="팝업 닫기"><span></span></button>' +
      '<button type="button" class="akp-nav akp-prev" aria-label="이전 카드">‹</button>' +
      '<ul class="akp-list">' + cards.map(function (html) { return "<li>" + html + "</li>"; }).join("") + "</ul>" +
      '<button type="button" class="akp-nav akp-next" aria-label="다음 카드">›</button></div>' +
      '<div class="akp-dots">' + dots + "</div>";
    document.body.appendChild(bg);
    document.body.appendChild(root);
    document.documentElement.classList.add("akp-open");
    var list = root.querySelector(".akp-list");
    var closeBtn = root.querySelector(".akp-x");
    function step() {
      var card = list.querySelector(".card");
      if (!card) return 304;
      var gap = parseFloat(getComputedStyle(list).columnGap || getComputedStyle(list).gap) || 4;
      return card.getBoundingClientRect().width + gap;
    }
    function sync() {
      var all = list.querySelectorAll(".card");
      if (!all.length) return;
      var mid = list.scrollLeft + list.clientWidth / 2;
      var best = 0, bestD = 1e9;
      all.forEach(function (card, i) {
        var c = card.offsetLeft + card.offsetWidth / 2 - list.offsetLeft;
        var d = Math.abs(c - mid);
        if (d < bestD) { bestD = d; best = i; }
      });
      root.querySelectorAll("[data-dot]").forEach(function (dot, i) { dot.classList.toggle("is-on", i === best); });
    }
    root.querySelector(".akp-prev").addEventListener("click", function () { list.scrollBy({ left: -step(), behavior: "smooth" }); });
    root.querySelector(".akp-next").addEventListener("click", function () { list.scrollBy({ left: step(), behavior: "smooth" }); });
    root.querySelectorAll("[data-dot]").forEach(function (dot) {
      dot.addEventListener("click", function () {
        var card = list.querySelectorAll(".card")[Number(dot.getAttribute("data-dot"))];
        if (card) card.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
      });
    });
    list.addEventListener("scroll", sync, { passive: true });
    setTimeout(sync, 50);
    function finish(today) {
      if (today) {
        try { localStorage.setItem("akp_wo30_hide_until", String(kstEndOfDay())); } catch (e) {}
      }
      close();
    }
    root.addEventListener("click", function (e) {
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
