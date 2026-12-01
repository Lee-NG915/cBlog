import { describe, expect, it } from "vitest";
import { resolveGtmId, resolveSiteUrl, siteConfig } from "./site";

describe("SITE_URL production contract", () => {
  it("未配置时保持现有 GitHub Pages /cBlog URL", () => {
    expect(resolveSiteUrl("")).toBe("https://lee-ng915.github.io/cBlog");
  });

  it("接受根域名或带 basePath 的绝对 URL，并移除尾斜杠", () => {
    expect(resolveSiteUrl("https://blog.example.com/")).toBe(
      "https://blog.example.com"
    );
    expect(resolveSiteUrl("https://example.github.io/cBlog/")).toBe(
      "https://example.github.io/cBlog"
    );
  });

  it("拒绝相对 URL、非 HTTP 协议及 query/hash", () => {
    expect(() => resolveSiteUrl("/cBlog")).toThrow("SITE_URL");
    expect(() => resolveSiteUrl("javascript:alert(1)")).toThrow("SITE_URL");
    expect(() => resolveSiteUrl("https://example.com/?preview=1")).toThrow(
      "SITE_URL"
    );
  });
});

describe("GSC & GTM telemetry configuration", () => {
  it("默认包含 Google Search Console 验证令牌", () => {
    expect(siteConfig.googleSiteVerification).toBe(
      "N6p-ilSJU6bjKepasAPXfFvMN8NH1HGH8eTOoHRUZHM",
    );
  });

  it("GTM 仅在生产环境默认启用，开发环境默认跳过以避免本地流量污染", () => {
    expect(resolveGtmId(undefined, "development")).toBe("");
    expect(resolveGtmId(undefined, "test")).toBe("");
    expect(resolveGtmId(undefined, "production")).toBe("GTM-TH4RX3TT");
    expect(resolveGtmId("disabled", "production")).toBe("");
    expect(resolveGtmId("GTM-ABC1234", "development")).toBe("GTM-ABC1234");
    expect(() => resolveGtmId("UA-12345", "production")).toThrow(
      "NEXT_PUBLIC_GTM_ID",
    );
  });
});
