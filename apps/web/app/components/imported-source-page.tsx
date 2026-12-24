import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { getImportedPagePayload } from "@slotcity/cms-sdk";

import { LayoutShell } from "./layout-shell";
import { MobileDock } from "./mobile-dock";
import { SiteFooter } from "./site-footer";

function inferShellRoute(path: string) {
  if (path.startsWith("/live")) {
    return "live";
  }

  if (
    path.startsWith("/bonuses") ||
    path.startsWith("/promotions") ||
    path.startsWith("/registration") ||
    path.startsWith("/casino-app")
  ) {
    return "bonuses";
  }

  if (
    path.startsWith("/tournaments") ||
    path.startsWith("/raffles") ||
    path.startsWith("/promotions/city-vip") ||
    path.startsWith("/levels")
  ) {
    return "vip";
  }

  return "catalog";
}

function getKicker(type: string) {
  switch (type) {
    case "game":
      return "Top 500 games";
    case "promotion":
      return "Акція SlotCity";
    case "provider":
      return "Провайдер";
    case "collection":
      return "Добірка";
    case "live":
      return "Live casino";
    case "info":
      return "Інформація";
    default:
      return "SlotCity";
  }
}

function getUniquePageTitle(page: NonNullable<Awaited<ReturnType<typeof getImportedPagePayload>>>) {
  const heading = page.heading.trim() || page.title.trim();
  const genericTitle = /^slotcity\s*[—|-]/i.test(page.title.trim());

  if (page.pageType === "game") {
    const slug = page.path.split("/").filter(Boolean).at(-1) ?? "";
    const variant = slug.startsWith("bonus-") ? "Bonus" : slug.endsWith("-home") ? "Home" : "";
    return `${heading}${variant ? ` — ${variant}` : ""} | SlotCity`;
  }

  return genericTitle || !page.title.trim() ? `${heading} | SlotCity` : page.title;
}

function getPageDescription(page: NonNullable<Awaited<ReturnType<typeof getImportedPagePayload>>>) {
  const supplied = page.description.trim();
  const contentText = page.html
    .replace(/<\/(?:p|h[1-6]|li|br|section|article)>/gi, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
  const source = contentText.length >= 70 ? contentText : supplied;
  const sentence = source.match(/^.{70,160}?(?:[.!?](?=\s|$)|$)/)?.[0] ?? source.slice(0, 157);
  const description = sentence.trim();

  if (description.length >= 70) return description.slice(0, 160);
  return `${page.heading.trim() || page.title.trim()} — інформація, огляд та деталі на SlotCity.`.slice(0, 160);
}

export async function buildImportedMetadata(sourcePath: string): Promise<Metadata> {
  const page = await getImportedPagePayload(sourcePath);

  if (!page) {
    return {};
  }

  const title = getUniquePageTitle(page);
  const description = getPageDescription(page);

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: page.heroImage ? [{ url: page.heroImage }] : undefined
    }
  };
}

export async function ImportedSourcePage({
  sourcePath,
  route
}: {
  sourcePath: string;
  route?: string;
}) {
  const page = await getImportedPagePayload(sourcePath);

  if (!page) {
    notFound();
  }

  const shellRoute = route ?? page.shellRoute ?? inferShellRoute(page.path);

  return (
    <LayoutShell route={shellRoute}>
      <main className="slotcity-home slotcity-imported-page">
        <div className="slotcity-page-glow slotcity-page-glow-gold" />
        <div className="slotcity-page-glow slotcity-page-glow-green" />

        <section className="slotcity-imported-hero">
          <div className="slotcity-imported-hero-copy">
            {page.breadcrumbs.length ? (
              <nav className="slotcity-imported-breadcrumbs" aria-label="Breadcrumbs">
                {page.breadcrumbs.map((item, index) => (
                  <span key={`${item.href}-${item.label}`}>
                    {index > 0 ? <span aria-hidden="true">/</span> : null}
                    <a href={item.href}>{item.label}</a>
                  </span>
                ))}
              </nav>
            ) : null}

            <span className="slotcity-section-kicker">
              {page.kicker ?? getKicker(page.pageType)}
            </span>
            <h1>{page.heading}</h1>
            {page.description ? <p>{page.description}</p> : null}

            <div className="slotcity-imported-meta">
              <span>{page.locale === "ru" ? "RU" : "UA"}</span>
              {page.pageType === "game" ? <span>Top 500</span> : null}
              <a href={page.sourceUrl} target="_blank" rel="noreferrer">
                Джерело
              </a>
            </div>
          </div>

          {page.heroImage ? (
            <div className="slotcity-imported-hero-media">
              <img src={page.heroImage} alt={page.heading} />
            </div>
          ) : null}
        </section>

        <section className="slotcity-imported-content-shell">
          <div
            className="slotcity-imported-html"
            dangerouslySetInnerHTML={{ __html: page.html }}
          />
        </section>

        <SiteFooter route={shellRoute} />
        <MobileDock />
      </main>
    </LayoutShell>
  );
}
