import puppeteer from "puppeteer-core";
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: "new", args: ["--disable-gpu"] });
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 2 });
await page.goto("http://localhost:4321/", { waitUntil: "networkidle0" });
await new Promise((r) => setTimeout(r, 1400));
const info = await page.evaluate(() => {
  const cs = getComputedStyle(document.documentElement);
  const header = document.querySelector("header").getBoundingClientRect();
  return {
    sbWidth: cs.scrollbarWidth, sbColor: cs.scrollbarColor, gutter: cs.scrollbarGutter,
    headerRight: Math.round(header.right), viewportW: window.innerWidth,
    gapToEdge: Math.round(window.innerWidth - header.right),
  };
});
console.log("html:", JSON.stringify(info));
for (const [sel, name] of [["#trips", "sb2-cream-edge"], ["#how-we-work", "sb2-dark-edge"]]) {
  await page.evaluate((s) => document.querySelector(s)?.scrollIntoView(), sel);
  await new Promise((r) => setTimeout(r, 1200));
  await page.screenshot({
    path: `C:/Users/11/AppData/Local/Temp/opencode/${name}.png`,
    clip: { x: 1380, y: 0, width: 60, height: 900 },
  });
}
// modal container computed
await page.evaluate(() => window.scrollTo(0, 0));
await new Promise((r) => setTimeout(r, 600));
await page.click(".hero .cta .btn");
await new Promise((r) => setTimeout(r, 1000));
const modal = await page.evaluate(() => {
  const el = document.querySelector(".est-body");
  if (!el) return null;
  const cs = getComputedStyle(el);
  return { sbWidth: cs.scrollbarWidth, sbColor: cs.scrollbarColor };
});
console.log("est-body:", JSON.stringify(modal));
await page.screenshot({ path: "C:/Users/11/AppData/Local/Temp/opencode/sb2-modal.png" });
await browser.close();
