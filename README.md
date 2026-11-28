# FDE 工作台

广州广大整形医院 · FDE（AI 业务落地）个人记录工作台。

单文件、零依赖、离线可用：`01_产品/FDE工作台.html`。

- 主链路：科室 → 项目 → 跟进记录 → 待办 → 周报
- 数据默认保存在访问者浏览器的 localStorage，不上传服务器
- 详细说明见 [先读我.md](先读我.md)；工程规则见 [AGENTS.md](AGENTS.md)

## GitHub Pages

在线地址：<https://jerry-tang95.github.io/fde-workbench/>

仓库已配置 GitHub Actions：推送到 `main` 后，会自动把 `01_产品/FDE工作台.html` 发布为 GitHub Pages 首页。

> ⚠️ GitHub Pages 只托管静态网页，不提供数据库。网页里新增/修改的记录只保存在当前浏览器，不会同步到 GitHub 或其他设备。
> 多人/多设备同步需要额外接入后端，并先完成医院数据合规评估。
