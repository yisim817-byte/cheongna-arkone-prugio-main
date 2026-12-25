/* ARK-1224-A1RENEW 공통 동작: 메뉴 · 알림 한 줄 · 확대 · AI 상담 버튼 자리 */
(function () {
  "use strict";
  var D = document, reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function all(s, r) { return Array.prototype.slice.call((r || D).querySelectorAll(s)); }

  // 메뉴 2단: 왼쪽 갈래를 누르면 오른쪽 항목이 바뀐다.
  var mn = D.getElementById("fullmenu"), btn = D.querySelector("[data-menu]");
  if (mn && btn) {
    var tabs = all("[data-g]", mn);
    var pick = function (b) {
      tabs.forEach(function (x) { x.setAttribute("aria-expanded", String(x === b)); });
      all("[data-p]", mn).forEach(function (p) { p.hidden = p.getAttribute("data-p") !== b.getAttribute("data-g"); });
    };
    tabs.forEach(function (b) { b.addEventListener("click", function () { pick(b); }); });
    btn.addEventListener("click", function () { mn.showModal(); btn.setAttribute("aria-expanded", "true"); });
    mn.addEventListener("close", function () { btn.setAttribute("aria-expanded", "false"); btn.focus(); });
    mn.addEventListener("click", function (e) { if (e.target.closest("[data-x],a")) mn.close(); });
  }

  // 알림 한 줄: 5초마다 다음 건. 손이나 초점이 닿아 있으면 멈춘다.
  var nt = D.querySelector(".nt");
  if (nt && !reduced) {
    var at = 0, hold = false;
    ["pointerenter", "focusin"].forEach(function (e) { nt.addEventListener(e, function () { hold = true; }); });
    ["pointerleave", "focusout"].forEach(function (e) { nt.addEventListener(e, function () { hold = false; }); });
    setInterval(function () {
      if (hold || D.hidden) return;
      var list = all("a", nt).filter(function (a) { return getComputedStyle(a).display !== "none"; });
      at = (at + 1) % list.length;
      all("a", nt).forEach(function (a) { a.classList.toggle("is-on", a === list[at]); });
    }, 5000);
  }

  // 전체 화면 확대: 정보판과 본문 그림이 함께 쓴다. body 는 HTML 문자열 또는 노드.
  function full(title, body, from) {
    var d = D.createElement("dialog");
    d.className = "fs"; d.setAttribute("aria-label", title);
    d.innerHTML = '<div class="fs__h"><b></b><button type="button" class="fs__x">닫기</button></div><div class="fs__b"></div>';
    d.querySelector("b").textContent = title;
    var b = d.querySelector(".fs__b");
    typeof body === "string" ? b.innerHTML = body : b.appendChild(body);
    d.querySelector("button").addEventListener("click", function () { d.close(); });
    d.addEventListener("close", function () { d.remove(); if (from) from.focus({ preventScroll: true }); });
    D.body.appendChild(d); d.showModal();
    return d;
  }
  function zoom(src, alt, from) {
    var i = new Image();
    i.className = "fs__img"; i.alt = alt || ""; i.src = src;
    i.addEventListener("click", function () { i.classList.toggle("is-big"); });
    return full(alt || "크게 보기", i, from);
  }
  window.RN = { full: full, zoom: zoom };
  D.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-zoom]");
    if (!b) return;
    e.preventDefault();
    zoom(b.getAttribute("data-zoom") || b.href, b.getAttribute("data-zoom-alt"), b);
  });

  // 층별 조망: 층 탭과 방향 칸
  all("[data-floors]").forEach(function (box) {
    var t = all("[data-f]", box);
    function go(b) {
      t.forEach(function (x) { x.setAttribute("aria-selected", String(x === b)); });
      all("[data-fp]", box).forEach(function (p) { p.hidden = p.getAttribute("data-fp") !== b.getAttribute("data-f"); });
    }
    t.forEach(function (b) { b.addEventListener("click", function () { go(b); }); });
    if (t.length) go(t[0]);
  });

  // 신청 3화면은 AI 상담 버튼을 폼 아래에 붙인다. 그 밖의 화면에서 자리를 비키는 일은 chatbot.js 가 한다.
  var slot = D.querySelector("[data-ai-slot]");
  if (!slot) return;
  function ai() {
    var l = D.querySelector(".akc-launch"), z = D.querySelector(".akc-tz");
    if (!l) return false;
    slot.appendChild(l); if (z) slot.appendChild(z);
    return true;
  }
  if (!ai()) { var mo = new MutationObserver(function () { if (ai()) mo.disconnect(); }); mo.observe(D.body, { childList: true }); }
})();
