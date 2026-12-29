// AI 상담용 상가 가격 · 유상옵션 · 취득세 추정 · 무순위 공고 자료. 세 사이트가 같은 내용을 쓰고 import 경로만 다르다.
// 금액은 cost-data(입주자모집공고 · 오피스텔 분양광고문)와 cm-data.json(상가 면적 · 가격표 2026.12.02)에서만 읽는다. 여기에 숫자로 적지 않는다.
// 상가 잔여 호실 · 무순위 공고 뒤의 계약 현황은 내부 자료라 넣지 않는다.
import { DATA, range, rows, tax, won } from "./_cost.js";
import CM from "../cm/cm-data.json" with { type: "json" };

const TYPES = [...Object.keys(DATA.apt).map((t) => ["apt", t]), ...Object.keys(DATA.ot).map((t) => ["ot", t])];
const SHOPS = CM.blocks.map((b) => ({ name: b.short, block: b.blockLabel, list: b.units.map((u) => Object.fromEntries(b.keys.map((k, i) => [k, u[i]]))) }));
// 상가 취득세는 오피스텔과 같은 세율(그 밖의 원인 4%)이라 같은 계산을 쓴다.
const shopTax = (s) => tax("ot", "105OA", s, 0);
const ext = (kind, t) => (kind === "apt" ? DATA.apt[t].ext : 0);
const taxLine = (x) => `과세표준 ${won(x.base)}, 취득세 ${x.rate}% ${won(x.acquisition)} + 지방교육세 ${won(x.education)} + 농어촌특별세 ${won(x.rural)} = 합계 약 ${won(x.total)}`;

// 청약홈 무순위(사후) 입주자모집공고 2026910321, 2026.12.08
const NOTICE = [["84A 3호 라인", 51], ["84A 5호 라인", 51], ["84B 4호 라인", 33], ["84C 6호 라인", 59], ["84D 7호 라인", 77], ["103A 2호 라인", 53]];

// 늘 보내는 자료. 요약만 둔다.
export const facts = () => `
## 9. 상업시설(상가) 분양가 (면적·가격표 2026.12.02 기준, 부가세 포함, 변동될 수 있음)
${SHOPS.flatMap((s) => ["1", "2"].map((f) => {
  const l = s.list.filter((u) => u.no[0] === f).sort((a, b) => a.total - b.total), a = l[0], z = l.at(-1);
  return `- ${s.name}(${s.block}) ${f}층 ${l.length}개: ${won(a.total)}(${a.no}호) ~ ${won(z.total)}(${z.no}호)`;
})).join("\n")}
- 아크원(M5블록)과 피크원(B1블록)은 다른 사업이며 호 번호가 겹치므로 어느 쪽인지 꼭 밝혀 말함
- 호실별 금액은 메시지에 붙는 [상가 가격] 표로 답함. 분양받을 수 있는 점포인지는 자료에 없으므로 상담으로 안내
- 임대료·수익률·업종 확정 여부는 자료에 없음

## 10. 유상옵션
- 타입별 품목·금액은 메시지에 붙는 [유상옵션] 표로 답함(입주자모집공고 2026.10.22 · 오피스텔 분양광고, 부가세 포함, 공급금액과 별도)
- 아파트는 발코니를 확장해야 유상옵션을 고를 수 있음. 드레스룸 제습기는 드레스룸 특화를 고르지 않을 때만 선택
- 오피스텔 옵션 품목에는 시스템에어컨이 없음. 분양광고상 지역냉난방 공급지역으로 개별 에어컨 대신 팬코일유니트 방식

## 11. 취득세 등 추정 (현행 지방세법 2026.7.1 시행 기준)
- 전제: 1주택 가정, 표준세율, 감면·중과 미반영. 실제로는 취득 시점(입주 때)의 법령과 주택 수·감면에 따라 달라짐
- 아파트: 취득세 1~3%(6억원 이하 1%, 6억원 초과 9억원 이하 구간별, 9억원 초과 3%) + 지방교육세. 전용 85㎡ 초과인 103A·103B는 농어촌특별세 0.2% 추가
- 오피스텔·상가: 4.6%(취득세 4% + 지방교육세 0.4% + 농어촌특별세 0.2%). 부가세를 뺀 금액에 적용
- 발코니 확장비와 유상옵션 금액(부가세 제외)은 과세표준에 더해짐
- 타입별 추정 합계(최저 공급금액 ~ 최고 공급금액, 아파트는 발코니 확장비 포함, 유상옵션 제외):
${TYPES.map(([k, t]) => { const r = range(k, t), a = tax(k, t, r.min, ext(k, t)), z = tax(k, t, r.max, ext(k, t)); return `  · ${t}: 약 ${won(a.total)} ~ ${won(z.total)}`; }).join("\n")}
- 상가 추정 합계: ${SHOPS.map((s) => { const v = s.list.map((u) => shopTax(u).total); return `${s.name} 약 ${won(Math.min(...v))} ~ ${won(Math.max(...v))}`; }).join(" / ")}

## 12. 아파트 잔여 세대 (2026.12.08 무순위(사후) 입주자모집공고로 공개된 내용까지만)
- 공고 대상 ${NOTICE.reduce((n, x) => n + x[1], 0)}세대: ${NOTICE.map(([n, c]) => `${n} ${c}세대`).join(" · ")}. 103B는 이 공고 대상이 아님
- 공고 시점의 숫자이며 지금 남은 수가 아님. 그 뒤의 계약 현황과 오피스텔·상가 잔여 수는 자료에 없으므로 상담으로 안내
`;

