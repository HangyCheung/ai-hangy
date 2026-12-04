 ---
 name: project-github
 version: 1.0.0
 description: "Android 3.0 视觉升级项目 GitHub 工作流 — 仓库信息、文件结构、提交规范、PR 流程、分支策略。当需要在 GitHub 中提交 Spec、更新 Design Tokens、创建 PR、管理版本时使用。"
 metadata:
   requires:
     bins: ["gh", "git"]
 ---
 
 # project-github — GitHub 工作流
 
 ## 仓库
 
 - **URL**: https://github.com/HangyCheung/android-3.0-visual-refresh
 - **认证**: gh CLI（用户 `HangyCheung`，token scope: repo / gist / read:org）
 - **分支前缀**: `codex/`（Codex 自动创建）
 
 ## 项目文件结构
 
 ```
 ├── 01-spec/                # SDD 规格文档（Phase 产物）
 │   ├── SDD-000 ~ SDD-004  # 审计与设计 spec
 │   └── _templates/        # Spec 编写模板
 ├── 02-design-system/      # 设计系统
 │   ├── tokens/            # color/ typography/ spacing/ elevation/
 │   └── components/        # search/ banner/ app-card/ navigation/
 ├── 03-prototype/          # 交互原型
 │   ├── phone/             # home/ detail/ search/
 │   └── pad/               # home/ detail/
 ├── 04-assets/             # 截图 / 参考 / 导出
 ├── 05-docs/               # 项目文档 + 工作流
 │   ├── workflow.md        # 总编排文档
 │   ├── configuration-checklist.md
 │   └── decisions/         # 设计决策 ADR
 ├── .agents/skills/        # 项目级 Skill
 └── README.md              # 项目入口
 ```
 
 ## 提交规范
 
 ```
 <type>(<scope>): <简短描述>
 
 [可选详细说明]
 ```
 
 - **type**: spec / token / component / prototype / docs / fix / chore
 - **scope**: sdd-000 / design-system / prototype / workflow
 - **示例**: `spec(sdd-001): 填写审计评分完成`
 
 ## PR 流程
 
 1. 分支创建（`codex/<feature>`）
 2. 修改文件
 3. commit + push
 4. 创建 PR（draft → ready → merge）
 
 ## Phase 提交时机
 
 | Phase | 提交内容 | 分支 |
 |-------|---------|------|
 | 1 | spec/ → SDD-001~004 定稿 | codex/phase-1-audit |
 | 2 | 02-design-system/ → tokens + components | codex/phase-2-design-system |
 | 3 | 01-spec/ → 设计 spec 更新 | codex/phase-3-visual |
 | 4 | 代码落地 | codex/phase-4-delivery |
 
 ## 故障排除
 
 - gh 认证失效 → `gh auth login`
 - 推送被拒 → 检查分支权限
