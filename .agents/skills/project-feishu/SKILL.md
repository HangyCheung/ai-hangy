 ---
 name: project-feishu
 version: 1.0.0
 description: "Android 3.0 视觉升级项目飞书工作流 — 飞书文档总枢纽、数据收集表格、组件评审 Base、通知渠道、任务跟踪。当需要在飞书中创建文档、填写审计数据、发送通知、创建任务时使用。"
 metadata:
   requires:
     bins: ["lark-cli"]
 ---
 
 # project-feishu — 飞书工作流
 
 ## 项目总枢纽
 
 - **飞书文档**: [Android 3.0 视觉升级 — 项目总枢纽](https://my.feishu.cn/docx/VFn6diiaqovseWxjU2Dcitjbnjd)
 - **文档 ID**: `VFn6diiaqovseWxjU2Dcitjbnjd`
 
 ## 飞书 Skill 工具
 
 所有 lark-* skill 已安装于 `.agents/skills/`，按需加载：
 
 | 场景 | 加载 Skill |
 |------|-----------|
 | 创建/编辑文档 | lark-doc |
 | 填写审计评分、数据表格 | lark-sheets |
 | 组件评审数据库 | lark-base |
 | 存放截图、设计资产 | lark-drive |
 | 群聊通知 | lark-im |
 | 任务跟踪 | lark-task |
 | 安排评审会 | lark-calendar |
 | 写设计说明初稿 | lark-doc |
 | 制作阶段汇报 | lark-slides |
 | 查看通讯录 | lark-contact |
 | 数据分析 | lark-base / lark-sheets |
 
 ## Phase 使用指南
 
 ### Phase 1 — 审计
 
 1. 加载 `lark-sheets` → 创建审计评分表格
     - 维度: 品牌感、信息层级、一致性、可读性、内容消费效率、大屏体验
     - 平台: Phone 首页、Pad 首页、详情页等
 2. 加载 `lark-sheets` → 创建数据指标表格
     - PV / UV / CTR / 停留时长 / 下载转化率 / 搜索成功率
 3. 加载 `lark-drive` → 上传各页面截图
 4. 加载 `lark-base` → 创建组件清单数据库
     - 字段: 组件名 / 出现页面 / 当前质量 / 是否需刷新 / 备注
 5. 数据定稿后 → 通知加载 `project-github` 提交到 Git
 
 ### Phase 2 — 设计系统
 
 1. 加载 `lark-base` → 逐组件评审
 2. 评审通过 → 通知加载 `project-figma` 建组件库
 3. 设计定稿 → 通知加载 `project-github` 提交
 
 ### Phase 3 — 视觉设计
 
 1. 加载 `lark-doc` → 写设计说明
 2. 加载 `lark-im` → 分享 Figma 链接、拉评审
 3. 加载 `lark-calendar` → 安排评审会
 4. 评审通过 → 通知加载 `project-github` 更新 spec
 
 ### Phase 4 — 交付
 
 1. 加载 `lark-im` → 通知交付完成
 
 ## 认证信息
 
 - lark-cli v1.0.49
 - App ID: `cli_aaad521e92a31be0`
 - 用户: 张永航宇 (ou_16884e2cea409815452c14d1b5194eea)
 - 验活: `lark-cli auth status`
 
 ## 故障排除
 
 - token 过期 → `lark-cli auth login --recommend`
 - 权限不足 → 检查应用 scope 是否覆盖
