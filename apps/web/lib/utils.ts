import publicImageManifest from "./public-image-manifest.json";

const imageMap = publicImageManifest as Record<string, string>;

/**
 * 获取 basePath（用于 GitHub Pages 部署）
 * 在构建时通过环境变量 BASE_PATH 设置
 */
export function getBasePath(): string {
  if (typeof window === "undefined") {
    return process.env.BASE_PATH || "";
  }
  return process.env.NEXT_PUBLIC_BASE_PATH || "";
}

/**
 * 将站内 /images/... 大图映射为构建期生成的 WebP 副本（原图仍保留供 OG 与直链兜底）
 */
export function resolveOptimizedPublicImage(rawPath: string): string {
  if (!rawPath || rawPath.startsWith("http://") || rawPath.startsWith("https://")) {
    return rawPath;
  }
  const basePath = getBasePath();
  const stripped =
    basePath && rawPath.startsWith(basePath + "/")
      ? rawPath.slice(basePath.length)
      : rawPath;
  const mapped = imageMap[stripped];
  if (!mapped) return rawPath;
  return basePath && rawPath.startsWith(basePath + "/")
    ? basePath + mapped
    : mapped;
}

/**
 * 处理图片路径，优先使用 WebP 优化副本并补充 basePath
 */
export function getImagePath(path: string): string {
  if (!path) return path;

  if (path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }

  const optimized = resolveOptimizedPublicImage(path);

  if (optimized.startsWith("/")) {
    const basePath = getBasePath();
    if (basePath && !optimized.startsWith(basePath)) {
      return basePath + optimized;
    }
    return optimized;
  }

  return optimized;
}

export function decodePathSegment(segment: string): string {
  let decoded = segment;

  for (let i = 0; i < 3; i += 1) {
    try {
      const nextDecoded = decodeURIComponent(decoded);
      if (nextDecoded === decoded) {
        break;
      }
      decoded = nextDecoded;
    } catch {
      break;
    }
  }

  return decoded;
}
