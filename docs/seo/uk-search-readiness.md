# Ukrainian organic search readiness

Status: internal SEO implementation plan. The owner has confirmed that legal approval is in place; legal approval is no longer treated as an outstanding blocker. Before publishing any specific licence, operator, offer, payment, or regulatory statement, verify its exact approved wording and supporting details.

## Release and indexing alignment

The default branch currently advertises index/follow, while the separate draft `prelaunch-demo-safety` branch sets global `noindex,nofollow` and neutral demo branding. These conflicting states must be reconciled before release. The owner-confirmed legal approval does not by itself establish that either branch's technical state is production-ready. Review PR #6 against the approved operating model, confirm the intended production identity and indexing policy, then align metadata, robots directives and sitemap in one tested change. Do not merge conflicting noindex/demo protections or enable indexing by changing only one layer.

## Search-intent map

| Page | Primary intent | Supporting language | Notes |
| --- | --- | --- | --- |
| `/` | SlotCity brand + online entertainment in Ukraine | онлайн-казино, слоти онлайн | Brand/home intent only; avoid repeating catalog copy. |
| `/catalog` | слоти онлайн | каталог слотів, ігрові автомати, ігри | Primary non-brand landing page for Ukrainian slot discovery. |
| `/live` | live casino / live games | live-ігри, live-казино | Keep distinct from slot catalogue intent. |
| `/promotions` | promotions overview | акції, пропозиції | Publish only with current offer terms and exact approved wording; legal approval is confirmed by the owner. |
| `/promotions/welcome-pack` | welcome offer | вітальний пакет | No benefit/value claims until exact active terms and approved wording are verified. |
| `/promotions/city-vip` | VIP programme | VIP-програма | No eligibility or benefit claims until exact programme terms are verified. |
| `/promotions/lucky-season` | seasonal promotion | сезонна акція | Time-bound; remove or noindex when expired. |
| `/tournaments` | tournaments | турніри | Publish only with verified current rules, dates and eligibility. |
| `/vip` | VIP information | VIP-клуб | Avoid duplicating the VIP promotion page. |
| `/registration` | registration / account access | реєстрація | Transactional page; assess whether it belongs in the public sitemap based on its transactional intent. |

## Keyword handling

- Prioritize Ukrainian query forms: `слоти`, `слоти онлайн`, `каталог слотів`, `ігрові автомати`.
- Treat Russian `слоты` and English `slots` as monitoring variants only. Do not create translated doorway pages or duplicate URL sets.
- Assign one primary intent to each indexable URL. Do not force the exact same phrase into every title, H1 and description.
- Do not add unsupported claims about licensing, payouts, odds, bonuses, safety, or availability.

## Technical checks to complete after the release gate

1. Confirm one canonical URL per public page and ensure sitemap URLs return indexable 200 responses.
2. Verify robots.txt, page-level robots directives, canonical tags, and sitemap are mutually consistent.
3. Check that only approved public pages appear in the sitemap; exclude login, account, operator, demo-game and other private/transactional paths as appropriate.
4. Validate unique title, description and one clear H1 per indexable route.
5. Validate Organization/WebSite structured data against confirmed legal brand/operator identity; remove unverified organization claims.
6. Verify favicon and Open Graph image are crawlable and stable.
7. Run mobile Lighthouse and fix the measured LCP element without weakening CI thresholds; measure INP with a real interaction/user-flow test rather than expecting a navigation-only audit to produce INP.
8. Only after authorization: verify the exact Search Console property, submit sitemap once, then compare 28-day clicks, impressions, CTR and average position for the Ukrainian target terms.

## Current repository observations (2026-12-22)

- Default branch `main` currently sets root metadata robots to index/follow.
- The draft `prelaunch-demo-safety` branch sets root metadata to noindex/nofollow and uses neutral demo identity. It is not merged.
- Default-branch sitemap currently lists 10 routes: home, catalog, live, promotions, three promotion details, tournaments, VIP and registration.
- `/slots` redirects to `/catalog`; keep it as a single canonical destination rather than creating another landing page.
- The catalogue page already has Ukrainian-specific metadata and canonical `/catalog`.
- Lighthouse CI has strict LCP/CLS/INP assertions. A previous run failed because the navigation-mode Lighthouse audit did not produce an INP audit; do not weaken the threshold to conceal this measurement gap.
- Search Console authorization and a Vercel project link have not been verified in this workflow.

