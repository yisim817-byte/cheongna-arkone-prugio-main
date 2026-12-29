// node --test scripts/chat_facts.test.mjs : 상담봇 금액이 /cost · /commercial 과 같은지 본다.
import test from "node:test"; import assert from "node:assert"; import fs from "node:fs";
import { DATA } from "../api/_cost.js"; import { facts, factsFor, unknownWon } from "../api/_facts.js";
test("상담봇 금액 = /cost 금액", () => {
  const w = {}; new Function("window", fs.readFileSync(new URL("../renew/price.js", import.meta.url), "utf8"))(w);
  for (const k of ["apt", "ot"]) for (const t in DATA[k]) for (const f of ["area", "ext", "opt", "price"]) assert.deepEqual(w.ARK_PRICE[k][t][f], DATA[k][t][f], t + f);
});
test("상가 · 취득세 · 금액 확인", () => {
  assert.match(factsFor("아크원 상가 103호"), /103호 [^\n]*516,000,000원\(부가세 포함\)[^\n]*합계 약 22,387,780원/);
  assert.equal(factsFor("주차 몇 대"), "");
  assert.equal(unknownWon("분양가 516,000,000원", factsFor("상가 103호")), null);
  assert.equal(unknownWon("분양가 517,000,000원", factsFor("상가 103호")), "517,000,000");
});
