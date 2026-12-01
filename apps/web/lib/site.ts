const DEFAULT_SITE_URL = "https://lee-ng915.github.io/cBlog";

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
    description: "独立站拆解与 AI 工程实操图文 / 视频",
  },
  {
    id: "douyin",
    label: "抖音",
    handle: "@color",
    href: "https://v.douyin.com/L7FuIx5n0Kw/",
    description: "60–90 秒独立站真机体检与设计拆解录屏",
  },
  {
    id: "github",
    label: "GitHub",
    handle: "@Lee-NG915",
    href: "https://github.com/Lee-NG915",
    description: "开源仓库、设计系统与自动化工具源码",
  },
];

export const siteConfig = {
  name: "Color Blog",
  title: "Color 手记",
  description:
    "出海独立站全栈工程、品牌设计系统落地与 AI 工作流实战记录，也留一些学习与生活片段。",
  author: "Color",
  url: resolveSiteUrl(),
  ogImage: "/og/default.png",
};

export const profile = {
  name: "李东海",
  penName: "Color",
  role: "出海独立站全栈开发 · 前端架构与 AI 工程化",
  tagline:
    "4 年前端架构与出海 DTC 独立站实战。日常聚焦三件事：把品牌设计 1:1 落成不拖慢首屏的代码，把 GA4 / GTM 埋点与线上异常变成可核验的数据，用 AI Skill 把重复的研发与运营流程固化下来。",
  email: "ngup915@163.com",
  wechat: "dong_hai_li_",
  socials: socialPlatformLinks,
  metrics: [
    { value: "4 年", label: "前端与全栈实战" },
    { value: "15+", label: "DDD 领域模块重构" },
    { value: "0 → 1", label: "双品牌站与组件库" },
    { value: "5000+", label: "AI 素材流水线登记" },
  ],
  highlights: [
    {
      index: "01",
      title: "多市场独立站架构与首屏提速",
      tags: ["Next.js App Router", "Shopify Liquid", "Nx Monorepo", "Redis ISR"],
      detail:
        "主导 Web + POS 双端、15 个 DDD 领域模块的渐进式重构，用 ESLint error 级边界规则固化四层依赖；建设 20+ Node BFF 接口与 Redis 分布式 ISR 共享缓存（含本地 LRU 降级兜底），并从 0 搭建双品牌 Shopify（Vite 7 + Liquid）隔离工程与运营配置三方安全合并机制。",
    },
    {
      index: "02",
      title: "品牌级设计系统与 1:1 还原治理",
      tags: ["Design Token", "Storybook", "Chromatic", "WAI-ARIA"],
      detail:
        "从 0 建设多主题组件库与语义化 Token 体系，结合 Storybook 交互示例与 Chromatic 视觉回归治理长期迭代中的样式漂移；自研覆盖电商 6 大漏斗页（Homepage → Checkout）的 Token 自动抽取脚本，持续维护跨品牌设计系统开源档案。",
    },
    {
      index: "03",
      title: "埋点自动化（GTM/GA4）与全链路可观测",
      tags: ["GTM / GA4", "Consent Mode", "Sentry", "Datadog RUM"],
      detail:
        "独立开发 GTM / GA4 埋点工作台与本地 Node 服务（Web + CLI），把配置计划、限流重试与回读核验转为工具化流程，配套含隐私同意门控与 PII 白名单脱敏的监控包；落地 Sentry 错误分桶 + 11 条互斥分层告警 + dd-trace 追踪，接通异常上下文辅助生成可审阅修复 PR。",
    },
    {
      index: "04",
      title: "AI 工程化与团队级 Agent 工作流",
      tags: ["Agent Skill", "MCP", "Playwright", "AI 视频流"],
      detail:
        "将业务上下文、架构约束与验收标准沉淀为可复用 Skill，串联类型检查、依赖边界、单测与端到端核验共 7 道质量门禁；主导部门级飞书 Agent 接入推广（打通 Google API / Shopify CLI / BI 查询 MCP 供业务自助取数），落地对接 5000+ 视频素材库的 AI 脚本拆解与智能选片工作流。",
    },
  ],
  contentSeries: [
    {
      code: "系列 01",
      title: "独立站深度体检 & 设计系统拆解",
      format: "真机录屏 + 博客长文 + Storybook",
      detail:
        "按「品牌商业画像 → 6 大漏斗页 Token → 转化摩擦与无障碍 → 官方 Lighthouse 实测」4 层证据链拆解海外标杆站，看清高级感与高转化背后的具体代码与间距规则。",
    },
    {
      code: "系列 02",
      title: "用 AI / Skill 改造 Shopify 独立站",
      format: "实操视频 / 图文 + 开源工作流",
      detail:
        "瞄准运营与研发交界的高频痛点：Figma 100% 还原规范（DESIGN.md）、主题组件开发、SEO / GEO 结构化巡检与后台装修防覆盖。",
    },
    {
      code: "系列 03",
      title: "独立站工程避坑 & 实测数据卡",
      format: "知识卡 + 深度排查手记",
      detail:
        "围绕移动端打开慢、GA4 / CAPI 归因丢单、多市场货币路由与缓存串数等真实线上故障，记录可复现的排查路径与修复方案。",
    },
  ],
  collaborations: [
    {
      title: "独立站 UI/UX、性能与 SEO 体检",
      detail:
        "双端真机走查、Core Web Vitals 首屏瓶颈定位、结账漏斗摩擦点与 Schema 结构化数据漏洞清单。",
    },
    {
      title: "Shopify 主题定制与老站提速重构",
      detail:
        "脱离模板公模感的品牌组件与 Design Token 落地，建立运营日常装修与研发发版互不覆盖的协作机制。",
    },
    {
      title: "GA4 / GTM 埋点与异常监控治理",
      detail:
        "标准电商事件契约梳理、GTM/GA4 自动化回读验收、欧美隐私合规门控及 Sentry 前端报错追踪。",
    },
    {
      title: "研发与运营团队 AI 工作流搭建",
      detail:
        "定制团队级 DESIGN.md 与工程 Skill 规范，接入 Shopify 研发流、飞书自助取数 Agent 或素材自动化工具。",
    },
  ],
  experience: [
    {
      period: "2026.08 – 2026.11",
      org: "出海智能硬件企业",
      scope: "双品牌 DTC 独立站",
      role: "Shopify 全栈开发",
      note: "从 0 搭建双品牌 Shopify 独立站 Nx Monorepo（Node 22+ / Vite 7 / Liquid），隔离品牌配置与公共工具；独立研发 GTM/GA4 埋点自动化工作台与隐私合规监控包；主导部门级飞书 Agent 推广及 5000+ 素材 AI 视频拆解选片流水线。",
    },
    {
      period: "2024.08 – 2026.08",
      org: "头部出海家居品牌",
      scope: "多市场 DTC 电商平台",
      role: "高级前端工程师",
      note: "参与 15 个领域模块的多市场电商平台（Web + POS 双端）渐进式重构；从 0 建设内部多主题组件库与 Chromatic 视觉回归体系；负责 20+ Node BFF 接口、Redis 分布式 ISR 共享缓存及 Sentry / Datadog 全链路可观测治理。",
    },
    {
      period: "2022.08 – 2024.05",
      org: "头部泛娱乐互动平台",
      scope: "高并发活动与中后台",
      role: "前端开发工程师",
      note: "负责核心营收活动 H5 与运营后台研发，沉淀多赛区通用模板与公共 UI 组件库，建设前端错误监控、交互回溯与 Lighthouse 性能回归工具。",
    },
    {
      period: "2020.12 – 2021.05",
      org: "大型互联网科技企业",
      scope: "工程技术事业群",
      role: "数据采集开发（实习）",
      note: "使用 Python 与浏览器自动化技术实现动态页面采集与数据清洗自动化，处理复杂页面交互与采集异常恢复。",
    },
  ],
  sites: [
    {
      name: "E-pig · 多市场 DTC 独立站基准",
      url: "https://e-pig-au-sandbox.netlify.app/au",
      domain: "e-pig-au-sandbox.netlify.app",
      detail:
        "Next.js 16 + 多市场前缀路由 + OpenNext / Workers 部署与 7 道自动化质量门禁的实战商城演示。",
    },
    {
      name: "DTC 设计系统博物馆",
      url: "https://6aaa5dc4ac6ac788331d9f01-xmjdptqoqe.chromatic.com/",
      domain: "chromatic.com · Storybook",
      detail:
        "拆解海外标杆独立站 6 大漏斗页沉淀的多品牌 CSS Variable 主题与无障碍交互组件库。",
    },
    {
      name: "AI 与开源收藏库",
      url: "https://nb-github.pages.dev/",
      domain: "nb-github.pages.dev",
      detail: "持续筛选整理的 AI 工程工具、独立站设计参考与开源项目索引。",
    },
    {
      name: "GitHub · Lee-NG915",
      url: "https://github.com/Lee-NG915",
      domain: "github.com/Lee-NG915",
      detail: "个人博客、多市场电商架构、设计系统与自动化脚本源码仓库。",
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
