import puppeteer from "puppeteer-core";
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: "new", args: ["--disable-gpu", "--hide-scrollbars"] });
const page = await browser.newPage();
const errs = [];
page.on("pageerror", (e) => errs.push(e.message.slice(0, 160)));

async function shot(w, lang, name) {
  await page.setViewport({ width: w, height: 900 });
  await page.goto("http://localhost:4321/", { waitUntil: "networkidle0" });
  await new Promise((r) => setTimeout(r, 1300));
  if (lang === "en") { await page.click('[data-lang-btn="en"]'); await new Promise((r) => setTimeout(r, 600)); }
  await page.evaluate(() => document.querySelector("#how-we-work").scrollIntoView());
  await new Promise((r) => setTimeout(r, 1600));
  await page.screenshot({ path: process.env.TEMP + "/" + name + ".png" });
}
await shot(1280, "de", "how2-de");
await shot(1280, "en", "how2-en");
await shot(375, "en", "how2-en-375");

// back-to-top dark state at different sections
await page.setViewport({ width: 1280, height: 900 });
await page.goto("http://localhost:4321/", { waitUntil: "networkidle0" });
await new Promise((r) => setTimeout(r, 1300));
async function totAt(sel) {
  await page.evaluate((s) => document.querySelector(s).scrollIntoView({ block: "center" }), sel);
  await new Promise((r) => setTimeout(r, 900));
  return page.evaluate(() => ({
    dark: document.documentElement.classList.contains("tot-dark"),
    cta: document.documentElement.classList.contains("tot-cta"),
    totBg: getComputedStyle(document.querySelector(".tot")).backgroundColor,
  }));
}
console.log("at trips (light):", JSON.stringify(await totAt("#trips")));
console.log("at how (dark):", JSON.stringify(await totAt("#how-we-work")));
console.log("at stats (dark):", JSON.stringify(await totAt(".stats")));
console.log("at cta (lagoon):", JSON.stringify(await totAt(".cta-sec")));
const d = await page.evaluate(() => {
  const sec = document.querySelector("#how-we-work");
  return {
    numerals: sec.querySelectorAll(".step2 .n").length,
    tags: sec.querySelectorAll(".step-fact").length,
    sub: !!sec.querySelector(".how2-sub"),
    bubbles: sec.querySelectorAll(".bubble").length,
    metaNames: [...sec.querySelectorAll(".bubble-meta")].map((m) => m.textContent.trim()),
    ticks: sec.querySelectorAll(".ticks").length,
    reassure: sec.querySelectorAll(".how2-reassure li").length,
    ctaText: sec.querySelector(".how2-wa-btn")?.textContent.replace(/\s+/g, " ").trim(),
    ctaTarget: sec.querySelector(".how2-wa-btn")?.getAttribute("target"),
    photo: !!sec.querySelector(".how2-photo"),
    sw: document.scrollingElement.scrollWidth, iw: window.innerWidth,
  };
});
console.log(JSON.stringify(d));
console.log("errors:", errs.join(" | ") || "(none)");
await browser.close();
