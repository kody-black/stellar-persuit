# 追星之旅 · Stellar Pursuit

在浏览器里完成一局约两分钟的雨夜山路骑行，终点是双子座流星雨。无需账号即可游玩。

线上版本：<https://kody-black.github.io/stellar-persuit/>

## 操作

电脑使用 W 加速，A / D 转向，S 或空格刹车，J 跳跃，Shift 冲刺。Esc 暂停，R 重新开始。

手机自动前进。按住屏幕两侧转向，点按跳跃，点按或上划冲刺。竖持手机时，画面会转为横向。

右上角可以开关声音、打开设置、分享和切换全屏。设置里可以调整转向和自动冲刺，也可以分别查看帮助和关于。暂停或结束后可以返回首页。

冲线后显示总分和用时。玩家可以自愿留下昵称，参加最多 100 人的全球排行。

## 本地运行

需要 Node.js 24。

```sh
npm ci
npm run dev
npm test
npm run build
```

`npm run dev` 启动本地页面，`npm test` 运行模拟测试，`npm run build` 生成 `dist` 静态站点。推送到 `main` 后，GitHub Actions 会把它发布到 GitHub Pages。
