/*
 * Round 2 verification harness (Chrome DevTools Protocol; no extra dependencies).
 *
 * Usage:
 *   node scripts/round2-verify.mjs timeline
 *   node scripts/round2-verify.mjs fonts
 *   node scripts/round2-verify.mjs all
 *
 * Optional env: URL (default http://localhost:4321/), OUT (JSON output path),
 * CHROME (Chrome executable path).
 *
 * `timeline` records per-frame opacity/transform/filter/clip-path for the
 * first 3 seconds after navigation for Hero / mid-page / CTA / Footer reloads,
 * plus event timestamps (DOMContentLoaded, fonts.ready, class changes, load,
 * pageshow, scroll restoration) and any `window.__revealTimeline` events logged
 * by the page itself.
 *
 * `fonts` records computed font sizes at 1280, 1440, 1920, 2560 and 3840px.
 */
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";

const URL = process.env.URL || "http://localhost:4321/";
const OUT = process.env.OUT || join(tmpdir(), `round2-verify-${Date.now()}.json`);
const CHROME = process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const PORT = 9300 + Math.floor(Math.random() * 500);
const mode = process.argv[2] || "all";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function launchChrome() {
  const profile = mkdtempSync(join(tmpdir(), "round2-chrome-"));
  const proc = spawn(
    CHROME,
    [
      "--headless=new",
      `--remote-debugging-port=${PORT}`,
      `--user-data-dir=${profile}`,
      "--no-first-run",
      "--no-default-browser-check",
      "--disable-gpu",
      "--hide-scrollbars",
      "--disable-background-timer-throttling",
      "--disable-renderer-backgrounding",
      "--disable-backgrounding-occluded-windows",
      "about:blank",
    ],
    { stdio: "ignore" }
  );
  return { proc, profile };
}

