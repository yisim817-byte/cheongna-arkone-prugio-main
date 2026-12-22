/* 작업지시서 30 · 본사 팝업 5장. 기존 팝업 파일은 두고 이 모듈만 연다. (2026-12-04 선착순 참여 고객등록 카드 맨 앞) */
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

  function past(y, m, d, hh, mm, ss) {
    return Date.now() > Date.UTC(y, m - 1, d, hh - 9, mm, ss);
  }
  try {
    var until = Number(localStorage.getItem("akp_wo30_hide_until") || 0);
    if (until && Date.now() < until) return;
  } catch (e) {}
  // 상단 오피스텔 배너를 누른 탭에서는 다시 띄우지 않는다(plan-open-bar.js 가 akp_wo30_skip 을 남긴다).
  function skipped() {
    try { return !!sessionStorage.getItem("akp_wo30_skip"); } catch (e) { return false; }
  }
  if (skipped()) return;

  var LOGO = '<img class="logo" src="/official/soon/logo.svg" alt="PRUGIO">';
  var cards = [];
  // ARK-1222-POPUP7: 방문예약 고객 사은품(스타벅스 커피 쿠폰) 카드 — 맨 앞, 기간 표기 없음, 그림은 코드(SVG)로만.
  var GIFT_ART =
    '<svg class="g-art" viewBox="0 0 200 128" aria-hidden="true">' +
    '<defs><clipPath id="g-cp"><rect x="0" y="4" width="168" height="108" rx="10"/></clipPath>' +
    '<linearGradient id="g-cupg" x1="0" x2="1"><stop offset="0" stop-color="#e9ecec"/><stop offset=".45" stop-color="#fff"/><stop offset="1" stop-color="#d9dddd"/></linearGradient></defs>' +
    '<ellipse cx="96" cy="120" rx="92" ry="5" fill="rgba(13,44,37,.13)"/>' +
    '<rect x="0" y="4" width="168" height="108" rx="10" fill="rgb(21,66,55)"/>' +
    '<g clip-path="url(#g-cp)" fill="none" stroke="rgb(126,206,182)" stroke-width="5" opacity=".2">' +
    '<path d="M-10 118C40 84 96 76 180 92"/><path d="M-10 132C46 98 100 90 180 106"/><path d="M-10 146C52 112 104 104 180 120"/></g>' +
    '<text x="14" y="52" fill="rgb(241,234,216)" font-size="10.5" font-weight="800" letter-spacing=".6">COFFEE COUPON</text>' +
    '<text x="13" y="74" fill="#fff" font-size="19" font-weight="800" letter-spacing="-.4">커피 쿠폰</text>' +
    '<path d="M122 42h62l-6.5 80a5 5 0 0 1-5 4.5h-39a5 5 0 0 1-5-4.5z" fill="url(#g-cupg)"/>' +
    '<rect x="117" y="30" width="72" height="13" rx="4" fill="#f4f5f5" stroke="#d3d8d8"/>' +
    '<ellipse cx="153" cy="30" rx="36" ry="8" fill="#fbfbfb" stroke="#d3d8d8"/>' +
    '<ellipse cx="153" cy="30" rx="29" ry="5.4" fill="#3b2418"/>' +
    '<ellipse cx="146" cy="29" rx="10" ry="1.6" fill="#6b4630" opacity=".8"/></svg>';
  var CAL_ICON =
    '<svg class="g-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4M8 14h2M14 14h2M8 17.5h2"/></svg>';
  cards.push(
    '<div class="card gift" role="group" aria-labelledby="akp-gift-t">' +
    '<button type="button" class="g-x" data-akp-act="close" aria-label="팝업 닫기"><span></span></button>' +
    '<div class="g-in">' +
    '<img class="g-logo" src="/resources/img/common/logotype.svg" alt="PRUGIO">' +
    '<p class="g-name">청라 아크원 푸르지오</p>' +
    '<p class="g-title" id="akp-gift-t">방문예약 고객 사은품 증정</p>' + GIFT_ART +
    '<p class="g-item">스타벅스 커피 쿠폰</p><p class="g-cut">이미지컷</p><hr class="g-line">' +
    '<p class="g-sub">방문고객등록 후 모델하우스 방문</p>' +
    '<p class="g-txt">방문고객등록 후 받으신 문자로 입장하세요.<br>담당자에게 문자를 보여주시면 쿠폰을 보내드립니다.<br>쿠폰 지급 조건은 1833-3872로 확인해 주세요.</p>' +
    '<div class="g-btns"><button type="button" class="g-today" data-akp-act="today">오늘 하루 보지 않기</button>' +
    '<a class="g-go" href="/visit">' + CAL_ICON + '방문고객등록</a></div></div></div>'
  );
  // PM 지시(2026-12-04): 선착순 카드를 「선착순 참여 고객등록」으로 바꿔 맨 앞에 크게 둔다. 아파트는 이름·휴대전화만 받는 /fcfs 로 접수.
  if (!past(2026, 12, 26, 23, 59, 59)) {
    cards.push(
      '<a class="card c5" href="/fcfs">' + LOGO +
      '<span class="flag"><i></i>고객등록 접수 중</span>' +
      '<p class="k">청라 아크원 푸르지오 아파트</p><p class="h">선착순 참여<br>고객등록</p>' +
      '<p class="big">12.26<small>(토)</small></p><span class="chip">선착순 계약 예정</span>' +
      '<div class="tbl"><div class="tr"><b class="c-rose">등록 항목</b><span>이름 · 휴대전화</span></div>' +
      '<div class="tr"><b class="c-sand">등록 후</b><span>담당자 배정 · 확인 문자</span></div></div>' +
      '<p class="note">※ 고객등록은 계약이 아니며 계약 순서를 정하지 않습니다. 대상 세대·조건은 사업주체 공지에 따릅니다.</p>' +
      '<span class="cta">선착순 참여 고객등록 <i></i></span></a>'
    );
  }
  if (!past(2026, 12, 13, 23, 59, 59)) {
    cards.push(
      '<a class="card c2" href="/register?product=officetel">' + LOGO +
      '<p class="k">청라 아크원 푸르지오</p><p class="h">오피스텔<br>사전고객등록</p>' +
      '<div class="tbl" style="margin-top:18cqw">' +
      '<div class="tr"><b class="c-sand">견본주택</b><span>12월 4일<small>(금) 오픈 예정</small></span></div>' +
      '<div class="tr"><b class="c-peach">청약 접수</b><span>12월 7일<small>(월)</small></span></div>' +
      '<div class="tr"><b class="c-rose">당첨자 발표</b><span>12월 11일<small>(금)</small></span></div>' +
      '<div class="tr"><b class="c-mint">정당 계약</b><span>12월 12일<small>(토)</small>~13일<small>(일)</small></span></div></div>' +
      '<p class="disc">※ 본 홈페이지에 사용된 CG 및 이미지는 실제와 다를 수 있습니다.</p>' +
      '<span class="cta">오피스텔 사전고객등록 <i></i></span></a>'
    );
  }
  cards.push(
    '<a class="card c3" href="/visit">' + LOGO +
    '<p class="k">청라 아크원 푸르지오</p><p class="h">모델하우스<br>방문예약</p>' +
    '<span class="chip">견본주택 방문은 사전 예약제입니다</span>' +
    '<div class="steps"><div class="st"><b>01</b><span>방문예약 신청</span></div>' +
    '<div class="st"><b>02</b><span>방문 일시 안내</span></div>' +
    '<div class="st"><b>03</b><span>예약 시간에 모델하우스 방문</span></div></div>' +
    '<p class="tel">1833-3872</p><span class="cta">방문예약 하기 <i></i></span></a>'
  );
  cards.push(
    '<a class="card c4" href="/register?product=commercial">' + LOGO +
    '<p class="k">청라 아크원 푸르지오</p><p class="h">상업시설<br>사전고객등록</p>' +
    '<div class="tbl" style="margin-top:24cqw">' +
    '<div class="tr"><b class="c-sand">구분</b><span>단지 내 근린생활시설</span></div>' +
    '<div class="tr"><b class="c-rose">일정</b><span>분양 예정</span></div></div>' +
    '<p class="disc">※ 본 홈페이지에 사용된 CG 및 이미지는 실제와 다를 수 있습니다.</p>' +
    '<span class="cta">상가 사전고객등록 <i></i></span></a>'
  );
  if (!cards.length) return;

  if (!document.querySelector('link[data-akp-css]')) {
    var link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "/ark-popup-wo30.css?v=20261222";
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
      '<button type="button" class="akp-close">팝업닫기 <i>✕</i></button>' +
      '<div class="akp-stage"><button type="button" class="akp-nav akp-prev" aria-label="이전 카드">‹</button>' +
      '<ul class="akp-list">' + cards.map(function (html) { return "<li>" + html + "</li>"; }).join("") + "</ul>" +
      '<button type="button" class="akp-nav akp-next" aria-label="다음 카드">›</button></div>' +
      '<label class="akp-today"><input type="checkbox">오늘 하루동안 보지 않기</label>' +
      '<div class="akp-dots">' + dots + "</div>";
    document.body.appendChild(bg);
    document.body.appendChild(root);
    document.documentElement.classList.add("akp-open");
    var list = root.querySelector(".akp-list");
    var closeBtn = root.querySelector(".akp-close");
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
    closeBtn.addEventListener("click", function () { finish(root.querySelector(".akp-today input").checked); });
    root.addEventListener("click", function (e) {
      var act = e.target.closest && e.target.closest("[data-akp-act]");
      if (act) finish(act.getAttribute("data-akp-act") === "today");
    });
    root.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { e.preventDefault(); finish(root.querySelector(".akp-today input").checked); return; }
      if (e.key !== "Tab") return;
      var f = nodes();
      if (!f.length) return;
      var i = f.indexOf(document.activeElement);
      if (e.shiftKey && (i <= 0)) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && (i === f.length - 1 || i < 0)) { e.preventDefault(); f[0].focus(); }
    });
    closeBtn.focus();
  }
  setTimeout(open, 1200);
})();
