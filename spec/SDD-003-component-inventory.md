# SDD-003: Component Inventory

**Phase**: 1
**Status**: Planning
**Version**: v0.1
**Created**: 2026-06-09

## 核心组件

| 组件 | 出现页面 | 当前视觉质量 | 是否需刷新 | 备注 |
|------|----------|--------------|------------|------|
| Search | 首页 | - | - | |
| Banner | 首页 | - | - | |
| App Card | 首页/搜索/分类 | - | - | |
| Category Card | 分类页 | - | - | |
| Ranking Card | 首页 | - | - | |
| Tag | 首页/详情页 | - | - | |
| Button | 全局 | - | - | |
| Navigation | 全局 | - | - | |

> 当前视觉质量待截图到位后评估。1=急需升级, 3=小幅优化, 5=无需改动

## 组件依赖

```
Search → (独立)
Banner → (独立)
App Card → Image + Text + Tag + Button
Category Card → Image + Text
Ranking Card → Image + Text + Number
Tag → Text + Color Token
Button → Text + Color Token + Radius Token
Navigation → Icon + Text + Color Token
```

## Phone vs Pad 差异

| 组件 | Phone 特征 | Pad 特征 |
|------|-----------|----------|
| Search | 紧凑 | 舒展 |
| App Card | 单列 / 双列 | 多列网格 |
| Category Card | 缩略 | 大尺寸 |
| Navigation | 底部 | 侧边 / 顶部 |
