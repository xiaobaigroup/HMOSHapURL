# 更新日志

本文件记录收藏集网页、收录规范与条目变更。收藏条目以 `repo_config.json` 为准。

## 2026-12-29

### 收录条目

- 新增 **轻鸿**（XHXYT/Qinghong）：HarmonyOS 轻快浏览器，标签 `浏览器`、`网络`
- 新增 **Pixark**（XHXYT/Pixark）：HarmonyOS 原生轻量级 Pixiv 第三方客户端，标签 `插画`、`小说`、`阅读`
- 新增 **FQHouseOH**（crazypig321/FQHouseOH）：小说 / 短剧 / 漫剧 / 漫画 / 听书聚合客户端鸿蒙原生移植版（上游 fqapp），标签 `阅读`、`短剧`、`影音`
- 新增 **FlClash-HarmonyOS**（se-planet/FlClash-HarmonyOS）：基于 Concord 内核的 HarmonyOS 7 开源代理客户端（鸿蒙原生移植版），标签 `网络`、`工具`；备注 HarmonyOS 7 ARM64、仅提供未签名 HAP 需自行签名安装，上架者 se-planet
- 更新 **AnimeZ**：主仓库切换为活跃维护的 XHXYT/AnimeZ，原版 Z-P-J/AnimeZ 在备注标注不活跃
- 补充 **AxonHub-Harmony** 上架者为 fryandev（PR 收录），其余条目上架者标注为「网络收录」
- 标签体系调整：原单值 `category` 升级为多标签 `tags`（1~3 个，常用词表新增 `插画`、`小说`、`短剧`）

### 网页站点

- 卡片列表支持搜索、多标签筛选、每页条数三档可选（12 / 24 / 48，自动记忆）
- 列表分页展示，每次刷新随机打乱展示顺序
- 新增悬浮「回到顶部」按钮
- 卡片显示上架者，PR 收录的上架者可点击跳转对应 GitHub 主页
- 标题右侧黄色状态徽标支持「已归档」「不活跃」（仅认条目自身状态，括号内转述不误标）

### 收录规范

- 新增 `tags`（多标签）、`submittedBy`（上架者）字段并更新字段顺序与 PR 模板
- 标签支持 PR 申请新增（常用词表 + 申请说明）
- 不再限定 GitHub，支持任意公开代码托管平台（GitHub / Gitee / GitCode / GitLab 等）
- 长期不活跃、已归档条目在备注中标注

## 2026-12-29（站点上线）

- 新增 GitHub Pages 在线页面（`docs/`），数据实时读取 `main` 分支 `repo_config.json`
- 支持 `gitbox://` 深链：整份收藏集一键导入、单应用一键导入到新增仓库表单
- README 应用列表迁至在线页面；新增 CONTRIBUTING.md 与 PR 模板
- 配置文件规范化：补全 `intro`、统一字段与格式、修正重定向链接
