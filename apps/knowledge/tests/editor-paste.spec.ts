import { test, expect } from "@playwright/test";

test("clipboard image paste, featured toggle, and image lightbox work in knowledge workbench", async ({
  page,
}) => {
  const uploadedTypes: string[] = [];
  const savedPayloads: Array<Record<string, unknown>> = [];
  const samplePixel =
    "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAQAAAAECAIAAAAmkwkpAAAADElEQVR4nGNgYPgPAAEDAQAIicLsAAAAAElFTkSuQmCC";

  await page.route("**/api/v1/**", async (route) => {
    const req = route.request();
    const p = new URL(req.url()).pathname.replace("/api/v1", "");
    if (p === "/assets" && req.method() === "POST") {
      uploadedTypes.push(req.headers()["content-type"] || "");
      return route.fulfill({
        status: 201,
        json: { data: { id: "pasted-asset-123" } },
      });
    }
    if (p.startsWith("/assets/")) {
      return route.fulfill({
        status: 200,
        contentType: "image/png",
        body: Buffer.from(samplePixel.split(",")[1], "base64"),
      });
    }
    if (p.startsWith("/notes/") && ["POST", "PATCH"].includes(req.method())) {
      const payload = JSON.parse(req.postData() || "{}");
      savedPayloads.push(payload);
      return route.fulfill({
        status: 200,
        json: {
          data: {
            id: "note-1",
            version: Number(payload.expectedVersion || 1) + 1,
            updated_at: "2026-12-01T06:00:00.000Z",
            featured: payload.featured ? 1 : 0,
          },
        },
      });
    }
    const getResponses: Record<string, unknown> = {
      "/session": { data: { csrf: "fixture" } },
      "/corpus": {
        data: [
          {
            id: "note-1",
            slug: "note-1",
            title: "粘贴图片与置顶验证",
            body: "第一段文字\n\n第二段文字",
            topic_id: "topic",
            state: "draft",
            visibility: "owner",
            tags: "[]",
            version: 1,
            updated_at: "2026-12-01T00:00:00.000Z",
            deleted_at: null,
          },
        ],
        revision: 1,
        nextCursor: null,
      },
      "/groups": {
        data: [
          { id: "domain", kind: "domain", name: "技术", version: 1 },
          {
            id: "topic",
            parent_id: "domain",
            kind: "topic",
            name: "架构",
            version: 1,
          },
        ],
        memberships: [],
      },
      "/publishing": {
        enabled: true,
        siteUrl: "https://blog.example",
        repository: "fixture/blog",
        live: [],
        history: [],
      },
      "/trash": { data: [] },
    };
    if (req.method() === "GET" && p in getResponses) {
      return route.fulfill({ json: getResponses[p] });
    }
    return route.abort();
  });

  await page.goto("/");
  await page.locator(".note-row").first().click();
  await page.getByRole("button", { name: "编辑", exact: true }).click();
  await expect(page.locator(".cm-content")).toContainText("第一段文字");

  // 1. 粘贴图片自动转 WebP 并插入光标处
  await page.locator(".cm-content").click();
  await page.evaluate(async () => {
    const canvas = document.createElement("canvas");
    canvas.width = 240;
    canvas.height = 120;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#495133";
    ctx.fillRect(0, 0, 240, 120);
    const blob = await new Promise<Blob>((resolve) =>
      canvas.toBlob((b) => resolve(b!), "image/png"),
    );
    const file = new File([blob], "image.png", { type: "image.png" });
    const dt = new DataTransfer();
    dt.items.add(file);
    const target = document.querySelector(".cm-content")!;
    target.dispatchEvent(
      new ClipboardEvent("paste", {
        bubbles: true,
        cancelable: true,
        clipboardData: dt,
      }),
    );
  });

  await expect(page.locator(".cm-content")).toContainText(
    "![截图](/api/v1/assets/pasted-asset-123)",
  );
  expect(uploadedTypes).toEqual(["image/webp"]);

  // 2. 文章设置勾选「设为博客首页置顶」并保存
  await page.getByRole("button", { name: "文章设置" }).click();
  await page.getByRole("checkbox", { name: "设为博客首页置顶" }).check();
  await page.getByRole("button", { name: "保存", exact: true }).click();
  await expect(page.getByRole("status")).toHaveText("草稿已保存");
  expect(savedPayloads.some((p) => p.featured === true)).toBe(true);

  // 3. 阅读预览中点击图片弹出灯箱，Escape 可关闭
  await page.getByRole("button", { name: "阅读预览" }).click();
  await page.getByRole("button", { name: /放大查看图片/ }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});
