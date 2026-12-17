---
title: A01｜前端核心基础与 React / Next.js 原理速通
slug: frontend-core-react-next
order: 11
status: published
excerpt: 结合简历快速找回前端底层基础：JS 事件循环与闭包、TypeScript 类型边界、React Fiber 与 Hooks、Next.js App Router（RSC/Hydration/ISR）及 LCP 性能优化。
---

# A01｜前端核心基础与 React / Next.js 原理速通

> **适用范围**：解决“前端基础忘了一半”与“简历写了 Next.js App Router / RSC / ISR / LCP 3.5s→2.5s，怕被往深里追问”的核心痛点。

---

## 一、JavaScript 核心（面试防翻车底线）

### 1. 浏览器事件循环（Event Loop）
- **核心心智模型**：JS 单线程执行主栈（Call Stack）→ 同步代码跑完 → **清空全部微任务队列（Microtasks）** → 浏览器按刷新率决定是否执行渲染（`requestAnimationFrame` → Style → Layout → Paint）→ 取**一个**宏任务（Macrotask）执行 → 再次清空微任务。
- **常见任务分类**：
  - **微任务**：`Promise.then / catch / finally`、`queueMicrotask`、`MutationObserver`
  - **宏任务**：`setTimeout / setInterval`、I/O 回调、UI 事件、`MessageChannel`
- **高频坑**：`async` 函数在遇到第一个 `await` 之前是**同步执行**的；`await expr` 后面的代码等价于放进 `Promise.resolve(expr).then(...)` 的微任务。

### 2. 闭包、原型链与 `this`
- **闭包本质**：内部函数引用了外部词法作用域里的变量，即使外部函数已出栈，该变量仍被内部函数的 `[[Environment]]` 引用而无法被 GC 回收。
  - **经典风险**：React `useEffect` / 定时器 / 事件监听忘记清理导致的**内存泄漏**与**过期闭包（Stale Closure）**。
- **原型链查找**：访问对象属性时按 `obj → obj.__proto__ (Constructor.prototype) → ... → Object.prototype → null` 向上查找。
- **`this` 绑定优先级**：`new` 绑定 > 显式绑定（`call / apply / bind`）> 隐式绑定（`obj.fn()`）> 默认绑定；**箭头函数没有自己的 `this`**，直接捕获定义时外层词法作用域的 `this`。

### 3. Promise 并发控制（手写高频题骨架）
面试常考“最多同时发 N 个请求，完成后立即补下一个”：

```ts
async function runWithConcurrency<T>(
  tasks: Array<() => Promise<T>>,
  limit: number
): Promise<T[]> {
  const results: T[] = new Array(tasks.length);
  let nextIndex = 0;

  async function worker() {
    while (nextIndex < tasks.length) {
      const current = nextIndex++;
      results[current] = await tasks[current]();
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(limit, tasks.length) }, () => worker())
  );
  return results;
}
```

---

## 二、TypeScript 工程要点

- **`interface` vs `type`**：`interface` 支持声明合并、适合对象/组件契约；`type` 支持联合类型、交叉类型、映射与条件类型，适合复杂领域建模。
- **常用工具类型**：`Pick`、`Omit`、`Partial`、`Required`、`Record`、`ReturnType`、`Parameters`、`Awaited`。
- **结合简历的表达**：不仅用 TS 做类型提示，还用严格类型 + 运行时校验（如 JSON Schema / Zod / Pydantic）守住 BFF 接口、埋点事件契约与 AI 结构化输出的边界，避免 `any` 穿透。

---

## 三、React 18/19 核心原理

### 1. Fiber 架构为什么出现？
- **旧痛点（Stack Reconciler）**：递归 diff 整棵虚拟 DOM 树不可中断，组件树大时会长时间霸占主线程，造成动画卡顿、输入掉帧。
- **Fiber 解法**：把组件树拆成**可中断的链表节点（child / sibling / return）**，引入双缓存（`current` 树 vs `workInProgress` 树）：
  - **Render 阶段（可中断）**：计算 diff、打 Effect 标记；
  - **Commit 阶段（同步不可中断）**：一次性把变更提交到真实 DOM，避免半成品画面闪烁。

### 2. Hooks 原理与常见坑
- **为什么 Hooks 不能写在 `if` / 循环里？**：React 在 Fiber 节点上用**单向链表**按调用顺序存储 Hooks 状态；条件分支会打乱链表指针对应关系，导致状态错位。
- **`useMemo` / `useCallback` 误区**：它们本身有比较依赖数组和缓存引用的开销，**不要滥用**；只在两种场景下有价值：① 传给 `React.memo` 子组件避免级联重渲染；② 作为 `useEffect` 依赖避免死循环，或计算本身极耗时。

