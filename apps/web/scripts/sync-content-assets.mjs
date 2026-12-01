#!/usr/bin/env node
/**
 * 随文档资产同步与静态大图 WebP 瘦身管道（FR-6.3 / FR-10.2）：
 * 1. public/images/**（png/jpg/jpeg ≥50KB）：生产构建（含 filesystem 与 api/snapshot 模式）
 *    生成限宽 1600 的 WebP 副本，并写入 lib/public-image-manifest.json，原图保留兜底。
 * 2. content/(posts|collections)/**（非 md）：仅 filesystem 模式镜像至 public/content/ 并生成 WebP。
 * dev（--dev）：重置空 manifest，仅镜像复制，跳过压缩以保持启动速度。
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const isDev = process.argv.includes("--dev");
const isApiSource = process.env.WEB_CONTENT_SOURCE === "api";

const webRoot = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const repoRoot = path.dirname(path.dirname(webRoot));
const contentRoot = path.join(repoRoot, "content");
const targetRoot = path.join(webRoot, "public", "content");
const publicImagesRoot = path.join(webRoot, "public", "images");
const publicManifestPath = path.join(
  webRoot,
  "lib",
  "public-image-manifest.json",
);

const BITMAP_EXT = new Set([".png", ".jpg", ".jpeg"]);
const WEBP_THRESHOLD = 50 * 1024;
const MAX_WIDTH = 1600;

let sharp = null;
if (!isDev) {
  try {
    sharp = (await import("sharp")).default;
  } catch {
    console.warn("⚠ sharp 不可用，跳过图片压缩（仅保留原图）");
  }
}

function listAssets(dir, base, acc = []) {
  if (!fs.existsSync(dir)) return acc;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === ".trash") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      listAssets(full, base, acc);
    } else if (!entry.name.endsWith(".md") && !entry.name.startsWith(".")) {
      acc.push(path.relative(base, full).split(path.sep).join("/"));
    }
  }
  return acc;
}

// 1. 优化 apps/web/public/images/** 下的静态大图（filesystem 与 api/snapshot 构建均生效）
const publicImageManifest = {};
let publicOptimized = 0;

if (!isDev && sharp && fs.existsSync(publicImagesRoot)) {
  const publicFiles = listAssets(publicImagesRoot, path.join(webRoot, "public"));
  for (const rel of publicFiles) {
    const ext = path.extname(rel).toLowerCase();
    if (!BITMAP_EXT.has(ext)) continue;
    const src = path.join(webRoot, "public", ...rel.split("/"));
    if (fs.statSync(src).size < WEBP_THRESHOLD) continue;

    const webpRel = rel.slice(0, -ext.length) + ".webp";
    const webpDest = path.join(webRoot, "public", ...webpRel.split("/"));
    try {
      await sharp(src)
        .resize({ width: MAX_WIDTH, withoutEnlargement: true })
        .webp({ quality: 82 })
        .toFile(webpDest);
      publicImageManifest[`/${rel}`] = `/${webpRel}`;
      publicOptimized += 1;
    } catch (error) {
      console.warn(`⚠ 公共图片压缩失败（保留原图）: ${rel}: ${error.message}`);
    }
  }
}

fs.writeFileSync(
  publicManifestPath,
  JSON.stringify(publicImageManifest, null, 2) + "\n",
);

if (publicOptimized > 0) {
  console.log(`公共静态图片优化完成: ${publicOptimized} 个大图已生成 WebP 副本`);
}

// 2. api 模式跳过本地 content/ 随文档资产同步
if (isApiSource) {
  console.log("WEB_CONTENT_SOURCE=api：已完成公共图片优化，跳过 content/ 本地同步");
  process.exit(0);
}

fs.rmSync(targetRoot, { recursive: true, force: true });

const assets = [
  ...listAssets(path.join(contentRoot, "posts"), contentRoot),
  ...listAssets(path.join(contentRoot, "collections"), contentRoot),
];

const manifest = {};
let optimized = 0;

for (const rel of assets) {
  const src = path.join(contentRoot, ...rel.split("/"));
  const dest = path.join(targetRoot, ...rel.split("/"));
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);

  const ext = path.extname(rel).toLowerCase();
  if (
    sharp &&
    BITMAP_EXT.has(ext) &&
    fs.statSync(src).size >= WEBP_THRESHOLD
  ) {
    const webpRel = rel.slice(0, -ext.length) + ".webp";
    const webpDest = path.join(targetRoot, ...webpRel.split("/"));
    try {
      await sharp(src)
        .resize({ width: MAX_WIDTH, withoutEnlargement: true })
        .webp({ quality: 80 })
        .toFile(webpDest);
      manifest[rel] = webpRel;
      optimized += 1;
    } catch (error) {
      console.warn(`⚠ 压缩失败（保留原图）: ${rel}: ${error.message}`);
    }
  }
}

fs.mkdirSync(targetRoot, { recursive: true });
fs.writeFileSync(
  path.join(targetRoot, "asset-manifest.json"),
  JSON.stringify(manifest, null, 2) + "\n",
);

console.log(
  `内容资产同步完成: ${assets.length} 个文件${
    sharp ? `，其中 ${optimized} 个生成 WebP 优化副本` : ""
  }${isDev ? "（dev 模式，未压缩）" : ""}`,
);
