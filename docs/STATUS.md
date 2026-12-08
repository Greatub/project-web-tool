# Current status

Updated: 2026-12-08 (Asia/Shanghai).

## Implemented

- Offline project workspace with project-scoped tasks, settings, snapshots, audit, active versions and recovery points; atomic persistent writes and failure protection.
- Natural-day FS/Lag scheduling, three task levels, weighted progress, Gantt, cards and people participation; 1–10 configurable groups with stable IDs.
- English initial UI, English built-in project/sample/group values in both interface languages. Existing built-in blank-name placeholders are normalized; explicitly custom names and user task text are preserved.
- Controlled Excel v3, protected calculated cells, explicit 21/22-field mappings, group configuration, preview, source revision checks and downloads as new files. Legacy 14-column spreadsheet import remains positionally compatible; source-specific aliases have been removed. Legacy JSON requires a declared three-slot mapping.
- Public source allowlist and irreversible identifier fingerprints with submission/push hooks. Historical source files, old templates, development images, raw audit records and old Git backups have been removed under explicit user authorization. The public repository was deleted and recreated under the same name, with a new repository identity and clean Git history; only the 13 reviewed files were uploaded.

## Current change: SemVer version management (v0.2.1)

- Adopted Semantic Versioning with `package.json` (`0.2.1`) as the single source of truth; `scripts/build.cjs` injects `APP_VERSION`, `<meta name="app-version">`, and footer indicator `#appVersionBadge` into `src/index.html`.
- Added bilingual `CHANGELOG.md` to `.gitignore` and `PUBLIC_FILES` in `scripts/privacy-check.cjs`; documented SemVer, build injection, `CHANGELOG.md`, and `vX.Y.Z` Git tagging conventions in `README.md`, `docs/PUBLIC.md`, and `docs/HANDOFF.md`.
- Added version-consistency test in `tests/public/core.cjs`.
- This change: regenerated `src/index.html`; `node scripts/build.cjs --check`, `npm.cmd test` (101 logic checks: 18 core, 33 Excel, 16 storage/translation/backup, 14 workflow, 20 Project XML), and `npm.cmd run privacy` (31 public files) passed locally. Local Playwright is not installed (`npm.cmd run test:e2e` relies on CI `browser-smoke`).

## Previous change: audit alignment fixes

- Task dialog: editing Start on a dependent sub-task now recalculates and persists `lag`; switching to a TBC predecessor clears `#mdStart` and `#mdFinish`; `#mdPrioWrap` hides for Main Task; `#mdPct` allows fractional values (`step="any"`).
- Version modal: `nextVersionTag()` increments integer major/minor parts instead of floating-point `+ 0.1` (avoiding `V1.10+` wrap-back); `openVersionModal()` and `confirmSaveVersion()` remember the last author in `localStorage` (`project-web-tool:author`).
- Views, filters & Gantt baseline: `populateTopFilters()` and `populateRoleFilter()` safely reset stale selections back to `ALL` / `NONE`; `renderMainTaskCards()` filters inner sub-tasks and renders signed `Lag`; `renderPeopleView()` responds to family/person/role filters while preserving matrix header/cell parity; `#raciMatrixTable` freezes its first two columns (`position: sticky`); `renderGanttAndTable()` includes active `baseMap` dates in timeline bounds, `applyStaticI18n()` aligns the legend baseline swatch to `#b8b4a9`, and `applyColumnLayout()` widens `finish` to `136px` only when a baseline is active.
- Excel/binary exchange: `downloadBlob()` only appends `;charset=utf-8;` for string content; `xlsxSheetRowsRaw()` strips `<rPh>` phonetic runs via `xmlRichText()`, resolves relationship IDs via `getAttributeNS`, and supports sequential omitted `<row r>` / `<c r>` attributes while preserving strict rejection of invalid explicit references.
- This change: regenerated `src/index.html`; `node scripts/build.cjs --check`, `npm.cmd test` (100 logic checks: 17 core, 33 Excel, 16 storage/translation/backup, 14 workflow, 20 Project XML), and `npm.cmd run privacy` (30 public files) passed. Local Playwright is not installed (`npm.cmd run test:e2e` not run in this environment).
- Pending: browser E2E smoke test in CI/Playwright environment, manual bilingual 1024/1440 px desktop review, native Microsoft Project XML acceptance, and custom calendars proposal.

