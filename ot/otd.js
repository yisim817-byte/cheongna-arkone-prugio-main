/*
 * 청라 아크원 푸르지오 오피스텔 상세 위젯 (otd)
 * 7개 도메인 공용. 프레임워크 없이 동작하며, 데이터는 같은 폴더의 ot-data.json·ot-options.json 을 읽는다.
 * 사용: OTD.mount(element, { base: "/ot/", headerSelector: ".site-header" })  → { destroy() }
 *       headerSelector 를 주면 고정 헤더 높이만큼 타입 탭이 아래에 붙는다(stickyTop 숫자로 직접 줄 수도 있다).
 *       hero: false 면 맨 위 일정 요약을 그리지 않는다(이미 일정 표가 있는 페이지용).
 * 상담 대표번호·tel 링크는 각 사이트가 기존 컴포넌트로 직접 그린다(위젯은 전화번호를 다루지 않는다).
 */
(function () {
  "use strict";
  if (window.OTD) return;

  var AREA_LABELS = ["전용면적", "공용면적", "공급면적", "기타공용면적(주차장 포함)", "계약면적", "대지지분"];
  var GROUP_ORDER = ["styling", "storage", "kitchen", "bath", "appliance"];

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function comma(n) {
    return Number(n).toLocaleString("ko-KR");
  }
  // 7억 7,140만원 / 3,058만 5,000원처럼 만 단위 아래가 있으면 원 단위까지
  function krw(n) {
    n = Number(n);
    var eok = Math.floor(n / 1e8);
    var man = Math.floor((n % 1e8) / 1e4);
    var won = n % 1e4;
    var out = [];
    if (eok) out.push(eok + "억");
    if (man) out.push(comma(man) + "만");
    if (won) out.push(comma(won));
    return (out.join(" ") || "0") + "원";
  }
  function krwShort(n) {
    return krw(n).replace(/원$/, "");
  }
  // 전용면적 소수 둘째 자리 절사(105.9997 → 105.99). 전단·분양광고 표기와 맞춘다.
  function m2t(v) {
    return (Math.floor(Number(v) * 100 + 1e-9) / 100).toFixed(2);
  }
  function m2(v) {
    return Number(v).toFixed(4) + "㎡";
  }

  function getJSON(url) {
    return fetch(url, { credentials: "same-origin" }).then(function (r) {
      if (!r.ok) throw new Error(url + " " + r.status);
      return r.json();
    });
  }

  function mount(el, opts) {
    opts = opts || {};
    var base = opts.base || "/ot/";
    if (base.charAt(base.length - 1) !== "/") base += "/";
    function headerOffset() {
      if (opts.headerSelector) {
        var h = document.querySelector(opts.headerSelector);
        if (h) {
          var cs = window.getComputedStyle(h);
          if (cs.position === "fixed" || cs.position === "sticky") return Math.max(0, Math.round(h.getBoundingClientRect().bottom));
        }
        return 0;
      }
      return +opts.stickyTop || 0;
    }
    // 헤더 높이·위치는 상단 안내띠를 닫거나 스크롤 시 숨김 처리로 바뀔 수 있어 스크롤 때도 다시 잰다(rAF 1회).
    var lastTop = -1;
    var rafId = 0;
    function syncSticky() {
      var t = headerOffset();
      if (t !== lastTop) {
        lastTop = t;
        el.style.setProperty("--otd-sticky-top", t + "px");
      }
    }
    function onScroll() {
      if (rafId) return;
      rafId = window.requestAnimationFrame(function () {
        rafId = 0;
        syncSticky();
      });
    }
    syncSticky();
    window.addEventListener("resize", syncSticky);
    window.addEventListener("scroll", onScroll, { passive: true });
    el.classList.add("otd");
    el.innerHTML = '<p class="otd-loading">오피스텔 공급금액·평면 정보를 불러오는 중입니다…</p>';

    var alive = true;
    var D = null;
    var O = null;
    var S = { t: 0, plan: "basic", g: {}, floor: {}, expand: false, allTypes: false, q: "" };

    var hash = (location.hash || "").replace("#", "").toUpperCase();

    getJSON(base + "ot-data.json")
      .then(function (d) {
        if (!alive) return;
        D = d;
        D.types.forEach(function (t, i) {
          if (t.id === hash || "OT-" + t.id === hash) S.t = i;
        });
        render();
        return getJSON(base + "ot-options.json")
          .then(function (o) {
            if (!alive) return;
            O = o;
            renderOptions();
          })
          .catch(function () {
            var box = el.querySelector("[data-otd-opts]");
            if (box) box.hidden = true;
          });
      })
      .catch(function () {
        if (!alive) return;
        el.innerHTML =
          '<p class="otd-error">오피스텔 상세 정보를 불러오지 못했습니다. 잠시 후 다시 열어 주시거나 상담 전화로 문의해 주세요.</p>';
      });

    function type() {
      return D.types[S.t];
    }
    function group() {
      var t = type();
      var gi = S.g[t.id] || 0;
      return t.groups[gi] || t.groups[0];
    }
    function selRow() {
      var g = group();
      var key = type().id + "|" + g.dong;
      var f = S.floor[key];
      var row = null;
      g.rows.forEach(function (r) {
        if (r[0] === f) row = r;
      });
      return row || g.rows[0];
    }

    // ── 전체 골격 ─────────────────────────────────────────────
    function render() {
      var cards = D.types
        .map(function (t, i) {
          return (
            '<button type="button" class="otd-card" data-act="pick" data-i="' + i + '">' +
            '<span class="otd-card__id">' + esc(t.id) + "</span>" +
            '<span class="otd-card__area">전용 ' + m2t(t.area[0]) + "㎡ · " + t.units + "실</span>" +
            '<span class="otd-card__price">' + esc(krwShort(t.min)) + " ~ " + esc(krw(t.max)) + "</span>" +
            "</button>"
          );
        })
        .join("");
      var tabs = D.types
        .map(function (t, i) {
          return (
            '<button type="button" role="tab" class="otd-tab" id="otd-tab-' + i + '" data-act="tab" data-i="' + i +
            '" aria-controls="otd-panel">' + esc(t.id) + "</button>"
          );
        })
        .join("");
      var hero =
        opts.hero === false
          ? ""
          : '<section class="otd-hero" aria-labelledby="otd-h">' +
        '<p class="otd-eyebrow">OFFICETEL</p>' +
        '<h2 id="otd-h" class="otd-h2">청라 아크원 푸르지오 오피스텔</h2>' +
        '<p class="otd-lead">총 987실 · 8개 타입 · 전용 105㎡ · 121㎡ · 136㎡ (301·302·303동, 지상 2~49층)</p>' +
        '<ol class="otd-sched">' +
        '<li><b>청약 접수</b><span>12.7(월) 09:00~17:30</span><em>청약Home 인터넷 청약 · 청약통장 불필요</em></li>' +
        '<li><b>당첨자 발표</b><span>12.11(금) 16:00 이후</span><em>한국부동산원 무작위 전산추첨</em></li>' +
        '<li><b>계약 체결</b><span>12.12(토)~13(일)</span><em>10:00~16:00 · 분양사업장</em></li>' +
        "</ol>" +
            (D.facts && D.facts.length
              ? '<ul class="otd-facts">' +
                D.facts
                  .map(function (f) {
                    return "<li><b>" + esc(f.k) + "</b><span>" + esc(f.v) + "</span>" + (f.s ? "<em>" + esc(f.s) + "</em>" : "") + "</li>";
                  })
                  .join("") +
                "</ul>"
              : "") +
            '<p class="otd-src">' + esc(D.source) + "</p>" +
            "</section>";
      var ev = eventHTML();
      el.innerHTML =
        hero +
        ev +
        '<section class="otd-sec' + (opts.hero === false && !ev ? " otd-sec--first" : "") + '" aria-labelledby="otd-cards-h">' +
        '<h3 id="otd-cards-h" class="otd-h3">타입 한눈에 보기</h3>' +
        '<p class="otd-sub">공급금액은 부가세 포함 · 옵션 별도, 층·동별 최저~최고입니다. 카드를 누르면 해당 타입 상세로 이동합니다.</p>' +
        '<div class="otd-cards">' + cards + "</div>" +
        "</section>" +
        '<div class="otd-tabs-wrap"><div class="otd-tabs" role="tablist" aria-label="오피스텔 타입">' + tabs + "</div></div>" +
        '<section id="otd-panel" class="otd-panel" role="tabpanel" tabindex="-1"></section>' +
        '<section class="otd-sec otd-opts" data-otd-opts aria-labelledby="otd-opts-h">' +
        '<h3 id="otd-opts-h" class="otd-h3">유상옵션 가격표</h3>' +
        '<p class="otd-sub">옵션 가격표를 불러오는 중입니다…</p>' +
        "</section>" +
        '<section class="otd-sec otd-notes" aria-labelledby="otd-notes-h">' +
        '<h3 id="otd-notes-h" class="otd-h3">유의사항</h3>' +
        "<ul>" + D.notes.map(function (n) { return "<li>" + esc(n) + "</li>"; }).join("") + "</ul>" +
        '<p class="otd-src">' + esc(D.source) + "</p>" +
        "</section>";
      renderPanel();
    }

    // ── 오픈 이벤트(ot-data.json event): 항목별 end(한국시간)가 지나면 숨기고, 남은 항목이 없으면 섹션을 그리지 않는다 ──
    function eventHTML() {
      var E = D.event;
      if (!E || !E.items) return "";
      var now = Date.now();
      if (E.until && now >= Date.parse(E.until)) return "";
      var items = E.items.filter(function (x) { return !x.end || now < Date.parse(x.end); });
      if (!items.length) return "";
      return (
        '<section class="otd-sec otd-ev' + (opts.hero === false ? " otd-sec--first" : "") + '" aria-labelledby="otd-ev-h">' +
        '<p class="otd-eyebrow">' + esc(E.eyebrow || "EVENT") + "</p>" +
        '<h3 id="otd-ev-h" class="otd-h3">' + esc(E.title) + "</h3>" +
        '<p class="otd-sub">' + esc(E.lead) + "</p>" +
        (items.length > 1 ? '<p class="otd-ev__swipe">옆으로 넘겨 ' + items.length + "개 이벤트를 모두 볼 수 있습니다 →</p>" : "") +
        '<ul class="otd-ev__list">' +
        items
          .map(function (x) {
            return (
              '<li class="otd-ev__item' + (x.hot ? " is-hot" : "") + '">' +
              '<span class="otd-ev__when">' + esc(x.when) + "</span>" +
              '<b class="otd-ev__t">' + esc(x.t) + "</b>" +
              '<p class="otd-ev__d">' + esc(x.d) + "</p>" +
              (x.sub ? '<span class="otd-ev__sub">' + esc(x.sub) + "</span>" : "") +
              (x.how ? '<p class="otd-ev__how">' + esc(x.how) + "</p>" : "") +
              "</li>"
            );
          })
          .join("") +
        "</ul>" +
        (E.note ? '<p class="otd-ev__note">' + esc(E.note) + "</p>" : "") +
        "</section>"
      );
    }

    // ── 타입 상세(면적·평면·층별 가격·납부일정) ─────────────────
    function renderPanel() {
      var t = type();
      var tabs = el.querySelectorAll(".otd-tab");
      for (var i = 0; i < tabs.length; i++) {
        var on = i === S.t;
        tabs[i].setAttribute("aria-selected", on ? "true" : "false");
        tabs[i].tabIndex = on ? 0 : -1;
      }
      var panel = el.querySelector("#otd-panel");
      panel.setAttribute("aria-labelledby", "otd-tab-" + S.t);
      var dongs = t.groups.map(function (g) { return g.dong; }).join(" / ");
      var hos = t.groups[0].ho;
      panel.innerHTML =
        '<header class="otd-panel__head">' +
        '<h3 class="otd-h3">' + esc(t.id) + ' <small>전용 ' + t.area[0].toFixed(4) + "㎡</small></h3>" +
        '<p class="otd-sub">' + t.units + "실 · " + esc(dongs) + " " + esc(hos) + " 라인 · 공급금액 " +
        esc(krwShort(t.min)) + " ~ " + esc(krw(t.max)) + "</p>" +
        "</header>" +
        '<div class="otd-grid">' +
        '<div class="otd-col">' + planHTML(t) + photosHTML(t) + areaHTML(t) + "</div>" +
        '<div class="otd-col">' + priceHTML(t) + payHTML() + "</div>" +
        "</div>";
      if (O) renderOptions();
    }

    function areaHTML(t) {
      var rows = AREA_LABELS.map(function (l, i) {
        return "<tr><th scope=\"row\">" + esc(l) + "</th><td>" + m2(t.area[i]) + "</td></tr>";
      }).join("");
      return (
        '<div class="otd-block">' +
        '<h4 class="otd-h4">면적</h4>' +
        '<table class="otd-table otd-table--area"><caption class="otd-vh">' + esc(t.id) + " 면적표(㎡)</caption>" +
        "<tbody>" + rows + "</tbody></table>" +
        '<p class="otd-note">공급면적 = 전용 + 공용, 계약면적 = 공급 + 기타공용. 단위 ㎡, 공고문 공급대상표 기준.</p>' +
        "</div>"
      );
    }

    function planHTML(t) {
      var key = t.id.toLowerCase();
      var mode = S.plan;
      var size = (t.plans && t.plans[mode]) || [1000, 680];
      var src = base + "plans/ot-" + key + "-" + mode + ".webp";
      var legend = (D.legends[t.legend] || [])
        .map(function (name, i) {
          return '<li><span class="otd-num" aria-label="' + (i + 1) + '번">' + (i + 1) + "</span>" + esc(name) + "</li>";
        })
        .join("");
      return (
        '<div class="otd-block">' +
        '<div class="otd-row">' +
        '<h4 class="otd-h4">평면</h4>' +
        '<div class="otd-seg" role="group" aria-label="평면 종류">' +
        '<button type="button" data-act="plan" data-v="basic" aria-pressed="' + (mode === "basic") + '">기본형</button>' +
        '<button type="button" data-act="plan" data-v="option" aria-pressed="' + (mode === "option") + '">옵션형</button>' +
        "</div></div>" +
        '<button type="button" class="otd-plan" data-act="zoom" data-src="' + esc(src) + '" aria-label="' + esc(t.id) + " " +
        (mode === "basic" ? "기본형" : "옵션형") + ' 평면 크게 보기">' +
        '<img src="' + esc(src) + '" width="' + size[0] + '" height="' + size[1] + '" alt="청라 아크원 푸르지오 오피스텔 ' + esc(t.id) +
        " " + (mode === "basic" ? "기본형" : "옵션형") + ' 평면도" loading="lazy" decoding="async">' +
        '<span class="otd-plan__zoom" aria-hidden="true">크게 보기 ⤢</span>' +
        "</button>" +
        (mode === "basic"
          ? '<p class="otd-note">평면 속 번호는 유상옵션 위치입니다.</p><ol class="otd-legend">' + legend + "</ol>"
          : '<p class="otd-note">옵션형은 유상옵션을 선택했을 때의 예시입니다. 옵션 내용과 금액은 아래 유상옵션 가격표를 확인해 주세요.</p>') +
        '<p class="otd-note">' + esc(D.planNote) + "</p>" +
        "</div>"
      );
    }

    // 견본주택 유닛 연출 사진(유닛이 설치된 타입만). 사진이 없는 타입은 블록을 그리지 않는다.
    function photosHTML(t) {
      var ps = t.photos || [];
      if (!ps.length) return "";
      var tiles = ps
        .map(function (p) {
          var src = base + "photos/" + p.f;
          var label = "견본주택 " + t.id + " 유닛 " + p.cap + " 연출 사진";
          return (
            '<button type="button" class="otd-photo" data-act="zoom" data-kind="photo" data-src="' + esc(src) +
            '" aria-label="' + esc(label) + ' 크게 보기">' +
            '<img src="' + esc(src) + '" width="' + p.w + '" height="' + p.h + '" alt="' + esc(label) +
            '" loading="lazy" decoding="async">' +
            '<span class="otd-photo__cap">' + esc(p.cap) + "</span>" +
            "</button>"
          );
        })
        .join("");
      return (
        '<div class="otd-block">' +
        '<h4 class="otd-h4">견본주택 ' + esc(t.id) + " 유닛</h4>" +
        '<div class="otd-photos">' + tiles + "</div>" +
        '<p class="otd-note">' + esc(D.photoNote || "") + "</p>" +
        "</div>"
      );
    }

    function priceHTML(t) {
      var g = group();
      var sel = selRow();
      var seg =
        t.groups.length > 1
          ? '<div class="otd-seg" role="group" aria-label="동 선택">' +
            t.groups
              .map(function (gg, i) {
                return (
                  '<button type="button" data-act="dong" data-i="' + i + '" aria-pressed="' + (gg === g) + '">' +
                  esc(gg.dong) + "</button>"
                );
              })
              .join("") +
            "</div>"
          : "";
      var head =
        "<tr><th scope=\"col\">층</th>" +
        (S.expand ? '<th scope="col">대지비</th><th scope="col">건축비</th><th scope="col">부가세</th>' : "") +
        '<th scope="col">공급금액</th></tr>';
      var body = g.rows
        .map(function (r) {
          var on = r === sel;
          return (
            '<tr data-act="floor" data-f="' + r[0] + '" tabindex="0" aria-selected="' + on + '"' + (on ? ' class="is-on"' : "") + ">" +
            '<th scope="row">' + r[0] + "층</th>" +
            (S.expand ? "<td>" + comma(r[1]) + "</td><td>" + comma(r[2]) + "</td><td>" + comma(r[3]) + "</td>" : "") +
            "<td><b>" + (S.expand ? comma(r[4]) : esc(krw(r[4]))) + "</b></td></tr>"
          );
        })
        .join("");
      return (
        '<div class="otd-block">' +
        '<div class="otd-row"><h4 class="otd-h4">층별 공급금액</h4>' + seg + "</div>" +
        '<p class="otd-sub">' + esc(g.dong) + " " + esc(g.ho) + " 라인 · 층당 " + g.perFloor +
        "실 · 20층 피난안전층 제외. 행을 누르면 아래 납부일정이 바뀝니다.</p>" +
        '<div class="otd-row otd-row--tools">' +
        '<label class="otd-find"><span>층 찾기</span><input type="number" inputmode="numeric" min="2" max="49" placeholder="예: 35" data-act="find" value="' +
        esc(S.q) + '"></label>' +
        '<button type="button" class="otd-link" data-act="expand" aria-pressed="' + S.expand + '">' +
        (S.expand ? "공급금액만 보기" : "대지비·건축비·부가세 보기") + "</button>" +
        "</div>" +
        '<div class="otd-scroll" data-otd-scroll>' +
        '<table class="otd-table otd-table--price"><caption class="otd-vh">' + esc(t.id) + " " + esc(g.dong) +
        " 층별 공급금액(원, 부가세 포함)</caption><thead>" + head + "</thead><tbody>" + body + "</tbody></table>" +
        "</div>" +
        '<p class="otd-note">단위 원 · 부가세 포함 · 유상옵션·취득세 등 별도.</p>' +
        "</div>"
      );
    }

    function payHTML() {
      var t = type();
      var g = group();
      var r = selRow();
      var tot = r[4];
      var amounts = [D.dep1, r[5], r[6], r[6], r[6], r[6], r[6], r[6], r[7]];
      var items = D.pay
        .map(function (p, i) {
          var kind = i < 2 ? "dep" : i < 8 ? "mid" : "bal";
          return (
            '<li class="otd-pay__item otd-pay__item--' + kind + '">' +
            '<span class="otd-pay__k">' + esc(p[0]) + "</span>" +
            '<span class="otd-pay__d">' + esc(p[1]) + "</span>" +
            '<span class="otd-pay__v">' + esc(krw(amounts[i])) + "</span></li>"
          );
        })
        .join("");
      return (
        '<div class="otd-block otd-pay" aria-live="polite">' +
        '<h4 class="otd-h4">납부일정</h4>' +
        '<p class="otd-pay__sel"><b>' + esc(t.id) + " · " + esc(g.dong) + " " + r[0] + "층</b> 공급금액 " + esc(krw(tot)) + "</p>" +
        '<div class="otd-bar" aria-hidden="true"><span class="b-dep" style="width:5%"></span><span class="b-mid" style="width:60%"></span><span class="b-bal" style="width:35%"></span></div>' +
        '<p class="otd-legend-bar"><span class="k-dep">계약금 5%</span><span class="k-mid">중도금 60% (6회)</span><span class="k-bal">잔금 35%</span></p>' +
        '<ol class="otd-pay__list">' + items + "</ol>" +
        '<p class="otd-note">계약금 1차는 1,000만원 정액, 2차는 계약금 5%에서 1차를 뺀 금액입니다. 중도금 일자는 예정일로 공정에 따라 바뀔 수 있습니다.</p>' +
        "</div>"
      );
    }

    // ── 유상옵션 ───────────────────────────────────────────────
    function priceOf(v, tid) {
      if (!v || !v.prices) return null;
      return v.prices[tid] || v.prices.ALL || null;
    }
    function appliesTo(v, tid) {
      if (!v) return false;
      var ts = v.types || [];
      if (ts.indexOf("ALL") >= 0 || ts.indexOf(tid) >= 0) return true;
      return !!(v.prices && (v.prices[tid] || v.prices.ALL));
    }
    function renderOptions() {
      var box = el.querySelector("[data-otd-opts]");
      if (!box || !O || !O.groups) return;
      var t = type();
      var ids = D.types.map(function (x) { return x.id; });
      var groups = O.groups.slice().sort(function (a, b) {
        return GROUP_ORDER.indexOf(a.id) - GROUP_ORDER.indexOf(b.id);
      });
      var html = groups
        .map(function (g, gi) {
          var items = (g.items || [])
            .map(function (it) {
              var vs = (it.variants || []).filter(function (v) {
                return S.allTypes ? true : appliesTo(v, t.id);
              });
              if (!vs.length) return "";
              var rows = vs
                .map(function (v) {
                  var label =
                    esc([v.plan, v.option].filter(Boolean).join(" · ")) +
                    (v.label ? " <i>" + esc(v.label) + "</i>" : "") +
                    (S.allTypes && v.types && v.types.indexOf("ALL") < 0 ? " <i>" + esc(v.types.join("·")) + "</i>" : "");
                  var desc = (v.desc || []).length
                    ? '<ul class="otd-opt__desc">' + v.desc.map(function (d) { return "<li>" + esc(d) + "</li>"; }).join("") + "</ul>"
                    : "";
                  var price;
                  if (S.allTypes) {
                    price =
                      '<div class="otd-scroll-x"><table class="otd-table otd-table--opt"><thead><tr>' +
                      ids.map(function (id) { return '<th scope="col">' + esc(id) + "</th>"; }).join("") +
                      "</tr></thead><tbody><tr>" +
                      ids
                        .map(function (id) {
                          var p = appliesTo(v, id) ? priceOf(v, id) : null;
                          return "<td>" + (p ? comma(p.total) : v.paid === false ? "무상" : "-") + "</td>";
                        })
                        .join("") +
                      "</tr></tbody></table></div>";
                  } else {
                    var p = priceOf(v, t.id);
                    price = p
                      ? '<dl class="otd-opt__price"><div><dt>공급금액</dt><dd><b>' + comma(p.total) + "원</b></dd></div>" +
                        "<div><dt>계약금 10%</dt><dd>" + comma(p.deposit) + "원</dd></div>" +
                        "<div><dt>잔금 90%</dt><dd>" + comma(p.balance) + "원</dd></div></dl>"
                      : "";
                  }
                  var remark = v.remark ? '<p class="otd-note">' + esc(v.remark) + "</p>" : "";
                  return '<div class="otd-opt__var"><p class="otd-opt__label">' + label + "</p>" + desc + price + remark + "</div>";
                })
                .join("");
              var notes = (it.notes || []).length
                ? '<details class="otd-mini"><summary>' + esc(it.name) + " 유의사항 " + it.notes.length + "건</summary>" +
                  '<ul class="otd-opt__notes">' + it.notes.map(function (n) { return "<li>" + esc(n) + "</li>"; }).join("") + "</ul></details>"
                : "";
              return '<div class="otd-opt"><h5 class="otd-opt__name">' + esc(it.name) + "</h5>" + rows + notes + "</div>";
            })
            .join("");
          if (!items) items = '<p class="otd-note">' + esc(t.id) + " 타입에 해당하는 항목이 없습니다.</p>";
          return (
            '<details class="otd-acc"' + (gi === 0 ? " open" : "") + "><summary>" + esc(g.name) + "</summary>" +
            '<div class="otd-acc__body">' + items + "</div></details>"
          );
        })
        .join("");
      var gnotes = (O.generalNotes || []).length
        ? '<ul class="otd-opt__notes">' + O.generalNotes.map(function (n) { return "<li>" + esc(n) + "</li>"; }).join("") + "</ul>"
        : "";
      box.innerHTML =
        '<h3 id="otd-opts-h" class="otd-h3">유상옵션 가격표</h3>' +
        '<div class="otd-row otd-row--tools"><p class="otd-sub">' +
        (S.allTypes ? "전체 타입 공급금액(원)을 비교합니다." : "<b>" + esc(t.id) + "</b> 타입 기준 금액입니다. 위 타입 탭을 바꾸면 함께 바뀝니다.") +
        "</p>" +
        '<button type="button" class="otd-link" data-act="alltypes" aria-pressed="' + S.allTypes + '">' +
        (S.allTypes ? "선택 타입만 보기" : "전체 타입 비교") + "</button></div>" +
        '<p class="otd-callout">유상옵션은 오피스텔 공급계약과 별개로 시행사 ㈜청라스마트시티와 별도 계약합니다. 계약금 10% · 잔금 90%.</p>' +
        html + gnotes +
        '<p class="otd-src">' + esc(O.source || D.source) + "</p>";
    }

    // ── 확대 보기 ───────────────────────────────────────────────
    var lastFocus = null;
    function openZoom(src, label, kind) {
      closeZoom();
      lastFocus = document.activeElement;
      var ov = document.createElement("div");
      ov.className = "otd-zoom" + (kind === "photo" ? " otd-zoom--photo" : "");
      ov.setAttribute("role", "dialog");
      ov.setAttribute("aria-modal", "true");
      ov.setAttribute("aria-label", label || "평면 크게 보기");
      ov.innerHTML =
        '<button type="button" class="otd-zoom__close" data-act="unzoom" aria-label="닫기">✕</button>' +
        '<div class="otd-zoom__scroll"><img src="' + esc(src) + '" alt="' + esc(label || "") + '"></div>';
      el.appendChild(ov);
      document.documentElement.classList.add("otd-noscroll");
      ov.querySelector(".otd-zoom__close").focus();
    }
    function closeZoom() {
      var ov = el.querySelector(".otd-zoom");
      if (!ov) return;
      ov.parentNode.removeChild(ov);
      document.documentElement.classList.remove("otd-noscroll");
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }

    // ── 이벤트 ─────────────────────────────────────────────────
    function scrollToPanel() {
      var tw = el.querySelector(".otd-tabs-wrap");
      if (!tw) return;
      syncSticky();
      var top = tw.getBoundingClientRect().top + window.pageYOffset - headerOffset() - 8;
      window.scrollTo({ top: top, behavior: "smooth" });
    }
    function setType(i, focusTab) {
      S.t = i;
      renderPanel();
      var tab = el.querySelector("#otd-tab-" + i);
      if (tab) {
        if (focusTab) tab.focus();
        if (tab.scrollIntoView) tab.scrollIntoView({ block: "nearest", inline: "center" });
      }
    }
    function keepScroll(fn) {
      var sc = el.querySelector("[data-otd-scroll]");
      var y = sc ? sc.scrollTop : 0;
      fn();
      var sc2 = el.querySelector("[data-otd-scroll]");
      if (sc2) sc2.scrollTop = y;
    }
    function pickFloor(f, center) {
      var key = type().id + "|" + group().dong;
      S.floor[key] = f;
      keepScroll(renderPanel);
      var row = el.querySelector('tr[data-f="' + f + '"]');
      var sc = el.querySelector("[data-otd-scroll]");
      if (row && sc && center) sc.scrollTop = row.offsetTop - sc.clientHeight / 2 + row.offsetHeight / 2;
    }

    function onClick(e) {
      var a = e.target.closest("[data-act]");
      if (!a || !el.contains(a)) return;
      var act = a.getAttribute("data-act");
      if (act === "pick") {
        setType(+a.getAttribute("data-i"));
        scrollToPanel();
      } else if (act === "tab") {
        setType(+a.getAttribute("data-i"));
      } else if (act === "plan") {
        S.plan = a.getAttribute("data-v");
        keepScroll(renderPanel);
      } else if (act === "dong") {
        S.g[type().id] = +a.getAttribute("data-i");
        renderPanel();
      } else if (act === "floor") {
        pickFloor(+a.getAttribute("data-f"));
      } else if (act === "expand") {
        S.expand = !S.expand;
        keepScroll(renderPanel);
      } else if (act === "alltypes") {
        S.allTypes = !S.allTypes;
        renderOptions();
      } else if (act === "zoom") {
        var img = a.querySelector("img");
        openZoom(a.getAttribute("data-src"), img ? img.alt : "", a.getAttribute("data-kind"));
      } else if (act === "unzoom") {
        closeZoom();
      }
    }
    function onKey(e) {
      var a = e.target;
      if (e.key === "Escape") return closeZoom();
      if (a.classList && a.classList.contains("otd-tab")) {
        var n = D.types.length;
        var i = S.t;
        if (e.key === "ArrowRight") i = (i + 1) % n;
        else if (e.key === "ArrowLeft") i = (i - 1 + n) % n;
        else if (e.key === "Home") i = 0;
        else if (e.key === "End") i = n - 1;
        else return;
        e.preventDefault();
        setType(i, true);
      } else if (a.getAttribute && a.getAttribute("data-act") === "floor" && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        pickFloor(+a.getAttribute("data-f"));
        var r = el.querySelector('tr[data-f="' + a.getAttribute("data-f") + '"]');
        if (r) r.focus();
      }
    }
    function onInput(e) {
      var a = e.target;
      if (!a.getAttribute || a.getAttribute("data-act") !== "find") return;
      S.q = a.value;
      var f = parseInt(a.value, 10);
      var ok = false;
      group().rows.forEach(function (r) {
        if (r[0] === f) ok = true;
      });
      if (!ok) return;
      var pos = a.selectionStart;
      pickFloor(f, true);
      var inp = el.querySelector('[data-act="find"]');
      if (inp) {
        inp.focus();
        try { inp.setSelectionRange(pos, pos); } catch (err) { /* number input */ }
      }
    }
    function onOverlayClick(e) {
      if (e.target.classList && e.target.classList.contains("otd-zoom__scroll")) closeZoom();
    }

    el.addEventListener("click", onClick);
    el.addEventListener("click", onOverlayClick);
    el.addEventListener("keydown", onKey);
    el.addEventListener("input", onInput);

    return {
      destroy: function () {
        alive = false;
        closeZoom();
        window.removeEventListener("resize", syncSticky);
        window.removeEventListener("scroll", onScroll);
        if (rafId) window.cancelAnimationFrame(rafId);
        el.removeEventListener("click", onClick);
        el.removeEventListener("click", onOverlayClick);
        el.removeEventListener("keydown", onKey);
        el.removeEventListener("input", onInput);
        el.innerHTML = "";
        el.classList.remove("otd");
      },
    };
  }

  window.OTD = { mount: mount, version: 1 };
  // 정적 페이지: <div data-otd data-otd-base="/ot/" data-otd-header=".site-header"></div>
  function autoMount() {
    var nodes = document.querySelectorAll("[data-otd]:not([data-otd-mounted])");
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      n.setAttribute("data-otd-mounted", "1");
      mount(n, {
        base: n.getAttribute("data-otd-base") || "/ot/",
        headerSelector: n.getAttribute("data-otd-header") || null,
        stickyTop: +(n.getAttribute("data-otd-sticky") || 0),
        hero: n.getAttribute("data-otd-hero") !== "off",
      });
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", autoMount);
  else autoMount();
})();
