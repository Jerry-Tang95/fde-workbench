# AGENTS.md · FDE 工作台

> **本文件是本项目唯一的 Agent 接手入口和权威规则。**
> 其他文档只做背景、历史或业务解释；如果与本文冲突，以本文为准。

---

## 1. 项目是什么

- 产品：**广州广大整形医院 · FDE 工作台**
- 交付物：`01_产品/FDE工作台.html`，**单文件、零依赖、原生 JS（IIFE）、无构建步骤**
- 用途：FDE（Forward-Deployed Engineer / AI 业务落地）个人记录工作台
- 主链路：**科室 → 项目 → 跟进记录 → 待办 → 周报**
- 用户诉求：**流程一定要简单，主要方便随手记录。** 不要设计成重型管理系统

### 部署说明

- GitHub 仓库：`Jerry-Tang95/fde-workbench`
- 在线地址：<https://jerry-tang95.github.io/fde-workbench/>
- `.github/workflows/pages.yml` 在推送到 `main` 时自动把 `01_产品/FDE工作台.html` 发布为 GitHub Pages 首页
- **GitHub Pages 只托管静态文件，不提供数据库**：网页记录仍然只存在访问者当前浏览器 localStorage，不会同步到 GitHub 或其他设备
- 需要多人/多设备共享时，另做后端与权限/合规方案，不能靠 GitHub Pages 本身实现

### 设计取舍（不要改回去）

- 阶段只是进度标记（S1–S5），**不设硬闸口**、不阻断推进
- 不设 KPI 打分、六域节点清单、审批流
- 风险、交付物不单独建复杂表单，用记录类型「问题」「交付」表达
- 所有页面文案保持大白话，避免管理术语堆砌

---

## 2. 硬约束（不可破坏）

1. **单文件交付**：不能引入框架、打包器、CDN 或外部依赖；必须保持双击可用、离线可用
2. **数据不丢**：用户已录入的数据永远不能因为改代码而丢失
3. **数据集合**：只有 4 个 —— `depts`（科室）、`projects`（项目）、`followups`（跟进记录）、`reports`（汇报）
   - 新增集合必须同时更新：`COLLS`（备份/恢复/清空共用）、`RENDER.data` 的数据体检表、危险操作按钮
4. **渲染绑定**：`render()` 里必须调用 `bindView(box)`，否则所有下拉、筛选、阶段切换都会失效
5. **日期**：一律使用 `ymd()` / `addDays()` / `mondayOf()`，**禁止** `toISOString()`（东八区会差一天）
6. **事件**：点击统一走文档级委托（`data-act` / `data-go` / `data-close`），不要逐元素 `onclick`
7. **表单防丢三件套**：遮罩不关闭表单、关闭前 `askDiscard()`、草稿存 `fdewb:draft_*`
8. **响应式**：只写在文件末尾的 `@media` 块里；改完必须跑 `node 03_测试/checkcss.js`
9. **汇报单一来源**：内容只定义在 `reportModel()`，HTML/打印与 Word 共用同一份 blocks 模型
10. **阶段不是闸口**：`advanceStage` 不校验条件、不阻断流程；不要重新引入 S1–S5 逐项勾选

---

## 3. 医疗合规底线（产品的一部分）

1. **患者隐私**：不要指导用户把患者姓名、手机号、身份证、病历号、面部照片等敏感信息直接输入外部 AI 工具；需要处理时先脱敏，并用医院批准的工具
2. **医疗合规**：AI 生成内容只作为草稿或参考；涉及诊断、治疗方案、疗效或功效表述的，必须由医生和医务合规科审核后才能对外使用
3. **记录留痕**：界面提示用户写清「谁说的、依据是什么、下一步谁负责」
4. 这三条已写在「使用说明」页，改文案时不要删除

---

## 4. 常用命令