## Previous change: maintainer handoff

- Added bilingual `docs/HANDOFF.md` with the verified application baseline, operating workflow, source map, file contracts, data-safety/design rules, release procedure, troubleshooting boundaries and prioritized pending work. Linked it from README and explicitly allowlisted it for publication.
- Application baseline `90168b9` passed [GitHub Actions run 40461697654](https://github.com/Greatub/project-web-tool/actions/runs/40461697654), including 95 logic checks and 30 browser checks. This confirms the final backup-revision correction as well as the guided workflow; manual screenshot/native Project acceptance remains pending.
- This documentation-only change: build freshness, relative documentation links and privacy checks verified; full logic/history gates run again before push. No new application behavior, schema or exchange format. No new local browser/native desktop verification is claimed.
- Next: manual bilingual desktop review, native Project XML acceptance; custom calendars remain a proposal and are not implemented. See HANDOFF for the continuation sequence.

## Previous change: guided workflow and data safety

- Added persistent Import / Edit / Export guidance using shared buttons, captions and dialogs. The empty state explains the complete file-to-edit-to-download flow; import guidance distinguishes controlled Excel templates, Project XML and full JSON backups. Export guidance explains which formats include history.
- Import failures retain the filename and available sheet/cell/row/WBS details, explain that the source is unchanged, offer repair steps and a corrected-file picker. Stale revisions, wrong-project workbooks and formulas have specific advice. Plan validation now reports the original worksheet row after summary rows are filtered.
- Browser save time and per-project JSON download status are separate. SHA-256 receipts store only a timestamp and revision; reopening checks current data against the receipt, later edits request a new backup, and failed saves override the backup message. Language/view-only changes do not invalidate a backup. Downloads use unique filenames; a receipt records a download request, never confirmed disk persistence. Excel/XML exports do not count as full backups.
- This change: 95 logic checks, generated-build freshness and privacy scanning passed. Added browser scenarios for guided failed/corrected import → edit → JSON download → reload, changed-since-backup detection, and repeated-control typography/geometry in English/Chinese at 1024/1440 px. Commit `9905670` passed GitHub Actions verify and all 30 browser checks, including these new scenarios. Final review also checked that a personnel-alias key named collapsed changes the backup revision (16 storage checks passed). Manual screenshot review is still pending: the CI artifact download was unavailable. Previous browser results below belong to their original changes.
- No scheduling/calendar change. Microsoft Project desktop compatibility remains separately pending.

## Previous change: Project XML calendar-day conversion

- Working calendars are disrupted by irregular holidays, so imports now convert instead of rejecting. Sub-tasks with working-time durations, times of day, milestones, date constraints, task calendars or leveling delays keep the file's start and finish dates; duration becomes the inclusive calendar-day span, milestones become 1-day tasks, and Lag on converted links is derived from the dates. Each conversion is a preview row ("Converted to calendar days") with original and converted values, plus a notice. Own exports import exactly, without conversion.
- Still rejected: non-FS/multiple predecessors, finish-scheduled projects, hierarchy outside three levels and malformed files.
- Tests: 87 logic checks (20 Project XML, including a fictional working-calendar file and an own-export no-conversion check) and a 27-check browser smoke test with a working-time import.

## Previous change: Project XML import preview

- The preview listed every exported field of every task, with dates as Excel serial numbers and progress as fractions (for example 46322 and 0.19). It now shows one "New" row per task, like Excel creation templates, plus summary values the schedule recalculated differently from the file, shown as YYYY-MM-DD dates and percentages.
- Tests: 86 logic checks (2 new Project XML preview checks) and a 26-check browser smoke test with a new Project XML export → import → preview → apply round trip.

## Previous change: Microsoft Project XML

- Ported onto latest main (`1ae5106`) without overwriting the merged source split, English-first UI, compact storage, undo/history and shared dialogs. XML implementation lives in `src/app/js/exchange.js`; all 59 new messages use the shared bilingual dictionary. Generated `src/index.html` is rebuilt from sources.
- Import XML via the existing action, review mapped fields and create an independent project. Export Project XML under Data & versions, using the shared dialog/inline errors, SVG button and typography. No new CSS or standalone page. Source files stay read-only and downloads have unique filenames.
- Explicit v1 mappings cover current fields, elapsed 24-hour durations, one FS predecessor, signed calendar Lag and Text1–Text10 groups. Exchange notes retain group configuration and inactive Lag. Unsupported rules, conflicting schedules, malformed XML/DTDs and truncation reject before mutation. Native MPP is not implemented.
- Current verification: 84 logic checks (67 latest-main regressions + 17 Project XML checks), build freshness and privacy scans pass. XML parsing tests use Python's independent standard-library parser; cancellation, isolation, concurrent writes, failed persistence and bilingual shared preview configuration are covered. Fictional full/blank/unknown-date outputs pass an assembled subset of Microsoft-published mapped-field schema definitions; this is not full-schema or native application certification.
- GitHub Actions `verify` and the existing 25-check `browser-smoke` job passed for implementation commit `e80b4a9`; this is a browser regression result, not native Project certification.
- Pending: native Microsoft Project open/save/MPP conversion and live 1024/1440 px English/Chinese browser acceptance. Browser file access is restricted here; the existing CI smoke remains the remote browser regression gate. No new live visual acceptance is claimed.

## Previous change: project conventions aligned with merged updates

- Baseline: `c0f73fa` on main, including the data-safety/source restructuring and workflow/interface changes merged through pull requests #2 and #3.
- Expanded `docs/PUBLIC.md` in English and Chinese with source ownership, generated build rules, task editing, session history boundaries, archive/deletion behavior, compact storage, save failures, interaction/accessibility and validation gates. README links to these rules.
- Documents the existing implementation; does not change application behavior, the bundle schema or the Excel contract. Historical verification below belongs to its original change and is not a new test result.
- This change: all 67 logic checks, `pnpm build`, build freshness, privacy scans, release generation and `git diff --check` passed. `pnpm lint` and `pnpm typecheck` are undefined. Browser smoke was attempted but Playwright is not installed in this isolated checkout; no new browser acceptance is claimed. When available, run the pinned Playwright setup above and review the 1024/1440 px English/Chinese screenshots.

## Previous change: audit #1 workflow and interface items

- Structure editing: phases can be renamed (child WBS numbers and predecessors follow), reordered and deleted; main tasks and sub-tasks can be reordered and moved to another parent. Empty phases now stay visible in the table (they were hidden before, so a new phase could not be filled). WBS numbers are suggested when adding.
- Projects: delete from the Project menu (JSON backup offered first; at least one project always remains). Archived projects are read-only, grouped under "Archived" in the switcher and restorable from a notice bar.
- Versions & change log dialog: list versions, compare one as baseline, restore (undoable) or delete (undoable); browse the recorded change log. Version tags may use any script (for example Chinese).
- Undo / redo: in-memory steps for task, phase and version changes (Ctrl+Z, Ctrl+Shift+Z / Ctrl+Y, header buttons with the step name); cleared when another project opens.
- Language is a per-browser preference; switching projects no longer switches the interface language.
- Empty projects show a three-step guide (Add phase, Import, Fill with fictional demo). Native alert/confirm/prompt are gone: every prompt, confirmation and error uses one shared dialog component built on `<dialog>` (Esc closes, focus moves in and back, errors shown inline).
- Header: project name first; switcher, Project menu, Undo/Redo and save status on one row; height is the same for empty and filled projects.
- Table: columns are chosen under Filters & display (combined People column, optional per-group columns and priority); the name column takes the remaining width; defaults fit duration and progress at 1024 and 1440 px; the column choice and split width are remembered. Tree toggles are buttons.
- Dates are shown and entered as YYYY-MM-DD everywhere, with a calendar button that opens the browser picker. After an inline edit, Tab and Enter keep focus on the next field, including when typing continues before the re-render.
- Gantt: bars are focusable; arrow keys move by a day, Shift+arrow changes duration, Enter opens the task; drag uses pointer events (touch works). Delayed bars and rows are marked in red, priorities are labelled P1–P3, and bar labels list people from every group.
- Tests: 67 logic checks (new `tests/public/workflow.cjs`, 11 checks) and a 25-check browser smoke test that also fails if any native dialog appears; the smoke test passed 10 consecutive runs.

## Previous change: audit #1 fixes (data safety and maintainability)

- Storage growth: version snapshots and Excel recovery points now store only user-entered fields; dates, roll-ups and statuses are recalculated when used. Recovery points no longer embed version history or the audit log, and restoring one keeps the current snapshots and audit. Existing workspaces are compacted when loaded. Measured with 800 sub-tasks and 3 recovery points: 4 snapshots took 4.1 MB before (the next save exceeded the browser limit) and now take 1.2 MB; 8 snapshots take 1.8 MB.
- Save failures: the one-time alert is replaced by a persistent banner with "Export JSON backup" and "Retry save"; it stays until a save succeeds. The header shows storage usage, and a warning banner appears above 80%.
- People view: the assignment matrix header now includes the timeline column, so person columns line up (renamed from "RACI", which it was not).
- Maintainability: `src/index.html` is generated by `scripts/build.cjs` from readable sources in `src/app/` (markup, styles and seven scripts). Removed unused code (v1 workbook export and its embedded template, the unused v2 workbook builder, hidden legacy inputs, legacy three-role roll-ups, about 50 unused text keys). CSS override layers were merged; computed styles of every element were compared before and after in 15 browser scenarios with zero differences. All interface text and messages, including over 80 previously English-only errors, now come from one bilingual dictionary. The stale design comment and the third-party theme name in the old workbook template are gone.
- Tests: `npm test` checks that the build is current and runs 56 logic checks (new: storage, banner, matrix and translation-key checks). `npm run test:e2e` adds a 15-check Playwright smoke test (two widths, all views, inline edit, drag, dialogs, language, save-failure banner, reload), also run in CI with screenshots uploaded.
- Not changed: the scheduling rules, Excel v3 contract and project data model. Workbooks exported before this change may be reported as stale once, because snapshot compaction changes the revision digest; export a fresh workbook.

## Previous change: English-first repository

- README and public release conventions now present English first, followed by Simplified Chinese. Existing Chinese guidance is retained in the same allowlisted files.
- Initial HTML language and fallback labels use English. English remains the default interface language; saved Chinese preferences and user-entered text are preserved. Excel continues to provide English data sheets and separate Chinese instructions.
- Validation: all 47 automated checks, privacy scanning and release generation passed. Static checks confirm English HTML, unchanged application JavaScript, English-first documents and retained Chinese guidance. The repository has no lint, typecheck or build scripts; those pnpm commands report missing commands. No new browser or native Excel visual acceptance is claimed.

## Previous change: stable sidebar icons

- Unified expanded/collapsed pane padding and icon alignment. Heading, view and language buttons keep 44 px height in both states; icon centers remain 28 px from the pane's left edge. Single-line navigation labels prevent language-dependent row growth.
- Reviewed the CSS box geometry for the toggle, active/inactive view buttons and language button. All 47 automated checks and privacy checks pass. Source and public-release copies are synchronized.
- Browser rendering and English/Chinese layouts at 1024/1440 px remain unverified because local file pages are blocked by browser security policy. The geometry review does not constitute live visual acceptance.

## Previous change: project selector typography

- Fixed the project selector falling back to the browser's native font size. It now uses ui-control with the same system-font/12 px/400/1.4 tokens as buttons, and ui-select for themed border, color and spacing. Project actions retain their compact 36 px height; dialog inputs keep the 13 px body role.
- Reviewed the selector/button cascade, filter controls, navigation and dialog input roles. The shared component structural check and all 47 automated checks pass. Source and public-release copies are synchronized.
- Live computed styles and English/Chinese layouts at 1024/1440 px remain unverified: browser security policy prevents access to the local file page. No visual acceptance is claimed for this change.

## Previous cleanup verification

- 47 automated checks: 17 scheduling/workspace/default-value checks and 30 Excel/group contract checks. Includes fresh English boot, built-in placeholder migration, custom text preservation, both UI languages and legacy mappings.
- 17 actual ZIP/XML integration checks retain v1/v2 coverage and verify all ten groups through v3 import/export, isolation and recovery.
- Microsoft Open XML SDK validates v3 blank/full, v2 blank/summary and v1 blank output with zero errors in all five workbooks.
- Local file contents, decompressed workbook parts and every object in the fresh Git repository were scanned without matches for the two blocked identifiers. Git integrity check found no unreachable objects. All seven known old commit API endpoints and their raw source URLs returned anonymous HTTP 404 after repository recreation.
- No new native Excel open/save or browser desktop layout acceptance has been completed during this cleanup.

## Remaining limits

- Browser data is stored per origin/browser; file cleanup cannot erase other browser profiles, external downloads, the parent directory or third-party clones. Existing user data and project backups are not silently erased by the application.
- Group names and personnel aliases are project configuration; aliases remain JSON-edited. No cloud sync, authentication, collaboration, work calendars, multi-predecessor scheduling or resource-capacity calculation.
- Anonymous checks cover the seven known historical commits and source endpoints. Other platform caches and third-party copies are outside these verified endpoints.

## 简体中文

更新：2026-12-08（Asia/Shanghai）。

### 本次变更：SemVer 版本号管理（v0.2.1）

- 建立以 `package.json`（`0.2.1`）为唯一来源的语义化版本管理；`scripts/build.cjs` 构建时向 `src/index.html` 注入 JS 常量 `APP_VERSION`、`<meta name="app-version">` 及页脚版本徽章 `#appVersionBadge`。
- 新增中英文 `CHANGELOG.md` 并同步纳入 `.gitignore` 与 `scripts/privacy-check.cjs` 白名单；在 `README.md`、`docs/PUBLIC.md` 与 `docs/HANDOFF.md` 补充版本号递增、构建注入、变更日志及 `vX.Y.Z` 标签发布规范。
- 在 `tests/public/core.cjs` 增加版本号一致性自动化检查。
- 本次验证：已重新构建 `src/index.html`，`node scripts/build.cjs --check`、`npm.cmd test`（101 项逻辑检查：core 18、Excel 33、存储与翻译 16、workflow 14、Project XML 20）以及 `npm.cmd run privacy`（31 个公开文件）本地通过；本机未安装 Playwright，浏览器测试由 CI `browser-smoke` 覆盖。

### 上次变更：审计项对齐修复

- 任务弹窗：修改带前置子任务的开始日期可实时并持久化反算 `lag`；切换至 TBC 前置任务时清空 `#mdStart` 与 `#mdFinish`；主任务弹窗隐藏无效的优先级字段（`#mdPrioWrap`）；`#mdPct` 补充 `step="any"` 兼容小数进度。
- 版本弹窗：`nextVersionTag()` 改为按主/次整数递增，修复 `V1.10+` 浮点回绕问题；通过 `localStorage`（`project-web-tool:author`）记忆上次保存版本填写的更新人。
- 多视图筛选与基线边界：`populateTopFilters()` / `populateRoleFilter()` 在选项失效时自动回退至 `ALL` / `NONE`；任务卡片同步过滤子任务并显示带符号 `Lag`；人员视图响应阶段/人员/组别筛选且保持矩阵表头与单元格列数一致；`#raciMatrixTable` 前两列启用 `position: sticky` 横向冻结；甘特时间轴纳入对比基线起止日期，图例基线色块统一为 `#b8b4a9`，启用基线对比时 `finish` 列宽动态扩展至 `136px`。
- Excel 与二进制下载：`downloadBlob()` 仅对文本追加 `;charset=utf-8;`，不再污染 `.xlsx` 二进制 MIME；`xlsxSheetRowsRaw()` 通过 `xmlRichText()` 过滤 `<rPh>` 拼音注音、按 `getAttributeNS` 解析命名空间 `r:id`，并兼容省略 `<row r>` / `<c r>` 属性（同时保留显式错误引用的严格拒绝）。
- 本次验证：已重新构建 `src/index.html`，`node scripts/build.cjs --check`、`npm.cmd test`（100 项逻辑检查：core 17、Excel 33、存储与翻译 16、workflow 14、Project XML 20）以及 `npm.cmd run privacy`（30 个公开文件）全部通过；本机未安装 Playwright，未在本地执行 `test:e2e`。
- 待办：在 CI/Playwright 环境复验浏览器冒烟测试、人工复核中英文 1024/1440 px 桌面布局、Microsoft Project 桌面 XML 实测及自定义日历后续开发。

### 上次变更：维护交接文档

- 新增中英文 `docs/HANDOFF.md`，包含已验证应用基线、操作流程、源码入口、文件交换、安全与设计约定、发布步骤、已知限制及后续优先级；README 增加入口，公开白名单明确允许该文件。
- 最终应用基线 `90168b9` 的 CI 40461697654 通过 95 项逻辑和 30 项浏览器检查，覆盖最后的备份摘要修正。人工截图及原生 Project 验收仍待完成。
- 本次仅更新文档及发布规则，检查构建一致性、文档相对链接和脱敏；推送前再次执行逻辑与历史扫描门禁。不改变应用、schema 或交换格式，不宣称新的本地浏览器及原生桌面验收。
- 后续先人工复核中英文桌面及原生 Project XML；自定义日历仍为待开发提案。

### 上次变更：操作引导与数据安全状态

- 增加持续可见的导入、修改、导出入口和完整操作指引，复用按钮、说明文字及统一对话框；导出说明区分 Excel/XML 字段交换与完整 JSON 备份。
- 导入失败保留文件名及可用的表、单元格、行号或 WBS 定位，提供修正建议及重选文件入口；过期版本、项目不匹配、公式分别提示。修复过滤汇总行后 Plan 报错行号偏移的问题。
- 分开显示浏览器保存时间和项目 JSON 下载记录。重新打开后校验当前内容是否匹配；修改后提示重新备份，保存失败优先显示风险。下载记录仅保存时间与 SHA-256 摘要，不含任务或人员信息，不代表磁盘保存成功。Excel/XML 不算完整备份。
- 本次验证：95 项逻辑检查、构建一致性与隐私扫描通过。已新增导入失败→修正导入→编辑→下载→重开，以及 1024/1440 px 中英文控件样式与边界的浏览器检查，提交 `9905670` 的 GitHub CI 校验及全部 30 项浏览器检查通过。最后复核补充了名为 collapsed 的人员别名仍须影响摘要的检查，16 项存储检查通过。CI 截图下载不可用，人工截图验收仍待完成；下方历史测试不作为本次验收。
- 未改变排程和日历逻辑；Microsoft Project 桌面兼容性仍待实测。

### 上次变更：Project XML 换算为日历日

- 工作日历会因不规则节假日被打乱，导入改为换算而不是拒绝。使用工作日历工期、非午夜时刻、里程碑、日期约束、任务日历或资源平衡延迟的子任务保留文件中的开始/完成日期，工期取日历天数（含首尾），里程碑转为 1 天任务，相关链接的 Lag 由日期推算。每项换算在预览中单列一行（“换算为日历日”），显示原值和换算值，并附提示。本工具导出的文件原样导入。
- 仍拒绝：非 FS/多前置、按完成日期排程、非三级结构和格式错误的文件。
- 测试：87 项逻辑检查（Project XML 20 项，含虚构工作日历文件和自导出不换算检查），浏览器冒烟测试 27 项，新增工作日历文件导入检查。

### 上次变更：Project XML 导入预览

- 预览原先列出每个任务的全部字段，日期显示为 Excel 序列号、进度显示为小数（如 46322、0.19）。现改为每个任务一行“新增”，与 Excel 创建模板一致；另列出排程重算后与文件不同的汇总值，日期为 YYYY-MM-DD，进度为百分比。
- 测试：86 项逻辑检查（新增 2 项预览检查），浏览器冒烟测试 26 项，新增 Project XML 导出 → 导入 → 预览 → 应用往返检查。

### 上次变更：Project XML 导入与导出

- 基于远端最新 main 移植，保留模块化源码、统一对话框、紧凑存储和现有流程；新增文案全部进入中英文词典，不增加样式覆盖或独立页面。
- 导入先预览，再以独立项目保存；导出当前字段并另存新文件。支持三级任务、整自然日、单一 FS 前置及 Lag、进度、优先级和 10 个组，不直接读写 MPP。
- 本次验证：84 项逻辑检查（现有 67 项 + XML 17 项）、构建一致性及隐私扫描通过；完整/空白/未定日期三类输出通过映射字段 Schema 子集校验。提交 `e80b4a9` 的 GitHub CI 校验和现有 25 项浏览器冒烟通过；Microsoft Project 桌面打开、另存及新增 XML 流程的实际布局仍待验收。

### 上次变更：按已合并更新补齐项目规范

- 基于 main 的 `c0f73fa`，包含 PR #2 的数据安全/源码拆分及 PR #3 的流程/界面更新。
- `docs/PUBLIC.md` 同步补齐中英文源码职责、生成构建、任务编辑、会话历史边界、归档/删除、紧凑存储、保存失败、交互无障碍及验证门禁；README 增加规范入口。
- 本次仅记录现有实现，不改变应用行为、项目包 schema 或 Excel 合约。下方历史验证仍属于原变更，不作为本次新执行结果。
- 本次验证：67 项逻辑检查、`pnpm build`、构建一致性、隐私扫描、发布生成及 `git diff --check` 通过。`pnpm lint`、`pnpm typecheck` 未定义；浏览器冒烟已尝试，但隔离工作区未安装 Playwright，不宣称新的浏览器验收。后续按规范安装固定版本后运行，并人工查看 1024/1440 px 中英文截图。

### 上次变更：审计 #1 流程与界面改进

- 结构编辑：阶段可改名（子级 WBS 与前置关系同步）、调整顺序和删除；主任务与子任务可调整顺序、移到其他父级。空阶段现在会显示在表格中（此前会被隐藏，导致新建的阶段无法继续添加内容）。新增时自动建议 WBS 编号。
- 项目：可从“项目”菜单删除（先提供 JSON 备份，工作区至少保留一个项目）；归档项目只读、在切换框中归入“已归档”，可从提示条恢复。
- 版本与变更记录对话框：查看版本、设为对比基线、恢复（可撤销）、删除（可撤销），并浏览变更记录；版本号可使用中文等任意文字。
- 撤销/重做：覆盖任务、阶段和版本操作（Ctrl+Z、Ctrl+Shift+Z / Ctrl+Y、顶部按钮显示步骤名称），切换项目时清空。
- 界面语言改为浏览器偏好，切换项目不再改变语言。
- 空项目显示三步引导；不再使用浏览器原生 alert/confirm/prompt，所有提示、确认和报错统一使用基于 `<dialog>` 的对话框（Esc 关闭、焦点进入并返回、错误就地显示）。
- 页面顶部：项目名称在前，切换框、项目菜单、撤销/重做和保存状态在同一行，空项目与有数据时高度一致。
- 表格：可在“筛选与显示”中选择列（合并的“人员”列、可选的各组列和优先级列），名称列自动占满剩余宽度，1024 和 1440 宽度下默认可见工期与进度；列选择和分栏宽度会被记住；树形展开按钮改为真正的按钮。
- 日期统一以 YYYY-MM-DD 显示和输入，并提供日历按钮。表格中修改后按 Tab 或回车，焦点保持在下一个字段（即使在重绘前继续输入）。
- 甘特图：任务条可用键盘聚焦，方向键按天移动，Shift+方向键调整工期，回车打开任务；拖拽改用 Pointer 事件（支持触控）。延期的任务条和行用红色标出，优先级标为 P1–P3，标签显示所有组的人员。
- 测试：67 项逻辑检查（新增 `tests/public/workflow.cjs` 11 项）和 25 项浏览器冒烟测试（出现任何原生弹窗即失败），冒烟测试连续 10 次通过。

### 上次变更：审计 #1 修复（数据安全与可维护性）

- 存储增长：版本快照和 Excel 恢复点只保存用户输入的字段，日期、汇总和状态在使用时重新计算；恢复点不再包含版本历史和审计日志，恢复时保留当前快照与审计。已有工作区在加载时自动压缩。实测 800 个子任务、3 个恢复点：4 个快照原占 4.1 MB（再保存一次即超出浏览器上限），现为 1.2 MB；8 个快照为 1.8 MB。
- 保存失败：一次性弹窗改为常驻横幅，提供“导出 JSON 备份”和“重试保存”，直到保存成功才消失；头部显示存储用量，超过 80% 时显示提醒。
- 人员视图：分工矩阵补齐时间轴表头，人员列不再错位（原名 RACI 已改为“主任务 × 人员分工矩阵”）。
- 可维护性：`src/index.html` 由 `scripts/build.cjs` 从 `src/app/` 的可读源码生成；删除无用代码（v1 导出及内嵌模板、未使用的 v2 构建函数、隐藏的旧输入框、旧三角色汇总、约 50 个无用文案键）；合并 CSS 覆盖层，15 个浏览器场景下所有元素的计算样式前后完全一致；全部界面文字和提示（含 80 余条原先只有英文的报错）统一来自中英双语字典；清除过时的设计注释和旧模板中的第三方主题名。
- 测试：`npm test` 检查构建是否最新并运行 56 项逻辑检查；`npm run test:e2e` 提供 15 项 Playwright 冒烟测试，CI 同步运行并上传截图。
- 未改变：排程规则、Excel v3 合约和项目数据模型。本次之前导出的工作簿可能会被提示过期一次，重新导出即可。

### 更早变更：英语优先

- README 和公开发布约定以英语为主，随后保留完整中文说明。
- HTML 初始语言标记及初始文案改为英文；继续保留中文切换、已保存的语言偏好和用户原文。Excel 数据表维持英文，中文说明保留在 Instructions_zh。
- 不改变排程、存储、导入导出及项目配置逻辑。47 项自动检查、隐私扫描和发布生成通过；静态检查确认英文初始语言、应用脚本未变和中文说明完整保留。仓库未定义 lint、typecheck、build，相关 pnpm 命令提示不存在。本次未进行新的浏览器或原生 Excel 视觉验收。

### 功能与限制

支持离线项目、三级任务、自然日 FS/Lag 排程、加权进度、甘特图、任务卡片、人员统计、1–10 个自定义组、版本快照和恢复点。Excel v3 提供受控交换，兼容旧格式；JSON 迁移要求明确的旧字段映射。

数据按浏览器和来源存储，请定期导出 JSON。人员别名仍通过 JSON 配置；尚无云同步、登录、多人协作、工作日历、多前置任务或资源容量计算。历史验证记录及详细限制见上方英文段落。
