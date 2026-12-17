---
title: B01｜后端与全栈零基础速通：网络、BFF、缓存、数据库与容器
slug: backend-fullstack-essentials
order: 21
status: published
excerpt: 面向前端背景的后端零基础补齐手册：HTTP/OAuth/SSE/SSRF、Node BFF、Python/FastAPI 异步、MySQL 索引事务、Redis 多级缓存、分布式幂等与 Docker/K8s 入门。
---

# B01｜后端与全栈零基础速通：网络、BFF、缓存、数据库与容器

> **定位**：写给“后端零基础，但简历里已经用到 BFF、Redis、MySQL/MariaDB、Python、OAuth、Docker/K8s、幂等账本”的同学。用最直白的工程直觉把后端 6 大块打通，不背冷门八股。

---

## 一、网络协议、实时通信与鉴权安全

### 1. HTTP 演进与四种通信方式对比
- **HTTP/1.1**：持久连接（Keep-Alive），但同一 TCP 连接里存在**应用层队头阻塞**，浏览器通常同域最多开 6 个连接。
- **HTTP/2**：二进制分帧 + **多路复用**（一条 TCP 连接并行传多个请求）+ 头部压缩（HPACK），但底层仍是 TCP，丢包会引发传输层队头阻塞。
- **HTTP/3**：基于 UDP 的 QUIC 协议，解决传输层队头阻塞、建连更快（0-RTT/1-RTT）。

| 通信方式 | 方向 | 底层 | 典型场景 |
| :--- | :--- | :--- | :--- |
| **REST / HTTP** | 单向请求-响应 | HTTP | 绝大多数 CRUD、BFF 聚合接口 |
| **SSE（Server-Sent Events）** | 服务端单向推送流 | 普通 HTTP 长连接 | **大模型流式打字机输出**、实时通知（天然兼容 HTTP/Nginx，自动重连） |
| **WebSocket** | 全双工双向通信 | 独立 WS 协议 | 聊天室、协同编辑、实时语音/游戏 |
| **RPC（如 gRPC）** | 强契约远程调用 | HTTP/2 + Protobuf | 内部微服务间高性能通信 |

### 2. 身份认证：Cookie/Session vs JWT vs OAuth 2.0
- **Cookie + Session**：服务端把登录态存内存/Redis，浏览器只拿一个 `sessionId`（务必加 `HttpOnly` 防 XSS 窃取、`Secure` 仅 HTTPS、`SameSite=Lax/Strict` 防 CSRF）。优点是**服务端随时可踢人/吊销**。
- **JWT（JSON Web Token）**：`Header.Payload.Signature` 三段，服务端无状态验签。优点是免查库、易横向扩展；缺点是签发后过期前难以主动吊销（所以通常有效期设短）。
- **OAuth 2.0（对应简历飞书登录 & BI Token 续期）**：
  - **授权码模式核心步骤**：用户跳去第三方（如飞书）同意授权 → 带临时 `code` 跳回我方后端 → 我方后端拿 `code + client_secret` 在**服务端**换取 `access_token`（短期有效）和 `refresh_token`（长期续期）。
  - **安全铁律**：`access_token` 过期时用 `refresh_token` 自动续期；`refresh_token` 权限极大，**只存服务端安全存储或内存，绝不写进前端代码、普通日志或结果文档**。

### 3. Web 常见安全防线
- **XSS**：恶意脚本注入页面执行 → 防护：输出转义、CSP、Cookie 加 `HttpOnly`。
- **CSRF**：借用户浏览器已登录 Cookie 跨站伪造请求 → 防护：`SameSite` Cookie、CSRF Token、校验 `Origin/Referer`。
- **SSRF（服务端请求伪造，对应简历独立站审计工具）**：用户输入一个 URL 让服务端去抓（如 Playwright 扫描站点），攻击者传入 `http://127.0.0.1` 或云元数据地址 `169.254.169.254` 探测内网 → 防护：DNS 解析后校验目标 IP，**拒绝所有私网/回环/保留 IP 段**，并固定出口代理。

