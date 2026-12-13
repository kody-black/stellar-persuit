# 追星之旅 · 架构与验证

本次整理以 4480b71 为基准。96 项 Node 测试，Pages 7,031,938 字节，脚本 gzip 估算 179,310 字节。Chromium 软件渲染首页 1280×720，139 次绘制、71 个几何体、7 张纹理。绘制数量用于同机位比较，不能推断手机帧率。

## 运行链路

1. index.html 并行加载天空、音乐和模块。首帧和资源就绪后发出 stellar-ready。
2. main.js 连接输入、模拟、Three.js、Canvas、DOM 和 Web Audio。home → ride ↔ pause → home，完赛进入 end，可重开或返回首页。
3. 每帧最多追赶 250 ms，每步不超过 1/60 秒。输入经过 tick 推进状态，摄像机、音效和界面读取模拟结果。浏览器本地保存偏好、纪录和榜单凭据。
4. 排行榜发送压缩操作序列。stellar-rank 云函数校验输入、重放并调用 PostgreSQL 保存前百。匿名统计通过独立的 public/telemetry.js 发送到同一函数，public/admin/ 读取鉴权汇总。外部服务失败不能阻止本地骑行。

## 重构约束

tests/fixtures/v1.jsonl 来自基准提交的 recorder，每行对应一种种子和镜像组合。以 60 Hz 踩踏，使用测试辅助 jumpAt 产生跳跃，碰撞正常生效。保留基准分数与百分之一秒用时，禁止用当前实现自动覆盖。

## 代码导航

| 目录 | 责任 |
| --- | --- |
| src/core、src/main.js | 帧调度、诊断、子系统装配 |
| src/gameplay、src/world | 浏览器和云端共用的模拟、榜单规则、路线和天气 |
| src/rendering | character 人车、environment 地景、camera 镜头、effects 天空和终点 |
| src/audio、src/input、src/ui | 声音、输入、页面和 HUD |
| src/services | 排行榜界面、请求与操作录制 |
| server/ranking、server/analytics | 云函数、SQL、校验与部署准备，见[云端说明](../server/analytics/README.md) |
| public | 保持原有资源网址、统计脚本和管理页 |
| tests | unit 单元测试、integration 集成检查、e2e 浏览器检查、helpers 辅助输入、fixtures 固定回放 |
| scripts、tools | 构建、离线包、发布验证和音乐生成 |

从仓库根目录执行命令。npm run dev 提供开发站点，npm run build -- --base=./ 构建相对路径静态站点。先运行 node scripts/check-size.mjs，再按需运行 node scripts/offline.mjs，后者会额外写入单文件，不应随 Pages 上传。

## 回放兼容与发布

- src/gameplay/protocol.js 定义版本、按键位和容量上限。src/services/client.js 录制，server/ranking/replay.js 校验并用同一套 tick 重算。v1 的每帧依次为步长、转向、按键位、灵敏度、重复次数。榜单按 scoring.js 算总分。
- 运行 node --test tests/unit/ranking/compatibility.test.js 对照旧版本操作。12 条样本只覆盖固定操作，改赛道、物理、计分和其他输入时还须补专项用例。
- 兼容性变化时保留旧样本，新增版本和对应样本。先让云端按版本分别校验新旧输入，再发布新客户端。无兼容验证器时暂停发布，不得把旧记录按新规则解读。回退先恢复旧前端，保留服务器对已加载页面的支持。
- 推送 main 仅自动部署 Pages。云函数打包和 SQL 更新见云端说明。当前仍为 v1 单版本，云函数拒绝未知版本。

## 发布检查

在 Node.js 24 下执行以下命令。浏览器测试默认使用 /usr/bin/chromium，可用 CHROMIUM 环境变量指定 Chrome 路径。

```sh
npm ci
npm test
npm run build -- --base=./
node scripts/check-size.mjs
npm run test:browser
```

浏览器检查自行启动并关闭 Vite 服务。生产包检查 1280×720、844×390 和 390×844 下的加载、天空、控制、暂停和回首页，桌面模拟排行榜不可用。开发模块检查桌面和横屏的完整骑行、终点镜头、重开和减弱动效。只加速模拟时间和注入按键，不直接修改完赛状态。Pages 工作流在上传产物前执行这些检查。
媒体加载、版本更新和跨域回退见[静态媒体](../server/media/README.md)。
