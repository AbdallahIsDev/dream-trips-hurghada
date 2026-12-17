import { parsePriceEUR } from "../src/lib/price.mjs";

const cases = [
  ["25 €", 25],
  ["€1,200", 1200],
  ["25.50", 25.5],
  ["110 € per person", 110],
  ["1.200", 1200],
  ["1.200,50", 1200.5],
  ["25,50", 25.5],
  ["", undefined],
  ["abc", undefined],
  [null, undefined],
  [undefined, undefined],
  [42, 42],
  [0, undefined],
  [-5, undefined],
  ["€25", 25],
  ["1,200.50", 1200.5],
  ["1 200", 1200],
  ["1.200.300", 1200300],
];

let failures = 0;
for (const [input, expected] of cases) {
  const got = parsePriceEUR(input);
  const ok = got === expected;
  if (!ok) failures++;
  console.log(`${ok ? "ok" : "FAIL"} parsePriceEUR(${JSON.stringify(input)}) = ${got} (expected ${expected})`);
}
if (failures) {
  console.error(`check:price FAILED (${failures} case${failures === 1 ? "" : "s"})`);
  process.exit(1);
}
console.log(`check:price passed (${cases.length} cases)`);