## Route metadata audit (default branch `main`, 2026-12-22)

The source audit found route-level metadata on the homepage and `/catalog`, but no `metadata` or `generateMetadata` export in the current `/live`, `/promotions`, or `/vip` page modules. These routes therefore inherit the root title/description unless metadata is supplied by another parent segment. No other parent route metadata was found for these three paths in the inspected app tree. This is a likely uniqueness gap, not proof of the final rendered HTML; verify rendered metadata after a safe preview build.

The existing open PR #3 contains route-specific metadata for `/live` and promotion detail pages, but it is behind `main` and changes homepage branding/structured data. Do not merge it wholesale: rebase/reconcile against the pre-launch safety decision and inspect every changed file first. The current `/promotions` overview and `/vip` route still need separately reviewed metadata proposals.

The sitemap currently includes `/registration`. Before treating it as an organic landing page, decide whether it is intended to be publicly discoverable or should be excluded/noindexed as a transactional route. Do not change this policy without product/legal approval.

## Performance evidence (2026-12-22)

Lighthouse CI artifact from PR #14's Node 22 branch was inspected (three mobile runs per route). These are lab measurements, not field Core Web Vitals:

| Route | LCP runs | Median LCP | Performance score |
| --- | --- | ---: | ---: |
| `/` | 3.305 / 3.648 / 3.516 s | 3.516 s | 0.72 / 0.89 / 0.90 |
| `/catalog` | 2.739 / 2.713 / 2.779 s | 2.739 s | 0.96 |
| `/live` | 2.797 / 2.802 / 2.786 s | 2.797 s | 0.96 |

The LCP element on the homepage is the hero-slider image; the largest-contentful-paint breakdown attributes about 2.0–2.7 s to render delay. Catalog and Live LCP elements are their hero images, with about 1.0–1.8 s render delay. The tested build transfers roughly 1.02 MB on the homepage (44 image requests account for about 814 KB). These results exceed the 2.2 s LCP budget on all three routes and exceed the 350 KB total-byte warning.

A proposed first-screen reveal optimization exists in draft PR #10, but its branch has not passed CI. Its navigation-mode Lighthouse run also failed to produce the INP audit, so INP is not measured by that run. Do not treat the PR as verified or lower the budgets; add a real interaction-based INP test and rerun all routes after changes.

## Acceptance criteria

This document is planning only. No production code, robots policy, sitemap, brand claims, offer terms, user data, payments or game logic are changed by this change.

## Proposed route metadata (Ukrainian)

Draft copy for review; it deliberately avoids unverified commercial or legal claims. Keep titles distinct and descriptions aligned with the actual visible page content.

| Route | Proposed title | Proposed description |
| --- | --- | --- |
| `/live` | `Live-казино онлайн — live-ігри | SlotCity` | `Перегляньте розділ live-ігор SlotCity: формат live-казино та доступні ігри в одному місці.` |
| `/promotions` | `Акції та пропозиції — SlotCity` | `Ознайомтеся з актуальними акціями SlotCity та перевірте умови кожної пропозиції перед участю.` |
| `/vip` | `VIP-клуб — інформація для гравців | SlotCity` | `Дізнайтеся про VIP-розділ SlotCity та доступну інформацію щодо програми.` |

Implementation notes:
- Set an absolute canonical URL for each route using the configured production origin; do not derive canonical URLs from preview hosts.
- Add Open Graph title/description and a stable, crawlable image only where an approved asset exists.
- Ensure each title/description matches the rendered H1 and page content; do not imply live availability, guaranteed benefits, eligibility, or specific offer value unless verified.
- `/promotions` must summarize only offers whose terms are current and approved. Expired campaign pages should be updated, redirected, or noindexed according to their actual status.
- `/vip` must remain informational and distinct from `/promotions/city-vip`; avoid duplicating the same intent.
- Add route metadata tests for title, description, canonical and robots output before production rollout.


