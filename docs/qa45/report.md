# 《星海强袭》Alpha 45.1 验收记录

2026-12-30 · 从 Alpha 44.1 工作副本升级。最新玩家包为 45.1-Play，旧 45-Play 不含五段现场回放与后续的光束收束。预告片在 45 阶段录制，45.1 另有独立机库实录。完整包与高清预告从百度网盘下载回验，见 cloud.txt。未改线上站点。

## 离线镜头回看

解压 Review 包打开 index.html。机库与章节画面均为无声实机采样，可调速。选择放大喷口、放大环舰分别暂停到 1.8、5.5 秒。「对照命中前后」按实际画面帧序切换。打包前在五种窗口宽度下关闭网络复核。Review 仅供看片，游戏请下载 Play。

## 快速体验

完整解压后用桌面 Chrome 打开 00-启动游戏.html。收到 Chat 包时直接打开其中的 Stellar-Assault-Alpha45.1.html。Chat 使用低码率音频，略去旧的预渲染短片，建议以 Play 验收画面与音响。移动端优先通过网页服务访问 Web 包内容。

从首页依次进飞行学院、黑匣子、指南、设置，观察同一架飞机的环绕、琥珀色剪影、俯拍及侧面特写。连续点按可以打断当前运镜。减弱动态设置保留视角差异并减小转动刺激。进入飞行学院 → 航迹影院 → 现场回放。选择片段后 P 暂停、R 重播、方向键切换、Esc 退出，触屏使用屏上控件。片段单独运行，不消耗命数、不写战役进度。

| 回放 | 剧情时间 | 核对点 |
|---|---|---|
| 01 救援舰伴飞 | 00:00.20 | 六处推进喷口、渐隐尾迹、穿越航道时舰体与碎石的空间关系 |
| 01 轨道炮锁定 | 00:47 | 光束前端先行，镜头内 3.17 秒抵达舰体才爆闪，穿透后束尾收细 |
| 04 穿越残门 | 00:58.45 | 残骸运动和镜头方向 |
| 04 环舰回卷 | 02:28.45 | 舰队、炮击及碎片一起上移，破碎结构按局部时间重组，飞行继续向前 |
| 05 行星坍缩 | 02:12.25 | 大尺度坍陷与玩家航向 |

## 验证边界

- 本机 macOS Chrome，含触屏与平板模拟，未在手机或 iPad 真机验收。完整离线包八个布局见 retail451.txt。四种视口共 684 次快速菜单及机型操作，几何体计数和菜单音乐实例数稳定，见 cycle.json。三个视口各三轮终战短采样，几何体计数稳定，未发现超过 100 ms 的停顿。不能据此推算其他设备的帧率。
- 同一页面只有一条菜单音乐。浏览器允许时直接播放，受阻时显示轻触提示。点空白、按键和触摸均可解锁。离开标签页暂停，返回恢复。测试记录见 menu.json、resume.json、accept451.txt。[Chrome 自动播放规则](https://developer.chrome.com/blog/autoplay/)
- 第一关五段航路覆盖 0–11、117–128、193–210、211–232、302–331 秒。qa/optics45.mjs 扫描 5340 帧。qa/space45.mjs 在临时开发页把可见不透明场景网格变换至舰体局部空间，先测外框，命中后逐三角面复核。固定距离、模拟飞行、有翻滚输入三种轨迹各测普通和减弱动态，共 8006 个在场样本。54 次外框候选复核均未碰到舰体包围盒。范围限岩块、拱门、地形及航道面板，详见 space.json。
- 第四关仅抬高回卷段。舰队分离检查 3192246 次，196 次命中均在画面内。五章演出视线采样 1984 次，中心及邻域未检出遮挡。见 fleet45.txt、regress451.txt。首关伴飞大舰与轨道炮镜头目标分开验收。
- 回放覆盖九个机体变体、三档采样帧率、五个片段，共 135 组。浏览器回放另测暂停、切片、重播、退出、存档一致性。网络使用本机双浏览器两个进程，分别测主客机跳过保护、触控、重连、晶体奖励和片尾，见 network451.txt、reconnect451.txt。
- 时间序列与镜头导出不会在玩家包内注入测试探针。检查任一版本前应以该版本重新构建站点。

## 《六秒之后》新版预告

| 时间范围（秒） | 内容 |
|---|---|
| 0–6 | 机库、救援舰伴飞 |
| 6–13.5 | 轨道炮命中、残门 |
| 13.5–23 | 带伤入门、风暴、冲出星门 |
| 23–31 | Vector、Aegis、Phantom |
| 31–38.5 | 第四关局部回卷 |
| 38.5–48 | 天体撞击与坍缩 |
| 48–60 | 五场首领战、晶体与时间线援军 |
| 60–66 | 新版「破环」中英文片标 |

音乐使用项目已有《破碎地幔》（classic/assets/audio/bgm-b.mp3）。发布时保留原项目署名及 art/foley44/CREDITS.md。高清与预览均为 3960 帧、60 fps、H.264、48 kHz AAC 双声道。高清 1920×1080，−13.96 LUFS、−1.62 dBTP。预览 1280×720，−14.01 LUFS、−1.35 dBTP。详见 Trailer.json、Preview.json 和成片抽帧 montage.jpg。Hangar.mp4 为 45.1 菜单无声实录。

## 复测与交接

在 Source 解压后的 Stellar-Assault-3D 目录中使用 Node 24、FFmpeg、Python 3、Chrome。非默认安装位置设置 CHROME_PATH。先 npm ci、npm run build、npm test。联机回归仅在本机回环地址运行。

```sh
node qa/optics45.mjs
node qa/space45.mjs
node qa/sight431.mjs alpha451 --strict
node qa/fleet42.mjs
node qa/fleet43.mjs
node qa/field45.mjs
node qa/cinema45.mjs
node qa/cycle45.mjs
node qa/menu45.mjs
node qa/resume45.mjs
node qa/network.mjs
node brand/screens.mjs
node qa/soak28.mjs
```

重录操作放在副本目录，避免覆盖旧样片。按当前代码重录会包含 45.1 的光束尾部修正，无法逐字节复原 45 版视频。

```sh
node brand/ident.mjs
node qa/trailer45.mjs
python3 forge/mix45.py
node qa/orbit45.mjs
node qa/review45.mjs
node qa/checkReview45.mjs
python3 forge/review45.py
```

单独生成玩家包使用 python3 package.py --play-only。轻量包使用 python3 forge/compact.py --chat。仅更新交接与源码包使用 python3 package.py --docs-only。下一轮先测移动设备真实静音策略、低端 GPU、触摸拖动与屏幕旋转，再扩充影院片段。等待可选音乐时保留现有回退。

现场回放的录制工具对齐实时模拟时钟，同时合成背景与 WebGL 图层，省略界面与声音。shot-1 为 60 fps，其他四段为 30 fps。查看页回归见 view451.txt。源码包曾在新的解压目录借用本机已安装的 node_modules 重新构建，离线单页和站点文件逐字节一致。打包器对旧 UE 资产清单提示 README.md 与 flight.sh 有历史差异，本轮开发范围为浏览器游戏。
