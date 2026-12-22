/* 청라 아크원 푸르지오 AI 상담 위젯 (2026-12-22 시험판)
   - 프리뷰(*.vercel.app)·localhost 에서만 보인다. 운영 도메인에서는 2026-12-29(처리방침 시행일)부터 공개되고,
     그 전에는 window.ARKONE_CHAT_LIVE = true 이거나 주소에 ?aichat=1 이 있을 때만 보인다.
   - 대화는 이 브라우저 탭(sessionStorage)에만 남고 서버에 저장하지 않는다.
   - 상담 접수는 전화·방문예약·사전고객등록 버튼으로만 받는다(챗봇은 개인정보를 받지 않는다). */
(function () {
  "use strict";
  if (window.__arkChat) return;
  window.__arkChat = true;

  var PHONE = "1833-3872";
  var API = "/api/chat";
  var STORE = "ark_chat_v1";
  var UTM = "utm_source=chatbot&utm_medium=chat&utm_campaign=ai_chat";

  function enabled() {
    var h = location.hostname;
    if (/\.vercel\.app$/.test(h) || h === "localhost" || h === "127.0.0.1") return true;
    if (window.ARKONE_CHAT_LIVE === true) return true;
    // 운영 도메인 일반 공개: 개인정보처리방침 시행일(2026-12-29, 한국시간)부터
    var kst = new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
    if (kst >= "2026-12-29") return true;
    try {
      if (/[?&]aichat=1(&|$)/.test(location.search)) sessionStorage.setItem("ark_chat_on", "1");
      return sessionStorage.getItem("ark_chat_on") === "1";
    } catch (e) { return false; }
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
    ".akc-launch{position:fixed;right:20px;bottom:24px;z-index:128;display:flex;align-items:center;gap:8px;height:52px;padding:0 20px 0 16px;border:0;border-radius:26px;background:#0A2622;color:#fff;font:600 15px/1 Pretendard,'Apple SD Gothic Neo','Malgun Gothic',sans-serif;letter-spacing:-.01em;box-shadow:0 10px 30px rgba(10,38,34,.35),0 0 0 1px rgba(196,172,123,.55) inset;cursor:pointer}",
    ".akc-launch i{display:block;width:22px;height:22px;border-radius:50%;background:#C4AC7B;position:relative}",
    ".akc-launch i:after{content:'';position:absolute;left:6px;top:7px;width:10px;height:7px;border-radius:2px;background:#0A2622;box-shadow:0 0 0 0 #0A2622}",
    ".akc-launch b{font-weight:600}.akc-launch span{color:#C4AC7B;font-weight:500;font-size:12px;margin-left:2px}",
    ".akc-launch[hidden]{display:none}",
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
    ".akc-cta a.tel{background:#9C8557;color:#fff}",
    ".akc-in{display:flex;gap:8px;padding:10px 12px calc(10px + env(safe-area-inset-bottom));background:#fff}",
    ".akc-in textarea{flex:1;resize:none;height:44px;max-height:96px;padding:11px 12px;border:1px solid #E3DCD4;border-radius:12px;font:400 15px/1.4 inherit;font-family:inherit;color:#23211F;background:#FBF8F4}",
    ".akc-in textarea:focus{outline:2px solid #C4AC7B;outline-offset:0;border-color:#C4AC7B}",
    ".akc-in button{width:64px;border:0;border-radius:12px;background:#0A2622;color:#fff;font:600 14px/1 inherit;font-family:inherit;cursor:pointer}",
    ".akc-in button:disabled{opacity:.45;cursor:default}",
    "@media (max-width:900px){.akc-launch{bottom:calc(var(--bar,58px) + 60px + env(safe-area-inset-bottom));right:14px;height:48px;padding:0 16px 0 12px;font-size:14px}",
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
  launch.appendChild(el("i"));
  launch.appendChild(el("b", null, "무엇이든 물어보세요"));

  var box = el("section", "akc");
  box.hidden = true;
  box.setAttribute("role", "dialog");
  box.setAttribute("aria-label", "무엇이든 물어보세요");

  var hd = el("div", "akc-hd");
  var ttl = el("div");
  ttl.appendChild(el("strong", null, "무엇이든 물어보세요"));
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
  ["지금 계약할 수 있는 상품은?", "84㎡ 분양가가 궁금해요", "오피스텔 계약 조건은?", "모델하우스 방문은 어떻게 하나요?"].forEach(function (q) {
    var b = el("button", null, q);
    b.type = "button";
    b.addEventListener("click", function () { send(q, "chip"); });
    chips.appendChild(b);
  });

  var cta = el("div", "akc-cta");
  [["tel", "tel:18333872", "전화 " + PHONE, "call"],
   ["", "/visit?" + UTM, "방문예약", "visit"],
   ["", "/register?" + UTM, "사전고객등록", "register"]].forEach(function (c) {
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
    if (!log.childNodes.length) render();
    track("ai_chat_open");
    setTimeout(function () { try { ta.focus({ preventScroll: true }); } catch (e) { ta.focus(); } }, 50);
  }
  function close() { box.hidden = true; launch.hidden = false; }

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

  launch.addEventListener("click", open);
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