// 질문에 나온 타입 · 층 · 상가 호실의 자세한 표. 늘 보내면 사용료가 늘어 필요할 때만 마지막 질문에 붙인다.
export function factsFor(text) {
  const out = [];
  const found = new Set();
  for (const m of text.matchAll(/(84|103|105|121|136)\s*(?:㎡|m2|타입)?\s*O?\s*([A-D])(?![a-z])/gi)) {
    const t = m[1] + (m[1] === "84" || m[1] === "103" ? "" : "O") + m[2].toUpperCase();
    if (DATA.apt[t] || DATA.ot[t]) found.add(t);
  }
  const floors = [...text.matchAll(/(\d{1,2})\s*층/g)].map((m) => +m[1]).slice(-2);
  for (const t of [...found].slice(-3)) {
    const k = DATA.apt[t] ? "apt" : "ot", r = range(k, t);
    out.push(`[${t} 유상옵션, 부가세 포함]\n` + DATA[k][t].opt.map(([n, alts]) => alts.map(([p, v]) => `${n}${p ? ` ${p}` : ""} ${won(v)}`).join(" / ")).join("\n"));
    const pick = rows(k, t).filter((x) => floors.includes(x.floor)).map((x) => [`${x.unit.split(" ")[1]} 라인 ${x.floor}층`, x]);
    const list = new Map([["최저", r.min], ["최고", r.max], ...pick].map(([n, x]) => [`${n} 공급금액 ${won(x.total)}: ${taxLine(tax(k, t, x, ext(k, t)))}`, 1]));
    out.push(`[${t} 취득세 등 추정, ${k === "apt" ? "발코니 확장비 포함 · " : ""}유상옵션 제외]\n` + [...list.keys()].join("\n"));
  }
  if (/상가|상업|점포|근린|애비뉴|매장/.test(text)) {
    const no = new Set([...text.matchAll(/([12]\d\d)\s*호/g)].map((m) => m[1]));
    const named = SHOPS.filter((s) => text.includes(s.name)), blocks = named.length ? named : SHOPS;
    for (const s of blocks) {
      const hit = s.list.filter((u) => no.has(u.no));
      if (hit.length) out.push(`[상가 가격 · ${s.name}(${s.block}), 2026.12.02 기준]\n` + hit.map((u) => `${u.no}호 전용 ${u.ex}㎡(${u.exPy}평) 계약 ${u.ct}㎡(${u.ctPy}평): 분양가 ${won(u.total)}(부가세 포함), 부가세 별도 ${won(u.net)} · 취득세 등 추정 ${taxLine(shopTax(u))}`).join("\n"));
      else out.push(`[상가 가격 · ${s.name}(${s.block}), 2026.12.02 기준, 호 · 전용면적 · 분양가(부가세 포함)]\n` + s.list.map((u) => `${u.no}호 ${u.ex}㎡ ${won(u.total)}`).join("\n"));
    }
  }
  return out.join("\n\n");
}

// 답에 나온 원 단위 금액이 자료나 대화에 없으면 그 금액을 돌려준다.
export function unknownWon(text, source) {
  const list = (s) => s.match(/\d{1,3}(?:,\d{3})+(?=\s*원)/g) || [];
  const ok = new Set(source.match(/\d{1,3}(?:,\d{3})+/g));
  return list(text).find((n) => !ok.has(n)) || null;
}
