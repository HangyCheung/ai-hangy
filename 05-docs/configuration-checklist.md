 # 配置清单 / Configuration Checklist
 
 **项目**: Android 3.0 视觉升级
 **更新日期**: 2026-06-09
 
 > 本文件记录项目所有依赖平台与工具的配置状态，供后续检查和排障使用。
 
 ---
 
 ## 1. GitHub
 
 | 项目 | 状态 | 详情 |
 |------|------|------|
 | gh CLI | ✅ 已安装 | /opt/homebrew/bin/gh |
 | 登录用户 | ✅ HangYCheung | keyring 认证 |
 | Token Scope | ✅ repo, gist, read:org | HTTPS 推送走 gh credential helper |
 | Git remote | ✅ origin | https://github.com/HangyCheung/android-3.0-visual-refresh.git |
 
 **验活**: `gh auth status` | `git fetch --dry-run`
 
 **项目 Skill**: [`$project-github`](../.agents/skills/project-github/SKILL.md)
 
 ---
 
 ## 2. 飞书 CLI (lark-cli)
 
 | 项目 | 状态 | 详情 |
 |------|------|------|
 | CLI 版本 | ✅ v1.0.49 | `npm install -g @larksuite/cli` |
 | App ID | ✅ cli_aaad521e92a31be0 | 飞书开放平台 |
 | 用户授权 | ✅ 张永航宇 | ou_16884e2cea409815452c14d1b5194eea |
 | Skill | ✅ 26 个 skill | 安装于 .agents/skills/ |
 | 文档总枢纽 | ✅ 已创建 | https://my.feishu.cn/docx/VFn6diiaqovseWxjU2Dcitjbnjd |
 
 **验活**: `lark-cli auth status`
 
 **项目 Skill**: [`$project-feishu`](../.agents/skills/project-feishu/SKILL.md)
 
 ---
 
 ## 3. Figma
 
 | 项目 | 状态 | 详情 |
 |------|------|------|
 | 插件 | ✅ 已启用 | figma@openai-curated |
 | 工具 | ✅ 已注册 | use_figma / get_screenshot / get_design_context 等 |
 | 设计文件 | 🔗 已关联 | https://www.figma.com/design/JakQ1Sd8r5p7GmDxsX2CyR |
 | 认证 | ⚠️ token 过期 | 需在 Codex 桌面版重新登录 |
 
 **项目 Skill**: [`$project-figma`](../.agents/skills/project-figma/SKILL.md)
 
 ---
 
 ## 4. Codex 桌面版
 
 | 项目 | 状态 | 详情 |
 |------|------|------|
 | 模型 | ✅ DeepSeek | deepseek-v4-flash, 127.0.0.1:15721 |
 | 项目信任 | ✅ 已标记 | trusted |
 | 插件 | ✅ 8 个 | Figma / Browser / Chrome / Computer Use / Docs / Sheets / Slides / Node REPL |
 
 ---
 
 ## 5. 项目文件结构
 
 | 目录 | 状态 | 内容 |
 |------|------|------|
 | 01-spec/ | 🟡 5 个文档 | SDD-000~004，Planning/Draft |
 | 02-design-system/ | 🔴 空 | Design Tokens + 组件未开始 |
 | 03-prototype/ | 🔴 空 | 原型未开始 |
 | 04-assets/ | 🔴 空 | 截图/参考未收集 |
 | 05-docs/ | ✅ 有内容 | workflow.md + configuration-checklist.md |
 | .agents/skills/ | ✅ 已配置 | 26 飞书 skill + 3 项目 skill |
 
 ---
 
 ## 6. 资源索引
 
 | 资源 | 链接 |
 |------|------|
 | 飞书总枢纽 | https://my.feishu.cn/docx/VFn6diiaqovseWxjU2Dcitjbnjd |
 | 工作流编排 | 05-docs/workflow.md |
 | GitHub 仓库 | https://github.com/HangyCheung/android-3.0-visual-refresh |
 | Figma 文件 | https://www.figma.com/design/JakQ1Sd8r5p7GmDxsX2CyR |
 
 ---
 
 ## 7. 变更历史
 
 | 日期 | 变更 | 操作人 |
 |------|------|--------|
 | 2026-06-09 | 初始创建 | Codex |
 | 2026-06-09 | 迁移至 05-docs/，关联 3 项目 Skill | Codex |
