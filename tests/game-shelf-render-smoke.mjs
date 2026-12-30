const baseUrl = process.env.BASE_URL ?? "http://127.0.0.1:3000";

for (const route of ["/catalog", "/live"]) {
  const response = await fetch(new URL(route, baseUrl));

  if (!response.ok) {
    throw new Error(`GET ${route} returned HTTP ${response.status}`);
  }

  const html = await response.text();
  const gameCards = html.match(/class="[^"]*\bslotcity-game-card\b[^"]*"/g) ?? [];

  if (gameCards.length === 0) {
    throw new Error(`${route} rendered no game cards in the server response`);
  }

  console.log(`PASS: ${route} server-rendered ${gameCards.length} game cards`);

  const firstGameImage = html.match(/<a[^>]*slotcity-game-card[\\s\\S]*?<img[^>]*src="([^"]+)"/);
  if (!firstGameImage?.[1]?.includes("q=55")) {
    throw new Error(`${route} game-card images are not served at optimized quality q=55`);
  }
  console.log(`PASS: ${route} game-card images use optimized q=55 delivery`);
}
