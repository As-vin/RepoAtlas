# GitHub-RepoAtlas

![RepoAtlas：发现、管理与分析 GitHub 项目](docs/images/repoatlas-banner.png)

RepoAtlas 是一个 GitHub 项目发现与选型网站。在同一个界面中浏览推荐、查找项目、关注版本发布、对比候选方案，并查看自己的仓库和星标。

## 功能

| 导航 | 内容 |
| --- | --- |
| 首页 | 每日推荐 30 个项目，展示专题更新与当日推荐精选集 |
| 找项目 | 全部项目、305 种类型搜索、按用途描述需求并核对仓库资料 |
| 发现 | 最新发布、18 个专题、8 份内置精选集；支持自建清单与 Markdown 导出 |
| 排行榜 | 按订阅、Star 和本站详情访问量浏览排行 |
| 开发者 | 推荐作者、作者简介及其公开仓库 |
| 我的 | 当前账号的仓库和星标，连接有相应权限的令牌后可执行 Star、Fork |
| 更多 | 项目对比、趋势分析、替代项目与迁移资料核对 |

支持深浅主题、仓库详情、README、不同方式的克隆与下载。专题和精选集可按已归档日期查看当天更新。

## 本地运行

需要 **Node.js 22.16 或更高版本**。后端使用 Node 内置 SQLite，项目没有额外 npm 运行依赖。

```bash
git clone https://github.com/As-vin/RepoAtlas.git
cd RepoAtlas
npm start
```

私有仓库需要先用有访问权限的账号登录 GitHub。启动后访问 [http://localhost:5173](http://localhost:5173)。

自定义端口：

```bash
npm start -- --port 8080
```

服务启动时会检查数据，并在需要时刷新。外部数据源暂不可用时，部分页面可能显示上次记录或重试提示。

## 配置

### Windows 一键启停与便携包

- 双击 `Start.bat`：后台启动并打开浏览器；已启动时不会重复启动。
- 双击 `Stop.bat`：停止当前目录对应的 RepoAtlas 服务。
- 双击 `Package.bat`：在 `packages/` 生成 Windows ZIP 便携包，包含当前电脑的 Node 可执行文件。

解压便携包后双击 `Start.bat` 即可运行，无需另装 Node.js。便携包适用于与打包电脑相同架构的 Windows。关闭浏览器不会停止后台服务，请使用 `Stop.bat`。端口 5173 被其他服务占用时会提示，不会停止无关进程。

日志和运行数据写入解压目录的 `.state/`。便携包不包含原电脑的令牌、浏览器数据和本地数据库；运行时仍需联网获取 GitHub 内容。

| 环境变量 | 默认值 | 用途 |
| --- | --- | --- |
| `HOST` | `127.0.0.1` | 监听地址；容器或托管平台一般设为 `0.0.0.0` |
| `PORT` | `5173` | HTTP 端口，也可由 `--port` 指定 |
| `GITHUB_TOKEN` | 无 | 可选的服务端 GitHub 凭据，供后台数据采集使用 |

在 Windows PowerShell 中配置后运行：

```powershell
$env:HOST = '0.0.0.0'
$env:PORT = '5173'
npm start
```

通过托管平台的环境变量设置服务端令牌，不要写进源码。网页中「连接 GitHub」的个人令牌直接用于浏览器请求 GitHub；可选择在当前标签页会话中记住它。个人令牌与服务端采集令牌是两份独立配置。

## 数据与每日更新

- 每日推荐和趋势数据使用 GH Archive 公开事件；仓库简介、README、权限操作等使用 GitHub API。
- 服务持续运行时，每天**北京时间 00:00**执行更新。推荐刷新失败会保留旧数据并定时重试；重新启动服务也会检查当天数据。
- 专题与精选集从每日推荐候选中按 GitHub 主题标签匹配，每组每天最多补充 3 个新项目，候选不足时不强行添加。
- 首页每日轮换推荐一份现有精选集。当天专题更新、精选推荐和新增项目保存到日期归档，可在页面筛选查看。
- 仓库主题和文档关键词用于提供选型线索。兼容性、许可和迁移方案仍需结合项目文档与实际试用确认。
- 最新发布最多显示 100 条公开发布记录，归档源可能有同步延迟。GitHub API 的请求额度由 GitHub 管理。

## 持久化

| 路径 | 内容 |
| --- | --- |
| `public/data/` | 仓库目录、排行榜、每日推荐快照 |
| `.state/atlas.sqlite` | 本站访问计数、分页索引等本地持久化数据 |
| `.state/explore-updates.json` | 专题和精选集最新自动更新 |
| `.state/explore-history/` | 已发布的日期归档 |

`.state/` 已排除在 Git 提交之外。迁移服务器时需要单独备份和恢复；生产部署还需保留更新后的数据快照。

收藏、自建精选集、对比名单和主题偏好保存在当前浏览器，尚未跨设备同步。

## 部署

完整功能需要运行 `server.mjs`，并提供可写、持久的存储空间。

1. 将私有仓库连接至支持 Node.js 的主机。
2. 使用 Node.js 22.16+，启动命令为 `npm start`。
3. 设置监听地址、端口和可选的服务端令牌。
4. 为 `.state/` 和更新后的 `public/data/` 保留持久存储，配置 HTTPS，并让服务持续运行。

前端可部署到 Cloudflare Pages 的 `public/` 目录，但还需要将 `/api/*` 和动态生成的数据快照路由到后台。只上传静态文件不能运行 Node 服务、SQLite 和每日定时任务。

## 项目结构

```text
public/                页面、样式、前端模块与数据快照
docs/images/           README 图片
server.mjs             HTTP 服务、接口与定时更新
refresh.mjs            排行榜采集
recommendations.mjs    每日推荐采集
explore-updates.mjs    专题与精选集更新及日期归档
catalog.mjs            仓库总量与统计
public-feed.mjs        可持久化的仓库分页索引
trends.mjs             趋势数据
releases.mjs           最新发布数据
```

## 图片

README 封面原图保存在 [docs/images/repoatlas-banner.png](docs/images/repoatlas-banner.png)。
本仓库为私有仓库时，图片同样需要访问权限；仓库内图片链接并非公开图床链接。