---

## 四、Next.js App Router 深度原理（对应简历核心项目）

### 1. RSC（React Server Components）vs Client Component
| 维度 | Server Component（默认） | Client Component（`"use client"`） |
| :--- | :--- | :--- |
| **执行位置** | 仅在服务端执行，**不进入浏览器 JS Bundle** | 服务端首屏预渲染 HTML + 浏览器端 Hydration 接管交互 |
| **能力边界** | 可直连数据库/内网服务/读密钥，不可用 `useState`/`useEffect`/浏览器 API | 可用 Hooks、事件监听、浏览器 API |
| **传参约束** | 传给 Client Component 的 props 必须**可序列化**（不能传函数或类实例） | 可通过 `children` 插槽包裹 Server Component，避免把整棵子树拖进客户端包 |

### 2. Hydration（水合）原理与常见坑
- **本质**：服务端先吐出完整 HTML 让首屏秒出，浏览器加载 JS 后重新执行组件树，把事件监听器和 React 状态**挂接到已有 DOM 上**。
- **Hydration Mismatch 常见原因**：在渲染中直接用了 `Date.now()`、`Math.random()`、`window`/`localStorage` 或非法 HTML 嵌套（如 `<p>` 套 `<div>`），导致服务端 HTML 与客户端首次渲染结果不一致。

### 3. SSR / ISR / CSR 的场景拆分（对应简历多市场电商）
- **RSC / ISR**：商品详情页（PDP）、类目页（PLP）、内容页等读多写少、SEO 强依赖页面，利用 ISR 增量静态再生 + 外部共享缓存（Redis）抗高并发，同时支持按需 revalidate。
- **CSR（客户端交互）**：购物车、库存实时校验、个性化推荐、登录态相关面板，避免把用户私密态污染进共享缓存。

---

## 五、浏览器渲染与 LCP 性能优化（对应简历 `3.5s → 2.5s`）

### 1. 浏览器关键渲染路径（CRP）
`HTML 解析 → DOM 树` + `CSS 解析 → CSSOM 树` → 合并 `Render Tree` → `Layout（重排/回流）` → `Paint（重绘）` → `Composite（合成层，transform/opacity 走 GPU 不触发回流重绘）`。

### 2. 拆解 LCP（Largest Contentful Paint）四段耗时
面试官问“你怎么把 LCP 从 3.5s 降到 2.5s 的？”，按 Google 官方四段模型答最专业：
1. **TTFB（首字节时间）**：CDN 边缘缓存、SSR/ISR 缓存命中、减少服务端串行查询。
2. **资源发现延迟（Load Delay）**：首屏主图不加 `loading="lazy"`，改用 `fetchpriority="high"` 与 `<link rel="preload">`；避免主图藏在 CSS `background-image` 或等 JS 执行完才渲染。
3. **资源加载耗时（Load Duration）**：WebP/AVIF 压缩、响应式 `srcset` 匹配视口、避免大图在移动端硬下载。
4. **渲染延迟（Render Delay）**：**清理首屏阻塞脚本**（`<script>` 改 `defer` / 异步延后）、**延迟加载第三方营销/埋点脚本**（放到交互或空闲时加载）、内联关键 CSS、减少首屏水合与字体闪烁（`font-display: swap`）。

### 3. HTTP 缓存速记
- **强缓存（不发请求，直接读本地）**：`Cache-Control: max-age=31536000, immutable`（适合带内容哈希的 JS/CSS 静态资源）。
- **协商缓存（发请求问服务端改没改，没改返回 `304`）**：`ETag / If-None-Match`（优先级高于 `Last-Modified / If-Modified-Since`），适合 `index.html` 或动态接口。

---

## 六、1–2 分钟面试口述卡

> **Q：你在 Next.js 电商项目里怎么兼顾 SEO、首屏速度和多市场动态数据？**
> 1. **渲染分层**：把页面拆成静态壳（RSC/ISR 承接 SEO 与首屏直出）+ 动态岛（价格/库存/购物袋走 Client Component 或 BFF 按需拉取），严格控制 `"use client"` 边界，防止大依赖打进客户端包。
> 2. **性能闭环**：针对 LCP 拆解 TTFB、资源发现、加载与渲染延迟四段——核心主图 `preload` + `fetchpriority="high"`，第三方营销与非关键脚本延后加载，减少首屏阻塞和闪烁，实战中把核心页 LCP 从 3.5s 压到了 2.5s。
> 3. **多实例缓存**：Next.js 默认文件系统 ISR 缓存在多副本部署下无法共享，所以我们自维护了 Redis 共享缓存 + 本地 LRU 降级层，并用 `env + buildId` 隔离缓存键，避免发版新旧结构串数据。
