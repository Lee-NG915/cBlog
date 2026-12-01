const DEFAULT_SITE_URL = "https://lee-ng915.github.io/cBlog";
const DEFAULT_GOOGLE_SITE_VERIFICATION =
  "N6p-ilSJU6bjKepasAPXfFvMN8NH1HGH8eTOoHRUZHM";
const DEFAULT_GTM_ID = "GTM-TH4RX3TT";

export function resolveGtmId(
  explicitValue = process.env.NEXT_PUBLIC_GTM_ID,
  nodeEnv = process.env.NODE_ENV,
): string {
  const trimmed = explicitValue?.trim();
  if (trimmed === "disabled" || trimmed === "false") {
    return "";
  }
  if (trimmed) {
    if (!/^GTM-[A-Z0-9]+$/.test(trimmed)) {
      throw new Error("NEXT_PUBLIC_GTM_ID 格式必须为 GTM-XXXXXXX");
    }
    return trimmed;
  }
  return nodeEnv === "production" ? DEFAULT_GTM_ID : "";
}

export function resolveSiteUrl(value = process.env.SITE_URL): string {
  const candidate = value?.trim() || DEFAULT_SITE_URL;
  let url: URL;
  try {
    url = new URL(candidate);
  } catch {
    throw new Error("SITE_URL 必须是 http/https 绝对 URL");
  }
  if (!["http:", "https:"].includes(url.protocol) || url.search || url.hash) {
    throw new Error("SITE_URL 必须是无 query/hash 的 http/https 绝对 URL");
  }
  return url.toString().replace(/\/$/, "");
}

export type SocialPlatform = "xiaohongshu" | "douyin" | "github";

export interface SocialPlatformLink {
  id: SocialPlatform;
  label: string;
  handle: string;
  href: string;
  description: string;
}

export const socialPlatformLinks: SocialPlatformLink[] = [
  {
    id: "xiaohongshu",
    label: "小红书",
    handle: "@color",
    href: "https://xhslink.cn/o/AsugcfKUtfw",
    description: "独立站页面拆解与 AI 工作流笔记",
  },
  {
    id: "douyin",
    label: "抖音",
    handle: "@color",
    href: "https://v.douyin.com/L7FuIx5n0Kw/",
    description: "独立站真机走查与改版录屏",
  },
  {
    id: "github",
    label: "GitHub",
    handle: "@Lee-NG915",
    href: "https://github.com/Lee-NG915",
    description: "开源仓库、组件示例与脚本工具",
  },
];

export const siteConfig = {
  name: "Color Blog",
  title: "Color 手记",
  description:
    "记录独立站开发、页面体验优化与 AI 工作流实践，也留一些日常学习与生活片段。",
  author: "Color",
  url: resolveSiteUrl(),
  ogImage: "/og/default.png",
  googleSiteVerification:
    process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION?.trim() ||
    DEFAULT_GOOGLE_SITE_VERIFICATION,
};

