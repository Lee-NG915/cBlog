import { describe, expect, it } from "vitest";
import {
  publicationDate,
  resolveExplicitEditedDate,
  resolveValidModifiedDate,
} from "./publication-date";
import {
  buildAuthorPersonJsonLd,
  buildBreadcrumbJsonLd,
  buildWebSiteJsonLd,
  getVerifiedSameAsUrls,
  serializeJsonLd,
} from "./seo-jsonld";

describe("publication-date helpers", () => {
  it("formats UTC+8 editorial dates", () => {
    expect(publicationDate("2026-03-23T02:30:00.000Z", true)).toBe(
      "2026.03.23 10:30",
    );
  });

  it("suppresses updatedAt when earlier than publishedAt", () => {
    expect(
      resolveExplicitEditedDate(
        "2026-03-23T00:00:00.000Z",
        "2023-06-24T00:00:00.000Z",
      ),
    ).toBeUndefined();
    expect(
      resolveValidModifiedDate(
        "2026-03-23T00:00:00.000Z",
        "2023-06-24T00:00:00.000Z",
      ),
    ).toBe("2026-03-23T00:00:00.000Z");
  });

  it("keeps updatedAt when equal to or later than publishedAt", () => {
    expect(
      resolveExplicitEditedDate(
        "2025-01-20T00:00:00.000Z",
        "2025-02-01T00:00:00.000Z",
      ),
    ).toBe("2025-02-01T00:00:00.000Z");
    expect(
      resolveValidModifiedDate(
        "2025-01-20T00:00:00.000Z",
        "2025-02-01T00:00:00.000Z",
      ),
    ).toBe("2025-02-01T00:00:00.000Z");
  });
});

describe("seo-jsonld builders", () => {
  it("deduplicates verified external accounts and excludes email PII", () => {
    const sameAs = getVerifiedSameAsUrls();
    expect(new Set(sameAs).size).toBe(sameAs.length);
    expect(sameAs).toContain("https://github.com/Lee-NG915");
    expect(sameAs).toContain("https://e-pig-au-sandbox.netlify.app/au");
    expect(sameAs).toContain("https://xhslink.cn/o/AsugcfKUtfw");
    expect(sameAs).toContain("https://v.douyin.com/L7FuIx5n0Kw/");

    const person = buildAuthorPersonJsonLd({ includeDescription: true });
    expect("email" in person).toBe(false);
    expect(JSON.stringify(person)).not.toContain("mailto:");
    expect(JSON.stringify(person)).not.toContain("ngup915");
  });

  it("builds valid WebSite and BreadcrumbList graphs and escapes script-closing brackets", () => {
    const website = buildWebSiteJsonLd();
    expect(website["@type"]).toBe("WebSite");
    expect(website.url).toBe("https://lee-ng915.github.io/cBlog/");

    const breadcrumbs = buildBreadcrumbJsonLd([
      { name: "首页", path: "/" },
      { name: "工程札记", path: "/categories/technical/" },
    ]);
    expect(breadcrumbs.itemListElement).toHaveLength(2);
    expect(breadcrumbs.itemListElement[1].position).toBe(2);
    expect(breadcrumbs.itemListElement[1].item).toBe(
      "https://lee-ng915.github.io/cBlog/categories/technical/",
    );

    expect(serializeJsonLd({ html: "</script>" })).toBe(
      '{"html":"\\u003c/script>"}',
    );
  });
});
