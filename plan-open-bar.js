/* 상단 알림 띠. ARK-1225-OWNFINAL W4-3: 띠 3겹을 알림 1줄로 모았다. */
(function () {
  'use strict';
  if (window.__planOpenBar) return;
  window.__planOpenBar = 1;
  if (/\/admin|\/login/i.test(location.pathname)) return;
  var KEY = 'topBar_20261128';
  try { if (sessionStorage.getItem(KEY)) return; } catch (e) {}
  function path() {
    var p = location.pathname.replace(/\/index\.html$/, '/').replace(/\.html$/, '');
    if (p.length > 1 && p.charAt(p.length - 1) === '/') p = p.slice(0, -1);
    return p || '/';
  }
  // 한국시간 오늘. 미리보기·로컬은 ?lv1date=YYYY-MM-DD 로 바꿔 볼 수 있다.
  function today() {
    var h = location.hostname;
    if (h === 'localhost' || h === '127.0.0.1' || /\.vercel\.app$/.test(h)) {
      var q = new URLSearchParams(location.search).get('lv1date');
      if (q && /^\d{4}-\d{2}-\d{2}$/.test(q)) return q;
    }
    return new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10);
  }
  // 3절 스위치(<html data-apt-all="1">)면 12.26 선착순 구절을 내린다.
  var FCFS = document.documentElement.getAttribute('data-apt-all') !== '1' && today() <= '2026-12-26';
  function run() {
    if (document.getElementById('plan-open-bar')) return;
    var p = path();
    var rows = [];
    // ARK-1225 W4-3: 알림 1줄. 12-26까지는 선착순 1줄을 더 둔다.
    rows.push({ cls: 'pob-lg', href: '/visit', text: '방문고객등록 후 모델하우스 방문 시 스타벅스 커피 쿠폰 증정' });
    if (FCFS && p !== '/fcfs') {
      rows.push({ cls: 'pob-sm pob-fcfs', href: '/fcfs', text: '12.26(토) 아파트 선착순 계약 예정 · 선착순 참여 고객등록 ›' });
    }
    var css = document.createElement('style');
    css.textContent = ''
      + '#plan-open-bar{position:fixed;top:0;left:0;right:0;z-index:2147483100;display:flex;flex-direction:column;background:#0f2a26;color:#fff;font-family:"Pretendard","Noto Sans KR","Apple SD Gothic Neo",sans-serif;box-shadow:0 1px 0 rgba(0,0,0,.12);max-width:100%}'
      + '#plan-open-bar a{color:#fff;text-decoration:none}'
      + '#plan-open-bar a.pob-lg{display:flex;align-items:center;justify-content:center;text-align:center;min-height:46px;padding:0 44px;box-sizing:border-box;width:100%;font-size:15px;font-weight:700}'
      + '#plan-open-bar a.pob-sm{display:flex;align-items:center;justify-content:center;text-align:center;min-height:34px;padding:0 44px;box-sizing:border-box;width:100%;font-size:13px;font-weight:600;background:#173a34;border-top:1px solid rgba(255,255,255,.08)}'
      + '#plan-open-bar a.pob-sm.pob-fcfs{background:#c3395a;color:#fff;font-weight:800;border-top:0}#plan-open-bar a.pob-sm.pob-fcfs:hover{background:#a92b4b}'
      + '#plan-open-bar .pob-x{position:absolute;right:8px;top:8px;z-index:3;background:none;border:0;color:#fff;font-size:22px;line-height:1;width:36px;height:36px;cursor:pointer}'
      + '@media(max-width:768px){#plan-open-bar a.pob-lg{min-height:40px;padding:4px 40px 4px 12px;font-size:13px;line-height:1.3;word-break:keep-all}#plan-open-bar .pob-x{top:2px;right:2px}#plan-open-bar a.pob-sm{font-size:12.5px;padding:6px 12px;height:auto}#plan-open-bar.pob-min a.pob-sm{display:none}}'
      + 'html.pob-on body{padding-top:var(--pob-h,140px)!important}';
    document.head.appendChild(css);
    var bar = document.createElement('div');
    bar.id = 'plan-open-bar';
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', '방문·일정 안내');
    bar.innerHTML = rows.map(function (r) {
      return '<a class="' + r.cls + '" href="' + r.href + '">' + r.text + '</a>';
    }).join('') + '<button type="button" class="pob-x" aria-label="닫기">×</button>';
    document.documentElement.appendChild(bar);
    document.documentElement.classList.add('pob-on');
    var moved = [];
    // D1: 모바일에서 스크롤을 내리면 12.26 띠를 접고(pob-min) 알림 줄과 메뉴 줄만 고정으로 남긴다.
    // 본문 여백(--pob-h)은 펼친 높이 그대로 두어 내용이 튀지 않게 하고, 고정 머리글 위치만 지금 높이에 맞춘다.
    function shift() {
      var h = bar.offsetHeight || 0;
      if (!bar.classList.contains('pob-min')) document.documentElement.style.setProperty('--pob-h', h + 'px');
      moved.forEach(function (el) { el.style.setProperty('top', h + 'px', 'important'); });
      var els = document.body.querySelectorAll('header,[class*=header],[class*=Header],[id*=header]');
      for (var i = 0; i < els.length; i++) {
        var el = els[i];
        if (el === bar || el.__pob) continue;
        var cs = getComputedStyle(el);
        if ((cs.position === 'fixed' || cs.position === 'sticky') && (parseFloat(cs.top) === 0 || cs.top === '0px') && el.offsetHeight > 0 && el.offsetHeight < 220) {
          el.__pob = 1;
          el.style.setProperty('top', h + 'px', 'important');
          moved.push(el);
        }
      }
    }
    shift();
    setTimeout(shift, 400);
    setTimeout(shift, 1600);
    window.addEventListener('resize', shift);
    var mq = window.matchMedia ? window.matchMedia('(max-width:768px)') : null;
    function fold() {
      var min = !!(mq && mq.matches) && (window.scrollY || 0) > 40;
      if (min === bar.classList.contains('pob-min')) return;
      bar.classList.toggle('pob-min', min);
      shift();
    }
    window.addEventListener('scroll', fold, { passive: true });
    window.addEventListener('resize', fold);
    fold();
    bar.querySelector('.pob-x').onclick = function () {
      try { sessionStorage.setItem(KEY, '1'); } catch (e) {}
      bar.remove();
      document.documentElement.classList.remove('pob-on');
      document.documentElement.style.removeProperty('--pob-h');
      moved.forEach(function (el) { el.style.removeProperty('top'); });
      window.removeEventListener('scroll', fold);
    };
  }
  if (document.readyState === 'complete') setTimeout(run, 50);
  else window.addEventListener('load', function () { setTimeout(run, 50); });
})();