export const profile = {
  name: "Color",
  role: "独立站全栈开发 · 前端工程与 AI 工作流",
  tagline:
    "做过几年出海品牌独立站与前端工程。平时主要围绕 Shopify 主题定制、老站重构提速和品牌视觉还原打转，也会把重复的研发与埋点核对流程写成顺手的 AI 工具。",
  email: "ngup915@163.com",
  socials: socialPlatformLinks,
  focusAreas: [
    { title: "Shopify 定制", note: "主题开发与装修防覆盖" },
    { title: "站点重构", note: "多市场架构与首屏提速" },
    { title: "品牌优化", note: "设计还原与组件规范" },
    { title: "工作流 AI 提效", note: "埋点核验与自动化脚本" },
  ],
  highlights: [
    {
      index: "01",
      title: "Shopify 定制与多店铺工程",
      tags: ["Shopify Liquid", "Vite", "Nx Monorepo", "Schema 配置"],
      detail:
        "搭建多品牌 Shopify 主题工程，拆分公共逻辑与独立品牌样式。通过模板配置三方合并机制，解决运营日常改装修与开发上线互相覆盖的问题。",
    },
    {
      index: "02",
      title: "站点重构与首屏加载提速",
      tags: ["Next.js", "Node BFF", "Redis ISR", "Core Web Vitals"],
      detail:
        "推进多市场独立站的模块拆分与渐进式重构，用依赖边界规则保持代码清晰。配合 Node 中间层与 Redis 共享缓存（含本地降级兜底），稳定降低首屏等待时间。",
    },
    {
      index: "03",
      title: "品牌优化与组件库还原",
      tags: ["Design Token", "Storybook", "Chromatic", "无障碍体验"],
      detail:
        "把设计稿整理成语义化 Token 与多主题组件库，用 Storybook 和视觉回归测试减少多次迭代后的样式走样，同时打磨首页到结账页的移动端交互细节。",
    },
    {
      index: "04",
      title: "工作流 AI 提效与埋点核验",
      tags: ["Agent Skill", "MCP", "GTM / GA4", "Sentry"],
      detail:
        "把代码规范与测试检查写成可复用的 AI Skill，接入团队工具辅助日常查数与脚本处理。配套开发 GTM / GA4 埋点回读工具与前端异常告警，让线上问题更容易定位。",
    },
  ],
  contentSeries: [
    {
      code: "方向 01",
      title: "独立站页面走查与设计拆解",
      format: "真机录屏 + 长文笔记",
      detail:
        "挑具体的海外品牌站，从首屏速度、版式字号一路看到结账流程，拆开记录哪些细节顺手好买，哪些地方在劝退手机端访客。",
    },
    {
      code: "方向 02",
      title: "Shopify 定制与 AI 辅助开发",
      format: "实操记录 + 开源脚本",
      detail:
        "记录主题定制里的实际麻烦，比如设计稿落地走样、后台装修防覆盖，以及怎么用 Skill 和脚本省掉重复手工活。",
    },
    {
      code: "方向 03",
      title: "线上故障排查与数据核对",
      format: "排查手记 + 避坑清单",
      detail:
        "围绕移动端打开慢、GA4 归因漏数和多市场缓存串数这些踩过的坑，把复现条件、排查步骤和修法留档备查。",
    },
  ],
  collaborations: [
    {
      title: "独立站页面体验与速度排查",
      detail:
        "真机走查移动端首屏加载与结账流程卡点，梳理可以逐项落地的优化清单。",
    },
    {
      title: "Shopify 主题定制与老站整理",
      detail:
        "定制贴合品牌调性的页面组件与样式变量，理顺运营后台装修与代码发版的协作边界。",
    },
    {
      title: "GA4 / GTM 埋点与报错监控",
      detail:
        "梳理电商关键事件口径，配置自动化回读核验、隐私同意门控与前端异常告警。",
    },
    {
      title: "研发与运营 AI 工作流搭建",
      detail:
        "把高频的页面巡检、代码规范核对或数据整理流程沉淀成顺手的 Skill 与脚本工具。",
    },
  ],
  experience: [
    {
      period: "2026.08 – 2026.11",
      org: "出海智能硬件团队",
      scope: "双品牌独立站",
      role: "Shopify 全栈开发",
      note: "搭建双品牌 Shopify 主题工程（Vite + Liquid），隔离品牌样式与公共工具。独立开发 GTM / GA4 埋点核验工作台与隐私合规脚本，并在团队内落地飞书 Agent 与视频素材处理自动化流程。",
    },
    {
      period: "2024.08 – 2026.08",
      org: "出海家居品牌团队",
      scope: "多市场电商站",
      role: "高级前端工程师",
      note: "参与 Web 与门店端电商系统的渐进式重构，建设内部多主题组件库与视觉回归测试。日常维护 Node 中间层接口、Redis 页面共享缓存以及 Sentry / Datadog 监控告警。",
    },
    {
      period: "2022.08 – 2024.05",
      org: "互联网互动平台",
      scope: "活动页与运营后台",
      role: "前端开发工程师",
      note: "负责高并发活动页与运营后台开发，沉淀跨业务复用的页面模板与公共 UI 组件，接入前端报错收集与性能巡检工具。",
    },
    {
      period: "2020.12 – 2021.05",
      org: "互联网技术团队",
      scope: "自动化采集",
      role: "数据采集开发（实习）",
      note: "使用 Python 与浏览器自动化工具编写动态页面采集和数据清洗脚本，处理复杂交互与异常恢复。",
    },
  ],
  sites: [
    {
      name: "E-pig · 多市场独立站示例",
      url: "https://e-pig-au-sandbox.netlify.app/au",
      domain: "e-pig-au-sandbox.netlify.app",
      detail:
        "基于 Next.js 与多市场前缀路由搭建的商城演示站，串起完整的自动化检查流程。",
    },
    {
      name: "独立站组件与 Token 样例库",
      url: "https://6aaa5dc4ac6ac788331d9f01-xmjdptqoqe.chromatic.com/",
      domain: "chromatic.com · Storybook",
      detail:
        "拆解多个海外品牌站沉淀下来的 CSS 变量主题与无障碍交互组件预览。",
    },
    {
      name: "日常工具与开源收藏夹",
      url: "https://nb-github.pages.dev/",
      domain: "nb-github.pages.dev",
      detail: "平时顺手整理的 AI 开发工具、独立站设计参考与开源项目索引。",
    },
    {
      name: "GitHub · Lee-NG915",
      url: "https://github.com/Lee-NG915",
      domain: "github.com/Lee-NG915",
      detail: "这间博客、独立站组件示例与日常自动化脚本的源码仓库。",
    },
  ],
};

export function getSiteUrl(path = "/"): string {
  if (path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }

  const baseUrl = siteConfig.url.replace(/\/$/, "");
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;

  return `${baseUrl}${normalizedPath}`;
}

export function getSeoImageUrl(imagePath?: string): string {
  if (!imagePath) {
    return siteConfig.ogImage;
  }

  if (imagePath.startsWith("http://") || imagePath.startsWith("https://")) {
    return imagePath;
  }

  return imagePath.replace(/^\/cBlog/, "") || siteConfig.ogImage;
}