## Route-resolution and indexing findings (2026-12-22)

The app has two route trees for the same public sections: root routes (for example `/live`) and locale routes under `/[locale]` (for example `/uk/live`). The root pages and locale pages are separate implementations, not a shared page module.

- Root `/live`, `/promotions`, and `/vip` currently have no route-level metadata export and therefore inherit the generic root metadata.
- `/[locale]/layout.tsx` currently sets `robots.index = false` and `follow = true`. This applies to every locale route, including `/uk/live`, `/uk/promotions`, and `/uk/vip`; adding titles alone will not make those routes indexable.
- The sitemap lists root paths only. It does not list locale-prefixed routes.
- The locale configuration currently declares `uk`, `en`, `ru`, and `it`, while the HTML root layout has `lang="uk"`. The canonical/hreflang and locale strategy must be made explicit before indexing locale-prefixed URLs.
- The root routes remain the current sitemap targets. Route-specific metadata work should first target those root routes and preserve their existing URL structure. Do not remove the locale noindex policy or add locale URLs to the sitemap as an isolated change.

This corrects the earlier broad route audit: the actionable metadata gap is on the root routes; the locale tree has an explicit noindex policy and a separate internationalization decision.


## Sitemap and content-quality review (2026-12-22)

Current `apps/web/app/sitemap.ts` emits ten root URLs: `/`, `/catalog`, `/live`, `/promotions`, three promotion details, `/tournaments`, `/vip`, and `/registration`. `robots.ts` allows crawling of all of them; there is no route-specific robots exclusion.

### Registration URL
`/registration` is included in the sitemap and is crawlable, but its page is primarily a conversion/authentication flow: it contains a registration panel, account-creation CTAs, and sales copy. Search visibility should be intentional rather than automatic. Recommended default: remove it from the XML sitemap and set route-level `noindex,follow` unless the owner explicitly wants a public informational landing page to rank. This does not block users or prevent internal navigation. The isolated proposal in PR #18 implements noindex,follow and sitemap exclusion while preserving the registration flow; review the preview and confirm acquisition intent before merging.

### Locale duplication / localization readiness
The locale segment layout applies `noindex,follow` to every `/[locale]/*` route. This is appropriate to retain for now: source inspection shows localized route implementations still contain Ukrainian hard-coded UI copy (for example, the English/Italian/Russian locale route components include Ukrainian headings and labels). The locale configuration lists `uk`, `en`, `ru`, and `it`, but the presence of message JSON files alone does not prove complete translated route content. Do not publish indexable alternate-language pages or hreflang annotations until route content, navigation, metadata, canonicals, and language declarations are genuinely localized and validated.

### Promotion claims requiring content review
The current source contains concrete offer values and benefit language (including a welcome package amount and free-spin quantity), plus claims about VIP offers and personal bonuses. These should be treated as CMS/content claims, not verified facts. Keep them out of new SEO titles/descriptions and structured data until the exact active terms, eligibility, dates, and approved wording are checked against the approved offer terms. Expired or unavailable campaigns must not remain presented as current.

### Technical implementation order
1. Keep the existing root sitemap URL set unchanged until route intent is confirmed; do not add locale URLs.
2. Decide whether `/registration` is an SEO landing page or a transactional endpoint; if transactional, remove it from sitemap and use route-level `noindex,follow`.
3. Add route-specific metadata to the root `/live`, `/promotions`, and `/vip` pages, using conservative descriptions aligned with the rendered H1 and content.
4. Add automated checks for sitemap membership, canonical URL, robots directives, and title/description. The repository currently has no obvious `*.test.*` / `*.spec.*` files in the web app tree, so first select or establish a supported test runner rather than assuming one exists.
5. Keep the locale tree noindex until each language is fully translated and the URL strategy is approved.


## Draft implementation status (2026-12-22)