async function getWsUrl() {
  for (let i = 0; i < 100; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/list`);
      const list = await res.json();
      const page = list.find((t) => t.type === "page");
      if (page && page.webSocketDebuggerUrl) return page.webSocketDebuggerUrl;
    } catch {}
    await sleep(100);
  }
  throw new Error("Chrome debugging endpoint did not start");
}

class CDP {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.handlers = new Map();
    ws.addEventListener("message", (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      } else if (msg.method) {
        for (const fn of this.handlers.get(msg.method) || []) fn(msg.params);
      }
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  on(method, fn) {
    if (!this.handlers.has(method)) this.handlers.set(method, []);
    this.handlers.get(method).push(fn);
  }
  async evaluate(expression, awaitPromise = true) {
    const r = await this.send("Runtime.evaluate", {
      expression,
      awaitPromise,
      returnByValue: true,
    });
    if (r.exceptionDetails) {
      throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    }
    return r.result?.value;
  }
}

function recorderScript(selectors, duration = 3000) {
  const data = JSON.stringify(selectors);
  return `(() => {
  if (window.__round2Recorder) return;
  window.__round2Recorder = true;
  const SELECTORS = ${data}, DURATION = ${duration};
  const t0 = performance.now();
  const tl = window.__tl = {
    url: location.href,
    start: t0,
    events: [],
    frames: [],
    done: false,
  };
  function ev(name, extra) {
    tl.events.push(Object.assign({ t: +(performance.now() - t0).toFixed(2), name }, extra || {}));
  }
  function sampleEl(sel) {
    const el = document.querySelector(sel);
    if (!el) return { sel, missing: true };
    const cs = getComputedStyle(el);
    const wi = el.querySelector('.wi');
    const w = el.querySelector('.w');
    const ws = getComputedStyle(wi || el);
    const wcs = w ? getComputedStyle(w) : cs;
    const fl = el.querySelector('.fl');
    const fcs = fl ? getComputedStyle(fl) : null;
    return {
      sel,
      cls: String(el.className || '').slice(0, 80),
      text: (el.textContent || '').replace(/\\s+/g, ' ').trim().slice(0, 50),
      opacity: cs.opacity,
      transform: cs.transform,
      filter: cs.filter,
      clipPath: cs.clipPath,
      visibility: cs.visibility,
      wi: wi ? {
        transform: ws.transform,
        opacity: ws.opacity,
        filter: ws.filter,
        clipPath: ws.clipPath,
        visibility: ws.visibility,
      } : null,
      w: w ? { clipPath: wcs.clipPath, overflow: wcs.overflow, transform: wcs.transform } : null,
      fl: fcs ? { transform: fcs.transform, opacity: fcs.opacity, filter: fcs.filter } : null,
      rv: el.getAttribute('data-rv'),
      rvRun: el.classList.contains('rv-run'),
      style: el.getAttribute('style') || '',
    };
  }
  let rafCount = 0;
  function rafProbe() { rafCount++; if (rafCount === 1) ev('first-raf'); if (rafCount < 5) requestAnimationFrame(rafProbe); }
  requestAnimationFrame(rafProbe);
  function sample() {
    const t = performance.now() - t0;
    try {
      const entry = { t: +t.toFixed(2), scrollY: Math.round(scrollY), vis: document.visibilityState, items: {} };
      for (const s of SELECTORS) entry.items[s] = sampleEl(s);
      tl.frames.push(entry);
    } catch (err) {
      tl.error = String(err && err.stack || err);
      ev('sample-error', { message: tl.error });
    }
    if (t >= DURATION) {
      tl.done = true;
      ev('recording-end', { rafCount });
      clearInterval(timer);
    }
  }
  const timer = setInterval(sample, 16);
  sample();
  ev('document-start', { readyState: document.readyState, scrollY: Math.round(scrollY), vis: document.visibilityState });
  document.addEventListener('DOMContentLoaded', () => ev('DOMContentLoaded', { scrollY: Math.round(scrollY) }));
  window.addEventListener('load', () => ev('load', { scrollY: Math.round(scrollY) }));
  window.addEventListener('pageshow', (e) => ev('pageshow', { scrollY: Math.round(scrollY), persisted: e.persisted }));
  window.addEventListener('scroll', () => {
    if (tl.events.length < 500) ev('scroll', { scrollY: Math.round(scrollY) });
  }, { passive: true });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => ev('fonts.ready', { scrollY: Math.round(scrollY), status: document.fonts.status }));
  }
  const mo = new MutationObserver(() => {
    const cl = document.documentElement.className;
    if (window.__lastClass !== cl) {
      window.__lastClass = cl;
      ev('html.class', { value: cl, scrollY: Math.round(scrollY) });
    }
  });
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
})();`;
}

const scenarios = [
  {
    name: "hero-reload",
    label: "Reload at top (Hero)",
    selectors: [".hero h1", ".hero .sub", ".hero .badge"],
    beforeReload: null,
  },
  {
    name: "mid-reload",
    label: "Reload at mid-page (Stats/trips)",
    selectors: [".stats p", ".trips h2", ".trips .intro", ".card h3", ".card-price > span"],
    beforeReload: `(() => {
      const el = document.querySelector('.stats') || document.querySelector('.trips');
      const y = el ? el.getBoundingClientRect().top + scrollY - 120 : 1400;
      if (window.__lenis) window.__lenis.scrollTo(y, { immediate: true });
      else window.scrollTo(0, y);
    })()`,
  },
  {
    name: "cta-reload",
    label: "Reload at CTA",
    selectors: [".cta-sec h2", ".cta-sub", ".cta-sec .micro"],
    beforeReload: `(() => {
      const el = document.querySelector('.cta-sec');
      const y = el ? el.getBoundingClientRect().top + scrollY - 80 : 0;
      if (window.__lenis) window.__lenis.scrollTo(y, { immediate: true });
      else window.scrollTo(0, y);
    })()`,
  },
  {
    name: "footer-reload",
    label: "Reload at Footer bottom",
    selectors: [".ft-col h3", ".ft-col a", ".ft-legal p", ".ft-word"],
    beforeReload: `(() => {
      const y = document.documentElement.scrollHeight - innerHeight;
      if (window.__lenis) window.__lenis.scrollTo(y, { immediate: true });
      else window.scrollTo(0, y);
    })()`,
  },
];

async function runTimeline(cdp) {
  const results = [];
  for (const sc of scenarios) {
    const inj = await cdp.send("Page.addScriptToEvaluateOnNewDocument", {
      source: recorderScript(sc.selectors, 3000),
    });
    // load fresh page first
    await cdp.send("Page.navigate", { url: URL });
    await sleep(1800);
    try { await cdp.send("Page.bringToFront"); } catch {}
    if (sc.beforeReload) {
      await cdp.evaluate(sc.beforeReload);
      await sleep(700);
    }
    const before = await cdp.evaluate(`({ scrollY: Math.round(scrollY), y: Math.round(document.querySelector('${sc.selectors[0]}')?.getBoundingClientRect().top ?? -1) })`);
    await cdp.send("Page.reload", { ignoreCache: true });
    await sleep(3800);
    const tl = await cdp.evaluate("window.__tl || null");
    results.push({ name: sc.name, label: sc.label, selectors: sc.selectors, before, timeline: tl });
    await cdp.send("Page.removeScriptToEvaluateOnNewDocument", { identifier: inj.identifier });
  }
  return results;
}

const FONT_SELECTORS = {
  heroTitle: [".hero h1", ".travel-hero-copy h1", "h1"],
  heroParagraph: [".hero .sub", ".travel-hero .sub", ".sub"],
  navLink: [".links a", "nav a"],
  cardTitle: [".card h3", ".trips .card h3"],
  cardPrice: [".card-price > span", ".card-price", ".trip-price"],
  footerLegal: [".ft-legal", ".ft-legal p"],
  routeStepH3: [".route-step h3"],
  routeStepP: [".route-step p"],
};

async function runFonts(cdp) {
  await cdp.send("Page.navigate", { url: URL });
  await sleep(1800);
  const widths = [1280, 1440, 1920, 2560, 3840];
  const out = {};
  for (const w of widths) {
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: w,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await sleep(350);
    out[w] = await cdp.evaluate(`(() => {
      const sels = ${JSON.stringify(FONT_SELECTORS)};
      const res = { innerWidth, scrollWidth: document.documentElement.scrollWidth, root: getComputedStyle(document.documentElement).fontSize, container: null, values: {} };
      const wrap = document.querySelector('.wrap');
      if (wrap) res.container = Math.round(wrap.getBoundingClientRect().width * 100) / 100;
      for (const [key, list] of Object.entries(sels)) {
        let el = null, sel = null;
        for (const s of list) { el = document.querySelector(s); if (el) { sel = s; break; } }
        if (!el) { res.values[key] = null; continue; }
        const cs = getComputedStyle(el);
        res.values[key] = { sel, fontSize: cs.fontSize, lineHeight: cs.lineHeight, family: cs.fontFamily.split(',')[0] };
      }
      const img = document.querySelector('.trips .card .photo');
      const h3 = document.querySelector('.trips .card h3');
      res.cardRatio = img && h3 ? +(h3.getBoundingClientRect().height / img.getBoundingClientRect().width).toFixed(4) : null;
      return res;
    })()`);
  }
  return out;
}


/* ======================= Round 3 extensions ======================= */

const scrollBottomExpr = `(() => {
  const y = document.documentElement.scrollHeight - innerHeight;
  if (window.__lenis) window.__lenis.scrollTo(y, { immediate: true });
  else window.scrollTo(0, y);
  return Math.round(y);
})()`;

const scrollCtaExpr = `(() => {
  const el = document.querySelector('.cta-sec');
  const y = el ? el.getBoundingClientRect().top + scrollY - 80 : 0;
  if (window.__lenis) window.__lenis.scrollTo(y, { immediate: true });
  else window.scrollTo(0, y);
  return Math.round(y);
})()`;

function parseMatrixY(t) {
  if (!t || t === "none") return 0;
  const m = String(t).match(/matrix\(([^)]+)\)/);
  if (m) {
    const p = m[1].split(",").map(Number);
    return Number.isFinite(p[5]) ? p[5] : 0;
  }
  const m3 = String(t).match(/matrix3d\(([^)]+)\)/);
  if (m3) {
    const p = m3[1].split(",").map(Number);
    return Number.isFinite(p[13]) ? p[13] : 0;
  }
  return 0;
}

function parseFooterTimeline(selectors, tl) {
  const frames = tl?.frames || [];
  const out = {};
  for (const sel of selectors) {
    const samples = [];
    let hasWord = false;
    for (const f of frames) {
      const it = f.items?.[sel];
      if (!it || it.missing) continue;
      if (it.wi || it.fl) hasWord = true;
      const tr = it.wi?.transform || it.fl?.transform || it.transform;
      samples.push({ t: f.t, y: parseMatrixY(tr), op: parseFloat(it.opacity) });
    }
    if (!samples.length) { out[sel] = { missing: true }; continue; }
    const yVals = samples.map((x) => x.y);
    const opVals = samples.map((x) => x.op);
    const yMax = Math.max(...yVals), yMin = Math.min(...yVals);
    const opMin = Math.min(...opVals), opMax = Math.max(...opVals);
    const useY = hasWord && yMax > 0.05 && Math.abs(yVals[yVals.length - 1]) < 0.05;
    const prop = useY ? "y" : "op";
    let v0, v1, startIdx = -1, endIdx = -1;
    if (useY) {
      v0 = yMax; v1 = yVals[yVals.length - 1];
      // hidden plateau ends at the last sample still at yMax; start = first frame after it that leaves the plateau
      let maxIdx = -1;
      for (let i = 0; i < samples.length; i++) if (Math.abs(samples[i].y - v0) <= 0.01) maxIdx = i;
      for (let i = maxIdx + 1; i < samples.length; i++) {
        if (Math.abs(samples[i].y - v0) > 0.02) { startIdx = i; break; }
      }
      if (startIdx >= 0) {
        for (let i = startIdx; i < samples.length; i++) {
          if (Math.abs(samples[i].y - v1) <= 0.0005) {
            let stays = true;
            for (let j = i + 1; j < samples.length; j++) if (Math.abs(samples[j].y - v1) > 0.05) { stays = false; break; }
            if (stays) { endIdx = i; break; }
          }
        }
      }
    } else {
      v0 = opMin; v1 = opVals[opVals.length - 1];
      let minIdx = -1;
      for (let i = 0; i < samples.length; i++) if (Math.abs(samples[i].op - v0) <= 0.002) minIdx = i;
      for (let i = minIdx + 1; i < samples.length; i++) {
        if (Math.abs(samples[i].op - v0) > 0.004) { startIdx = i; break; }
      }
      if (startIdx >= 0) {
        for (let i = startIdx; i < samples.length; i++) {
          if (Math.abs(samples[i].op - v1) <= 0.0005) {
            let stays = true;
            for (let j = i + 1; j < samples.length; j++) if (Math.abs(samples[j].op - v1) > 0.01) { stays = false; break; }
            if (stays) { endIdx = i; break; }
          }
        }
      }
    }
    const startT = startIdx >= 0 ? samples[startIdx].t : null;
    const endT = endIdx >= 0 ? samples[endIdx].t : null;
    const moved = startIdx >= 0;
    const settled = endIdx >= 0;
    const rehidden = endIdx >= 0 ? samples.slice(endIdx).some((x) => Math.abs(x[prop] - v1) > (prop === "y" ? 0.05 : 0.01)) : false;
    const keyframes = [];
    let lastK = -999;
    for (let i = 0; i < samples.length; i++) {
      const s = samples[i];
      if (i === 0 || i === samples.length - 1 || i === startIdx || i === endIdx || s.t - lastK >= 80) {
        keyframes.push({ t: +s.t.toFixed(1), y: +s.y.toFixed(2), op: +s.op.toFixed(3) });
        lastK = s.t;
      }
    }
    out[sel] = {
      prop,
      hidden: +v0.toFixed(3),
      final: +v1.toFixed(3),
      opacityFinal: +samples[samples.length - 1].op.toFixed(3),
      transformHidden: +yMax.toFixed(3),
      transformFinal: +yVals[yVals.length - 1].toFixed(3),
      moved,
      settled,
      startT: startT != null ? +startT.toFixed(1) : null,
      endT: endT != null ? +endT.toFixed(1) : null,
      durationMs: startT != null && endT != null ? +(endT - startT).toFixed(1) : null,
      rehidden,
      sampleFrames: samples.length,
      keyframes,
    };
  }
  return out;
}

function summarizeFooterTimeline(sc, vp, label) {
  const parsed = parseFooterTimeline(sc.selectors, sc.timeline);
  const vals = Object.values(parsed).filter((v) => !v.missing);
  const moved = vals.filter((v) => v.moved).length;
  const settled = vals.filter((v) => v.settled).length;
  const rehidden = vals.filter((v) => v.rehidden).length;
  const durations = vals.filter((v) => v.durationMs != null).map((v) => v.durationMs);
  const out = {
    viewport: vp,
    scenario: label,
    total: vals.length,
    moved,
    settled,
    rehidden,
    minDurationMs: durations.length ? Math.min(...durations) : null,
    maxDurationMs: durations.length ? Math.max(...durations) : null,
    items: parsed,
  };
  console.log(`footer ${vp} ${label}: moved=${moved}/${vals.length} settled=${settled}/${vals.length} rehidden=${rehidden} durations=${durations.length ? Math.round(Math.min(...durations)) + "-" + Math.round(Math.max(...durations)) + "ms" : "n/a"}`);
  for (const [sel, v] of Object.entries(parsed)) {
    if (v.missing) { console.log(`   ${sel}: MISSING`); continue; }
    console.log(`   ${sel}: ${v.prop} ${v.hidden} -> ${v.final} start=${v.startT != null ? v.startT.toFixed(0) : "-"} end=${v.endT != null ? v.endT.toFixed(0) : "-"} dur=${v.durationMs != null ? v.durationMs.toFixed(0) : "-"}ms moved=${v.moved} settled=${v.settled}${v.rehidden ? " REHIDDEN" : ""}`);
  }
  return out;
}

async function runFooter(cdp) {
  const selectors = [
    ".ft-brand p", ".ft-brand .logo", ".ft-social a", ".ft-col h3", ".ft-col a",
    ".ft-trust > span", ".ft-legal p", ".ft-legal-links a", ".ft-word", ".ft-word-sub",
  ];
  const viewports = [
    { name: "desktop-1920x1080", width: 1920, height: 1080 },
    { name: "mobile-390x844", width: 390, height: 844 },
  ];
  const out = [];
  for (const vp of viewports) {
    await cdp.send("Emulation.setDeviceMetricsOverride", { width: vp.width, height: vp.height, deviceScaleFactor: 1, mobile: false });

    // 1. fresh load, scroll down to the end
    await cdp.send("Page.navigate", { url: URL });
    await sleep(2200);
    await cdp.evaluate(recorderScript(selectors, 2800));
    await cdp.evaluate(scrollBottomExpr);
    await sleep(3000);
    let tl = await cdp.evaluate("window.__tl || null");
    out.push(summarizeFooterTimeline({ selectors, timeline: tl }, vp.name, "fresh-scroll-to-end"));

    // 2. reload while scrolled to the CTA, then scroll to the footer
    await cdp.send("Page.navigate", { url: URL });
    await sleep(1800);
    await cdp.evaluate(scrollCtaExpr);
    await sleep(600);
    let inj = await cdp.send("Page.addScriptToEvaluateOnNewDocument", { source: recorderScript(selectors, 6500) });
    await cdp.send("Page.reload", { ignoreCache: true });
    await sleep(2400);
    await cdp.evaluate(scrollBottomExpr);
    await sleep(3400);
    tl = await cdp.evaluate("window.__tl || null");
    await cdp.send("Page.removeScriptToEvaluateOnNewDocument", { identifier: inj.identifier });
    out.push(summarizeFooterTimeline({ selectors, timeline: tl }, vp.name, "reload-at-cta-then-footer"));

    // 3. reload while at the footer
    await cdp.send("Page.navigate", { url: URL });
    await sleep(1600);
    await cdp.evaluate(scrollBottomExpr);
    await sleep(700);
    inj = await cdp.send("Page.addScriptToEvaluateOnNewDocument", { source: recorderScript(selectors, 5000) });
    await cdp.send("Page.reload", { ignoreCache: true });
    await sleep(5400);
    tl = await cdp.evaluate("window.__tl || null");
    await cdp.send("Page.removeScriptToEvaluateOnNewDocument", { identifier: inj.identifier });
    out.push(summarizeFooterTimeline({ selectors, timeline: tl }, vp.name, "reload-at-footer"));

    // 4. scroll back up and down again
    await cdp.send("Page.navigate", { url: URL });
    await sleep(2200);
    await cdp.evaluate(recorderScript(selectors, 5200));
    await cdp.evaluate(scrollBottomExpr);
    await sleep(1800);
    await cdp.evaluate(`(() => { const y = Math.round((document.documentElement.scrollHeight - innerHeight) * 0.5); if (window.__lenis) window.__lenis.scrollTo(y, { immediate: true }); else window.scrollTo(0, y); })()`);
    await sleep(800);
    await cdp.evaluate(scrollBottomExpr);
    await sleep(2200);
    tl = await cdp.evaluate("window.__tl || null");
    out.push(summarizeFooterTimeline({ selectors, timeline: tl }, vp.name, "scroll-up-and-down"));
  }
  return out;
}

const HERO_METRICS_EXPR = `(() => {
  const q = (s) => document.querySelector(s);
  const rect = (el) => {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { top: +r.top.toFixed(1), bottom: +r.bottom.toFixed(1), left: +r.left.toFixed(1), right: +r.right.toFixed(1), width: +r.width.toFixed(1), height: +r.height.toFixed(1) };
  };
  const hero = q('.hero'), media = q('.travel-hero-media'), img = media ? media.querySelector('img') : null;
  const h1 = q('.hero h1'), sub = q('.hero .sub'), cta = q('.hero .cta');
  const ma = media ? getComputedStyle(media, '::after') : null;
  const ha = hero ? getComputedStyle(hero, '::after') : null;
  const imgCS = img ? getComputedStyle(img) : null;
  const heroR = rect(hero), mediaR = rect(media), imgR = rect(img), h1R = rect(h1), subR = rect(sub), ctaR = rect(cta);
  const heroBg = hero ? getComputedStyle(hero).backgroundColor : null;
  const firstColor = (bg) => { const m = String(bg || '').match(/rgba?\\([^)]+\\)/); return m ? m[0] : null; };
  const overlayBottomColor = ma ? firstColor(ma.backgroundImage) : null;
  const norm = (c) => String(c || '').replace(/\\s+/g, '');
  const checks = {
    mediaMatchesImage: !!(mediaR && imgR && Math.abs(mediaR.top - imgR.top) < 0.5 && Math.abs(mediaR.bottom - imgR.bottom) < 0.5 && Math.abs(mediaR.height - imgR.height) < 0.5),
    overlayPseudoExists: !!(ma && ma.content && ma.content !== 'none'),
    overlayHeightEqualsMedia: !!(ma && mediaR && Math.abs(parseFloat(ma.height) - mediaR.height) < 0.5),
    overlayAnchoredToMedia: !!(ma && mediaR && Math.abs(parseFloat(ma.height) - mediaR.height) < 0.5 && ma.top === '0px'),
    heroAfterDisabled: !!(ha && ha.content === 'none'),
    overlayStartsInkMatchesHeroBg: !!(overlayBottomColor && heroBg && norm(overlayBottomColor) === norm(heroBg)),
    imageCropUnchanged: !!(imgCS && imgCS.objectFit === 'cover' && imgCS.objectPosition === '60% 50%'),
    textInsideHero: !!(heroR && h1R && subR && ctaR && h1R.top >= heroR.top && h1R.bottom <= heroR.bottom + 0.5 && subR.bottom <= heroR.bottom + 0.5 && ctaR.bottom <= heroR.bottom + 0.5),
  };
  return {
    viewport: { w: innerWidth, h: innerHeight },
    hero: heroR, media: mediaR, img: imgR, h1: h1R, sub: subR, cta: ctaR,
    heroBg,
    h1FontSize: h1 ? getComputedStyle(h1).fontSize : null,
    imgStyle: imgCS ? { objectFit: imgCS.objectFit, objectPosition: imgCS.objectPosition } : null,
    heroAfter: ha ? { content: ha.content, height: ha.height, inset: ha.inset } : null,
    mediaAfter: ma ? { content: ma.content, top: ma.top, bottom: ma.bottom, height: ma.height, inset: ma.inset, backgroundImage: ma.backgroundImage } : null,
    checks,
    allChecksPass: Object.values(checks).every(Boolean),
  };
})()`;

async function seamCheck(file, metrics) {
  const { data, info } = await sharp(file).raw().toBuffer({ resolveWithObject: true });
  const { width, height, channels } = info;
  const y = Math.round(metrics.img.bottom);
  const textRects = [metrics.h1, metrics.sub, metrics.cta].filter((r) => r && r.top <= y && r.bottom >= y);
  const candidates = [0.01, 0.02, 0.04, 0.5, 0.96, 0.98, 0.99].map((f) => Math.round(width * f));
  let cols = candidates.filter((x) => x >= 0 && x < width && !textRects.some((r) => x >= r.left - 2 && x <= r.right + 2));
  if (!cols.length) cols = [Math.max(0, Math.round(width * 0.01)), Math.min(width - 1, Math.round(width * 0.99))];
  const colsUniq = [...new Set(cols)];
  const diffs = [];
  const samples = [];
  for (const x of colsUniq) {
    for (let c = 0; c < Math.min(3, channels); c++) {
      const a = data[((y - 2) * width + x) * channels + c];
      const b = data[((Math.min(height - 1, y + 2)) * width + x) * channels + c];
      diffs.push(Math.abs(a - b));
    }
    const idxA = ((y - 2) * width + x) * channels;
    const idxB = ((Math.min(height - 1, y + 2)) * width + x) * channels;
    samples.push({ x, above: [data[idxA], data[idxA + 1], data[idxA + 2]], below: [data[idxB], data[idxB + 1], data[idxB + 2]] });
  }
  const maxDiff = diffs.length ? Math.max(...diffs) : null;
  const meanDiff = diffs.length ? +(diffs.reduce((a, b) => a + b, 0) / diffs.length).toFixed(2) : null;
  return { y, columns: colsUniq, maxChannelDiff: maxDiff, meanChannelDiff: meanDiff, seamless: maxDiff != null && maxDiff <= 4, samples };
}

const shotsDir = process.env.SHOTS_DIR || "round3-shots";

async function capture(cdp, name, clip) {
  const params = { format: "png" };
  if (clip) params.clip = { ...clip, scale: 1 };
  const shot = await cdp.send("Page.captureScreenshot", params);
  const file = join(shotsDir, name);
  writeFileSync(file, Buffer.from(shot.data, "base64"));
  return file.replace(/\\/g, "/");
}

async function runHero(cdp) {
  mkdirSync(shotsDir, { recursive: true });
  const widths = [360, 390, 768, 1024, 1440, 1920, 2560];
  const out = {};
  for (const w of widths) {
    const h = w <= 430 ? 844 : 900;
    await cdp.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: false });
    await cdp.send("Page.navigate", { url: URL });
    await sleep(2300);
    await cdp.evaluate(`(() => { const p = document.getElementById('font-debug'); if (p) p.remove(); })()`);
    const metrics = await cdp.evaluate(HERO_METRICS_EXPR);
    const file = await capture(cdp, `hero-${w}.png`);
    const seam = await seamCheck(file, metrics);
    out[w] = { ...metrics, screenshot: file, seam };
    console.log(`hero ${w}px: img=${metrics.img.top}-${metrics.img.bottom} media=${metrics.media.top}-${metrics.media.bottom} overlayH=${metrics.mediaAfter?.height} seamMaxDiff=${seam.maxChannelDiff} seamless=${seam.seamless} checks=${metrics.allChecksPass ? "PASS" : JSON.stringify(metrics.checks)}`);
  }
  return out;
}

function summarizeHeroAdaptive(m) {
  return {
    hero: m.hero, img: m.img, media: m.media, h1: m.h1, sub: m.sub, cta: m.cta,
    mediaAfter: m.mediaAfter, checks: m.checks, allChecksPass: m.allChecksPass,
    h1FontSize: m.h1FontSize, heroBg: m.heroBg,
  };
}

async function runHeroAdaptive(cdp) {
  mkdirSync(shotsDir, { recursive: true });
  const out = [];
  for (const w of [390, 1440]) {
    const h = w <= 430 ? 844 : 900;
    await cdp.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: false });
    await cdp.send("Page.navigate", { url: URL });
    await sleep(2300);
    await cdp.evaluate(`(() => { const p = document.getElementById('font-debug'); if (p) p.remove(); })()`);
    const base = await cdp.evaluate(HERO_METRICS_EXPR);
    await cdp.evaluate(`(() => { const b = document.querySelector('[data-lang-btn="de"]'); if (b) b.click(); })()`);
    await sleep(1000);
    const de = await cdp.evaluate(HERO_METRICS_EXPR);
    const deShot = await capture(cdp, `hero-${w}-de.png`);
    await cdp.evaluate(`(() => { const r = document.documentElement; r.style.setProperty('--font-heading', '"Zodiak", Georgia, serif'); r.style.setProperty('--lh-factor', '1.12'); if (window.__resplitAll) window.__resplitAll(false); if (window.gsap && window.gsap.ScrollTrigger) window.gsap.ScrollTrigger.refresh(); })()`);
    await sleep(900);
    const font = await cdp.evaluate(HERO_METRICS_EXPR);
    const fontShot = await capture(cdp, `hero-${w}-font.png`);
    const row = { width: w, base: summarizeHeroAdaptive(base), de: summarizeHeroAdaptive(de), font: summarizeHeroAdaptive(font), screenshots: { de: deShot, font: fontShot } };
    out.push(row);
    console.log(`hero-adaptive ${w}px: base=${base.allChecksPass ? "PASS" : "FAIL"} de=${de.allChecksPass ? "PASS" : "FAIL"} font=${font.allChecksPass ? "PASS" : "FAIL"} imgH base/de/font=${base.img.height}/${de.img.height}/${font.img.height} overlayH=${base.mediaAfter?.height}/${de.mediaAfter?.height}/${font.mediaAfter?.height}`);
  }
  return out;
}

const HEADER_METRICS_EXPR = `(() => {
  const q = (s) => document.querySelector(s);
  const rect = (el) => {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { top: +r.top.toFixed(1), bottom: +r.bottom.toFixed(1), left: +r.left.toFixed(1), right: +r.right.toFixed(1), width: +r.width.toFixed(1), height: +r.height.toFixed(1) };
  };
  const header = q('header'), bar = q('.bar'), logo = q('header .logo'), right = q('header .right');
  const menuBtn = q('header .menu-btn'), langBtn = q('header .lang-toggle button');
  const logoWord = q('header .logo .word'), logoSub = q('header .logo .word-sub');
  const cs = (el) => (el ? getComputedStyle(el) : null);
  const bcs = cs(bar), lcs = cs(logo), rcs = cs(right);
  const mobile = innerWidth <= 767;
  const headerR = rect(header), barR = rect(bar), logoR = rect(logo), rightR = rect(right);
  const checks = {
    singleBarOnMobile: mobile ? (bcs.backgroundColor !== 'rgba(0, 0, 0, 0)' && bcs.backdropFilter !== 'none' && bcs.gap === '0px' && lcs.backgroundColor === 'rgba(0, 0, 0, 0)' && rcs.backgroundColor === 'rgba(0, 0, 0, 0)') : true,
    splitIslandsOnTabletDesktop: !mobile ? (bcs.backgroundColor === 'rgba(0, 0, 0, 0)' && bcs.gap === '8px' && lcs.backgroundColor === 'rgba(16, 42, 44, 0.8)' && rcs.backgroundColor === 'rgba(16, 42, 44, 0.8)' && lcs.backdropFilter === 'blur(10px)' && rcs.backdropFilter === 'blur(10px)') : true,
    childrenInsideBar: !!(barR && logoR && rightR && logoR.left >= barR.left - 0.5 && rightR.right <= barR.right + 0.5 && logoR.top >= barR.top - 0.5 && logoR.bottom <= barR.bottom + 0.5 && rightR.top >= barR.top - 0.5 && rightR.bottom <= barR.bottom + 0.5),
    sameHeightRow: !!(headerR && logoR && rightR && Math.abs(logoR.top - headerR.top) < 0.5 && Math.abs(logoR.bottom - headerR.bottom) < 0.5 && Math.abs(rightR.top - headerR.top) < 0.5 && Math.abs(rightR.bottom - headerR.bottom) < 0.5),
    noLogoWrap: !!(logoWord && logoSub && logoWord.getClientRects().length === 1 && logoSub.getClientRects().length === 1),
    noOverlap: !!(logoR && rightR && logoR.right <= rightR.left + 0.5),
    noHorizontalOverflow: document.documentElement.scrollWidth <= innerWidth + 1,
  };
  return {
    viewport: { w: innerWidth, h: innerHeight },
    mobile,
    header: headerR, bar: barR, logo: logoR, right: rightR,
    barStyle: { background: bcs.backgroundColor, backdropFilter: bcs.backdropFilter, borderRadius: bcs.borderRadius, gap: bcs.gap, padding: bcs.padding, maxWidth: bcs.maxWidth },
    logoStyle: { background: lcs.backgroundColor, backdropFilter: lcs.backdropFilter, borderRadius: lcs.borderRadius, padding: lcs.padding, textWrap: lcs.whiteSpace },
    rightStyle: { background: rcs.backgroundColor, backdropFilter: rcs.backdropFilter, borderRadius: rcs.borderRadius, padding: rcs.padding, marginLeft: rcs.marginLeft },
    menuBtn: menuBtn ? { rect: rect(menuBtn), display: cs(menuBtn).display } : null,
    langBtn: langBtn ? { rect: rect(langBtn) } : null,
    logoWord: logoWord ? { rect: rect(logoWord), lines: logoWord.getClientRects().length } : null,
    logoSub: logoSub ? { rect: rect(logoSub), lines: logoSub.getClientRects().length } : null,
    checks,
    allChecksPass: Object.values(checks).every(Boolean),
  };
})()`;

async function runHeader(cdp) {
  mkdirSync(shotsDir, { recursive: true });
  const widths = [320, 360, 390, 430, 768, 1024, 1440];
  const out = {};
  for (const w of widths) {
    const h = w <= 430 ? 844 : 900;
    await cdp.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: false });
    await cdp.send("Page.navigate", { url: URL });
    await sleep(2300);
    await cdp.evaluate(`(() => { const p = document.getElementById('font-debug'); if (p) p.remove(); })()`);
    const metrics = await cdp.evaluate(HEADER_METRICS_EXPR);
    const file = await capture(cdp, `header-${w}.png`, { x: 0, y: 0, width: w, height: Math.min(h, 140) });
    out[w] = { ...metrics, screenshot: file };
    console.log(`header ${w}px: mode=${metrics.mobile ? "mobile" : "tablet/desktop"} barBg=${metrics.barStyle.background} gap=${metrics.barStyle.gap} logoBg=${metrics.logoStyle.background} rightBg=${metrics.rightStyle.background} logo=${metrics.logo.left}-${metrics.logo.right} right=${metrics.right.left}-${metrics.right.right} lang=${metrics.langBtn?.rect.width}x${metrics.langBtn?.rect.height} menu=${metrics.menuBtn?.rect.width}x${metrics.menuBtn?.rect.height} checks=${metrics.allChecksPass ? "PASS" : JSON.stringify(metrics.checks)}`);
  }
  // mobile menu open/close + language toggle function check at 390
  await cdp.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: false });
  await cdp.send("Page.navigate", { url: URL });
  await sleep(2000);
  const interactions = await cdp.evaluate(`(async () => {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const btn = document.querySelector('.menu-btn'), menu = document.getElementById('menu'), close = menu && menu.querySelector('.menu-close');
    const res = {};
    if (btn && menu && close) {
      btn.click(); await sleep(350);
      res.menuOpened = menu.classList.contains('open') && menu.getAttribute('aria-hidden') === 'false' && btn.getAttribute('aria-expanded') === 'true';
      close.click(); await sleep(450);
      res.menuClosed = !menu.classList.contains('open') && menu.getAttribute('aria-hidden') === 'true';
    }
    const de = document.querySelector('header [data-lang-btn="de"]');
    if (de) {
      de.click(); await sleep(300);
      res.langDe = document.documentElement.lang === 'de' && (document.querySelector('header [data-lang-btn="de"]')?.getAttribute('aria-pressed') === 'true');
      const en = document.querySelector('header [data-lang-btn="en"]');
      if (en) { en.click(); await sleep(300); }
      res.langBackEn = document.documentElement.lang === 'en';
    }
    return res;
  })()`);
  console.log(`header interactions: ${JSON.stringify(interactions)}`);
  return { widths: out, interactions };
}


const { proc, profile } = launchChrome();
try {
  const wsUrl = await getWsUrl();
  const ws = new WebSocket(wsUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener("open", resolve, { once: true });
    ws.addEventListener("error", reject, { once: true });
  });
  const cdp = new CDP(ws);
  await cdp.send("Page.enable");
  await cdp.send("Runtime.enable");
  try { await cdp.send("Page.bringToFront"); } catch {}
  try { await cdp.send("Emulation.setFocusEmulationEnabled", { enabled: true }); } catch {}
  await cdp.send("Emulation.setDeviceMetricsOverride", {
    width: 1440,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
  });
  const result = { url: URL, timestamp: new Date().toISOString() };
  if (mode === "fonts" || mode === "all") result.fonts = await runFonts(cdp);
  if (mode === "timeline" || mode === "all") result.timeline = await runTimeline(cdp);
  if (mode === "footer" || mode === "all") result.footer = await runFooter(cdp);
  if (mode === "hero" || mode === "all") result.hero = await runHero(cdp);
  if (mode === "hero-adaptive" || mode === "all") result.heroAdaptive = await runHeroAdaptive(cdp);
  if (mode === "header" || mode === "all") result.header = await runHeader(cdp);
  writeFileSync(OUT, JSON.stringify(result, null, 2));
  console.log(`Wrote ${OUT}`);
  if (result.fonts) {
    for (const [w, data] of Object.entries(result.fonts)) {
      console.log(`${w}px: container=${data.container} root=${data.root} ` + Object.entries(data.values).filter(([, v]) => v).map(([k, v]) => `${k}=${v.fontSize}`).join(" "));
    }
  }
  if (result.timeline) {
    for (const sc of result.timeline) {
      const tl = sc.timeline;
      if (!tl) { console.log(`${sc.name}: NO TIMELINE`); continue; }
      const frames = tl.frames;
      const first = frames[0], mid = frames[Math.floor(frames.length / 2)], last = frames[frames.length - 1];
      const distinct = (sel, prop) => new Set(frames.map(f => {
        const it = f.items[sel]; if (!it) return "missing";
        if (prop === "wi") return it.wi ? it.wi.transform : "none";
        if (prop === "fl") return it.fl ? it.fl.transform : "none";
        return it[prop];
      })).size;
      const summary = sc.selectors.map(sel => `${sel}:[${["opacity", "transform", "filter", "wi", "fl"].map(p => `${p}=${distinct(sel, p)}`).join(",")}]`).join(" ");
      console.log(`${sc.name}: before=${JSON.stringify(sc.before)} startScroll=${first?.scrollY} midScroll=${mid?.scrollY} endScroll=${last?.scrollY} frames=${frames.length} ${summary}`);
      const evNames = tl.events.map(e => `${e.t.toFixed(0)}:${e.name}${e.scrollY !== undefined ? '@' + e.scrollY : ''}`).join(" ");
      console.log(`  events: ${evNames}`);
    }
  }
  ws.close();
} finally {
  try { proc.kill(); } catch {}
  await sleep(300);
  try { rmSync(profile, { recursive: true, force: true }); } catch {}
}
