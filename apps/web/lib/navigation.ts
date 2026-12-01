import {
  siteConfig,
  socialPlatformLinks,
  type SocialPlatform,
} from "./site";

// 导航配置
export interface NavItem {
  label: string;
  href: string;
  icon?: string;
}

export interface CategoryNavItem {
  label: string;
  href: string;
  count: number;
}

export interface SocialLink {
  id: SocialPlatform;
  label: string;
  href: string;
  icon: SocialPlatform | string;
  description?: string;
}

export interface UserProfile {
  id?: string;
  name?: string;
  nickname?: string;
  email?: string;
  avatar?: string;
  bio?: string;
}

export const userProfile: UserProfile = {
  id: undefined,
  name: siteConfig.author,
  nickname: siteConfig.author,
  email: undefined,
  avatar: undefined,
  bio: siteConfig.description,
};

// 主导航项
export const mainNavItems: NavItem[] = [
  {
    label: "首页",
    href: "/",
    icon: "home",
  },
  {
    label: "主题",
    href: "/categories",
    icon: "folder",
  },
  {
    label: "搜索",
    href: "/search",
    icon: "search",
  },
  {
    label: "关于",
    href: "/about",
    icon: "user",
  },
];

// 跨平台社交链接（与 site.ts 保持单一事实来源）
export const socialLinks: SocialLink[] = socialPlatformLinks.map((item) => ({
  id: item.id,
  label: item.label,
  href: item.href,
  icon: item.id,
  description: item.description,
}));

export const projectLinks: NavItem[] = [];