---

## 二、Node.js 服务端与 BFF 架构

### 1. 什么是 BFF（Backend For Frontend）？
- 处在前端与底层微服务之间的薄服务端层（如 Next.js 的 20+ API Route Handler）。
- **核心价值**：① 聚合多个后端接口减少前端串行往返；② 裁剪多余字段、做数据结构适配；③ 隐藏敏感密钥与鉴权逻辑；④ 统一做缓存、限流与错误兜底。

### 2. Node.js Event Loop 与浏览器的核心区别
- 浏览器主要是「微任务 + 宏任务 + 渲染帧」；Node.js 底层基于 **libuv** 分 6 个阶段（`timers` → `pending callbacks` → `idle/prepare` → `poll` → `check(setImmediate)` → `close callbacks`）。
- 额外重点：`process.nextTick` 优先级高于 `Promise.then`；Node 单线程擅长 **I/O 密集型**（网关、BFF、代理），不适合在主线程跑重 CPU 计算（会阻塞所有请求，需拆到 Worker Threads 或独立服务）。

---

## 三、数据库（MySQL / MariaDB）与缓存（Redis）

### 1. MySQL / MariaDB 必懂 3 件事
1. **索引为什么快（B+ 树）**：数据按主键有序存放在**聚簇索引**叶子节点（双向链表，范围查询极快）；普通索引（**二级索引**）叶子节点存的是主键值，查非索引列需要**回表**再查一次聚簇索引；如果查询列全在索引里就叫**覆盖索引**（无需回表）。
2. **联合索引最左前缀原则**：建了 `(a, b, c)` 联合索引，查 `a`、`a+b`、`a+b+c` 都能命中；跳过 `a` 直接查 `b` 无法命中。遇到慢查询先用 `EXPLAIN` 看 `type` 和 `key`。
3. **事务 ACID**：原子性（Atomic，全成或全败）、一致性（Consistency）、隔离性（Isolation，MySQL 默认 **Repeatable Read 可重复读**，通过 MVCC 实现快照读不加锁）、持久性（Durability）。

### 2. Redis 缓存三大经典故障与多级缓存（简历高频必考！）

| 故障名 | 现象与根因 | 工程解法 |
| :--- | :--- | :--- |
| **缓存穿透** | 查数据库和缓存里**都不存在**的恶意 Key，请求每次直打 DB | 缓存空值（短 TTL）或前置布隆过滤器（Bloom Filter） |
| **缓存击穿** | 某个**超级热点 Key 突然过期**，瞬间海量并发同时打向 DB | 互斥锁/Singleflight（只放 1 个请求回源重建缓存）或热点逻辑过期异步刷新 |
| **缓存雪崩** | **大量 Key 同时过期**或 Redis 宕机，全站流量压垮 DB | TTL 加随机抖动（Jitter）打散过期时间 + **本地 LRU 降级兜底** + 熔断限流 |

### 3. 结合你的简历：为什么设计「Redis 共享缓存 + 本地 LRU 降级 + `env + buildId` 隔离」？
- **为什么用 Redis 共享**：多副本部署下，Next.js 默认磁盘 ISR 缓存在各容器间不共享，会导致用户刷新看到忽新忽旧的数据。
- **为什么加本地 LRU 降级**：防 Redis 网络抖动或瞬断时整站雪崩，同时给极热数据减一次网络 RTT。
- **为什么 Key 带 `env + buildId`**：不同环境（staging/prod）防串库；带 `buildId` 确保新版本上线若数据结构变更，绝不读到旧版本残留的序列化缓存。

---

## 四、Python 与 FastAPI 异步后端（AI 岗必补！）

