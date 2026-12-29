# 鸿蒙应用收藏集

一个面向 HarmonyOS / OpenHarmony 的开源应用仓库收藏集，致力于收录并展示已适配鸿蒙平台的开源项目，支持通过配置文件一键导入兼容 GitStore 协议的客户端（如 GitBox / 小白盒子）。

[![License: GPL-3.0](https://img.shields.io/badge/license-GPL--3.0-blue)](LICENSE)
[![Platform](https://img.shields.io/badge/platform-HarmonyOS%20%2F%20OpenHarmony-green)](https://www.openharmony.cn)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen)](CONTRIBUTING.md)

## 在线页面

**https://xiaobaigroup.github.io/HMOSHapURL/**

页面支持搜索、分类筛选、单应用一键导入，以及「一键导入到小白盒子」整份收藏集导入（`gitbox://` 深链）。应用列表以在线页面为准，README 不再重复维护表格。

## 快速导入

配置文件：[repo_config.json](repo_config.json)

- 导入链接（推荐，CDN）：
  `https://cdn.jsdelivr.net/gh/xiaobaigroup/HMOSHapURL@main/repo_config.json`
- 导入链接（原始，GitHub 访问不畅时可能超时）：
  `https://raw.githubusercontent.com/xiaobaigroup/HMOSHapURL/main/repo_config.json`
- 导入链接（加速）：
  `https://ghfast.top/https://raw.githubusercontent.com/xiaobaigroup/HMOSHapURL/main/repo_config.json`
- 网页预览：https://github.com/xiaobaigroup/HMOSHapURL/blob/main/repo_config.json

导入步骤（GitBox / 小白盒子）：

1. 进入仓库列表页，选择「URL 导入」
2. 粘贴上述导入链接并确认
3. 等待批量导入完成（版本信息由客户端从各仓库 Releases 实时获取）

也支持深链导入（需 GitBox（小白盒子）支持 `gitbox://` 的版本）：

- 整份收藏集：`gitbox://import?config=<导入链接>`
- 单个仓库：`gitbox://import?repo=<仓库地址>&label=<应用名>`

> 配置文件中的每条只指向仓库主页，不存放安装包本体。

## 收录规则

- 开源、已适配 HarmonyOS / OpenHarmony、可获取 `.hap` / `.app` / `.zip` 等鸿蒙安装包
- 不限代码托管平台：GitHub、Gitee、GitCode、GitLab 等公开仓库均可收录（GitBox 版本自动检测支持 GitHub / Gitee / GitCode）
- 合法合规、来源可靠（优先官方主仓库）；衍生版、分支、原版、预发布链接写入 `remark`，不单独建条目
- 已归档但安装包仍可获取：保留条目，`remark` 标注「已归档」；长期不活跃：保留条目，`remark` 标注「不活跃」

完整收录标准、字段规范与提交步骤见 [CONTRIBUTING.md](CONTRIBUTING.md)，变更记录见 [CHANGELOG.md](CHANGELOG.md)。

## 免责声明

- 本仓库与在线页面仅提供第三方项目仓库链接的收藏汇总，不托管任何安装包，不对被收录项目的内容、安全性及合法性负责
- 安装任何应用前请自行评估风险；如发现侵权或违规内容，请通过 Issue 联系移除

## 开源协议

本收藏集自身采用 [GPL-3.0](LICENSE) 授权，不改变被收录项目各自的授权协议。
