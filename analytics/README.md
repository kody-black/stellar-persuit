# V19 轻量统计

游戏仍由 Pages 提供，只有正式路径发送数据。统计使用 stellar-rank 原有的 HTTP 服务和 Postgres，管理页单独加载，不依赖第三方统计 SDK。匿名事件是估算值，不能用于结算或防作弊。

## 部署顺序

1. 在当前环境检查额度和数据库类型。运行 `node analytics/prepare.mjs <仓库外的私有目录> <原排行榜部署目录/cloudbaserc.json>`。只使用现有函数证明，不重置排行榜凭证。
2. 用 CloudBase 的 PostgreSQL 管理权限执行生成的 metrics.sql，再对 stellar-rank 做代码更新，目录为生成的 stellar-rank。保留现有环境变量、网关和启动方式。验证错误口令拒绝读取、正确口令返回 30 天、榜单仍可读。不要写入虚构的真实成绩。
3. 发布前运行 `npm test`、`npm run build -- --base=./`、`node check-size.mjs`、`node analytics/check.mjs`。在本地启动 Vite preview 4193 端口，再跑 `node analytics/dashboard-check.mjs`。临时安装 @electric-sql/pglite 0.6.3 后可用 `PGLITE=/绝对路径/dist/index.js node analytics/sql-check.mjs` 验证隔离数据库。
4. 后端通过验证后合并到 main。访问游戏网址下的 admin/。如需停用采集，可撤下 index.html 中的 telemetry.js 引用。

## 管理访问码

管理员在 CloudBase 的 SQL 编辑器内执行以下语句获取独立随机访问码。不要把访问码放入链接、仓库或截图。登录只在标签页内存中生效。

```sql
select code from stellar_stats.access;
```

需要轮换时执行 `update stellar_stats.access set code=replace(gen_random_uuid()::text,'-','') returning code;`，旧码立即失效。

## 统计口径

- 访客、玩家以浏览器随机标识近似去重，数据库只保存其摘要。使用另一设备、清除存储、关闭后重新打开均会重新计数。拒绝本地存储、离线版、拦截请求时不计。关闭位置为设置中的关于。
- 页面阶段 0 为打开，1 为加载完成。每局阶段 2 到 6 分别表示开局、25%、50%、75%、完赛。进度区间差值包含进行中的局。重开生成新局，暂停不算重开。后台或离页尽量发送最后快照，丢失请求时可能低估。每局时长封顶一小时。
- 按首次成功写入的北京时间归日，跨夜局留在原日。留存分母为前一天首次开局人数。每日第一次上报归档前日，清理超过 30 个自然日窗口的明细。长时间无流量时清理推迟到下一次写入。保留汇总与首次开局日摘要，供新增去重。
- 渠道只接受 from=xhs、github、bilibili。分享统计打开分享菜单的页面，排行统计成功提交的局数。无昵称、排行榜凭据、完整链接和逐帧操作。
- 页面与每局各一行。约每 1.4 秒合并待发快照，进度跨档、暂停、完赛才更新，不定时轮询。云函数每实例每分钟最多处理 1200 次统计请求，接口仍可能受到伪造流量影响。看板手动刷新。

## V19.1 公网出口核验

当前入口为上海环境默认 app.tcloudbase.com 域名的 WEB_SCF。参考 [网关文档](https://docs.cloudbase.net/service/custom-domain) 和 [限频说明](https://docs.cloudbase.net/service/rate-limit)。网关获取的地址与下游函数实际看见的头可能不同。

五次受控请求比对了两种独立核对的出口。请求自带的转发值会保留在左侧，函数看到的 X-Real-IP 与转发链末项相同且变化，倒数第二项与实际出口相符。临时验证仅响应一次性凭据，比较摘要，不记录地址，验证后已撤除。这是当前入口的观测结果，没有跨网关的固定跳数保证。变更入口、CDN 或代理链前必须重新核验。不可据此鉴权、封号或推断自然人身份。函数配置未见绑定 CLS 日志集，系统日志未禁用，平台日志的留存期限未确认。
