/* 청라 아크원 푸르지오 AI 상담 위젯
   - 2026-12-22 운영 도메인 일반 공개. 끄려면 페이지에서 window.ARKONE_CHAT_OFF = true.
   - 첫 방문 시 사이트 팝업이 닫힌 뒤 안내 말풍선을 한 번 띄운다(탭당 1회).
   - 대화는 이 브라우저 탭(sessionStorage)에만 남고 서버에 저장하지 않는다.
   - 상담 접수는 전화·방문예약·방문고객등록 버튼으로만 받는다(챗봇은 개인정보를 받지 않는다). */
(function () {
  "use strict";
  if (window.__arkChat) return;
  window.__arkChat = true;

  var PHONE = "1833-3872";
  var API = "/api/chat";
  var STORE = "ark_chat_v1";
  var UTM = "utm_source=chatbot&utm_medium=chat&utm_campaign=ai_chat";

  function enabled() {
    return window.ARKONE_CHAT_OFF !== true;
  }
  if (!enabled()) return;

  function track(name, extra) {
    try {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push(Object.assign({ event: name }, extra || {}));
      if (typeof window.gtag === "function") window.gtag("event", name, extra || {});
      if (typeof window.fbq === "function") window.fbq("trackCustom", name, extra || {});
    } catch (e) { /* 측정 실패는 무시 */ }
  }

  var CSS = [
    ".akc-launch{position:fixed;right:20px;bottom:24px;z-index:128;display:flex;align-items:center;gap:10px;height:60px;padding:0 22px 0 10px;border:0;border-radius:30px;background:#032B20;color:#fff;font:700 16px/1.15 Pretendard,'Apple SD Gothic Neo','Malgun Gothic',sans-serif;letter-spacing:-.02em;box-shadow:0 12px 32px rgba(10,38,34,.38),0 0 0 2px #C4AC7B inset;cursor:pointer;text-align:left;animation:akcBob 2.6s ease-in-out infinite}",
    ".akc-launch:before{content:'';position:absolute;inset:-6px;border-radius:36px;border:2px solid #C4AC7B;opacity:0;animation:akcPulse 2.2s ease-out infinite;pointer-events:none}",
    ".akc-launch i{flex:none;display:flex;align-items:center;justify-content:center;width:42px;height:42px;border-radius:50%;background:#8A6524;color:#fff;font:800 13px/1 Pretendard,sans-serif;font-style:normal;letter-spacing:0}",
    ".akc-launch b{display:block;font-weight:800}.akc-launch span{display:block;font-size:12px;font-weight:600;color:#F3E7C8;margin-top:3px}",
    "@keyframes akcPulse{0%{transform:scale(.92);opacity:.9}100%{transform:scale(1.18);opacity:0}}",
    "@keyframes akcBob{0%,100%{transform:translateY(0)}50%{transform:translateY(-3px)}}",
    "@media (prefers-reduced-motion:reduce){.akc-launch,.akc-launch:before,.akc-tz{animation:none}}",
    ".akc-tz{position:fixed;right:20px;bottom:98px;z-index:2147483646;width:360px;max-width:calc(100vw - 28px);background:#fff;border-radius:18px;padding:18px 18px 14px;box-shadow:0 22px 50px rgba(10,38,34,.32);border:2px solid #C4AC7B;font:400 14px/1.55 Pretendard,'Apple SD Gothic Neo','Malgun Gothic',sans-serif;color:#23211F;letter-spacing:-.01em;animation:akcIn .35s ease-out}",
    ".akc-tz[hidden]{display:none}",
    ".akc-tz:after{content:'';position:absolute;right:46px;bottom:-9px;width:16px;height:16px;background:#fff;border-right:2px solid #C4AC7B;border-bottom:2px solid #C4AC7B;transform:rotate(45deg)}",
    ".akc-tz em{display:inline-flex;align-items:center;gap:6px;font-style:normal;font-size:17px;font-weight:800;color:#fff;background:#032B20;border-radius:16px;padding:6px 14px;margin-bottom:10px;letter-spacing:-.01em}",
    ".akc-tz em small{font-size:12px;font-weight:700;color:#F3E7C8}",
    ".akc-tz strong{display:block;font-size:26px;font-weight:800;color:#0A2622;line-height:1.25;margin-bottom:6px;letter-spacing:-.03em}",
    ".akc-tz p{margin:0 0 10px;color:#5A5650;font-size:13px}",
    ".akc-tz .q{display:block;width:100%;text-align:left;border:1px solid #E3DCD4;background:#FBF8F4;color:#23211F;border-radius:12px;padding:9px 12px;margin-top:6px;font:600 13px/1.35 inherit;font-family:inherit;cursor:pointer}",
    ".akc-tz .q:hover{border-color:#C4AC7B;background:#fff}",
    ".akc-tz .go{display:block;width:100%;margin-top:10px;height:44px;border:0;border-radius:12px;background:#0A2622;color:#fff;font:700 15px/1 inherit;font-family:inherit;cursor:pointer}",
    ".akc-tz .tx{position:absolute;right:8px;top:8px;width:32px;height:32px;border:0;border-radius:50%;background:#F3EDE7;color:#6E6A64;font-size:18px;line-height:32px;cursor:pointer}",
    "@keyframes akcIn{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}",
    ".akc-launch[hidden]{display:none}",
    // ARK-1225: 스크롤 중에는 지름 44 원형, 멈추고 0.8초 뒤 다시 펴진다. 맨 아래에는 버튼 높이만큼 여백을 둔다.
    ".akc-launch.is-min,.akc-launch.is-min:hover{width:44px;height:44px;padding:0;gap:0;justify-content:center;border-radius:50%;animation:none}.akc-launch.is-min:before{display:none}.akc-launch.is-min>div{display:none}.akc-launch.is-min i{width:36px;height:36px}",
    "body:after{content:'';display:block;height:84px}",
    ".akc{position:fixed;right:20px;bottom:24px;z-index:2147483647;width:384px;max-width:calc(100vw - 24px);height:min(640px,calc(100vh - 48px));display:flex;flex-direction:column;background:#FBF8F4;border-radius:18px;overflow:hidden;box-shadow:0 24px 60px rgba(10,38,34,.35);font:400 15px/1.6 Pretendard,'Apple SD Gothic Neo','Malgun Gothic',sans-serif;color:#23211F;letter-spacing:-.01em}",
    ".akc[hidden],.akc-chips[hidden]{display:none}",
    ".akc-hd{display:flex;align-items:center;gap:10px;padding:16px 16px 14px 18px;background:#0A2622;color:#fff}",
    ".akc-hd strong{font-size:16px;font-weight:600;display:block;line-height:1.3}.akc-hd small{display:block;font-size:12px;color:#C4AC7B;line-height:1.4}",
    ".akc-x{margin-left:auto;width:36px;height:36px;border:0;border-radius:50%;background:rgba(255,255,255,.1);color:#fff;font-size:20px;line-height:36px;cursor:pointer}",
    ".akc-note{margin:0;padding:9px 16px;background:#F3EDE7;color:#6E6A64;font-size:12px;line-height:1.5;border-bottom:1px solid #E3DCD4}",
    ".akc-log{flex:1;overflow-y:auto;padding:16px;display:flex;flex-direction:column;gap:10px;-webkit-overflow-scrolling:touch}",
    ".akc-m{max-width:86%;padding:10px 14px;border-radius:16px;white-space:pre-wrap;word-break:keep-all;overflow-wrap:anywhere}",
    ".akc-m.u{align-self:flex-end;background:#0E4A44;color:#fff;border-bottom-right-radius:4px}",
    ".akc-m.a{align-self:flex-start;background:#fff;border:1px solid #E3DCD4;border-bottom-left-radius:4px}",
    ".akc-m.w{color:#98938C}",
    ".akc-chips{display:flex;flex-wrap:wrap;gap:6px;padding:0 16px 10px}",
    ".akc-chips button{border:1px solid #C4AC7B;background:#fff;color:#46433F;border-radius:16px;padding:6px 12px;font:500 13px/1.3 inherit;font-family:inherit;cursor:pointer}",
    ".akc-cta{display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;padding:10px 12px;border-top:1px solid #E3DCD4;background:#fff}",
    ".akc-cta a{display:flex;align-items:center;justify-content:center;height:38px;border-radius:10px;font-size:13px;font-weight:600;text-decoration:none;color:#0A2622;background:#F3EDE7;white-space:nowrap}",
    ".akc-cta a.tel{background:#8A6524;color:#fff}",
    ".akc-in{display:flex;gap:8px;padding:10px 12px calc(10px + env(safe-area-inset-bottom));background:#fff}",
    ".akc-in textarea{flex:1;resize:none;height:44px;max-height:96px;padding:11px 12px;border:1px solid #E3DCD4;border-radius:12px;font:400 15px/1.4 inherit;font-family:inherit;color:#23211F;background:#FBF8F4}",
    ".akc-in textarea:focus{outline:2px solid #C4AC7B;outline-offset:0;border-color:#C4AC7B}",
    ".akc-in button{width:64px;border:0;border-radius:12px;background:#0A2622;color:#fff;font:600 14px/1 inherit;font-family:inherit;cursor:pointer}",
    ".akc-in button:disabled{opacity:.45;cursor:default}",
    // ARK-1229: 끌어서 옮기기. 버튼 · 안내 풍선 · 상담창 머리줄
    ".akc-launch,.akc-tz,.akc-hd{touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}.akc-hd,.akc-tz{cursor:grab}.akc-hd{position:relative}.akc-hd:before{content:'';position:absolute;left:50%;top:6px;width:36px;height:4px;margin-left:-18px;border-radius:2px;background:rgba(255,255,255,.35)}.akc-tz.is-off:after{display:none}",
    "@media (max-width:900px){.akc-launch{bottom:calc(var(--bar,58px) + 60px + env(safe-area-inset-bottom));right:14px;height:56px;padding:0 18px 0 8px;font-size:15px}",
    ".akc-launch i{width:40px;height:40px}",
    ".akc-tz{right:14px;bottom:calc(var(--bar,58px) + 130px + env(safe-area-inset-bottom))}",
    ".akc{right:0;left:0;bottom:0;width:100%;max-width:100%;height:calc(100% - 24px);border-radius:18px 18px 0 0}}",
  ].join("\n");

  var style = document.createElement("style");
  style.textContent = CSS;
  document.head.appendChild(style);

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  var launch = el("button", "akc-launch");
  launch.type = "button";
  launch.setAttribute("aria-label", "무엇이든 물어보세요 상담 열기");
  launch.appendChild(el("i", null, "AI"));
  var lt = el("div");
  lt.appendChild(el("b", null, "무엇이든 물어보세요"));
  lt.appendChild(el("span", null, "AI 상담 · 24시간 즉시 답변"));
  launch.appendChild(lt);

  var box = el("section", "akc");
  box.hidden = true;
  box.setAttribute("role", "dialog");
  box.setAttribute("aria-label", "무엇이든 물어보세요");

  var hd = el("div", "akc-hd");
  var ttl = el("div");
  ttl.appendChild(el("strong", null, "AI 상담 · 무엇이든 물어보세요"));
  ttl.appendChild(el("small", null, "청라 아크원 푸르지오 · 공고·분양광고 기준 AI 답변"));
  var x = el("button", "akc-x", "×");
  x.type = "button";
  x.setAttribute("aria-label", "닫기");
  hd.appendChild(ttl);
  hd.appendChild(x);

  var note = el("p", "akc-note", "AI 답변은 참고용이며 입주자모집공고·분양광고와 상담 안내가 우선합니다. 이름·전화번호 등 개인정보는 입력하지 마세요.");
  var log = el("div", "akc-log");
  log.setAttribute("aria-live", "polite");
  var chips = el("div", "akc-chips");
  ["지금 분양받을 수 있는 상품은?", "84㎡ 분양가가 궁금해요", "오피스텔 계약 조건은?", "모델하우스 방문은 어떻게 하나요?"].forEach(function (q) {
    var b = el("button", null, q);
    b.type = "button";
    b.addEventListener("click", function () { send(q, "chip"); });
    chips.appendChild(b);
  });

  var cta = el("div", "akc-cta");
  [["tel", "tel:18333872", "전화 " + PHONE, "call"],
   ["", "/visit?" + UTM, "방문예약", "visit"],
   ["", "/register?" + UTM, "방문고객등록", "register"]].forEach(function (c) {
    var a = el("a", c[0], c[2]);
    a.href = c[1];
    a.addEventListener("click", function () { track("ai_chat_cta", { cta: c[3] }); });
    cta.appendChild(a);
  });

  var form = el("form", "akc-in");
  var ta = el("textarea");
  ta.rows = 1;
  ta.maxLength = 500;
  ta.placeholder = "궁금한 점을 입력해 주세요";
  ta.setAttribute("aria-label", "질문 입력");
  var sendBtn = el("button", null, "보내기");
  sendBtn.type = "submit";
  form.appendChild(ta);
  form.appendChild(sendBtn);

  box.appendChild(hd);
  box.appendChild(note);
  box.appendChild(log);
  box.appendChild(chips);
  box.appendChild(cta);
  box.appendChild(form);
  document.body.appendChild(launch);
  document.body.appendChild(box);

  var history = [];
  try { history = JSON.parse(sessionStorage.getItem(STORE) || "[]") || []; } catch (e) { history = []; }
  var busy = false;

  function save() {
    try { sessionStorage.setItem(STORE, JSON.stringify(history.slice(-8))); } catch (e) { /* 저장 실패 무시 */ }
  }
  function add(role, text, extra) {
    var m = el("div", "akc-m " + (role === "user" ? "u" : "a") + (extra ? " " + extra : ""), text);
    log.appendChild(m);
    log.scrollTop = log.scrollHeight;
    return m;
  }
  function render() {
    log.textContent = "";
    add("assistant", "안녕하세요. 청라 아크원 푸르지오에 대해 무엇이든 물어보세요.\n분양가·타입·계약 일정·입지를 공고 기준으로 안내해 드려요. 정확한 동·호와 조건은 상담으로 확인해 주세요.");
    history.forEach(function (m) { add(m.role, m.content); });
    chips.hidden = history.length > 0;
  }

  function open() {
    box.hidden = false;
    launch.hidden = true;
    fit(box);
    if (!log.childNodes.length) render();
    track("ai_chat_open");
    setTimeout(function () { try { ta.focus({ preventScroll: true }); } catch (e) { ta.focus(); } }, 50);
  }
  function close() { box.hidden = true; launch.hidden = false; fit(launch); }

  function send(q, via) {
    q = String(q || "").trim();
    if (!q || busy) return;
    busy = true;
    sendBtn.disabled = true;
    chips.hidden = true;
    history.push({ role: "user", content: q });
    add("user", q);
    var wait = add("assistant", "답변을 준비하고 있어요…", "w");
    track("ai_chat_message", { via: via || "typed", turn: history.length });
    var ctl = typeof AbortController === "function" ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctl) ctl.abort(); }, 60000);
    fetch(API, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: history.slice(-8) }),
      signal: ctl ? ctl.signal : undefined,
    }).then(function (r) { return r.json().catch(function () { return null; }); })
      .then(function (d) {
        var text = d && d.reply ? d.reply : "지금은 답변을 드리기 어렵습니다. 분양문의 " + PHONE + "로 연락 주세요.";
        wait.className = "akc-m a";
        wait.textContent = text;
        if (d && d.ok && !d.pending) history.push({ role: "assistant", content: text });
        else history.pop();
        save();
      })
      .catch(function () {
        wait.className = "akc-m a";
        wait.textContent = "연결이 원활하지 않습니다. 분양문의 " + PHONE + "로 연락 주세요.";
        history.pop();
        save();
      })
      .then(function () {
        clearTimeout(timer);
        busy = false;
        sendBtn.disabled = false;
        log.scrollTop = log.scrollHeight;
      });
  }

  // 첫 방문 안내 말풍선: 사이트 팝업이 닫힌 뒤 한 번 띄운다(탭당 1회)
  var tz = el("div", "akc-tz");
  tz.hidden = true;
  tz.setAttribute("role", "dialog");
  tz.setAttribute("aria-label", "AI 상담 안내");
  var tzx = el("button", "tx", "×");
  tzx.type = "button";
  tzx.setAttribute("aria-label", "안내 닫기");
  tz.appendChild(tzx);
  var badge = el("em", null, "AI 상담");
  badge.appendChild(el("small", null, "24시간 즉시 답변"));
  tz.appendChild(badge);
  tz.appendChild(el("strong", null, "무엇이든 물어보세요"));
  tz.appendChild(el("p", null, "분양가·계약 일정·입지를 입주자모집공고 기준으로 바로 답해 드려요."));
  ["지금 분양받을 수 있는 상품은?", "84㎡ 분양가가 궁금해요", "오피스텔 계약 조건은?"].forEach(function (q) {
    var b = el("button", "q", q);
    b.type = "button";
    b.addEventListener("click", function () { hideTz(); open(); send(q, "teaser"); });
    tz.appendChild(b);
  });
  var go = el("button", "go", "AI 상담 바로 시작");
  go.type = "button";
  tz.appendChild(go);
  document.body.appendChild(tz);
  function hideTz() { tz.hidden = true; try { sessionStorage.setItem("ark_chat_tz", "1"); } catch (e) { /* 무시 */ } }
  go.addEventListener("click", function () { hideTz(); open(); });
  tzx.addEventListener("click", function () { hideTz(); track("ai_chat_teaser_close"); });
  launch.addEventListener("click", hideTz);
  (function showTzLater() {
    var seen = false;
    try { seen = sessionStorage.getItem("ark_chat_tz") === "1"; } catch (e) { /* 무시 */ }
    if (seen || window.matchMedia("(max-width:767.98px)").matches) return;
    // 사이트 팝업(첫 화면 인트로 뒤에 늦게 뜸)과 겹치지 않게: 로드 3초 이후, 팝업 없는 상태가 1.2초 이어지면 띄운다
    // 방문(탭)당 한 번: 뜨는 순간 본 것으로 적고, 새로고침 없이 쪽을 옮기면 닫는다
    var t0 = Date.now(), clearSince = 0, shownAt = "";
    var iv = setInterval(function () {
      if (!box.hidden) { clearInterval(iv); return; }
      if (shownAt) { if (tz.hidden || location.pathname !== shownAt) { clearInterval(iv); tz.hidden = true; } return; }
      if (/^\/(register|fcfs|visit)(\.html)?\/?$/.test(location.pathname)) { clearSince = 0; return; }
      var popupOpen = document.documentElement.classList.contains("akp-open") || document.querySelector(".akp, .akp-bg");
      var now = Date.now();
      if (popupOpen) { clearSince = 0; return; }
      if (!clearSince) clearSince = now;
      if (now - t0 >= 3000 && now - clearSince >= 1200) { shownAt = location.pathname; tz.hidden = false; try { sessionStorage.setItem("ark_chat_tz", "1"); } catch (e) { /* 무시 */ } track("ai_chat_teaser_show"); }
    }, 300);
  })();

  // 끌어서 옮기기(마우스 · 손가락). 옮긴 자리는 이 탭에서만 기억한다.
  var FREE = 6; // 이만큼 움직여야 끌기로 본다. 그 전에는 누르기다.
  function isSheet() { return window.matchMedia("(max-width:900px)").matches; }
  function place(n, left, top) {
    var W = document.documentElement.clientWidth, H = window.innerHeight, w = n.offsetWidth, h = n.offsetHeight, low = 0;
    if (n === launch) { // 하단바를 가리지 않게 원래 높이보다 내려가지 않는다
      var keep = n.style.bottom; n.style.bottom = ""; low = parseFloat(getComputedStyle(n).bottom) || 0; n.style.bottom = keep;
    }
    left = Math.max(4, Math.min(left, W - w - 4));
    top = Math.max(4, Math.min(top, H - h - Math.max(low, 4)));
    var onLeft = left + w / 2 < W / 2; // 가까운 쪽 가장자리에 붙여 접혔다 펴져도 자리가 유지된다
    n.style.left = onLeft ? left + "px" : "auto";
    n.style.right = onLeft ? "auto" : W - left - w + "px";
    n.style.top = "auto";
    n.style.bottom = H - top - h + "px";
    n.style.marginBottom = "0px";
    n.style.visibility = "";
    n.__moved = true;
  }
  function fit(n) {
    if (!n.__moved || !n.offsetWidth || (n === box && isSheet())) return;
    var r = n.getBoundingClientRect();
    place(n, r.left, r.top);
  }
  function unplace(n) { n.style.left = n.style.right = n.style.top = n.style.bottom = n.style.height = n.style.marginBottom = ""; n.__moved = false; }
  function draggable(n, handle) {
    var s = null, dragged = false;
    handle.addEventListener("pointerdown", function (e) {
      if ((e.pointerType === "mouse" && e.button) || !e.isPrimary || getComputedStyle(n).position !== "fixed") return;
      var r = n.getBoundingClientRect();
      dragged = false;
      s = { id: e.pointerId, x: e.clientX, y: e.clientY, left: r.left, top: r.top };
    });
    window.addEventListener("pointermove", function (e) { // 빠르게 끌면 첫 움직임부터 손잡이를 벗어나므로 창 전체에서 받는다
      if (!s || e.pointerId !== s.id) return;
      var dx = e.clientX - s.x, dy = e.clientY - s.y;
      if (!dragged) {
        if (Math.abs(dx) < FREE && Math.abs(dy) < FREE) return;
        dragged = true;
        handle.setPointerCapture(s.id);
        if (n !== box) tz.classList.add("is-off");
      }
      if (n === box && isSheet()) { // 휴대폰 상담창은 화면 너비를 다 쓰므로 위아래로 내리고 올린다
        var H = window.innerHeight;
        n.style.height = Math.max(Math.min(400, H - 24), Math.min(H - 24, H - s.top - dy)) + "px";
        n.style.maxHeight = "calc(100% - 24px)";
      } else place(n, s.left + dx, s.top + dy);
    });
    function end(e) {
      if (!s || e.pointerId !== s.id) return;
      s = null;
      if (!dragged) return;
      if (n === launch) try { sessionStorage.setItem("ark_chat_pos", JSON.stringify([n.style.left, n.style.right, n.style.bottom])); } catch (err) { /* 무시 */ }
      setTimeout(function () { dragged = false; }, 60);
    }
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
    // 끌고 난 뒤의 누르기는 버린다
    handle.addEventListener("click", function (e) { if (dragged) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  }
  draggable(launch, launch);
  draggable(tz, tz);
  draggable(box, hd);
  try {
    var pos = JSON.parse(sessionStorage.getItem("ark_chat_pos"));
    if (pos && getComputedStyle(launch).position === "fixed") {
      launch.style.left = pos[0]; launch.style.right = pos[1]; launch.style.bottom = pos[2];
      launch.__moved = true; fit(launch);
    }
  } catch (e) { /* 무시 */ }
  var wasSheet = isSheet();
  window.addEventListener("resize", function () {
    if (wasSheet !== isSheet()) { wasSheet = !wasSheet; unplace(box); }
    fit(launch); fit(tz); fit(box);
  });

  // 스크롤이 멈추면 버튼 · 제목 · 탭 글자와 안 겹치는 높이를 찾아 앉고(없으면 숨김), 0.8초 뒤 자리가 넉넉할 때만 펴진다.
  var minTimer = 0, seatTimer = 0;
  function blocked() {
    var r = launch.getBoundingClientRect();
    return [].some.call(document.querySelectorAll("button,a.btn,[class*=btn],h1,h2,h3,[role=tab],input,nav a"), function (e) {
      if (launch.contains(e) || box.contains(e) || tz.contains(e) || !e.getClientRects().length || getComputedStyle(e).visibility === "hidden") return false;
      var g = document.createRange(); g.selectNodeContents(e);
      return [].some.call(/^H\d/.test(e.tagName) ? g.getClientRects() : [e.getBoundingClientRect()], function (q) {
        return q.width > 2 && q.height > 2 && q.left < r.right + 4 && q.right > r.left - 4 && q.top < r.bottom + 4 && q.bottom > r.top - 4;
      });
    });
  }
  function seat() {
    if (launch.__moved) return; // 고객이 옮긴 자리는 그대로 둔다
    for (var up = 0; up <= 336; up += 24) { launch.style.marginBottom = tz.style.marginBottom = up + "px"; if (!blocked()) { launch.style.visibility = ""; return; } }
    launch.style.visibility = "hidden";
  }
  function onMove() {
    if (getComputedStyle(launch).position !== "fixed") return; // 신청 화면은 폼 아래 고정 자리
    launch.classList.add("is-min");
    clearTimeout(minTimer); clearTimeout(seatTimer);
    seatTimer = setTimeout(seat, 120);
    minTimer = setTimeout(function () {
      launch.classList.remove("is-min");
      fit(launch);
      if (blocked()) launch.classList.add("is-min");
    }, 800);
  }
  window.addEventListener("scroll", onMove, { passive: true });
  window.addEventListener("load", onMove);
  onMove();
  launch.addEventListener("click", open);
  // 휴대폰 폭에서는 떠 있는 버튼 · 말풍선 대신 하단 메뉴의 「AI 상담」이 연다.
  document.addEventListener("click", function (e) { if (e.target.closest && e.target.closest("[data-ai-open]")) { hideTz(); open(); } });
  x.addEventListener("click", close);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !box.hidden) close(); });
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var q = ta.value;
    ta.value = "";
    send(q, "typed");
  });
  ta.addEventListener("keydown", function (e) {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      form.requestSubmit ? form.requestSubmit() : form.dispatchEvent(new Event("submit"));
    }
  });
})();