```bash
# 全部验证（144 项：Node 62 / 功能 45 / 弹窗 20 / 响应式 8+9）
node 03_测试/run_all.js

# 只检查 CSS 结构（改了 CSS 必跑）
node 03_测试/checkcss.js

# 可选：校验导出的 Excel / Word
python 03_测试/check_office.py xlsx 03_测试/_out/export_test.xlsx
python 03_测试/check_office.py docx 03_测试/_out/report_test.docx
```

- 测试基准必须全绿；**任何一项失败都不要交付**
- 测试路径统一从 `03_测试/_paths.js` 取；换目录可用环境变量 `FDE_ROOT` 覆盖
- 手工打开 `01_产品/FDE工作台.html`，优先使用 **Chrome 或 Edge**

---

## 5. 数据模型

| 集合 | 关键字段 |
|---|---|
| `depts` | `name`（科室名）、`note`（说明） |
| `projects` | `code`、`name`、`deptId`、`contact`（对接人）、`priority`（P0/P1/P2）、`stage`（S1–S5 或空）、`status`（未启动/进行中/已完成/已暂停/已终止）、`planEnd`、`goal`、`metric`、`note`、`createdAt`、`actualEnd` |
| `followups` | `projectId`、`date`、`type`（调研/需求/进展/问题/决策/评审/交付/培训/其他）、`by`（记录人）、`title`、`content`、`quote`（关键原话）、`next`（下一步）、`nextOwner`、`nextDue`、`nextSt`（open/done） |
| `reports` | `kind`（周报）、`date`、`periodStart`、`periodEnd`、`toWhom`、`reporter`、`summary`、`issues`、`next`、`need`、`items[]`（保存时的记录快照）、`projectRows[]`（保存时的项目进展快照） |

- 存储键：`fdewb:c:<集合>:<id>` → `{id,_t,d}`
- 外键：`projects.deptId → depts`；`followups.projectId → projects`
- 删除科室不删项目（项目变成未指定科室）；删除项目会删除其全部跟进记录（有确认提示）
- 周报存快照，保证历史报告内容不随记录改动而悄悄变化

---

## 6. 代码地图（按函数名找，不要按行号找）

| 想找什么 | 函数/常量名 |
|---|---|
| 导航与视图注册 | `VIEWS` / `VIEW_MAP` / `EXTRA_VIEWS` / `RENDER` |
| 渲染主循环 | `render()` / `bindView()` / `go()` / `goProj()` |
| 所有交互动作 | `ACT.*`（按钮）/ `CHANGE.*`（下拉、筛选）/ 文档级委托在 `bindChrome()` |
| 存储与备份 | `DB` / `lsGet` / `lsSet` / `Settings` / `COLLS` / `packAll` / `applyPack` / `snapshot` / `applyDraft` / `saveDraft` |
| 业务常量 | `STAGES` / `SIDS` / `P_STATUS` / `PRIORITY` / `FOLLOW_TYPES` / `DEPT_SEED` |
| 派生 | `projDerived()` / `allTodos()` / `orphans()` |
| 汇报 | `reportModel()` / `renderReportHtml()` / `buildDocx()` / `openReportModal()` |
| 导出 | `csv()` / `buildXlsx()` / `workbookSheets()` / `zipStore()` / `crc32()` |
| 弹窗与表单 | `openModal()` / `closeModal()` / `confirmBox()` / `armModal()` / `askDiscard()` / `flagField()` |
| 侧栏与响应式 | `applySide()` / `toggleSide()` / `closeDrawer()` / `NARROW` |

---

## 7. 常见改动怎么做

