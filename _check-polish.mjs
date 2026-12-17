import puppeteer from "puppeteer-core";
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: "new", args: ["--disable-gpu", "--hide-scrollbars"] });
const page = await browser.newPage();
const errs = [];
page.on("pageerror", (e) => errs.push(e.message.slice(0, 150)));

async function measure(w, lang) {
  await page.setViewport({ width: w, height: 900 });
  await page.goto("http://localhost:4321/", { waitUntil: "networkidle0" });
  await new Promise((r) => setTimeout(r, 1100));
  if (lang === "en") { await page.click('[data-lang-btn="en"]'); await new Promise((r) => setTimeout(r, 600)); }
  return page.evaluate(() => {
    const h = document.querySelector("#how-we-work .how2-copy h2");
    const tops = [...new Set([...h.querySelectorAll(".w")].map((x) => Math.round(x.getBoundingClientRect().top)))];
    const chips = [...document.querySelectorAll(".how2-reassure li")];
    const chipTops = [...new Set(chips.map((c) => Math.round(c.getBoundingClientRect().top)))];
    const steps = [...document.querySelectorAll(".step2-icon")].map((n) => {
      const r = n.getBoundingClientRect();
      return { cx: Math.round(r.left + r.width / 2), cy: Math.round(r.top + r.height / 2) };
    });
    const sub = document.querySelector(".ft-word-sub");
    const main = document.querySelector(".ft-word");
    return {
      lang: document.documentElement.lang,
      h2Lines: tops.length,
      chipRows: chipTops.length,
      chipLabels: chips.map((c) => c.textContent.trim()),
      stepCenters: steps,
      subFs: getComputedStyle(sub).fontSize,
      mainFs: getComputedStyle(main).fontSize,
      subRight: Math.round(sub.getBoundingClientRect().right),
      mainRight: Math.round(main.getBoundingClientRect().right),
      overflow: document.scrollingElement.scrollWidth > window.innerWidth + 1,
    };
  });
}
for (const w of [1440, 1280, 1024]) console.log(w, "EN", JSON.stringify(await measure(w, "en")));
for (const w of [1440, 1280, 1024]) console.log(w, "DE", JSON.stringify(await measure(w, "de")));
console.log("375 DE", JSON.stringify(await measure(375, "de")));
await page.evaluate(() => document.querySelector("#how-we-work").scrollIntoView());
await new Promise((r) => setTimeout(r, 1400));
await page.screenshot({ path: process.env.TEMP + "/how-polish.png" });
console.log("errors:", errs.join(" | ") || "(none)");
await browser.close();
