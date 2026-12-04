# Android 3.0 视觉升级

**SDD (Spec Driven Design)** — Android Phone + Pad 应用商店视觉升级项目

## 项目概述

- **项目类型**: Android Phone + Pad 应用商店视觉升级
- **方法论**: Data Driven SDD (Spec Driven Design)
- **核心原则**: Spec > UI, Design System > Page, Data > Opinion, Component > Page
- **边界**: 不调整核心结构 / IA / 业务功能 / 核心流程

## 从哪里开始

- [模块查看导航](05-docs/module-navigation.md)：页面／卡片／组件 → 站点预览、当前规格、源码及交付入口。
- [项目规则](AGENTS.md)：改动范围、token约束、验证和交付要求。
- [我的体系 Spec](spec/mine-page-spec.md)：账号、管理卡、空间清理、应用更新、小游戏与壁纸。
- [应用内弹窗 Spec](spec/popup-dialog-spec.md)：Phone、Pad横竖屏尺寸及遮罩。
- [搜索页规则](05-docs/search-page-rule.md)：搜索前、搜索中及搜索结果。

业务数值只在对应规格维护，README不重复抄写。未具备独立业务Spec的页面在模块导航中明确标注。

## 目录结构

```
├── AGENTS.md       # 项目协作规则
├── spec/           # 当前业务规格及早期SDD文档
├── tokens/         # 基础变量与样式源
├── prototype/lenovo-design-system/ # 站点、真机预览、组件及生成器
├── 05-docs/        # 规则索引、适配规则、实施记录与交接
└── 04-assets/      # 设计素材
```

## 早期 SDD 文档

以下为项目阶段文档，不替代上述页面业务规格；内容成熟度以文件自身声明为准。

| 文档 | 用途 |
| --- | --- |
| [SDD-000](spec/SDD-000-project-charter.md) | 项目章程 |
| [SDD-001](spec/SDD-001-visual-audit-matrix.md) | 视觉审计 |
| [SDD-002](spec/SDD-002-data-inventory.md) | 数据清单 |
| [SDD-003](spec/SDD-003-component-inventory.md) | 组件清单 |
| [SDD-004](spec/SDD-004-design-debt-report.md) | 设计债务 |

弹窗规格：[应用内 Alert / Dialog](spec/popup-dialog-spec.md)，包含 Phone、Pad 横竖屏布局和遮罩例外。

## 相关工具

- **Figma**: [Android 3.0 视觉升级](https://www.figma.com/design/JakQ1Sd8r5p7GmDxsX2CyR/Android-3.0-%E8%A7%86%E8%A7%89%E5%8D%87%E7%BA%A7)
- **GitHub**: [store-android-13.0](https://github.com/TAI-IPX/store-android-13.0)

## Lenovo Design System Preview

组件库第一版位于 [`prototype/lenovo-design-system`](prototype/lenovo-design-system)，只针对 Android Phone / Pad 使用。HTML 仅作为变量与组件治理预览，研发落地代码以 Android XML resource 和 XML layout 片段为准。

```bash
cd prototype/lenovo-design-system
npm run dev
```

本地预览地址：`http://localhost:4173`

后续新增页面和组件优先使用语义变量；如果缺少变量，先补 token，再输出 XML 组件实现。
 
 ## 工具协同
 
 三条工具链构成一条产线，各司其职、数据单向流动：
 
 ```
 飞书 (协作层)  ──→  Figma (设计层)  ──→  GitHub (事实层)
    ↑                                        │
    └──────────── 评审回馈 ──────────────────┘
 ```
 
 | 工具 | 管什么 | 不做什么 |
 |------|--------|---------|
 | **Figma** | 视觉设计、组件库、原型 | 不做文档协作、不做数据统计 |
 | **GitHub** | Spec / Token / 代码 / ADR 版本管理 | 不做实时协作、不做设计稿 |
 | **飞书** | 数据收集、团队评审、任务跟踪 | 不做设计稿、不做版本管理 |
 
 详细工作流 → [05-docs/workflow.md](05-docs/workflow.md)
 

## 项目级 Skill

3 个 Skill 封装各工具操作规范，`workflow.md` 统一调度：

| Skill | 内容 | 触发场景 |
|-------|------|---------|
| [`$project-figma`](.agents/skills/project-figma/SKILL.md) | Figma 文件链接、组件库规范、设计任务 | 做设计时 |
| [`$project-github`](.agents/skills/project-github/SKILL.md) | 仓库信息、文件结构、提交/PR 规范 | commit / PR 时 |
| [`$project-feishu`](.agents/skills/project-feishu/SKILL.md) | 文档总枢纽、数据表格、评审 Base、通知 | 协作/数据/通知时 |

调度指南 → [05-docs/workflow.md](05-docs/workflow.md)

## 配置与环境记录

[配置清单](05-docs/configuration-checklist.md)保留工具配置记录；登录、授权和服务是否在线需按当前环境检查，不将历史状态作为可用性保证。项目已包含站点、变量和业务实现，不再使用早期“空目录／尚未开始”摘要。
