/* ARK-1224-A1RENEW · 분양 현황 기준일은 이 파일 한 곳에서만 고친다. */
(function () {
  "use strict";
  var AS_OF = "2026.12.27"; // 분양 현황 기준일. 화면의 data-asof 자리에 모두 이 값이 들어간다.
  // /fcfs 는 통합 방문고객등록(아파트 선택)으로 넘긴다. 유입 정보(utm · src)는 그대로 둔다.
  if (/^\/fcfs(\.html)?\/?$/.test(location.pathname)) {
    var q = new URLSearchParams(location.search); q.set("product", "apt"); location.replace("/register?" + q);
  }
  document.addEventListener("DOMContentLoaded", function () { document.querySelectorAll("[data-asof]").forEach(function (e) { e.textContent = AS_OF; }); });
})();
