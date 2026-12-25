/* ARK-1224-A1RENEW · 날짜가 걸린 항목은 이 파일 한 곳에서만 고친다(한국시간).
   HTML 의 data-on="이름" 은 종료 시각 전까지만 보인다. 새 문구로 바꾸지 않고 숨기기만 한다. */
(function () {
  "use strict";
  var AS_OF = "2026.12.22"; // 판매 현황 기준일. 화면의 data-asof 자리에 모두 이 값이 들어간다.
  var END = {
    apt1226: "2026-12-27T00:00:00+09:00"   // 12.26(토) 선착순: 알림 · 상태 띠 · 메뉴 · 본문 · 팝업 카드 · /fcfs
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
  // 12-27(한국시간)부터 /fcfs 는 통합 관심고객등록(아파트 선택)으로 넘긴다. 유입 정보(utm · src)는 그대로 둔다.
  if (!on("apt1226") && /^\/fcfs(\.html)?\/?$/.test(location.pathname)) {
    var q = new URLSearchParams(location.search); q.set("product", "apt"); location.replace("/register?" + q);
  }
  apply();
  document.addEventListener("DOMContentLoaded", apply);
  document.addEventListener("DOMContentLoaded", function () { document.querySelectorAll("[data-asof]").forEach(function (e) { e.textContent = AS_OF; }); });
  setInterval(apply, 30000);
  window.ARK = { now: now, on: on };
})();
