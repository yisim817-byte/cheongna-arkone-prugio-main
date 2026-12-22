/*
 * 청라 푸르지오 애비뉴 상업시설(근린생활시설) 상세 위젯 (cmd)
 * 7개 도메인 공용. 프레임워크 없이 동작하며, 데이터는 같은 폴더의 cm-data.json 을 읽는다.
 * 사용: CMD.mount(element, { base: "/cm/", headerSelector: ".site-header", registerHref: "/register?product=commercial", ctaText: "상담 신청" }) → { destroy() }
 *       정적 페이지는 <div data-cmd data-cmd-base="/cm/" data-cmd-header=".header"></div> 만 두면 자동으로 붙는다.
 * 상담 대표번호·tel 링크는 각 사이트가 기존 상수로 넘긴다(위젯 안에 전화번호를 적지 않는다).
 * 데이터 priceMode 가 "range" 면 호실별 금액 대신 억원대(부가세 별도)만 보인다.
 * v3: brand(리플렛 CG 히어로)·points(핵심 포인트)·blocks[].plans(층별 배치도 CG)·supply(공급 방식)가 있으면 함께 그린다.
 */
(function () {
  "use strict";
  if (window.CMD) return;

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function comma(n) {
    return Number(n).toLocaleString("ko-KR");
  }
  // 예) 1억 230만 4,500원처럼 만 단위 아래가 있으면 원 단위까지(정확 금액 모드)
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
  // 타일용 짧은 표기(정확 금액 모드): 예) 1.23억 / 9,000만
  function short(n) {
    if (n >= 1e8) return (Math.floor(n / 1e6) / 100).toFixed(2) + "억";
    return comma(Math.floor(n / 1e4)) + "만";
  }
  function band(n) {
    return Math.floor(n / 1e8);
  }
  function bandLabel(b) {
    return b < 1 ? "1억원 미만" : b + "억원대";
  }
  function fx(v) {
    return Number(v).toFixed(2);
  }

  function getJSON(url) {
    return fetch(url, { credentials: "same-origin" }).then(function (r) {
      if (!r.ok) throw new Error(url + " " + r.status);
      return r.json();
    });
  }

  function mount(el, opts) {
    opts = opts || {};
    var base = opts.base || "/cm/";
    if (base.charAt(base.length - 1) !== "/") base += "/";
    var registerHref = opts.registerHref || "/register?product=commercial";
    var ctaText = opts.ctaText || "상담 신청";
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
    var lastTop = -1;
    var rafId = 0;
    function syncSticky() {
      var t = headerOffset();
      if (t !== lastTop) {
        lastTop = t;
        el.style.setProperty("--cmd-sticky-top", t + "px");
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
    el.classList.add("cmd");
    el.innerHTML = '<p class="cmd-loading">상가 정보를 불러오는 중입니다…</p>';

    var alive = true;
    var D = null;
    var S = { b: 0, f: "1", no: null };

    getJSON(base + "cm-data.json?v=" + (opts.v || "3"))
      .then(function (d) {
        if (!alive) return;
        D = d;
        D.blocks.forEach(function (b) {
          var k = b.keys;
          b.map = {};
          b.list = b.units.map(function (u) {
            var o = {};
            k.forEach(function (key, i) { o[key] = u[i]; });
            o.floor = o.no.charAt(0);
            b.map[o.no] = o;
            return o;
          });
        });
        S.no = firstOf(D.blocks[0], "1");
        render();
      })
      .catch(function () {
        if (alive) el.innerHTML = '<p class="cmd-error">상가 정보를 불러오지 못했습니다. 잠시 후 다시 열어 주세요.</p>';
      });

    var exact = function () { return D.priceMode !== "range"; };
    function blk() { return D.blocks[S.b]; }
    function firstOf(b, f) {
      var segs = b.layout[f];
      for (var i = 0; i < segs.length; i++) if (typeof segs[i] !== "string") return segs[i][0];
      return null;
    }
    function floorUnits(b, f) {
      return b.list.filter(function (u) { return u.floor === f; });
    }
    function rangeText(units) {
      var lo = Infinity, hi = 0;
      units.forEach(function (u) { lo = Math.min(lo, u.net); hi = Math.max(hi, u.net); });
      var a = band(lo), z = band(hi);
      if (a === z) return bandLabel(a);
      return (a < 1 ? "1억 미만" : a + "억") + "~" + z + "억원대";
    }

    function render() {
      var b = blk();
      var tabs = D.blocks
        .map(function (x, i) {
          var on = i === S.b;
          return (
            '<button type="button" role="tab" class="cmd-tab" data-b="' + i + '" aria-selected="' + on + '" tabindex="' + (on ? 0 : -1) + '">' +
            "<b>" + esc(x.short) + "</b><small>" + esc(x.blockLabel) + " · " + (x.list.length) + "개 점포</small></button>"
          );
        })
        .join("");
      el.innerHTML =
        heroHTML() +
        pointsHTML() +
        '<div class="cmd-tabs" role="tablist" aria-label="블록 선택">' + tabs + "</div>" +
        '<div class="cmd-body" role="tabpanel">' + blockHTML(b) + "</div>" +
        supplyHTML() +
        '<section class="cmd-notes"><h3 class="cmd-h4">확인해 주세요</h3><ul>' +
        D.notes.map(function (n) { return "<li>" + esc(n) + "</li>"; }).join("") +
        '</ul><p class="cmd-src">' + esc(D.source) + "</p></section>";
    }

    // 히어로: 리플렛 CG(brand) 가 있으면 이미지형, 없으면 예전 요약형(common 목록)
    function heroHTML() {
      var total = D.blocks.reduce(function (s, x) { return s + x.list.length; }, 0);
      var B = D.brand;
      if (!B) {
        return (
          '<section class="cmd-hero">' +
          '<p class="cmd-eyebrow">COMMERCIAL · ' + total + " STORES</p>" +
          '<h2 class="cmd-h2">' + esc(D.title) + "</h2>" +
          '<p class="cmd-lead">' + esc(D.lead) + "</p>" +
          '<ul class="cmd-common">' + (D.common || []).map(function (c) { return "<li>" + esc(c) + "</li>"; }).join("") + "</ul>" +
          "</section>"
        );
      }
      var jumps =
        '<div class="cmd-jumps">' +
        '<button type="button" class="cmd-jump cmd-jump--solid" data-jump=".cmd-tabs">점포별 면적·분양가 보기</button>' +
        (D.supply ? '<button type="button" class="cmd-jump" data-jump=".cmd-supply">' + esc(D.supply.title) + ' 보기</button>' : "") +
        "</div>";
      return (
        '<section class="cmd-hero cmd-hero--img">' +
        '<figure class="cmd-hero__fig"><img src="' + esc(base + B.img) + '" width="' + B.w + '" height="' + B.h + '" alt="' + esc(B.alt) + '" decoding="async" fetchpriority="high"></figure>' +
        '<div class="cmd-hero__txt">' +
        '<p class="cmd-eyebrow">' + esc(B.eyebrow || "COMMERCIAL · " + total + " STORES") + "</p>" +
        (B.kicker ? '<p class="cmd-hero__kicker">' + esc(B.kicker) + "</p>" : "") +
        '<h2 class="cmd-h2">' + esc(B.title) + "</h2>" +
        '<p class="cmd-hero__sub">' + esc(B.sub) + "</p>" +
        jumps +
        "</div>" +
        '<p class="cmd-hero__note">' + esc(B.imgNote) + "</p>" +
        "</section>" +
        '<p class="cmd-lead cmd-lead--under">' + esc(D.lead) + "</p>"
      );
    }

    function pointsHTML() {
      if (!D.points || !D.points.length) return "";
      return (
        '<section class="cmd-points" aria-labelledby="cmd-points-h">' +
        '<h3 id="cmd-points-h" class="cmd-h3">' + esc(D.pointsTitle || "핵심 포인트") + "</h3>" +
        '<ol class="cmd-pts">' +
        D.points
          .map(function (p, i) {
            return (
              '<li class="cmd-pt"><span class="cmd-pt__n" aria-hidden="true">0' + (i + 1) + "</span>" +
              '<b class="cmd-pt__t">' + esc(p.t) + "</b>" +
              "<ul>" + p.items.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul></li>"
            );
          })
          .join("") +
        "</ol></section>"
      );
    }

    function supplyHTML() {
      var P = D.supply;
      if (!P) return "";
      return (
        '<section class="cmd-supply" aria-labelledby="cmd-supply-h">' +
        '<p class="cmd-eyebrow">CONTRACT</p>' +
        '<h3 id="cmd-supply-h" class="cmd-h3">' + esc(P.title) + "</h3>" +
        '<p class="cmd-supply__lead">' + esc(P.lead) + "</p>" +
        '<ol class="cmd-steps">' +
        P.steps
          .map(function (s, i) {
            return '<li><span class="cmd-steps__n">STEP ' + (i + 1) + "</span><b>" + esc(s.t) + "</b>" + (s.d ? "<p>" + esc(s.d) + "</p>" : "") + "</li>";
          })
          .join("") +
        "</ol>" +
        // ARK-1222-WEBFIX C5: 우선순위 규칙 문단은 데이터에서 뺐다. 있으면 그린다.
        (P.rules && P.rules.length
          ? '<div class="cmd-rules">' +
            '<div class="cmd-rule"><h4 class="cmd-h4">' + esc(P.ruleTitle) + "</h4><ol>" +
            P.rules.map(function (r) { return "<li>" + esc(r) + "</li>"; }).join("") +
            "</ol></div>" +
            (P.real ? '<div class="cmd-rule"><h4 class="cmd-h4">' + esc(P.realTitle) + "</h4><p>" + esc(P.real) + "</p></div>" : "") +
            "</div>"
          : "") +
        '<p class="cmd-note">' + esc(P.note) + "</p>" +
        "</section>"
      );
    }

    function blockHTML(b) {
      var floors = ["1", "2"]
        .map(function (f) {
          var on = f === S.f;
          var us = floorUnits(b, f);
          return (
            '<button type="button" class="cmd-floor" data-f="' + f + '" aria-pressed="' + on + '">' +
            "<b>" + f + "층</b><span>" + us.length + "개 점포</span><small>" + esc(rangeText(us)) + "</small></button>"
          );
        })
        .join("");
      return (
        '<div class="cmd-head">' +
        '<h3 class="cmd-h3">' + esc(b.name) + " <small>" + esc(b.blockLabel) + " 근린생활시설 · 전용률 " + b.ratio + "%</small></h3>" +
        '<ul class="cmd-facts">' + b.facts.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" +
        "</div>" +
        '<div class="cmd-floors" aria-label="층 선택">' + floors + "</div>" +
        '<div class="cmd-grid">' +
        '<div class="cmd-mapwrap">' + mapHTML(b) + "</div>" +
        '<div class="cmd-panel" aria-live="polite">' + panelHTML(b) + "</div>" +
        "</div>" +
        tableHTML(b)
      );
    }

    function mapHTML(b) {
      var us = floorUnits(b, S.f);
      var bands = {};
      us.forEach(function (u) { bands[band(u.net)] = 1; });
      var legend = Object.keys(bands)
        .map(Number)
        .sort(function (a, c) { return a - c; })
        .map(function (k) { return '<li><i class="cmd-b' + Math.min(k, 6) + '"></i>' + bandLabel(k) + "</li>"; })
        .join("");
      var segs = b.layout[S.f]
        .map(function (seg) {
          if (typeof seg === "string") return '<span class="cmd-sep" aria-hidden="true">' + esc(seg) + "</span>";
          return (
            '<div class="cmd-seg">' +
            seg
              .map(function (no) {
                var u = b.map[no];
                var on = no === S.no;
                var px = exact() ? short(u.net) : bandLabel(band(u.net));
                return (
                  '<button type="button" class="cmd-u cmd-b' + Math.min(band(u.net), 6) + '" data-no="' + no + '" aria-pressed="' + on + '" ' +
                  'aria-label="' + esc(b.short + " " + no + "호, 전용 " + fx(u.ex) + "㎡, " + (exact() ? krw(u.net) : bandLabel(band(u.net))) + " 부가세 별도") + '">' +
                  "<b>" + no + "</b><span>" + fx(u.exPy) + "평</span><em>" + esc(px) + "</em></button>"
                );
              })
              .join("") +
            "</div>"
          );
        })
        .join("");
      var plan = b.plans && b.plans[S.f];
      var fig = plan
        ? '<figure class="cmd-plan"><a href="' + esc(base + plan) + '" target="_blank" rel="noopener" aria-label="' + esc(b.short + " " + S.f + "층 배치도 크게 보기(새 창)") + '">' +
          '<img src="' + esc(base + plan) + '" width="' + b.planSize[0] + '" height="' + b.planSize[1] + '" alt="' + esc(b.short + " " + S.f + "층 근린생활시설 배치도(CG)") + '" loading="lazy" decoding="async"></a>' +
          "<figcaption>" + esc(b.short + " " + S.f + "층 배치도(CG)") + " · 누르면 크게 볼 수 있습니다.</figcaption></figure>"
        : "";
      return (
        fig +
        '<div class="cmd-maphead"><h4 class="cmd-h4">' + S.f + "층 점포 선택 <small>(" + (plan ? "배치 순서 개략도" : "개략도 · 끝에서 끝까지 순서") + ")</small></h4>" +
        '<ul class="cmd-legend" aria-label="분양가 구간(부가세 별도)">' + legend + "</ul></div>" +
        '<div class="cmd-map">' + segs + "</div>" +
        '<p class="cmd-note">점포를 누르면 면적·분양가가 보입니다. 금액은 부가세 별도 기준입니다.</p>'
      );
    }

    function panelHTML(b) {
      var u = b.map[S.no];
      if (!u || u.floor !== S.f) return '<p class="cmd-empty">점포를 선택해 주세요.</p>';
      var perPy = Math.round(u.net / u.exPy / 1e4);
      var price = exact()
        ? '<p class="cmd-price"><span>분양가(부가세 별도)</span><strong>' + esc(krw(u.net)) + "</strong></p>" +
          '<dl class="cmd-sum">' +
          "<div><dt>부가세</dt><dd>" + esc(krw(u.vat)) + "</dd></div>" +
          '<div class="cmd-sum__t"><dt>부가세 포함 합계</dt><dd>' + esc(krw(u.total)) + "</dd></div>" +
          "<div><dt>대지비</dt><dd>" + esc(krw(u.landAmt)) + "</dd></div>" +
          "<div><dt>건축비</dt><dd>" + esc(krw(u.bldAmt)) + "</dd></div>" +
          "<div><dt>전용 3.3㎡당</dt><dd>약 " + comma(perPy) + "만원 <small>(부가세 별도)</small></dd></div>" +
          "</dl>"
        : '<p class="cmd-price"><span>분양가(부가세 별도)</span><strong>' + esc(bandLabel(band(u.net))) + "</strong></p>" +
          '<p class="cmd-note">호실별 금액은 상담으로 안내합니다.</p>';
      return (
        '<p class="cmd-eyebrow">' + esc(b.short + " " + b.blockLabel + " · " + u.floor + "층") + "</p>" +
        '<h4 class="cmd-unit">' + u.no + "호</h4>" +
        price +
        '<table class="cmd-area"><caption class="cmd-vh">' + u.no + "호 면적</caption><tbody>" +
        "<tr><th>전용면적</th><td>" + fx(u.ex) + "㎡ <small>(" + fx(u.exPy) + "평)</small></td></tr>" +
        "<tr><th>계약면적</th><td>" + fx(u.ct) + "㎡ <small>(" + fx(u.ctPy) + "평)</small></td></tr>" +
        "<tr><th>대지지분</th><td>" + fx(u.land) + "㎡ <small>(" + fx(u.landPy) + "평)</small></td></tr>" +
        "<tr><th>전용률</th><td>" + b.ratio + "%</td></tr>" +
        "</tbody></table>" +
        '<a class="cmd-cta" href="' + esc(registerHref) + '">' + esc(b.short + " " + u.no) + "호 " + esc(ctaText) + " <i aria-hidden=\"true\">→</i></a>"
      );
    }

    function tableHTML(b) {
      var us = floorUnits(b, S.f).slice().sort(function (a, c) { return a.no < c.no ? -1 : 1; });
      var rows = us
        .map(function (u) {
          var on = u.no === S.no;
          return (
            '<tr class="' + (on ? "is-on" : "") + '"><th scope="row"><button type="button" class="cmd-rowbtn" data-no="' + u.no + '">' + u.no + "호</button></th>" +
            "<td>" + fx(u.ex) + "<small>" + fx(u.exPy) + "평</small></td>" +
            "<td>" + fx(u.ct) + "<small>" + fx(u.ctPy) + "평</small></td>" +
            (exact()
              ? '<td class="cmd-num">' + comma(u.net) + '</td><td class="cmd-num">' + comma(u.total) + "</td>"
              : "<td>" + bandLabel(band(u.net)) + "</td>") +
            "</tr>"
          );
        })
        .join("");
      return (
        '<section class="cmd-tablesec"><h4 class="cmd-h4">' + esc(b.short) + " " + S.f + "층 호실별 면적·분양가 <small>(단위: " + (exact() ? "㎡·원" : "㎡, 분양가는 억원대") + ")</small></h4>" +
        '<div class="cmd-tablewrap"><table class="cmd-table"><thead><tr><th scope="col">호실</th><th scope="col">전용면적</th><th scope="col">계약면적</th>' +
        (exact() ? '<th scope="col">분양가<small>부가세 별도</small></th><th scope="col">합계<small>부가세 포함</small></th>' : '<th scope="col">분양가 구간<small>부가세 별도</small></th>') +
        "</tr></thead><tbody>" + rows + "</tbody></table></div></section>"
      );
    }

    function rerenderBody(keepFocus) {
      var body = el.querySelector(".cmd-body");
      if (!body) return render();
      body.innerHTML = blockHTML(blk());
      if (keepFocus) {
        var f = body.querySelector(keepFocus);
        if (f) f.focus({ preventScroll: true });
      }
    }

    function onClick(e) {
      if (!D) return;
      var t = e.target.closest ? e.target.closest("button") : null;
      if (!t || !el.contains(t)) return;
      if (t.hasAttribute("data-jump")) {
        var to = el.querySelector(t.getAttribute("data-jump"));
        if (to) {
          // 데스크톱에서는 블록 탭이 고정되므로, 탭 아래 섹션으로 갈 때 탭 높이만큼 더 띄운다
          var tabs = el.querySelector(".cmd-tabs");
          var tabH = tabs && to !== tabs && window.getComputedStyle(tabs).position === "sticky" ? tabs.offsetHeight : 0;
          var y = to.getBoundingClientRect().top + window.pageYOffset - headerOffset() - tabH - 12;
          window.scrollTo({ top: Math.max(0, y), behavior: "smooth" });
        }
        return;
      }
      if (t.hasAttribute("data-b")) {
        var i = +t.getAttribute("data-b");
        if (i === S.b) return;
        S.b = i;
        S.f = "1";
        S.no = firstOf(blk(), "1");
        render();
        var nt = el.querySelector('.cmd-tab[data-b="' + i + '"]');
        if (nt) nt.focus({ preventScroll: true });
      } else if (t.hasAttribute("data-f")) {
        var f = t.getAttribute("data-f");
        if (f === S.f) return;
        S.f = f;
        S.no = firstOf(blk(), f);
        rerenderBody('.cmd-floor[data-f="' + f + '"]');
      } else if (t.hasAttribute("data-no")) {
        var no = t.getAttribute("data-no");
        var fromTable = t.classList.contains("cmd-rowbtn");
        S.no = no;
        rerenderBody(fromTable ? '.cmd-rowbtn[data-no="' + no + '"]' : '.cmd-u[data-no="' + no + '"]');
        if (fromTable) {
          var p = el.querySelector(".cmd-mapwrap");
          if (p && p.scrollIntoView) p.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }
    }
    function onKey(e) {
      var t = e.target;
      if (!t.classList || !t.classList.contains("cmd-tab")) return;
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      e.preventDefault();
      var n = D.blocks.length;
      var i = (+t.getAttribute("data-b") + (e.key === "ArrowRight" ? 1 : n - 1)) % n;
      var nb = el.querySelector('.cmd-tab[data-b="' + i + '"]');
      if (nb) nb.click();
    }
    el.addEventListener("click", onClick);
    el.addEventListener("keydown", onKey);

    return {
      destroy: function () {
        alive = false;
        window.removeEventListener("resize", syncSticky);
        window.removeEventListener("scroll", onScroll);
        if (rafId) window.cancelAnimationFrame(rafId);
        el.removeEventListener("click", onClick);
        el.removeEventListener("keydown", onKey);
        el.innerHTML = "";
        el.classList.remove("cmd");
      },
    };
  }

  window.CMD = { mount: mount, version: 1 };
  // 정적 페이지: <div data-cmd data-cmd-base="/cm/" data-cmd-header=".site-header"></div>
  function autoMount() {
    var nodes = document.querySelectorAll("[data-cmd]:not([data-cmd-mounted])");
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      n.setAttribute("data-cmd-mounted", "1");
      mount(n, {
        base: n.getAttribute("data-cmd-base") || "/cm/",
        headerSelector: n.getAttribute("data-cmd-header") || null,
        stickyTop: +(n.getAttribute("data-cmd-sticky") || 0),
        registerHref: n.getAttribute("data-cmd-register") || null,
        ctaText: n.getAttribute("data-cmd-cta") || null,
      });
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", autoMount);
  else autoMount();
})();
