# 追星之旅 · Stellar Pursuit

用支持 WebGL 2 的桌面或手机浏览器，在 1.8 km 的山路上追逐双子座流星雨。骑手、道路、风机和障碍由 Three.js 实时渲染，远景使用两张为本项目生成的天幕，雨和流星由 Canvas 绘制。无需账号或外部服务。

按住 W 加速，A、D 转向，S 或空格刹车，也可以按住鼠标前进并左右拖动。分岔前靠左或靠右，居中默认右行。碰撞后继续加速。Esc 暂停或恢复。开始骑行后自动播放配乐，右上角可静音，偏好保存在本机。

手机自动踩踏。按住屏幕左下或右下区域转向，后按的一侧优先，中央拖动可以微调。收集五颗金色星尘后，向上滑动、轻触能量表或按 Shift 冲刺三秒。青色风门自动加速，紫色晶体会左右移动。左侧山路适合连击，右侧谷道适合追求速度。最佳得分保存在当前浏览器中。

手机默认横屏，竖着打开网页时会自动旋转游戏区域。支持原生全屏的浏览器可用全屏键进入或退出全屏。终点等待两秒，点击「静静观星」隐藏成绩，再点「显示成绩」返回。

对准金色箭头跳台并保持至少 44 km/h，落地奖励 300 分。以至少 54 km/h 擦身避开障碍可得 180 分并充能一格。冲刺可提前最多 0.36 秒输入。

## 开发

在仓库根目录使用 Node 24，执行 npm ci 和 npm run dev -- --host 0.0.0.0 --port 5173 --strictPort。运行 npm test 检查模拟。保持服务运行并执行 npm run smoke 进行浏览器验收，默认使用 /usr/bin/chromium，可用 CHROMIUM 指定其他路径。测试通过 Playwright 在测试页面内加速时间，按 60 Hz 推进模拟，并将八张截图保存到 /tmp。

运行 node viewports.mjs 检查延迟加载、横竖屏和多指操作。运行 node landscape-check.mjs 验证默认横屏、上划冲刺、横向拖动、观星和重玩。

npm run build 构建静态站点。随后运行 node offline.mjs 生成 dist/Stellar-Pursuit.html 单文件版。单文件打包依赖当前 Vite 单入口输出格式。

设计和迭代记录见 DESIGN.md、AGENTS.md 和 PROGRESS.md。

## 原创配乐

《After the Rain》用于骑行，32 小节，100 BPM。《Twin Lights》在终点淡入，8 小节，80 BPM。两个 MP3 都在 public 目录中，无需安装音乐制作工具即可运行。可选的重新渲染命令是 python3 tools/score.py，需要 NumPy、SciPy 和 FFmpeg。

生成离线版后可运行 node music-check.mjs 检查音频输出、暂停、静音和断网播放。
