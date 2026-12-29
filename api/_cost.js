// 옵션 합계와 취득세 추정. 청라푸르지오.site public/a2/cost.js 와 같은 파일이다.
// 조문: 지방세법 제10조의3 · 제11조 · 제151조, 농어촌특별세법 제4조 · 제5조, 지방세법 시행령 제18조 (2026-12-23 대조)
import D from "./_cost-data.js";
export const DATA = D;
export const won = (n) => n.toLocaleString("ko-KR") + "원";
export const short = (n) => {
  const e = Math.floor(n / 1e8), m = Math.floor((n % 1e8) / 1e4);
  return ((e ? e + "억 " : "") + (m ? m.toLocaleString("ko-KR") + "만" : "")).trim() + "원";
};
export function get(kind, type) {
  const x = Object.hasOwn(D, kind) && Object.hasOwn(D[kind], type) && D[kind][type];
  if (!x) throw new Error("없는 타입");
  return x;
}
export const open = (cond, picks) => !cond || (cond[0] === "!" ? !(cond.slice(1) in picks) : cond in picks);

// 앞선 선택이 풀리면 거기에 딸린 선택도 푼다.
export function prune(kind, type, picks) {
  const p = { ...picks };
  for (let n = -1; n !== Object.keys(p).length; ) {
    n = Object.keys(p).length;
    for (const [name, alts] of get(kind, type).opt) if (name in p && !open(alts[p[name]][2], p)) delete p[name];
  }
  return p;
}
export function optionTotal(kind, type, picks, ext) {
  const x = get(kind, type), names = Object.keys(picks);
  if (kind === "apt" && !ext) {
    if (names.length) throw new Error("발코니 비확장 시 추가선택품목은 선택할 수 없습니다");
    return 0;
  }
  let sum = kind === "apt" ? x.ext : 0;
  for (const name of names) {
    const o = x.opt.find((q) => q[0] === name), alt = o && o[1][picks[name]];
    if (!alt || !open(alt[2], picks)) throw new Error("고를 수 없는 품목");
    sum += alt[1];
  }
  return sum;
}
// 공급금액표의 한 행 = 한 호실: { unit, floor, total, vat }
export function rows(kind, type) {
  return get(kind, type).price.flatMap(([line, fs]) => {
    const [, dongs, ho] = line.match(/^(.+)동 (\d+)호$/);
    return dongs.split("·").flatMap((d) => fs.map(([floor, total, vat]) => ({ unit: `${d}동 ${ho}호`, floor, total, vat })));
  });
}
export function range(kind, type) {
  const r = rows(kind, type);
  return { min: r.reduce((a, b) => (b.total < a.total ? b : a)), max: r.reduce((a, b) => (b.total > a.total ? b : a)) };
}
// 지방세는 10원 미만을 버린다(국고금 관리법 제47조 준용).
const cut = (base, rate) => Math.floor((base * rate) / 1e7) * 10; // rate: 100만분의 1
export function tax(kind, type, row, options) {
  // 옵션 · 확장비는 부가세 포함 금액이라 11분의 10 만 더한다.
  const base = row.total - row.vat + Math.round(options / 1.1), house = kind === "apt";
  const r = !house ? 400 : base <= 6e8 ? 100 : base <= 9e8 ? Math.round(base / 1.5e6 - 300) : 300; // 1만분의 1, 구간식은 소수 다섯째 자리 반올림
  const rural = !house || get(kind, type).area > 85;
  const a = cut(base, r * 100), e = cut(base, house ? r * 10 : 4000), f = rural ? cut(base, 2000) : 0;
  return { base, rate: r / 100, acquisition: a, education: e, rural: f, total: a + e + f };
}
