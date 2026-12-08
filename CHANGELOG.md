# Changelog

[English](#english) · [简体中文](#简体中文)

## English

This project follows [Semantic Versioning](https://semver.org/) (`MAJOR.MINOR.PATCH`). `package.json` is the single source of truth for the application version (`APP_VERSION`), distinct from project bundle `schemaVersion`, Excel exchange template versions (`v3`), and per-project saved version snapshots.

### [Unreleased]

### [0.2.1] - 2026-12-08

- **Application version management**: Added SemVer release tracking in `package.json`, automatic build-time injection via `scripts/build.cjs` (`APP_VERSION`, `<meta name="app-version">`, and footer version indicator `#appVersionBadge`), bilingual `CHANGELOG.md`, and annotated Git tag (`v0.2.1`) conventions.
- **Task & version dialogs**: Fixed task modal `lag` recalculation and persistence when editing start dates on dependent sub-tasks; cleared `#mdStart` and `#mdFinish` when switching to TBC predecessors; hid `#mdPrioWrap` for main tasks; enabled fractional progress (`step="any"`) in `#mdPct`; fixed `nextVersionTag()` integer minor version increments past `V1.9`; added author persistence across version modal saves.
- **Views, filters & Gantt baseline**: Added stale filter fallback to `ALL` / `NONE` across family, person, group and baseline selectors; filtered inner sub-tasks and rendered signed `Lag` in task cards; applied active filters to people participation and matrix tables while freezing the first two matrix columns (`position: sticky`); included baseline bounds in Gantt timeline calculations, aligned the footer baseline swatch color (`#b8b4a9`), and widened the `finish` column dynamically when a baseline is active.
- **Excel & download compatibility**: Stopped appending `;charset=utf-8;` to binary `.xlsx` Blob downloads; stripped `<rPh>` phonetic runs, used namespace-safe `getAttributeNS` for worksheet relationships, and accepted sequential omitted `<row r>` / `<c r>` attributes while preserving strict rejection of invalid explicit cell references.

### [0.2.0] - 2026-10-27

- Verified offline single-file project workspace baseline (`src/index.html`) with modular `src/app/` sources, 1–10 configurable groups, controlled Excel v3 exchange (v1/v2 positional compatibility), limited Microsoft Project XML import/export with calendar-day conversion, guided Import → Edit → Export workflow, browser storage usage/failure banners, SHA-256 JSON backup receipts, bilingual UI (English / Simplified Chinese), and automated logic/browser verification gates.

## 简体中文

本项目采用[语义化版本](https://semver.org/lang/zh-CN/)（`MAJOR.MINOR.PATCH`）。`package.json` 中的 `version` 是应用版本号（`APP_VERSION`）的唯一来源，独立于项目包 `schemaVersion`、Excel 交换模板版本（`v3`）及项目内用户保存的版本快照标签。

### [Unreleased]

### [0.2.1] - 2026-12-08

- **应用版本号管理**：建立基于 `package.json` 的 SemVer 版本管理规范，由 `scripts/build.cjs` 在构建时自动注入 `APP_VERSION`、`<meta name="app-version">` 与页脚版本提示 `#appVersionBadge`，新增中英文 `CHANGELOG.md` 并约定发布时打 `vX.Y.Z` 注释标签。
- **任务与版本弹窗修复**：修复在任务弹窗修改带前置任务开始日期时未反算并持久化 `lag` 的问题；切换至 TBC 前置任务时清空 `#mdStart` 与 `#mdFinish`；主任务弹窗隐藏无效的优先级字段（`#mdPrioWrap`）；`#mdPct` 支持小数进度（`step="any"`）；修复 `nextVersionTag()` 超过 `V1.9` 后浮点回绕的问题，并记住上次填写的版本更新人。
- **多视图筛选与甘特基线修复**：筛选器选项失效时自动回退至 `ALL` / `NONE`；任务卡片同步过滤子任务并显示带符号 `Lag`；人员参与统计与矩阵表响应阶段/人员/组别筛选，并冻结矩阵前两列（`position: sticky`）；甘特时间轴纳入对比基线起止边界，统一图例基线色块（`#b8b4a9`），启用基线对比时动态加宽交付日期列。
- **Excel 与下载兼容性修复**：二进制 `.xlsx` 导出不再附加 `;charset=utf-8;`；`xlsxSheetRowsRaw()` 过滤中文 Excel 的 `<rPh>` 拼音注音节点、按命名空间读取关系 `Id`，并兼容按序省略 `<row r>` / `<c r>` 属性（仍严格拒绝显式错位或重复引用）。

### [0.2.0] - 2026-10-27

- 完成离线单文件项目工作区公开基线（`src/index.html` 与模块化 `src/app/` 源码），涵盖 1–10 个可配置组、受控 Excel v3 交换（兼容 v1/v2）、有限度 Microsoft Project XML 导入/导出与自然日换算、导入→修改→导出引导、存储用量/保存失败横幅、JSON 备份 SHA-256 状态提示、中英双语界面及自动化逻辑与浏览器门禁。
