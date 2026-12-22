/* 작업지시서 30·31 · 첫 화면 팝업(본사·직원 공용). ARK-1222-WEBFIX-P2: 사은품 → 아파트 → 오피스텔 → 상업시설 → 행사, 작게 한 화면에 나열.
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
  // ARK-1222-WEBFIX-P2: 5개를 작게 한 화면에 나열. PC(1100px 이상) 작은 세로 카드 한 줄, 그 아래는 화면 아래 목록 판. 문구는 P2 3절 원장만 쓴다.
  var items = [];
  // 그림 칸(PC)과 색 칩(모바일)은 한쪽이 숨겨지므로 그라데이션 id 를 따로 둔다.
  function cup(id) { return '<svg class="akp-cup" viewBox="115 20 76 110" aria-hidden="true"><defs><linearGradient id="' + id + '" x1="0" x2="1"><stop offset="0" stop-color="#e9ecec"/><stop offset=".45" stop-color="#fff"/><stop offset="1" stop-color="#d9dddd"/></linearGradient></defs>' +
    '<path d="M122 42h62l-6.5 80a5 5 0 0 1-5 4.5h-39a5 5 0 0 1-5-4.5z" fill="url(#' + id + ')"/>' +
    '<rect x="117" y="30" width="72" height="13" rx="4" fill="#f4f5f5" stroke="#d3d8d8"/>' +
    '<ellipse cx="153" cy="30" rx="36" ry="8" fill="#fbfbfb" stroke="#d3d8d8"/>' +
    '<ellipse cx="153" cy="30" rx="29" ry="5.4" fill="#3b2418"/></svg>'; }
  // o: [key, 색, 그림 칸 큰 글자, 작은 글자, 제목, 한 줄, PC 버튼, 모바일 알약, 연결]
  function item(o) { items.push(o); }
  var G = "rgb(21,66,55)";
  item(["gift", G, "", "", "방문예약 고객 사은품", "스타벅스 커피 쿠폰 증정", V_LB, V_LB, V_GO]);
  if (APT === "fcfs") {
    var aptPc = STAFF && !REG_ON ? "전화 상담" : "선착순 참여 고객등록";
    item(["apt", "#C3395A", "12.26(토)", "선착순 예정", "아파트 선착순 계약", "84㎡ · 103㎡A 예정 · 103㎡B 지금 계약", aptPc, STAFF && !REG_ON ? "전화 상담" : "참여 고객등록", STAFF ? regGo("apt") : "/fcfs"]);
  } else {
    // 스위치(전 타입)는 WEBFIX 3절 값. 꺼져 있으면 P2 교체표 12.27 값.
    item(["apt", "#C3395A", "84 · 103㎡", "아파트", APT === "all" ? "아파트 지금 계약 가능" : "아파트 계약 상담", "103㎡B 지금 계약 · 방문 상담 후 안내", V_LB, V_LB, V_GO]);
  }
  item(["ot", "#32555B", "987실", "오피스텔", "오피스텔 지금 계약 가능", "청약통장 없이 · 전용 105~136㎡", V_LB, V_LB, V_GO]);
  item(["cm", "#2A2760", "96개 점포", "상업시설", "상업시설 지금 계약 가능", "아크원 43 · 피크원 53", REG_ON ? "상업시설 관심고객등록" : "전화 상담", REG_ON ? "관심고객등록" : "전화 상담", regGo("commercial")]);
  if (D <= "2026-12-27") item(["ev", G, "12.27(일)", "경품 추첨", "12월 모델하우스 방문 행사", "경품 추첨 14시 · 16시 예정", V_LB, V_LB, V_GO]);
  else if (D <= "2027-01-03") item(["ev", G, "1.2 · 1.3", "신년 타로점", "1월 모델하우스 방문 행사", "1.3(일) 경품 추첨 · 어린이 미술학교 예정", V_LB, V_LB, V_GO]);
  var NOTE = "일정 · 대상 · 행사 내용은 사업주체 공지에 따르며 변경될 수 있습니다. 고객등록은 계약이 아닙니다.";
  var cards = items.map(function (o) {
    var art = o[0] === "gift"
      ? '<span class="akp-art akp-art--gift" style="background:' + o[1] + '"><b>커피 쿠폰</b>' + cup("akp-cupg-a") + '<i>이미지컷</i></span>'
      : '<span class="akp-art" style="background:' + o[1] + '"><b>' + o[2] + '</b><small>' + o[3] + '</small></span>';
    var chip = '<span class="akp-chip" style="background:' + o[1] + '">' + (o[0] === "gift" ? cup("akp-cupg-c") : "<b>" + o[2].replace("(", "<wbr>(") + "</b>") + '</span>';
    return '<a class="akp-it akp-' + o[0] + '" href="' + o[8] + '" aria-label="' + o[4] + ' · ' + o[6] + '">' + art + chip +
      '<span class="akp-tx"><span class="akp-t">' + o[4] + '</span><span class="akp-d">' + o[5] + '</span></span>' +
      '<span class="akp-go"><span class="akp-pc">' + o[6] + '</span><span class="akp-mo">' + o[7] + '</span></span></a>';
  });
  if (!cards.length) return;

  if (!document.querySelector('link[data-akp-css]')) {
    var link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "/ark-popup-wo30.css?v=20261222p2";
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
    root.innerHTML =
      '<div class="akp-box">' +
      '<div class="akp-hd"><img class="akp-logo" src="/resources/img/common/logotype.svg" alt="PRUGIO"><span class="akp-name">청라 아크원 푸르지오</span><span class="akp-name-mo">청라 아크원 푸르지오 안내</span>' +
      '<button type="button" class="akp-x" data-akp-act="close" aria-label="팝업 닫기"><span></span></button></div>' +
      '<div class="akp-list">' + cards.join("") + '</div>' +
      '<div class="akp-ft"><button type="button" class="akp-today" data-akp-act="today">오늘 하루 보지 않기</button><p class="akp-note">' + NOTE + '</p></div>' +
      '</div>';
    document.body.appendChild(bg);
    document.body.appendChild(root);
    document.documentElement.classList.add("akp-open");
    var closeBtn = root.querySelector(".akp-x");
    // 묶음 바깥(배경)을 누르면 닫힌다. root 는 화면 전체를 덮으므로 root 자체를 누른 경우도 바깥이다.
    root.addEventListener("click", function (e) { if (e.target === root) finish(false); });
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
