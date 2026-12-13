import { chromium } from "playwright";

const siteUrl = process.env.SITE_URL ?? "https://web-iota-neon-58.vercel.app";
const browser = await chromium.launch({ headless: true });

try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const pageErrors = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));

  await page.goto(siteUrl, { waitUntil: "domcontentloaded" });

  const catalogLink = page.locator('a.slotcity-header-nav-link[href="/catalog"]');
  await catalogLink.waitFor({ state: "visible" });

  const [response] = await Promise.all([
    page.waitForNavigation({ waitUntil: "domcontentloaded" }),
    catalogLink.click()
  ]);

  if (!response || response.status() !== 200) {
    throw new Error(`Catalog navigation returned ${response?.status() ?? "no response"}`);
  }

  const finalUrl = new URL(page.url());
  if (finalUrl.origin !== new URL(siteUrl).origin || finalUrl.pathname !== "/catalog") {
    throw new Error(`Unexpected destination: ${page.url()}`);
  }

  await page.locator("main").first().waitFor({ state: "visible" });

  if (pageErrors.length > 0) {
    throw new Error(`Browser page errors: ${pageErrors.join("; ")}`);
  }

  console.log(`PASS: header Catalog link navigated to ${page.url()} (HTTP ${response.status()})`);
} finally {
  await browser.close();
}
