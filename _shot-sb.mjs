import puppeteer from "puppeteer-core";
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: "new", args: ["--disable-gpu"] });
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 900 });
await page.goto("http://localhost:4321/", { waitUntil: "networkidle0" });
await new Promise((r) => setTimeout(r, 1400));
const info = await page.evaluate(() => {
  const cs = getComputedStyle(document.documentElement);
  return {
    sbWidth: cs.scrollbarWidth, sbColor: cs.scrollbarColor, gutter: cs.scrollbarGutter,
    innerW: window.innerWidth, docW: document.documentElement.clientWidth,
  };
});
console.log(JSON.stringify(info));
await page.screenshot({ path: "C:/Users/11/AppData/Local/Temp/opencode/sb-top.png" });
for (const [sel, name] of [["#trips", "sb-cream"], ["#how-we-work", "sb-dark"]]) {
  await page.evaluate((s) => document.querySelector(s)?.scrollIntoView(), sel);
  await new Promise((r) => setTimeout(r, 1200));
  await page.screenshot({ path: `C:/Users/11/AppData/Local/Temp/opencode/${name}.png` });
}
await browser.close();
