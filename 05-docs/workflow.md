 # 工作流编排 — Skill 调度中心
 
 **项目**: Android 3.0 视觉升级
 **更新日期**: 2026-06-09
 
 ---
 
 ## 架构
 
 本项目通过 3 个 `$project-*` Skill 封装各工具的操作规范，由 `workflow.md` 统一编排调度。
 
 ```
                    ┌──────────────────────┐
                    │    workflow.md        │
                    │  (编排调度中心)        │
                    └──────┬───────┬───────┘
                           │       │
              ┌────────────┘       └────────────┐
              ▼                                  ▼
     ┌────────────────┐                ┌────────────────┐
     │ $project-figma │                │ $project-github │
     │ 设计层 Skill   │                │ 事实层 Skill    │
     └────────────────┘                └────────────────┘
              ▲
              │
     ┌────────────────┐
     │ $project-feishu│
     │ 协作层 Skill   │
     └────────────────┘
 ```
 
 ### 各 Skill 职责
 
 | Skill | 管什么 | 工具 | 触发场景 |
 |-------|--------|------|---------|
 | **$project-figma** | Figma 设计文件链接、组件库规范、变量命名、各阶段 Figma 操作 | Figma MCP 工具 | 需要设计页面/组件/原型时 |
 | **$project-github** | 仓库信息、文件结构、提交/PR 规范、各阶段提交时机 | gh + git | 需要 commit/push/PR 时 |
 | **$project-feishu** | 飞书文档总枢纽、数据收集表格、组件评审 Base、通知、任务 | lark-cli + lark-* skills | 需要协作/数据/通知时 |
 
 ### 依赖
 
 - `$project-figma` 依赖 Codex Figma 插件（需有效登录态）
 - `$project-github` 依赖 gh CLI（已登录 HangyCheung）
 - `$project-feishu` 依赖 lark-cli（已授权张永航宇）
 
 ---
 
 ## Phase 0：前期准备（已完成）
 
 `$project-feishu` → 安装 lark-cli + skills
 `$project-github` → 配置仓库 remote
 `$project-figma` → 启用 Figma 插件（⚠️ token 需刷新）
 
 ---
 
 ## Phase 1：审计
 
 **目标**: 截图评分 + 数据收集 + 组件基线
 
 ```
 ┌─ $project-feishu ────────────────────────┐
 │ ① lark-sheets → 审计评分表格             │
 │ ② lark-sheets → 数据指标表格 (PV/UV/CTR) │
 │ ③ lark-drive → 上传各页面截图            │
 │ ④ lark-base → 组件清单数据库             │
 └──────────────────────────────────────────┘
                      ↓ 数据定稿后
 ┌─ $project-github ────────────────────────┐
 │ ⑤ commit spec/SDD-001 ~ 004 到 Git       │
 │ ⑥ git push origin codex/phase-1-audit    │
 └──────────────────────────────────────────┘
 ```
 
 **提交规范**: `spec(sdd-001): 填写审计评分完成`
 **产出**: 飞书 Sheets 数据 + Git 锁定 spec v1.0
 
 ---
 
 
 ## Phase 2：设计系统定义
 
 **目标**: Design Tokens + 组件库
 
 ```
 ┌─ $project-feishu ────────────────────────┐
 │ ① lark-base → 组件评审数据库             │
 │   (逐组件：状态 / 方案 / 评审结论)        │
 └──────────────────────────────────────────┘
                      ↓ 评审通过
 ┌─ $project-figma ────────────────────────┐
 │ ② 建立组件库 (variants + auto layout)    │
 │ ③ 定义 Design Variables                 │
 │   (color / typography / spacing / radius)│
 └──────────────────────────────────────────┘
                      ↓ 设计定稿
 ┌─ $project-github ────────────────────────┐
 │ ④ 同步到 02-design-system/              │
 │   ├── tokens/(color/typography/spacing/) │
 │   └── components/(search/banner/card/)   │
 │ ⑤ git push origin codex/phase-2-ds      │
 └──────────────────────────────────────────┘
 ```
 
 **提交规范**: `token(color): 定义品牌色板` / `component(app-card): 规范定义`
 **产出**: Figma 组件库 + Git 锁定的 tokens + 组件规范
 
 ---
 
 ## Phase 3：视觉设计
 
 **目标**: Phone / Pad 高保真设计
 
 ```
 ┌─ $project-feishu ────────────────────────┐
 │ ① lark-doc → 写设计说明                  │
 │ ② lark-im → 分享 Figma 链接拉评审        │
 │ ③ lark-calendar → 若需集中评审排会       │
 └──────────────────────────────────────────┘
                      ↓ 反馈收集
 ┌─ $project-figma ────────────────────────┐
 │ ④ 按 P0→P4 顺序出高保真设计稿           │
 │ ⑤ 修改定稿                              │
 └──────────────────────────────────────────┘
                      ↓ 设计定稿
 ┌─ $project-github ────────────────────────┐
 │ ⑥ 更新 01-spec/ 设计 spec               │
 │ ⑦ 更新 05-docs/decisions/ ADR           │
 │ ⑧ git push origin codex/phase-3-visual  │
 └──────────────────────────────────────────┘
 ```
 
 **提交规范**: `docs(design-spec): 首页设计定稿`
 **产出**: Figma 高保真 + Git spec + ADR
 
 ---
 
 ## Phase 4：交付
 
 **目标**: 开发交付
 
 ```
 ┌─ $project-figma ────────────────────────┐
 │ ① 导出标注 / 切图 / 设计链接            │
 └──────────────────────────────────────────┘
                      ↓
 ┌─ $project-github ────────────────────────┐
 │ ② 代码落地 + PR                         │
 │ ③ PR review → merge                     │
 └──────────────────────────────────────────┘
                      ↓
 ┌─ $project-feishu ────────────────────────┐
 │ ④ lark-im → 通知交付完成                │
 └──────────────────────────────────────────┘
 ```
 
 **产出**: 代码 + Figma 设计资产 + 飞书通知
 
 ---
 
 ## 总铁律
 
 1. **不跨层存数据**：截图只存飞书云盘，不给 git 里塞大文件
 2. **不跨层做设计**：不用飞书文档画图，不用 GitHub 做视觉稿
 3. **一切决策可追溯**：每次 Git 提交对应一次飞书评审结论，每次 Figma 更新对应一个 ADR
 4. **GitHub 是最终真相**：飞书和 Figma 里的东西可以改，GitHub 里的 spec 是锁定基线
 5. **不重复录入**：数据只在飞书填一次，设计只在 Figma 做一次
 6. **先加载 Skill 再执行**：每个步骤开始前先加载对应的 `$project-*` Skill，获取最新的操作规范
