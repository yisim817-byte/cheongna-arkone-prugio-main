/* 모바일 첫 화면: 층 · 방향 사진, 예산으로 타입 찾기, 타입 상세. 금액은 /renew/price.js(ARK_PRICE)에서만 읽는다. */
(function () {
  "use strict";
  var M = document.querySelector("[data-m1]"), P = window.ARK_PRICE;
  if (!M) return;
  const $ = (s, r = M) => r.querySelector(s), $$ = (s, r = M) => [...r.querySelectorAll(s)];
  const N = n => { n = Math.round(n / 1e4); const e = Math.floor(n / 1e4), m = n % 1e4; return (e ? e + "억" : "") + (m ? " " + m.toLocaleString("ko-KR") + "만" : "") + "원"; };
  const UN = { "84A": "248세대", "84B": "124세대", "84C": "124세대", "84D": "124세대", "103A": "124세대", "103B": "124세대", "105OA": "141실", "105OB": "141실", "105OC": "94실", "105OD": "47실", "121OA": "141실", "121OB": "141실", "136OA": "141실", "136OB": "141실" };
  const YT = { "84A": "inOqaFSahHA", "84B": "nVyLCjwMWxM", "84C": "SQo-x_ZrPn8", "84D": "ABMJsE1TQmg", "103A": "D5hZ0DjIRzM", "103B": "-kH0Mg52mz0" };
  const T = [];
  ["apt", "ot"].forEach(k => Object.keys((P && P[k]) || {}).forEach(id => {
    const d = P[k][id], v = d.price.flatMap(r => r[1].map(x => x[1]));
    T.push({ k, id, n: id.replace(/^(\d+)(?=[A-D]$)/, "$1㎡"), area: d.area, lo: Math.min(...v), hi: Math.max(...v), ext: d.ext });
  }));
  T.sort((a, b) => a.lo - b.lo);

  /* 층과 방향 */
  const D = { nw: ["북서쪽", "물길을 건너는 사장교와 대형 매장, 멀리 바다", "36%"], ne: ["북동쪽", "고층 아파트 단지와 넓은 도로", "40%"], se: ["남동쪽", "빈 땅 너머로 이어진 아파트 단지", "50%"], sw: ["남서쪽", "숲 언덕과 바다 위 다리, 앞쪽은 공사 현장", "60%"] };
  let f = 49, d = "nw";
  const ph = $("#m-ph"), ev = $(".ev"), di = $(".di");
  ev.innerHTML = [49, 44, 40, 30, 20].map(x => `<button type="button" data-f="${x}">${x}층</button>`).join("");
  di.innerHTML = Object.keys(D).map(k => `<button type="button" data-d="${k}">${D[k][0]}</button>`).join("");
  const see = () => {
    const id = f + "-" + d; let i = $(`img[data-i="${id}"]`, ph);
    if (!i) { i = new Image(); i.dataset.i = id; i.src = `/m/img/${id}.webp`; i.style.objectPosition = D[d][2] + " 0"; ph.prepend(i); }
    i.alt = `${f}층 높이 ${D[d][0]} 항공 사진`;
    const go = () => { if (id === f + "-" + d) $$("img", ph).forEach(o => o.classList.toggle("on", o === i)); };
    i.complete ? requestAnimationFrame(go) : i.onload = go;
    $("#m-fl").textContent = f;
    $$("button", ev).forEach(b => b.setAttribute("aria-pressed", +b.dataset.f === f));
    $$("button", di).forEach(b => b.setAttribute("aria-pressed", b.dataset.d === d));
    $("#m-cp").textContent = `${D[d][0]}, ${D[d][1]}`;
  };
  ev.addEventListener("click", e => { const b = e.target.closest("button"); if (b) { f = +b.dataset.f; see(); } });
  di.addEventListener("click", e => { const b = e.target.closest("button"); if (b) { d = b.dataset.d; see(); } });
  see();

  /* 예산 */
  let g = "apt"; const bg = $("#m-bg");
  const bud = () => {
    bg.min = g === "apt" ? 8.4 : 7.8; bg.max = 12;
    const v = Math.round(bg.value * 1e4) * 1e4, L = T.filter(t => t.k === g), ok = L.filter(t => t.lo <= v), no = L.filter(t => t.lo > v);
    bg.style.setProperty("--v", (v / 1e8 - bg.min) / (bg.max - bg.min) * 100 + "%");
    bg.setAttribute("aria-valuetext", N(v));
    $("#m-bo").textContent = N(v); $("#m-bn").textContent = ok.length ? `${ok.length}개 타입` : "맞는 타입 없음";
    $$(".k button").forEach(b => b.setAttribute("aria-pressed", b.dataset.g === g));
    $("#m-tp").innerHTML = ok.map(t => `<button type="button" data-t="${t.id}"><img src="/m/img/p-${t.id.toLowerCase()}.webp" alt="" loading="lazy"><b>${t.n}</b><span>${N(t.lo).replace("원", "")} ~ ${N(t.hi)}</span></button>`).join("") +
      (no.length ? `<h3>${ok.length ? "예산을 더 올리면" : "이 예산보다 높은 타입"}</h3>` + no.map(t => `<button type="button" class="no" data-t="${t.id}"><b>${t.n}</b><span>${N(t.lo)}부터</span></button>`).join("") : "");
  };
  bg.addEventListener("input", bud); bud();

  /* 타입 상세 */
  const type = id => {
    const t = T.find(x => x.id === id), a = t.k === "apt", y = YT[id], box = $("#m-type");
    box.innerHTML = `<div class="th"><b>${a ? "아파트" : "오피스텔"} ${t.n}</b><button type="button" data-x>닫기</button></div><div class="db"><p class="pr">${N(t.lo)}<br>~ ${N(t.hi)}</p><img style="margin-top:20px" src="/m/img/p-${id.toLowerCase()}.webp" alt="${t.n} 평면도"><p class="nn" style="margin-top:6px">${a ? "발코니 확장형" : "기본형"} 평면. 실제와 다를 수 있으며 공고문과 모델하우스가 우선합니다.</p>
<div class="pay"><span style="flex:0 0 19%;background:#1B7FBF">계약금<b>5%</b></span><span style="flex:1;background:var(--sea)">중도금<b>60%</b></span><span style="flex:0 0 29%;background:var(--green)">잔금<b>35%</b></span></div>
<dl class="d"><div><dt>중도금 이자</dt><dd>${a ? "이자후불제" : "무이자 조건 융자알선 예정"}</dd></div><div><dt>전용면적</dt><dd>${t.area}㎡</dd></div><div><dt>전체 규모</dt><dd>${UN[id]}</dd></div>${a ? `<div><dt>발코니 확장비</dt><dd>${t.ext.toLocaleString("ko-KR")}원</dd></div>` : ""}</dl>
<a class="b o" href="${a ? "/units" : "/officetel"}#${id}">층별 금액과 옵션 보기</a>${y ? `<a class="lk2" href="https://www.youtube.com/watch?v=${y}" target="_blank" rel="noopener noreferrer">3D 영상 보기</a>` : ""}<p class="nn">${a ? "입주자모집공고(2026.10.22) 기준, 층·호별로 다릅니다. 이자후불제는 대납 이자를 입주 시 납부합니다." : "분양광고(2026.11.20) 기준, 부가세 포함, 옵션 별도. 중도금 조건은 정책·금융권 사정에 따라 바뀔 수 있습니다."}</p><div class="tw2"><a class="b o" href="/register?product=${a ? "apt" : "officetel"}">방문고객등록</a><a class="b" href="/visit">방문예약</a></div></div>`;
    box.showModal(); box.scrollTop = 0;
  };

  /* 사진 */
  $("#m-un").innerHTML = [["121oa-2", "121OA 침실"], ["105ob-1", "105OB 주방과 거실"], ["136ob-3", "136OB 침실"], ["121oa-1", "121OA 주방과 거실"], ["105ob-2", "105OB 침실"]].map(u => `<figure><img src="/m/img/u-${u[0]}.webp" alt="오피스텔 ${u[1]} 모델하우스 사진" loading="lazy"><figcaption>${u[1]}</figcaption></figure>`).join("");
  $("#m-yt").innerHTML = Object.keys(YT).map(t => `<figure><button type="button" data-t="${t}" style="width:100%;text-align:left"><img src="/m/img/i-${t.toLowerCase()}.webp" alt="아파트 ${t} 타입 3D 모형" loading="lazy"><figcaption>${t.replace(/(\d+)/, "$1㎡")}<span>평면, 금액, 3D 영상 보기</span></figcaption></button></figure>`).join("");

  /* 마술학교: 남은 날짜만 적고, 다 지나면 줄을 내린다 */
  const mg = window.ArkMagic || [];
  if (mg.length) {
    $$("[data-magic]").forEach(e => e.hidden = false);
    $$("[data-md]").forEach(e => e.textContent = "1월 " + mg.map(m => m[1]).join("·") + "일");
    $$("[data-mw]").forEach(e => e.textContent = mg.map(m => m[2]).join("·") + (mg.length === 4 ? " 총 " : " 남은 ") + mg.length + "회");
  }

  /* 누르기 */
  const pick = k => { g = k; bud(); };
  M.addEventListener("click", e => {
    if (e.target.nodeName === "DIALOG") return e.target.close();
    const c = e.target.closest("[data-o],[data-x],[data-t],[data-g]"); if (!c) return;
    if ("x" in c.dataset) c.closest("dialog").close();
    else if (c.dataset.o) $("#" + c.dataset.o).showModal();
    else if (c.dataset.t) type(c.dataset.t);
    else { pick(c.dataset.g); if (!c.closest(".k")) $("#m-budget").scrollIntoView(); }
  });

  /* 다른 쪽에서 오는 예전 자리(#lv1-apt 등)를 새 화면의 같은 내용으로 잇는다 */
  const OLD = { "lv1-apt": "budget", "lv1-b103": "budget", "lv1-now": "budget", board: "budget", plan: "budget", price: "budget", option: "budget", "lv1-officetel": "budget", media: "unit", loc: "loc", map: "loc", starfield: "loc", "starfield-info": "loc", asan: "loc", line7: "loc", gtx: "loc", status: "loc", "lv1-retail": "shop", "lv1-visit": "visit", "lv1-coupon": "visit", faq: "faq" };
  const route = () => {
    const h = location.hash.slice(1), to = OLD[h];
    if (!to || !matchMedia("(max-width:767.98px)").matches) return;
    if (h === "lv1-officetel") pick("ot"); else if (h === "lv1-apt") pick("apt");
    $("#m-" + to).scrollIntoView();
  };
  addEventListener("hashchange", route); route();
})();
