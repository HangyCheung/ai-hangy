 # Elevation Tokens
 
 **Phase**: 2 (设计系统阶段产出)
 **状态**: ⏸ 待定义
 
 ## Token 命名规范
 
 ```
 {前缀}-{层级}
 ```
 
 - **前缀**: `elevate`
 - **层级**: `0` / `1` / `2` / `3` / `4` (数值 = 阴影层级)
 - 每层包含: `box-shadow` + `z-index`
 
 ## 待定义阴影
 
 | Token | 阴影值 | z-index | 用途 | 状态 |
 |-------|--------|---------|------|------|
 | elevate-0 | - | - | 基础层 | ⏸ |
 | elevate-1 | - | - | 卡片层 | ⏸ |
 | elevate-2 | - | - | 弹窗层 | ⏸ |
 | elevate-3 | - | - | 浮层 | ⏸ |
 
 ## 参考
 
 - Material 3 Elevation System
 - iOS UIBlurEffect
