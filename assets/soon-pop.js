(function () {
  // 2026-12-03 PM: 오피스텔·상업시설 'COMING SOON' 팝업 삭제. 옛 해시·링크(#popup_soon_officetel / #popup_soon_commercial)는 각 상세 페이지로 보낸다.
  var DETAIL = { officetel: "/officetel", commercial: "/commercial" };
  function fromHash() {
    var m = /^#popup_soon_(officetel|commercial)$/.exec(location.hash);
    if (m) location.replace(DETAIL[m[1]]);
  }
  fromHash();
  window.addEventListener("hashchange", fromHash);
  document.addEventListener("click", function (event) {
    var t = event.target;
    if (!(t instanceof Element)) return;
    var link = t.closest("a[data-popup-soon]");
    if (!link) return;
    var to = DETAIL[link.getAttribute("data-popup-soon")];
    if (to) {
      event.preventDefault();
      location.assign(to);
    }
  });
})();