你已经会写 Python CLI、校验和爬虫脚本，补齐 AI 后端只需抓住 4 个核心概念：
1. **依赖隔离**：用 `venv` 或现代高速工具 `uv` 管理独立虚拟环境与锁文件（类似 Node 的 `pnpm`）。
2. **Pydantic（TS 的 Zod 等价物）**：用 Python 类型标注定义输入/输出数据模型，FastAPI 自动做参数校验、JSON 序列化并生成 OpenAPI（Swagger）文档——**同时也是校验大模型结构化输出的利器**。
3. **`async/await` 协程**：虽然 Python 有 GIL（限制多线程 CPU 并行），但调大模型 API、查数据库、读向量库全是 **网络 I/O 等待**，`asyncio` 协程单进程就能轻松扛高并发 I/O。
4. **FastAPI SSE 流式输出最小骨架**（面试写伪代码或讲原理直接用）：

```python
from fastapi import FastAPI
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
import asyncio

app = FastAPI()

class ChatRequest(BaseModel):
    session_id: str
    message: str

@app.post("/api/chat/stream")
async def chat_stream(req: ChatRequest):
    async def event_generator():
        for chunk in ["正在分析", "您的请求", "..."]:
            yield f"data: {chunk}\n\n"
            await asyncio.sleep(0.1)
        yield "data: [DONE]\n\n"

    return StreamingResponse(event_generator(), media_type="text/event-stream")
```

---

## 五、分布式可靠性、Docker 与 Kubernetes 入门

### 1. 异步任务与跨系统同步的 3 个铁律（对应你的埋点工作台 / 飞书同步 / 5000+ 视频迁移）
- **网络只有三种结果**：成功、失败、**超时（结果未知！）**。绝不能把超时等同于失败直接盲目重试，否则会造出重复消息或重复创建记录。
- **幂等性（Idempotency）**：同一个请求执行 1 次和执行 10 次结果完全一致。工程手段：**唯一业务键（如源事件 ID / 文件内容 Hash）+ 持久化状态账本 + 重试前先回读目标状态对账**。
- **限流与退避**：遇到下游 `429` 或瞬断，用**指数退避 + 随机抖动（Jitter）**错峰重试，避免重试风暴。

### 2. Docker 与 Kubernetes 极简心智模型
- **Docker**：
  - **Image（镜像）**：只读的分层打包模板（代码 + 运行时 + 系统依赖，保证“本地能跑线上就能跑”）；
  - **Container（容器）**：镜像跑起来的隔离进程实例；
  - **Volume（卷）**：容器删了数据会丢，持久化数据（或挂云存储 COS/数据库）绝不放容器临时磁盘。
- **Kubernetes（K8s）**：负责管理成百上千个容器的调度操作系统：
  - **Pod**：最小调度单元（通常跑 1 个主容器）；
  - **Deployment**：声明期望副本数，Pod 挂了自动拉起新副本；
  - **Service / Ingress**：给动态变化的 Pod 提供稳定内网地址与外网域名路由；
  - **Argo Rollouts（渐进发布）**：支持金丝雀（Canary，先切 10% 流量观察无错再放量）或蓝绿发布，出问题秒级回滚。

---

## 六、1–2 分钟面试口述卡

> **Q：你做前端出身，怎么保证全栈/后端接口和异步任务的稳定性？**
> 1. **读链路靠多级缓存与降级**：在 BFF 层用 Redis 共享缓存扛高并发、本地 LRU 防缓存抖动雪崩，Key 带 `env + buildId` 隔离版本。
> 2. **写链路靠幂等与对账**：无论是埋点自动化、飞书消息同步还是 5000+ 视频资产迁移，都坚持持久化状态账本 + 唯一幂等键；遇到超时或结果不明先回读目标状态再决定补偿，避免重复写入。
> 3. **安全与运维靠硬边界**：OAuth Refresh Token 仅留服务端内存、外部 URL 抓取做内网 IP 过滤防 SSRF、线上容器化部署配合渐进发布与可观测性告警兜底。
