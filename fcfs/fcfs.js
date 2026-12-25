/* 아파트 선착순 참여 고객등록 위젯 (2026-12-04, 회사 4개 사이트 공통: arkone-prugio·b-restore·main)
 * 이름·휴대전화만 받는다(필수 동의 2개 + 선택 광고수신). 접수는 Supabase edge function arkone-fcfs-submit.
 * 서버가 담당자를 순번으로 배정하고, 등록 확인 문자를 보낸다(설정이 켜졌을 때만).
 * ARK-1225: mount(el, { hub: true, onDone }) 는 통합 관심고객등록(/register)에서 「아파트」를 골랐을 때 쓰는 모양이다. 보내는 요청은 /fcfs 와 같다.
 * 마운트: <div data-fcfs></div> 를 두고 이 스크립트를 넣거나, window.FCFS.mount(el).
 * 고객정보·직원 연락처는 이 파일에 적지 않는다. 담당자 명단은 서버 설정(arkone_config.fcfs_staff_roster)에만 있다. */
(function () {
  "use strict";
  if (window.FCFS) return;

  var ENDPOINT = "https://jzmktahlrwtrtejjflrw.supabase.co/functions/v1/arkone-fcfs-submit";
  var CONSENT_VERSION = "2026-12-04-fcfs-v1";
  var TEL = "1833-3872";
  var TEL_HREF = "tel:18333872";

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function hyphen(d) {
    d = String(d || "").replace(/\D/g, "").slice(0, 11);
    if (d.length < 4) return d;
    if (d.length < 8) return d.slice(0, 3) + "-" + d.slice(3);
    return d.slice(0, 3) + "-" + d.slice(3, 7) + "-" + d.slice(7);
  }
  function stored(k) { try { return sessionStorage.getItem(k) || ""; } catch (e) { return ""; } }
  function kst(iso) {
    var t = new Date(iso);
    if (!iso || isNaN(t.getTime())) return "";
    var k = new Date(t.getTime() + 9 * 3600000);
    function p(n) { return (n < 10 ? "0" : "") + n; }
    return k.getUTCFullYear() + "." + p(k.getUTCMonth() + 1) + "." + p(k.getUTCDate()) + " " + p(k.getUTCHours()) + ":" + p(k.getUTCMinutes());
  }
  function keepUtm() {
    try {
      var q = new URLSearchParams(location.search);
      ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"].forEach(function (k) {
        var v = q.get(k);
        if (v && !sessionStorage.getItem(k)) sessionStorage.setItem(k, v);
      });
      if (!sessionStorage.getItem("utm_content") && q.get("src")) sessionStorage.setItem("utm_content", q.get("src"));
      if (!sessionStorage.getItem("prereg_first_visit_at")) sessionStorage.setItem("prereg_first_visit_at", new Date().toISOString());
    } catch (e) {}
  }

  var COLLECT =
    "<p><b>개인정보 수집·이용 안내 (선착순 참여 고객등록)</b></p>" +
    "<p>1. 수집·이용 주체 : 청라 아크원 푸르지오 분양 상담팀(문의 " + TEL + ")</p>" +
    "<p>2. 수집 항목 : [필수] 성명, 휴대전화번호 / (자동 수집) 접속 사이트, 유입 경로, 접수 일시, 접속 기록 ※ 주민등록번호·생년월일은 받지 않습니다.</p>" +
    "<p>3. 이용 목적 : 아파트 선착순 계약 참여 고객 접수, 담당자 배정 및 연락, 등록 확인 문자 발송, 선착순 계약 일정 안내</p>" +
    "<p>4. 보유·이용 기간 : 선착순 계약 종료 시 지체 없이 파기하며, 최장 수집일로부터 1년까지 보유합니다. 동의 철회 시에도 지체 없이 파기합니다.</p>" +
    "<p>5. 처리 위탁 : 접수 데이터 보관 Supabase, Inc.(일본 도쿄 리전), 문자 발송 (주)누리고(SOLAPI)</p>" +
    "<p>6. 동의 거부 권리 : 동의를 거부하실 수 있으며, 거부 시 홈페이지 등록이 제한됩니다. 전화 문의(" + TEL + ")는 동의 없이 이용하실 수 있습니다.</p>";
  var MARKETING =
    "<p><b>광고성 정보 수신 안내 (선택)</b></p>" +
    "<p>1. 전송자 : 청라 아크원 푸르지오 분양 상담팀(문의 " + TEL + ")</p>" +
    "<p>2. 내용 : 청라 아크원 푸르지오 아파트·오피스텔·상업시설 분양 일정, 견본주택, 계약 일정 및 분양 관련 이벤트 안내</p>" +
    "<p>3. 방법 : 전화, 문자(SMS)·카카오톡</p>" +
    "<p>4. 수신거부·철회 : 언제든지 무료로 거부·철회할 수 있습니다(문의 " + TEL + "). 야간(21:00~다음 날 08:00)에는 광고성 정보를 보내지 않습니다.</p>" +
    "<p>5. 선택 동의이며, 동의하지 않으셔도 선착순 참여 등록을 할 수 있습니다.</p>";

  function formHTML(hub) {
    return (
      (hub ? '<section class="fcfs fcfs--hub" aria-label="아파트 관심고객등록">' :
      '<section class="fcfs" aria-labelledby="fcfs-h">' +
      '<div class="fcfs__intro">' +
      '<p class="fcfs__eyebrow">청라 아크원 푸르지오 아파트</p>' +
      '<h2 id="fcfs-h" class="fcfs__title">선착순 참여 <br>고객등록</h2>' +
      '<p class="fcfs__date"><b>12.26</b><span>(토) 선착순 계약 예정</span></p>' +
      '<p class="fcfs__lead">이름과 휴대전화만 남겨 주세요. 담당자가 배정되고, 등록 확인 문자를 보내드립니다.</p>' +
      '<ol class="fcfs__steps">' +
      "<li><b>01</b><span>이름 · 휴대전화 등록</span></li>" +
      "<li><b>02</b><span>담당자 배정 · 등록 문자 발송</span></li>" +
      "<li><b>03</b><span>담당자가 선착순 계약 일정 안내</span></li>" +
      "</ol>" +
      '<p class="fcfs__fine">※ 고객등록은 계약이 아니며 계약 순서를 정하지 않습니다. 대상 세대·조건·일정은 사업주체 공지에 따르며 변경될 수 있습니다.</p>' +
      "</div>") +
      '<form class="fcfs__form" novalidate>' +
      (hub ? "" : '<p class="fcfs__form-h">선착순 참여 등록</p>') +
      '<p class="fcfs__alert" role="alert" hidden></p>' +
      '<label class="fcfs__field"><span>이름</span><input name="name" type="text" maxlength="20" autocomplete="name" placeholder="이름을 입력하세요"></label>' +
      '<p class="fcfs__msg" data-msg="name"></p>' +
      '<label class="fcfs__field fcfs__field--tel"><span>휴대전화</span><em aria-hidden="true">010</em><input name="phone" type="tel" inputmode="numeric" autocomplete="tel-national" placeholder="숫자 8자리" aria-label="휴대전화 010 다음 8자리"></label>' +
      '<p class="fcfs__msg" data-msg="phone"></p>' +
      '<div class="fcfs__consent">' +
      '<label class="fcfs__all"><input type="checkbox" data-all> 모두 확인하였으며 동의합니다.</label>' +
      '<label><input type="checkbox" name="age14"> [필수] 만 14세 이상입니다</label>' +
      '<div class="fcfs__row"><label><input type="checkbox" name="collect"> [필수] 개인정보 수집·이용 동의</label><button type="button" data-open="collect" aria-expanded="false">보기</button></div>' +
      '<div class="fcfs__terms" data-terms="collect" hidden>' + COLLECT + "</div>" +
      '<div class="fcfs__row"><label><input type="checkbox" name="marketing"> [선택] 광고성 정보 수신 동의</label><button type="button" data-open="marketing" aria-expanded="false">보기</button></div>' +
      '<div class="fcfs__terms" data-terms="marketing" hidden>' + MARKETING + "</div>" +
      "</div>" +
      '<p class="fcfs__msg" data-msg="consent"></p>' +
      '<div class="fcfs__hp" aria-hidden="true"><label>회사<input name="hp" tabindex="-1" autocomplete="off"></label></div>' +
      '<button class="fcfs__submit" type="submit">' + label(hub) + "</button>" +
      '<p class="fcfs__tel">전화 등록 · 문의 <a href="' + TEL_HREF + '">' + TEL + "</a></p>" +
      "</form>" +
      "</section>"
    );
  }

  function label(hub) { return hub ? "관심고객등록" : "선착순 참여 등록"; }

  function doneHTML(d, name, hub) {
    var staff = d.staff ? esc(d.staff) : "";
    return (
      '<section class="fcfs fcfs--done" aria-live="polite">' +
      '<div class="fcfs__done" tabindex="-1">' +
      '<p class="fcfs__eyebrow">청라 아크원 푸르지오 아파트</p>' +
      '<h2 class="fcfs__title">' + (hub ? (d.duplicate ? "이미 등록된 번호입니다" : "관심고객등록이 <br>완료되었습니다") : d.duplicate ? "이미 선착순 참여 <br>등록된 번호입니다" : "선착순 참여 등록이 <br>완료되었습니다") + "</h2>" +
      '<dl class="fcfs__receipt">' +
      "<div><dt>성명</dt><dd>" + esc(name) + "</dd></div>" +
      "<div><dt>접수번호</dt><dd>" + esc(d.receipt_no || "-") + "</dd></div>" +
      "<div><dt>접수시각</dt><dd>" + esc(kst(d.created_at) || "-") + "</dd></div>" +
      "<div><dt>담당자</dt><dd>" + (staff ? staff : "배정 후 연락드립니다") + "</dd></div>" +
      "</dl>" +
      '<p class="fcfs__lead">' + (staff ? "배정된 담당자가" : "담당자가") + " 등록하신 휴대전화로 " + (hub ? "" : "선착순 계약 일정을 ") + "안내드립니다.</p>" +
      '<p class="fcfs__fine">등록 확인 문자는 몇 분 안에 도착합니다. 문자가 오지 않으면 <a href="' + TEL_HREF + '">' + TEL + "</a>로 접수번호를 알려 주세요.</p>" +
      (hub ? '<p class="fcfs__fine">관심고객등록 확인은 대표번호 1833-3872로 문의해 주세요.</p><div data-share></div>' : "") +
      '<p class="fcfs__fine">※ ' + (hub ? "관심" : "") + '고객등록은 계약이 아니며 계약 순서를 정하지 않습니다. 대상 세대·조건·일정은 사업주체 공지에 따릅니다.</p>' +
      '<p class="fcfs__links"><a class="fcfs__submit" href="' + TEL_HREF + '">전화 문의 ' + TEL + '</a><a class="fcfs__ghost" href="/visit">모델하우스 방문예약</a></p>' +
      "</div></section>"
    );
  }

  function mount(el, opt) {
    var hub = !!(opt && opt.hub);
    if (!el || el.__fcfs) return null;
    el.__fcfs = 1;
    keepUtm();
    el.innerHTML = formHTML(hub);
    var form = el.querySelector("form");
    var alertEl = el.querySelector(".fcfs__alert");
    var btn = el.querySelector(".fcfs__submit");
    var f = function (n) { return form.querySelector('[name="' + n + '"]'); };
    var busy = false;

    function msg(k, t) { var m = el.querySelector('[data-msg="' + k + '"]'); if (m) m.textContent = t || ""; }
    function warn(t) { alertEl.textContent = t || ""; alertEl.hidden = !t; }
    function syncAll() {
      el.querySelector("[data-all]").checked = f("age14").checked && f("collect").checked && f("marketing").checked;
    }

    f("phone").addEventListener("input", function () {
      var d = this.value.replace(/\D/g, "");
      if (d.length > 8 && d.indexOf("010") === 0) d = d.slice(3);
      this.value = d.slice(0, 8);
    });
    el.querySelector("[data-all]").addEventListener("change", function () {
      var on = this.checked;
      ["age14", "collect", "marketing"].forEach(function (n) { f(n).checked = on; });
    });
    ["age14", "collect", "marketing"].forEach(function (n) { f(n).addEventListener("change", syncAll); });
    el.querySelectorAll("[data-open]").forEach(function (b) {
      b.addEventListener("click", function () {
        var box = el.querySelector('[data-terms="' + b.getAttribute("data-open") + '"]');
        box.hidden = !box.hidden;
        b.setAttribute("aria-expanded", box.hidden ? "false" : "true");
        b.textContent = box.hidden ? "보기" : "닫기";
      });
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (busy) return;
      var name = f("name").value.trim();
      var rest = f("phone").value.replace(/\D/g, "");
      var bad = false;
      msg("name"); msg("phone"); msg("consent"); warn("");
      if (name.length < 2 || name.length > 20 || /\d{4,}/.test(name)) { msg("name", "이름을 2~20자로 입력해 주세요."); bad = true; }
      if (rest.length !== 8) { msg("phone", "010 다음 8자리를 입력해 주세요."); bad = true; }
      if (!f("age14").checked || !f("collect").checked) { msg("consent", "[필수] 항목 2개에 동의해 주세요."); bad = true; }
      if (bad) { warn("입력 내용을 확인해 주세요."); return; }
      busy = true;
      btn.disabled = true;
      btn.textContent = "등록 중…";
      var body = {
        name: name,
        phone: hyphen("010" + rest),
        age14: true,
        consent_collect: true,
        consent_marketing: f("marketing").checked,
        consent_version: CONSENT_VERSION,
        hp: f("hp").value,
        site: location.hostname,
        page: "/fcfs?product=apt&src=fcfs",
        utm_source: stored("utm_source"),
        utm_medium: stored("utm_medium"),
        utm_campaign: stored("utm_campaign"),
        utm_content: stored("utm_content"),
        utm_term: stored("utm_term"),
        referrer: document.referrer || "",
        first_visit_at: stored("prereg_first_visit_at")
      };
      var ctrl = typeof AbortController === "function" ? new AbortController() : null;
      var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 20000) : null;
      fetch(ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        credentials: "omit",
        signal: ctrl ? ctrl.signal : undefined
      })
        .then(function (r) { return r.json().catch(function () { return {}; }); })
        .then(function (d) {
          if (!d || d.ok !== true) throw new Error((d && d.reason) || "fail");
          try { if (window.fbq && !d.duplicate) window.fbq("track", "Lead", { content_name: "fcfs", content_category: "apt" }); } catch (x) {}
          el.innerHTML = doneHTML(d, name, hub);
          // 카카오톡 접수확인 저장 버튼은 각 사이트의 기존 것을 쓴다(정적 사이트 PreregShare, React 는 onDone).
          if (hub && window.PreregShare) window.PreregShare.mount(el.querySelector("[data-share]"), d.receipt_no, kst(d.created_at));
          if (hub && opt.onDone) opt.onDone(d.receipt_no, kst(d.created_at));
          var box = el.querySelector(".fcfs__done");
          if (box) { box.focus({ preventScroll: true }); box.scrollIntoView({ behavior: "smooth", block: "start" }); }
        })
        .catch(function (err) {
          var reason = String((err && err.message) || "");
          warn(reason === "busy"
            ? "지금 등록이 많습니다. 잠시 후 다시 시도해 주세요. 전화 등록 " + TEL
            : "등록을 확인하지 못했습니다. 입력 내용은 그대로 있습니다. 잠시 후 다시 시도하시거나 " + TEL + "로 전화해 주세요.");
          busy = false;
          btn.disabled = false;
          btn.textContent = label(hub);
        })
        .then(function () { if (timer) clearTimeout(timer); });
    });
    return { destroy: function () { el.__fcfs = 0; el.innerHTML = ""; } };
  }

  window.FCFS = { mount: mount };
  function auto() { document.querySelectorAll("[data-fcfs]").forEach(function (n) { mount(n); }); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", auto);
  else auto();
})();
