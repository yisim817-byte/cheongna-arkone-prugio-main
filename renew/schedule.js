/* ARK-1224-A1RENEW · 날짜가 걸린 항목은 이 파일 한 곳에서만 고친다(한국시간).
   HTML 의 data-on="이름" 은 종료 시각 전까지만 보인다. 새 문구로 바꾸지 않고 숨기기만 한다. */
(function () {
  "use strict";
  var END = {
    apt1226: "2026-12-27T00:00:00+09:00",   // 12.26(토) 선착순: 알림 · 상태 띠 · 메뉴 · 본문 · 팝업 카드 · /fcfs 날짜
    popSanta: "2026-12-26T00:00:00+09:00",  // 팝업 행사 카드: 산타 방문 문구
    popDec: "2026-12-28T00:00:00+09:00",    // 팝업 12월 행사 카드
    popJan: "2027-01-04T00:00:00+09:00",    // 팝업 1월 행사 카드
    popGift: null, popOt: null, popCm: null // 상시(종료일 지정 전)
  };
  function now() {
    var h = location.hostname;
    if (h === "localhost" || h === "127.0.0.1" || /\.vercel\.app$/.test(h)) {
      var q = new URLSearchParams(location.search).get("lv1date"); // 미리보기 확인용
      if (q && /^\d{4}-\d{2}-\d{2}$/.test(q)) return Date.parse(q + "T00:00:00+09:00");
    }
    return Date.now();
  }
  function on(k) { return !END[k] || now() < Date.parse(END[k]); }
  var css = document.createElement("style"), stripped = false;
  document.head.appendChild(css);
  function apply() {
    var t = Object.keys(END).filter(function (k) { return !on(k); }).map(function (k) { return '[data-on="' + k + '"]'; });
    if (!on("apt1226")) t.push(".fcfs__date");
    t = t.length ? t.join(",") + "{display:none!important}" : "";
    if (css.textContent !== t) css.textContent = t;
    if (!on("apt1226") && !stripped && document.readyState !== "loading") { stripped = true; strip(); }
  }
  // 화면에 안 보이는 곳(페이지 설명 · 구조화 데이터)의 12.26 문장도 함께 뺀다.
  function strip() {
    document.querySelectorAll('meta[content*="12.26"]').forEach(function (m) {
      m.content = m.content.replace(/[^.]*12\.26\(토\)[^.]*\.\s*/g, "");
    });
    document.querySelectorAll('script[type="application/ld+json"]').forEach(function (s) {
      if (s.textContent.indexOf("12.26(토)") < 0) return;
      try {
        var d = JSON.parse(s.textContent);
        if (Array.isArray(d.mainEntity)) d.mainEntity = d.mainEntity.filter(function (q) { return JSON.stringify(q).indexOf("12.26(토)") < 0; });
        s.textContent = JSON.stringify(d);
      } catch (e) {}
    });
  }
  apply();
  document.addEventListener("DOMContentLoaded", apply);
  setInterval(apply, 30000);
  window.ARK = { now: now, on: on };
})();
