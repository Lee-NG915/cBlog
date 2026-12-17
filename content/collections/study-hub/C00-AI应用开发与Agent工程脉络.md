---
title: Track C｜AI 应用开发与 Agent 工程脉络
slug: ai-roadmap
order: 30
status: published
excerpt: 从零系统掌握 AI 应用开发核心原理：多 Agent 编排、LLM 调用与结构化输出、RAG 全链路、幻觉控制、Eval 评测与企业安全边界。
---

# Track C｜AI 应用开发与 Agent 工程脉络

> **核心目标**：把「只会用 AI 工具」升级为「能讲清大模型应用底层机制、技术选型理由、评测方法论和生产踩坑」的 **AI 应用开发工程师**。

---

## 模块规划与进度

| 专题编号 | 主题 | 重点覆盖内容 | 优先级 | 状态 |
| :--- | :--- | :--- | :--- | :--- |
| [C01](../multi-agent-orchestration/) | 多 Agent 编排架构与工程取舍 | Harness vs 编排工具、MCP vs CLI+Skill、RPC 执行树 vs Mailbox/Actor、Outbox 与 Task/Dispatch 防覆盖、双层会话表与 Prompt Cache | P0 | 🟨 已生成初稿 |
| [C02](../ai-llm-rag-eval-essentials/) | LLM 原理、RAG、幻觉控制与 Eval 评测 | Tool Calling 闭环、Prompt Cache、受限解码/受控词表、证据链与四层核验、RAG 混合检索与 Rerank、Eval 盲测/RAGAS、框架选型与 AI 安全 | P0 | 🟨 已生成初稿 |
| `C03` | RAG 工程实战与源码拆解（后续按需补充） | 结合真实代码手把手过一遍切分、向量入库、Hybrid Search 与评测指标脚本 | P1 | ⬜ 待补充 |
| `C04` | LangGraph 状态机与自定义 Agent 实战（后续按需补充） | 用代码对比 LangGraph StateGraph 与原生 Harness + Skill 的落地差异 | P1 | ⬜ 待补充 |

---

## 简历高频自测清单（AI 岗必考）

- [ ] 能清晰对比 **MCP** 和 **CLI + Skill（渐进式披露）** 的优缺点及混合使用场景（详见 [C01](../multi-agent-orchestration/)）
- [ ] 能讲清大模型 **Tool Calling（函数调用）** 底层并不是模型自己执行代码，而是「模型输出结构化参数 → 宿主程序执行工具 → 结果回填 messages → 模型二次推理」的循环
- [ ] 能讲清 **RAG 为什么会检索不准**，以及切分粒度、元数据过滤、混合检索、Rerank 各自解决什么问题
- [ ] 能讲清如何量化评估一个 AI 应用的好坏（为什么“跑通功能”不等于“语义准确率达标”，以及离线基线盲测 + A/B 消融的做法）
- [ ] 能讲清 **Prompt Cache** 为什么能省钱提速，以及哪些改动会瞬间击穿前缀缓存
- [ ] 能讲清为什么不能只靠 System Prompt 写“只读/不许越权”来做安全防护，必须在工具与平台层做硬隔离

---

## 补充记录区

- 已完成：[C01-多Agent编排架构与工程取舍.md](../multi-agent-orchestration/)