The following isolated Draft PRs have been opened from main; none is merged or deployed:

- PR #17 adds title, description, canonical and Open Graph metadata for root /live, /promotions, and /vip, with Node built-in metadata assertions. Typecheck, metadata tests, build, route budgets and production-server startup passed in its CI run; Lighthouse CI is still running.
- PR #18 sets root /registration to noindex,follow, removes it from the sitemap, and adds regression tests. Typecheck and its indexing-policy test passed; the build was still running at the last check.
- PR #19 adds unique metadata for /promotions/welcome-pack, /promotions/city-vip, and /promotions/lucky-season; unknown slugs receive noindex,follow. CI has not yet been observed.
- PR #20 adds route metadata for /tournaments, which is already a public sitemap landing page. CI has not yet been observed.

Route resolution confirms /bonuses redirects to /promotions, while /slots and /casino redirect to /catalog; these aliases should not be added to the sitemap. The three promotion detail URLs are handled by the existing dynamic /promotions/[slug] route.

All metadata proposals use conservative copy and avoid unverified bonus values or VIP benefit claims. The registration change does not alter the registration flow or block internal navigation. Keep all PRs Draft until their complete CI runs and rendered preview metadata are reviewed. Production indexing, sitemap submission, merges and deployments remain unchanged.


### CI update (2026-12-22)

- PR #17: typecheck, metadata test, both builds, route budgets and server startup passed. Lighthouse CI failed: measured LCP reached 4.86–5.90 s on checked routes versus the 2.2 s gate; INP audit produced zero runs. Do not weaken either gate; track performance remediation separately.
- PR #18: typecheck, registration indexing test, builds, route budgets and server startup passed; Lighthouse CI still running at last observation.
- PR #19: typecheck passed; first metadata test run exposed an overly strict test assertion for a dynamically constructed canonical URL. The assertion was corrected to test the actual canonical template; rerun queued.
- PR #20: typecheck and tournaments metadata test passed; web build still running.

These are preview CI results only. No PR has been merged or deployed.


## Owner clarification and latest CI status (2026-12-22)

The owner explicitly confirmed that legal approval already exists. Treat legal approval as satisfied, not as an outstanding release blocker. This confirmation does not authorize inventing or extrapolating licence/operator identifiers, offer values, eligibility, payment claims, or regulatory wording; verify exact source details before publishing those specific facts.

Latest Platform CI runs for Draft PRs #17–#20 all completed with the Lighthouse CI step failing. In all four runs, Lighthouse reported LCP above the configured 2.2 s maximum and the INP audit had zero runs in navigation mode. Typecheck, route metadata assertions, builds, route budgets and server startup passed where recorded in each PR's job steps. The CI gate remains red; do not merge or deploy these PRs and do not weaken LCP/INP thresholds. Next technical work is a real interaction-driven INP measurement and LCP remediation, not a metadata rollback.

PR #18's registration noindex proposal is a search-intent decision, not a legal restriction. Keep it isolated until preview content and the intended acquisition role are reviewed. No changes in these PRs have been merged or deployed to production.


### CI refresh and performance work (2026-12-22, latest check)

A later check confirmed that Platform CI runs for PRs #17, #18, #19 and #20 all completed and all failed at the Lighthouse CI step. The Lighthouse job reached all three routes and completed all nine navigation runs. LCP failed the unchanged 2.2 s gate on all three routes; INP reported zero audit runs in navigation mode. Transfer-size warnings were also recorded: approximately 1.71 MB on /, 869 KB on /catalog and 681 KB on /live. The route-budget script still passed. Treat zero INP runs as a measurement gap, not evidence that measured INP exceeded 200 ms.

PR #21 is a separate Draft performance change. It adds a Node built-in regression test and changes the hero backdrop so only slide 1 is eager/high priority; later active slides use lazy loading. The duplicate art-card remains non-priority. The PR is not merged or deployed. No successful CI run has yet been observed for PR #21, so the test and performance effect remain unverified. Keep the Lighthouse limits unchanged and do not describe this isolated priority adjustment as a proven LCP fix.