| 我想… | 要改哪几处 |
|---|---|
| 新增项目字段 | 表单 → `saveProject` → 项目详情/列表 → `workbookSheets()` → 测试断言 |
| 新增记录字段 | 表单 → `saveFollow` → `followItem()` → `workbookSheets()` → 测试断言 |
| 新增视图 | `VIEWS` 加条目 → 写 `RENDER.新id`；不在导航里用 `EXTRA_VIEWS` |
| 新增筛选 | `data-change="fXxx"` → `CHANGE.fXxx` → `STATE.xxx` → `render()` |
| 新增按钮 | `data-act="doXxx"` → `ACT.doXxx`；文档级委托自动生效 |
| 加 Excel 工作表 | `workbookSheets()` 加 `{name, rows}`，同步"5 个工作表"文案与测试 |
| 加周报章节 | `reportModel()` 里 push block（`h1/h2/p/kv/table/sig`） |
| 改阶段/记录类型/预置科室 | 只改 `STAGES` / `FOLLOW_TYPES` / `DEPT_SEED`，同步界面文案与测试 |

---

## 8. 完成标准

交付前必须全部满足：

- [ ] `node 03_测试/run_all.js` 全绿（144 项）
- [ ] 改了 CSS：`node 03_测试/checkcss.js` 通过
- [ ] 新增数据集合已加入 `COLLS`、数据体检表、危险操作按钮
- [ ] 界面文案与常量一致（阶段名、记录类型、工作表数量）
- [ ] 用 Chrome/Edge 打开，新建项目、记一条、生成周报各走一遍，无报错
- [ ] 没有引入旧版品牌、旧业务口径或任何外部依赖

---

## 9. 文档地图（避免重复维护）

| 文件 | 角色 |
|---|---|
| `AGENTS.md` | **唯一权威入口**：项目规则、硬约束、数据模型、代码地图、完成标准 |
| `先读我.md` | 给使用者的快速上手：怎么打开、怎么验证 |
| `02_记忆/交接说明.md` | 产品背景、设计取舍、医院业务口径（Why，不重复技术细节） |
| `02_记忆/变更与Bug记录.md` | 版本演进与决策背景（历史参考，不覆盖本文规则） |
| `清单.md` | 文件清单与体积 |
| `03_测试/运行说明.md` | 测试脚本运行方法 |

维护规则：**新增或修改规则先改 `AGENTS.md`**；其他文档只保留各自的非重复内容，不要再复制一份项目规则。

---

## 10. 排错速查（历史踩坑，按症状找）

| 症状 | 根因 / 修法 |
|---|---|
| 所有下拉、筛选、阶段切换都没反应 | `render()` 漏调 `bindView(box)` |
| 自动算的日期整体差一天 | 用了 `toISOString()`；改回 `ymd()` / `addDays()` / `mondayOf()` |
| 侧栏被推到屏幕外、页面永远单列 | 编辑 CSS 时破坏了 `@media` 那一行，媒体查询规则掉到全局；跑 `checkcss.js` |
| 整个左侧导航点不动 | 点击只绑了 `#view` 内部；改为文档级事件委托 |
| 表单填一半点空白就没了 | 缺「遮罩不关闭 + `askDiscard()` + `fdewb:draft_*`」三件套 |
| Excel/Word 打不开或 python-docx 读到 `style=None` | 手写 zip 的 CRC32/中央目录/EOCD 或 Word 的 Normal 样式 `w:default="1"` 有误 |
| 窄屏表格被挤成一列一个字 | 表格缺 `min-width` 或外层缺 `.tw{overflow-x:auto}` |
| 整份脚本语法错误、页面白屏 | 中文全角括号混入代码；用 `node --check` 检查 |
| 测试页面变成空库 | 种子注入点依赖了会变的结构；固定注入 `<body>` |
| 响应式探针误判"收起失败" | headless 虚拟时间不推进 CSS 过渡；测终态前先设 `element.style.transition='none'` |

---

## 11. 代码风格

- 界面语言与代码注释统一使用**简体中文**
- 保持原生 JS（IIFE），不用 TypeScript、不用 ES Module（保证 `file://` 双击可用）
- 函数命名沿用现有风格：`RENDER.xxx` / `ACT.xxx` / `CHANGE.xxx`
- 新增文案优先短句、动词开头；不要写抽象管理术语
- 改动尽量小而聚焦；不要顺手重构无关代码
