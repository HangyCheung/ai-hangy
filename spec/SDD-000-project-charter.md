# SDD-000: Project Charter

**Phase**: 0
**Status**: Draft
**Version**: v0.1
**Created**: 2026-06-09

## 项目目标

- 提升整体视觉品质
- 提升品牌感知
- 提升信息层级清晰度
- 提升内容发现效率
- 建立统一 Design System
- 建立可持续迭代的 Spec 工作流

## 项目边界

**不允许**:
- 调整核心产品结构
- 调整信息架构 (IA)
- 新增业务功能
- 重构核心流程

**允许**:
- 合理布局优化
- 视觉层级优化
- 微交互优化
- Phone / Pad 视觉重构

## 设计策略

- 方向: Material 3 x App Store Hybrid
- 关键词: Professional, Premium, Efficient, Trustworthy
- 方法论: Data Driven SDD

 ## 决策原则
 
 所有设计决策必须具备:
 1. 用户价值
 2. 数据依据
 3. 业务价值
 
 ```
 Problem → Evidence → Data → Hypothesis → Design Solution → Expected Impact
 ```
 
 ### 当前数据基础（Phase 1 已采集）
 
 | 数据源 | 内容 | 用于哪些 Spec |
 |--------|------|---------------|
 | [思路 副本](https://qcn3wi057vzm.feishu.cn/docx/E9fldRqo6ok7tPxWq18cI416ncg) | 频道 UV、下载行为、设备分布、用户画像 | SDD-002 |
 | 同上 | 用户反馈（安装失败/儿童模式/评论管理） | SDD-004 |
 | 同上 | 首页/搜索/游戏频道问题发现 | SDD-001 |
 
 ### 决策追溯规则
 
 从 Phase 2 开始，每项设计决策必须有追溯：
 
 ```
 设计决策（ADR）
   ↓ 依据
 SDD 数据分析结论
   ↓ 来源
 产品调研 / 埋点数据 / 用户反馈
 ```
 
 禁止"因为好看所以这样设计"——每条视觉选择必须回答：**这个方案解决了什么数据问题？**

## 成功标准

- [ ] 视觉品质提升可感知
- [ ] Design System 完整可交付
- [ ] 所有 Spec 可追溯至数据依据
- [ ] Phone 与 Pad 共享设计语言

## 页面优先级

| 优先级 | Phone | Pad |
|--------|-------|-----|
| P0 | 首页 | 首页 |
| P1 | 详情页 | 详情页 |
| P2 | 搜索页 | - |
| P3 | 分类页 | - |
| P4 | 个人中心 | - |

## 决策记录模板

```
Problem:
Evidence:
Data:
Decision:
Expected Impact:
Owner:
Date:
```
