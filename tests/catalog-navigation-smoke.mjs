import { chromium } from "playwright";

const siteUrl = process.env.SITE_URL ?? "https://web-iota-neon-58.vercel.app";
const origin = new URL(siteUrl).origin;
const browser = await chromium.launch({ headless: true });

try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

  // Prove the catalog link works even when the Next.js App Router never hydrates.
  await page.route("**/_next/static/chunks/**", (route) => route.abort());
  await page.goto(siteUrl, { waitUntil: "domcontentloaded" });

  const catalogLink = page.locator('a.slotcity-header-nav-link[href="/catalog"]');
  await catalogLink.waitFor({ state: "visible" });

  const [catalogRequest] = await Promise.all([
    page.waitForRequest((request) => {
      if (!request.isNavigationRequest()) return false;
      const url = new URL(request.url());
      return url.origin === origin && url.pathname === "/catalog";
    }),
    catalogLink.click()
  ]);

  const response = await catalogRequest.response();
  if (!response || response.status() !== 200) {
    throw new Error(`Catalog navigation returned ${response?.status() ?? "no response"}`);
  }

  await page.waitForLoadState("domcontentloaded");

  const finalUrl = new URL(page.url());
  if (finalUrl.origin !== origin || finalUrl.pathname !== "/catalog") {
    throw new Error(`Unexpected destination: ${page.url()}`);
  }

  await page.locator("main").first().waitFor({ state: "visible" });
  console.log(`PASS: unhydrated header link opened ${page.url()} (HTTP ${response.status()})`);

  const catalogGameCards = await page.locator("a.slotcity-game-card").count();
  if (catalogGameCards === 0) {
    throw new Error("Production /catalog rendered no game cards");
  }
  console.log(`PASS: production /catalog rendered ${catalogGameCards} game cards`);

  const liveResponse = await page.goto(new URL("/live", origin).toString(), {
    waitUntil: "domcontentloaded"
  });
  if (!liveResponse || liveResponse.status() !== 200) {
    throw new Error(`Production /live returned HTTP ${liveResponse?.status() ?? "no response"}`);
  }
  const liveGameCards = await page.locator("a.slotcity-game-card").count();
  if (liveGameCards === 0) {
    throw new Error("Production /live rendered no game cards");
  }
  console.log(`PASS: production /live rendered ${liveGameCards} game cards`);

  const liveGameImage = page.locator("a.slotcity-game-card img").first();
  const liveGameImageSrc = await liveGameImage.getAttribute("src");
  if (!liveGameImageSrc || !liveGameImageSrc.includes("q=55")) {
    throw new Error(`Expected optimized game-card image quality q=55, got ${liveGameImageSrc}`);
  }
  console.log("PASS: live game-card images use optimized q=55 delivery");

  // Verify the hydrated mobile dock uses the same working native catalog navigation.
  const mobileContext = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true
  });

  try {
    const mobilePage = await mobileContext.newPage();
    await mobilePage.goto(siteUrl, { waitUntil: "domcontentloaded" });

    const mobileCatalogLink = mobilePage.locator(
      'nav.slotcity-mobile-dock a[href="/catalog"]'
    );
    await mobileCatalogLink.waitFor({ state: "visible" });

    const [mobileCatalogRequest] = await Promise.all([
      mobilePage.waitForRequest((request) => {
        if (!request.isNavigationRequest()) return false;
        const url = new URL(request.url());
        return url.origin === origin && url.pathname === "/catalog";
      }),
      mobileCatalogLink.click()
    ]);

    const mobileResponse = await mobileCatalogRequest.response();
    if (!mobileResponse || mobileResponse.status() !== 200) {
      throw new Error(
        `Mobile catalog navigation returned ${mobileResponse?.status() ?? "no response"}`
      );
    }

    await mobilePage.waitForURL((url) => url.origin === origin && url.pathname === "/catalog");
    await mobilePage.locator("main").first().waitFor({ state: "visible" });
    console.log(
      `PASS: mobile dock link opened ${mobilePage.url()} (HTTP ${mobileResponse.status()})`
    );
  } finally {
    await mobileContext.close();
  }
} finally {
  await browser.close();
}
