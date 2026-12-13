# 追星之旅 · 架构与验证

本次整理以 4480b71 为基准。96 项 Node 测试，Pages 7,031,938 字节，脚本 gzip 估算 179,310 字节。Chromium 软件渲染首页 1280×720，139 次绘制、71 个几何体、7 张纹理。绘制数量用于同机位比较，不能推断手机帧率。

## 运行链路

1. index.html 并行加载天空、音乐和模块。首帧和资源就绪后发出 stellar-ready。
2. main.js 连接输入、模拟、Three.js、Canvas、DOM 和 Web Audio。home → ride ↔ pause → home，完赛进入 end，可重开或返回首页。
3. 每帧最多追赶 250 ms，每步不超过 1/60 秒。输入经过 tick 推进状态，摄像机、音效和界面读取模拟结果。浏览器本地保存偏好、纪录和榜单凭据。
4. 排行榜发送压缩操作序列。stellar-rank 云函数校验输入、重放并调用 PostgreSQL 保存前百。匿名统计通过独立的 public/telemetry.js 发送到同一函数，public/admin/ 读取鉴权汇总。外部服务失败不能阻止本地骑行。

## 重构约束

tests/fixtures/v1.jsonl 来自基准提交的 recorder，每行对应一种种子和镜像组合。以 60 Hz 踩踏，使用测试辅助 jumpAt 产生跳跃，碰撞正常生效。保留基准分数与百分之一秒用时，禁止用当前实现自动覆盖。
