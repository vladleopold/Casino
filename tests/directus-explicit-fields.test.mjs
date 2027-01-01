import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import testRunner from "node:test";

const source = await readFile(
  new URL("../release/slotcity-render-backend/packages/cms-sdk/src/client.ts", import.meta.url),
  "utf8"
);

testRunner("Directus storefront queries request only fields used by CMS mappers", () => {
  const expected = {
    DIRECTUS_BANNER_FIELDS: [
      "slug", "route", "kind", "position", "kicker", "title", "body", "href",
      "primary_label", "primary_href", "secondary_label", "secondary_href",
      "accent", "color", "cta_label", "cta_caption", "tags", "chips", "stats",
      "image.id", "image_url"
    ],
    DIRECTUS_SECTION_FIELDS: [
      "slug", "route", "section_key", "position", "kicker", "title", "body",
      "note", "badge", "image_alt", "search_placeholder", "search_shortcut",
      "pill_label", "href", "primary_label", "primary_href", "secondary_label",
      "secondary_href", "cta_label", "cta_caption", "email", "phone", "address",
      "locale", "hours", "age", "bottom_email", "bottom_note", "meta",
      "paragraphs", "image.id", "image_url"
    ],
    DIRECTUS_SECTION_ITEM_FIELDS: [
      "slug", "route", "section_key", "item_type", "position", "group_label",
      "label", "title", "body", "value", "href", "provider", "rank", "mark",
      "tone", "variant", "is_active", "caption", "width", "height", "values",
      "image.id", "image_url"
    ]
  };

  for (const [constant, fields] of Object.entries(expected)) {
    const match = source.match(new RegExp(`const ${constant} = \\[(.*?)\\] as const;`, "s"));
    assert.ok(match, `Missing explicit field list: ${constant}`);
    for (const field of fields) {
      assert.ok(match[1].includes(`"${field}"`), `${constant} must include ${field}`);
    }
  }

  assert.doesNotMatch(source, /storefront_(?:banners|sections|section_items)[^\n]*fields=\*/);
});
