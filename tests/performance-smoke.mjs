import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const siteUrl = process.env.SITE_URL ?? "https://web-iota-neon-58.vercel.app";
const origin = new URL(siteUrl).origin;
const routes = ["/", "/catalog", "/live", "/promotions", "/promotions/city-vip", "/game/bonus-sweet-bonanza", "/game/sweet-bonanza-home"];
const seoTitles = new Set();
const seoDescriptions = new Set();
const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.CHROME_EXECUTABLE_PATH || undefined
});

try {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1
  });

  for (const route of routes) {
    const page = await context.newPage();
    const prefetchRequests = [];
    page.on("request", (request) => {
      try {
        const url = new URL(request.url());
        if (url.searchParams.has("_rsc")) prefetchRequests.push(url.pathname);
      } catch {
        // Ignore non-URL browser requests.
      }
    });
    await page.addInitScript(() => {
      window.__eventTimingEntries = [];
      try {
        const observer = new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            if (entry.entryType === "event") {
              window.__eventTimingEntries.push({
                name: entry.name,
                duration: entry.duration,
                interactionId: entry.interactionId || 0
              });
            }
          }
        });
        observer.observe({ type: "event", buffered: true, durationThreshold: 16 });
      } catch {
        window.__eventTimingSupported = false;
      }
    });

    const response = await page.goto(new URL(route, origin).href, { waitUntil: "domcontentloaded" });
    if (!response || response.status() !== 200) {
      throw new Error(`${route} returned ${response?.status() ?? "no response"}`);
    }
    if (route === "/") {
      const sessionResponse = await page.request.get(new URL("/api/auth/session", origin).href);
      if (sessionResponse.status() !== 200) {
        throw new Error(`Unauthenticated NextAuth session endpoint returned ${sessionResponse.status()}; expected 200`);
      }
    }
    await page.locator("main").first().waitFor({ state: "visible" });
    const metadata = await page.evaluate(() => ({
      title: document.title.trim(),
      description: document.querySelector('meta[name="description"]')?.getAttribute("content")?.trim() || ""
    }));
    if (!metadata.title) throw new Error(`${route} is missing a document title`);
    if (metadata.description.length < 70 || metadata.description.length > 160) {
      throw new Error(`${route} meta description length is ${metadata.description.length}; expected 70–160 characters`);
    }
    if (seoTitles.has(metadata.title)) throw new Error(`${route} has duplicate title: ${metadata.title}`);
    if (seoDescriptions.has(metadata.description)) throw new Error(`${route} has duplicate meta description`);
    seoTitles.add(metadata.title);
    seoDescriptions.add(metadata.description);
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(1500);
    if (prefetchRequests.length > 0) {
      throw new Error(`${route} prefetched ${prefetchRequests.length} routes during first load: ${prefetchRequests.join(", ")}`);
    }

    if (route === "/catalog" || route === "/live") {
      const html = await response.text();
      if (!/class="[^"]*is-visible[^"]*slotcity-hero-card-primary/.test(html)) {
        throw new Error(`${route} first-screen hero must be visible in server-rendered HTML`);
      }
    }

    if (route === "/") {
      const hero = page.locator("img.slotcity-hero-slider-image").first();
      await hero.waitFor({ state: "attached" });
      const fetchPriority = await hero.getAttribute("fetchpriority");
      if (fetchPriority !== "high") {
        throw new Error(`Homepage LCP hero image must use fetchpriority=high; found ${fetchPriority ?? "missing"}`);
      }

      const promoPreloads = await page.locator('link[rel="preload"][as="image"]').evaluateAll((links) =>
        links.map((link) => link.getAttribute("href") || "").filter((href) =>
          /welcome_pack|bonus_machine|wheel_of_fortune|city_vip/.test(href)
        )
      );
      if (promoPreloads.length > 0) {
        throw new Error(`Off-screen promotion slides were preloaded: ${promoPreloads.join(", ")}`);
      }

      const logoSrc = await page.locator("img.slotcity-logo").getAttribute("src");
      if (logoSrc?.includes("/slotcity/brand/logo.png")) {
        throw new Error("Header logo is served as its original full-size PNG instead of a responsive Next Image");
      }
    }

    await page.locator('button[aria-label="Menu"]').click();
    await page.locator(".slotcity-sidebar.is-open").waitFor({ state: "visible" });
    await page.locator(".slotcity-sidebar-close").click();
    await page.waitForTimeout(100);

    if (route === "/") {
      const trackedReveal = page.locator('[data-slotcity-reveal][data-track-event]').last();
      const initiallyVisible = await trackedReveal.evaluate((element) =>
        element.classList.contains("is-visible")
      );
      if (initiallyVisible) {
        throw new Error("The last tracked reveal should remain deferred until it approaches the viewport");
      }
      await trackedReveal.scrollIntoViewIfNeeded();
      await trackedReveal.waitFor({ state: "visible" });
      await page.waitForFunction((element) => element.classList.contains("is-visible"), await trackedReveal.elementHandle());
      const tracked = await trackedReveal.getAttribute("data-view-tracked");
      if (tracked !== "true") {
        throw new Error("Reveal observer did not dispatch the lower section's trackView event");
      }
    }

    const timing = await page.evaluate(() => ({
      supported: window.__eventTimingSupported !== false,
      entries: window.__eventTimingEntries || []
    }));
    if (!timing.supported || timing.entries.length === 0) {
      throw new Error(`${route} did not record a real Event Timing interaction`);
    }
    const interactions = timing.entries.filter((entry) => entry.interactionId > 0);
    if (interactions.length === 0) {
      throw new Error(`${route} did not produce a grouped Event Timing interaction`);
    }
    const maxDuration = Math.max(...interactions.map((entry) => entry.duration));
    if (maxDuration > 200) {
      const slowest = [...interactions]
        .sort((a, b) => b.duration - a.duration)
        .slice(0, 12);
      console.error(`Event Timing diagnostics for ${route} (limit 200ms):`);
      console.error(JSON.stringify({
        maxDuration,
        interactionCount: new Set(interactions.map((entry) => entry.interactionId)).size,
        slowestEntries: slowest,
        allEntries: timing.entries
      }, null, 2));
      throw new Error(`${route} interaction latency exceeded 200ms: ${maxDuration.toFixed(1)}ms`);
    }

    console.log(`PASS ${route}: ${new Set(interactions.map((entry) => entry.interactionId)).size} interactions, max Event Timing ${maxDuration.toFixed(1)}ms`);
    await page.close();
  }

  // Check mobile CLS across the first hero autoplay transition as well as hydration.
  const mobileContext = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true
  });
  try {
    const mobilePage = await mobileContext.newPage();
    await mobilePage.addInitScript(() => {
      window.__layoutShiftScore = 0;
      try {
        const observer = new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            if (!entry.hadRecentInput) window.__layoutShiftScore += entry.value;
          }
        });
        observer.observe({ type: "layout-shift", buffered: true });
      } catch {
        window.__layoutShiftSupported = false;
      }
    });
    const response = await mobilePage.goto(siteUrl, { waitUntil: "domcontentloaded" });
    if (!response || response.status() !== 200) {
      throw new Error(`Mobile homepage returned ${response?.status() ?? "no response"}`);
    }
    await mobilePage.waitForTimeout(6500);
    const layoutShift = await mobilePage.evaluate(() => ({
      supported: window.__layoutShiftSupported !== false,
      score: window.__layoutShiftScore || 0
    }));
    if (!layoutShift.supported || layoutShift.score > 0.05) {
      throw new Error(`Mobile CLS exceeded 0.05: ${layoutShift.score.toFixed(4)}`);
    }
    console.log(`PASS mobile CLS: ${layoutShift.score.toFixed(4)} (limit 0.05)`);
  } finally {
    await mobileContext.close();
  }
} finally {
  await browser.close();
}
