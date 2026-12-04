 ---
 name: project-figma
 version: 1.0.0
 description: "Android 3.0 视觉升级项目 Figma 工作流 — Figma 设计文件链接、设计系统规范、Phase 各阶段 Figma 操作、变量命名规则、组件库结构。当需要在 Figma 中新建组件、设计页面、定义变量、导出切图时使用。"
 metadata:
   requires:
     bins: []
 ---
 
 # project-figma — Figma 工作流
 
 ## 设计文件
 
 - **Figma 文件**: [Android 3.0 视觉升级](https://www.figma.com/design/JakQ1Sd8r5p7GmDxsX2CyR/Android-3.0-%E8%A7%86%E8%A7%89%E5%8D%87%E7%BA%A7)
 - **文件 key**: `JakQ1Sd8r5p7GmDxsX2CyR`
 - **工作流文档**: `05-docs/workflow.md`
 
 ## 设计方向
 
 - Material 3 x App Store Hybrid
 - 关键词: Professional, Premium, Efficient, Trustworthy
 
 ## 页面优先级
 
 | 优先级 | Phone | Pad |
 |--------|-------|-----|
 | P0 | 首页 | 首页 |
 | P1 | 详情页 | 详情页 |
 | P2 | 搜索页 | — |
 | P3 | 分类页 | — |
 | P4 | 个人中心 | — |
 
 ## Phase 操作指南
 
 ### Phase 2 — 设计系统
 
 - 在 Figma 中建立组件库（variants + auto layout）
 - 定义 Design Variables（颜色、字体、间距、圆角）
 - 命名规范：`{token}/{usage}/{state}` 三层
 
 ### Phase 3 — 视觉设计
 
 - 按 P0→P4 顺序出图
 - Phone / Pad 共享设计语言
 - 每个页面完成后通知 review
 
 ### Phase 4 — 交付
 
 - 标注、切图、设计链接导出
 - 交付前走 review
 
 ## 依赖
 
 - Codex 桌面版 Figma 插件（需有效登录态）
- `codex_apps` 的 Figma MCP 工具（use_figma / get_screenshot / get_design_context）
 
 ## 故障排除
 
 - `token_invalidated` → 需在 Codex 桌面版重新登录 OpenAI 账号
 - 使用 `lark-cli im message send` 通知设计完成
 - 设计决策记录在 `05-docs/decisions/` 的 ADR 中
