/**
 * Color 手记 — 个人品牌核心梳理（单一事实来源）
 * 对外：/brand 页、站点简介；对内：样式 skill 可读 designSystemMapping。
 */

export const brandCore = {
  name: "Color 手记",
  tagline: "给自己留的一间小书房",
  essence:
    "这里更像一本慢慢写的本子，学到哪记到哪。做过的项目、生活里的小事，隔阵子翻回来还能看清当时的想法。",

  keywords: ["柔和", "舒缓", "学习", "个人记录"] as const,

  /** 访客页：我是怎样的人 / 这间站的气质 */
  personalityPublic: [
    {
      title: "风格",
      text: "就像给朋友写信，给自己写日记",
    },
    {
      title: "节奏",
      text: "留白多一点，一次读一件事",
    },
    {
      title: "立场",
      text: "正在学的人~",
    },
    {
      title: "画面",
      text: "暖色、安静、像纸本",
    },
  ],

  pursuits: [
    {
      title: "学习可以没写完",
      body: "记下此刻的理解，没想通的地方也如实留着",
    },
    {
      title: "工程文记语境",
      body: "除了结论，也记当时为什么这样选、踩过什么坑",
    },
    {
      title: "生活碎片也算数",
      body: "散步、半本书、一句对话",
    },
  ],

  contentPillars: [
    {
      slug: "learning",
      name: "学习记录",
      description: "最近在啃什么书和文档，自己怎么理解，又卡在哪个地方。",
      tone: "像跟未来的自己说话",
    },
    {
      slug: "technical",
      name: "工程札记",
      description: "写代码与上线部署时的真实取舍，包括工具怎么选。",
      tone: "带一点现场感",
    },
    {
      slug: "notes",
      name: "专题整理",
      description: "围绕一个主题整理的复盘、问题清单和阶段性记录。",
      tone: "像在整理一摞资料",
    },
    {
      slug: "life",
      name: "生活手记",
      description: "工作以外的小事，读过的书、出门见闻或随手记下的念头。",
      tone: "轻、具体、随性",
    },
  ],

  /** 访客页：读起来是什么感觉（不说技术实现） */
  readingExperience: [
    "暖一点的底色，眼睛不容易累，像摊开笔记本",
    "行距留宽一些，读到一半方便停下来想一会儿",
    "没有紧迫感，不催人一直点下去",
    "按主题慢慢翻，像整理和翻看自己的本地文件夹",
  ],

  /** 对内：语气与样式 skill 用（不出现在 /brand 访客页） */
  voice: {
    use: ["记", "翻", "回看", "慢慢", "随手", "这一篇", "记录于"],
    avoid: ["精选", "交付", "洞察", "本期", "赋能", "闭环"],
    language: "界面尽量用中文；技术名词保留英文就好。",
  },

  presentation: [
    "下拉菜单共用纸色面板、固定箭头和鼠尾草选中态；数字徽标保持单行。日期允许直接输入，日历需确认后应用",
    "背景偏暖，像摊开笔记本，不晃眼",
    "博客与后台统一采用系统中文无衬线字体，代码保留等宽；正文无需等待外部字体",
    "所有正文立即可见，不依赖脚本或滚动动画；首页保留可减少动效的轻入场",
    "卡片边框淡淡的，鼠标移上去改改颜色就行",
    "长文有目录和一条轻进度线，方便回看，不打断阅读",
    "按主题翻文章，不搞信息流那套",
    "后台用鼠尾草主按钮发布或更新单篇文章；下线单独确认。保存状态与博客状态并列呈现，运行中用青蓝、失败用文字配合错误色",
  ],

  designSystemMapping: [
    {
      brand: "统一表单控件",
      token: "@cblog/ui / --control-* / display-date-field",
      value: "46px 触控区、10px 圆角、可见焦点与单行选中值",
      usage: "博客搜索、后台筛选和文章设置；展开选项可换行，日期使用 UTC+8",
    },
    {
      brand: "纸色底",
      token: "background-light / background-dark",
      value: "#F6F1EA / #191715",
      usage: "整页背景（独立合成层暖色纹理，滚动零重绘）",
    },
    {
      brand: "墨色字",
      token: "ink / ink-muted / ink-soft",
      value: "#22201D / #5F574E / #73685D",
      usage: "正文、日期、次要说明",
    },
    {
      brand: "深苔与鼠尾草主色",
      token: "primary-* / accent-sage",
      value: "#495133 / #526847 / #EEF2E8",
      usage: "主操作按钮、分类胶囊、目录激活态与跨端品牌主锚点",
    },
    {
      brand: "陶土暖点缀",
      token: "accent-terra",
      value: "#9C4527",
      usage: "引用左边框与低频暖色点缀",
    },
    {
      brand: "青蓝链接",
      token: "accent-blue",
      value: "#315F72",
      usage: "正文里的链接",
    },
    {
      brand: "卡片容器",
      token: "editorial-card / surface-*",
      value: "圆角 + 浅边框",
      usage: "文章块、侧栏、模块外框",
    },
    {
      brand: "即时阅读",
      token: "正文直接渲染 / 首页 CSS 入场",
      value: "正文首屏可见，尊重减少动效偏好",
      usage: "不依赖滚动脚本显示文章",
    },
    {
      brand: "阅读进度",
      token: "reading-progress-*",
      value: "顶部 1px 鼠尾草色进度线",
      usage: "长文阅读反馈",
    },
    {
      brand: "目录导航",
      token: "toc-link / toc-link-active",
      value: "柔和背景高亮 + 当前章节强调",
      usage: "文章页目录",
    },
    {
      brand: "长文排版",
      token: "prose",
      value: "移动端 17px / 行高 1.9，桌面 18px / 行高 1.95",
      usage: "Markdown 正文；小屏减少内边距并允许宽内容横向滚动",
    },
    {
      brand: "标题字体",
      token: "font-display / 系统中文无衬线",
      value: "系统字形，600 字重",
      usage: "标题、卡片题名",
    },
    {
      brand: "界面字体",
      token: "font-sans / 系统中文无衬线",
      value: "系统字形，400–600 字重",
      usage: "导航、按钮、标签、元信息",
    },
    {
      brand: "代码字体",
      token: "font-mono / 本机等宽字体",
      value: "优先使用本机等宽字体，无需网络加载",
      usage: "行内代码、代码块",
    },
  ],

  /** /brand 访客页文案 */
  page: {
    intro:
      "你好，我是 Color。这间站用来放平时的私人笔记，记些学习与工程里的收获，也留一点生活日常。",
    closing:
      "若你也在找一块能慢慢读、慢慢写的地方，欢迎翻翻文章，不必订阅，也不必点赞。",
    sections: {
      essence: {
        label: "关于",
        title: "这间站对我来说",
        lead: "只是把正在经历的学习和生活，留成可以回看的文字。",
      },
      pursuits: {
        label: "态度",
        title: "我写的时候在意什么",
        lead: "写字的时候，我比较看重下面这三件事。",
      },
      pillars: {
        label: "内容",
        title: "你会在这里读到什么",
        lead: "大致分四类，边界也不严格，有时一篇里什么都有。",
      },
      experience: {
        label: "阅读",
        title: "我希望你读起来感觉怎样",
        lead: "样式只是为了读着舒服，下面这几条是我平时排版的习惯。",
      },
      look: {
        label: "样子",
        title: "一眼看上去",
        lead: "配色和版式的大致样子，下面的样例仅作预览，点不进去。",
      },
    },
    toc: [
      { id: "essence", label: "这间站" },
      { id: "pursuits", label: "我在意的事" },
      { id: "pillars", label: "读什么" },
      { id: "experience", label: "阅读感受" },
      { id: "look", label: "长什么样" },
    ],
    cta: {
      categories: "按主题翻翻",
      home: "从最新文章开始",
    },
  },
} as const;

export type BrandKeyword = (typeof brandCore.keywords)[number];
