# 追星之旅 · Stellar Pursuit

在浏览器里完成一局约两分钟的雨夜山路骑行，终点是双子座流星雨。无需账号即可游玩。

线上版本：<https://kody-black.github.io/stellar-persuit/>

## 操作

电脑使用 W 加速，A / D 转向，S 或空格刹车，J 跳跃，Shift 冲刺。Esc 暂停，R 重新开始。

手机自动前进。按住屏幕两侧转向，点按跳跃，点按或上划冲刺。竖持手机时，画面会转为横向。

右上角可以开关声音、分享和切换全屏。暂停或首页再打开设置，调整转向和自动冲刺，并查看帮助和关于。暂停或结束后可以返回首页。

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

## 许可

Copyright 2026 kody-black

- **代码**（前端、后端、测试和工具）采用 [Apache-2.0](LICENSE)，遵守协议即可商用。
- **原创美术和音乐**（`public/` 下的 `dusk.png`、`dusk.webp`、`night.png`、`night.webp`、`after-rain.mp3` 和 `twin-lights.mp3`）在作者有权授权的范围内采用 [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/)。仅限非商业使用，分享时请署名[《追星之旅》· kody-black](https://github.com/kody-black/stellar-persuit)、附上协议链接并注明修改。分享改编作品须沿用相同协议，商用需另行授权。
- **品牌与第三方内容**：游戏名称和标志（含 `favicon.svg`）保留相关权利，上述许可不授予商标权。第三方内容和依赖遵循各自的许可。

[架构与验证](docs/ARCHITECTURE.md) · [设计](docs/DESIGN.md) · [待办](docs/TODO.md) · [进度](docs/PROGRESS.md)
