# 星海强袭 3D · 无名质量 · Alpha 15

2026-12-17　2.0.0-alpha.15。从 main-3d 的 155b062 接续。本版已上传 GitHub：`main` 为 Alpha 15，tag `v2.0.0-alpha.15`；未部署。继续维护前读 MAINTENANCE.md 末尾及工作树差异。保留 classic/ 和 dsh 已确定的玩法范围。

## 接手顺序

1. 在独立副本用 Node 24、npm、Python 3、FFmpeg 和 Chrome。依次运行 npm ci、npm run build、npm test、node qa/balance.mjs、python3 forge/compact.py、python3 package.py。源码包不含生成的 src/heritage.js，先构建再测试。更换源曲或图片时用全新 build 目录。
2. 查看 docs/NAMELESS-MASS.md（含结局）、src/story.js、src/blackbox.js 和 src/evidence.js。录音前运行 node forge/voice.mjs，按 voice/lines.jsonl 与演绎交接逐句制作。未接合成语音。D1 六种截击模型由 Three.js 实时装配，保留已有 Blender 部件。
3. 复测 qa 下的 course15、transfer15、academy15、contact15、festival、network、thumbs、menu-audio、cadence 各 mjs。festival 加 saved 参数测护送成功。移动端要补真机温升、文件下载、横屏安全区、微信内置浏览器及异机弱网测试。
4. 进度沿用 stellar.flight.v2.1。导出格式 stellar-flight/1 只含进度，导入后留在本页可撤销。修改存档时同步 src/progress.js 及 qa/progress15.mjs。
5. release 下 Chrome 是压缩音频便携版，Play 含原配乐和局域网大厅，Web 是静态站点。发布只取 Web 静态资源，先核验授权与回滚版本。两条预览里 Flight 含结局，Intercept 用脚本取景和安排击破时机，可用 node qa/reel.mjs intercept 及 node qa/mix.mjs intercept 复现。

---

## 历史交接 · Alpha 14 尾流

以下路径、分支及发布信息仅对应历史版本。

2026-12-14　版本 2.0.0-alpha.14　Encore 音乐收尾版。本文件用于接手维护和准备发布。已上传 GitHub：`main` 为 3D 新版，旧 2D 保留在 `legacy/2d` 分支与 `legacy/2d-1.0.0-rc.1` tag；新版 tag 为 `v2.0.0-alpha.14`。未上传 Cloudflare。旧版线上站点和域名指向保持不变。

## GitHub 状态

- 当前 `main`：3D 版 `2.0.0-alpha.14`。
- 旧 2D 版：`legacy/2d` 分支、`legacy/2d-1.0.0-rc.1` tag。
- 新版 tag：`v2.0.0-alpha.14`。
- 新版 CI：`.github/workflows/ci.yml`（Node 24 + FFmpeg + Chrome，构建、测试、打包并上传 artifact）。

## 从独立源码开始

- 本机工程在 `~/CodexWork/workspace/projects/stellar-assault-3d-alpha14/`。原版参考工程在 `~/.dsh/im/stellar-assault-repo`，仅供对照。先只读检查旧工程的工作流、wrangler.jsonc、站点和既有自动部署触发条件，避免触发现网部署。旧工程的路由、目录和桌面打包工作流不能直接套在 3D 版上。
- 工作目录上级是个人工作区。不要在这里整库提交。使用 release/Stellar-Assault-Alpha14-Source.zip，在工作区外新建独立目录解压，进入 Stellar-Assault-3D。检查 git rev-parse --show-toplevel、远端与分支。优先为 3D 版保留独立私有仓库。复用旧仓库前确认目标分支、隔离目录及部署策略，保留回退点。
- 使用 Harness 已配置的账号。不要导出令牌、会话、.env、.wrangler 或个人目录。保留字体许可、Three.js 许可、第三方声明和原作署名。上线前向项目主人核对音乐、图像、字体和演出素材的发布范围。若启用公开预览，先确认访问范围。
- 在原工程 release 内运行 `shasum -a 256 -c SHA256SUMS.txt`。Play.zip 用于离线试玩和局域网，Web.zip 用于静态站点，Source.zip 用于开发。另有 Blender.zip、Flight.mp4、Review.pdf 和 Suno.txt。校验清单随本地归档保存。

## 可复现构建

本机使用 Apple Silicon、Node.js 24、npm、Python 3、FFmpeg 8.1 和 Chrome。FFmpeg 需在 PATH。常规构建无需 Blender、原始 WAV 或 Python 科学计算包。在独立解压目录运行

```sh
npm ci
npm run build
npm test
python3 package.py
```

先构建再跑测试。build.mjs 会从 classic/src 生成 src/heritage.js，不要手改生成文件。产出为 release/Stellar-Assault-3D.html 和 build/site/。更换背景、机库或原曲时使用全新构建目录，避免重用 build 下的 JPG 或 album 缓存。打包器检查网页文件列表、单文件体积和 ZIP 完整性。发布工作流建议在具备 FFmpeg 的构建机上构建，再将 build/site 作为静态产物上传。不要依赖托管端预装 FFmpeg。

## 本版改动及接续音乐

- src/edits.js、cinema.js、coverage.js 管理十段过场的分镜和速度曲线。68 镜，前九段各 12 秒，收尾 15 秒。快速飞行镜头局部峰值 1.3 至 1.8 倍，音乐、敲击和字幕走原时钟。减弱动态效果时保留平稳版本。预览重点看 00:48《地火》和 01:36《倒数》。
- src/overture.js、foley.js 与 audio.js 处理音乐和拟音。art/cues/00.mp3 至 09.mp3 及 masters.json 已入源码包。十首 WAV 只保留在本机 art/cutscene_bgm/。重做配乐才需用 NumPy 和 FFmpeg 跑 `python3 forge/conform.py`，按 00. 至 09. 编号匹配。01 和 09 给六次敲击留出音量空间。保留 classic/src/legacy/sfx-extra.js 中的原版首领激光。
- 菜单采用参考版 rrootage3.html 的 m 原始 MP3，游戏内键名 menu-m。中档对应参考版默认音量。src/menu-audio.js 还原 ui_move、ui_holo 与 ui_metal 的双层混音。node qa/menu-audio.mjs 验证原曲、采样、静音和出击切换。运行测试前先 npm run build，再 python3 forge/compact.py 生成 build/Chrome.html。
- 关卡曲顺序 m、a、b、stage4、stage5。首领曲顺序 c、boss2、boss3、boss4、boss5。片尾 ending-kaleidoscope。五关各自独立。前三关地图曲约 89、90、102 秒，在标准流程会播到第 6、6、5 遍。详见 release/Stellar-Assault-Alpha14-Suno.txt。可选分析脚本 qa/music-audit.py 使用 NumPy 和 SciPy。
- 三首已经接入。项目主人提供的《失重拂晓》《雷暴盲区》《地幔临界》依次存放在 art/encore/stage1.wav、stage2.wav、stage3.wav。也支持 .mp3，同名 WAV 优先。可单首接入。src/main.js 的 travelScore 按标准战斗计时在 02:58、02:59、03:23 切入。未提供的关卡沿用原曲，首领登场优先。复听循环接缝、响度和切换，复测手机首载并重新打包。不要直接上传包含母带的源码。原始 WAV 仅存本机。Source.zip 采用已匹配响度且剪去部分首尾静音的 160 kbps MP3，同步到独立私有仓库时保留这三个 MP3。请用本机 release 内此次更新的 Web.zip，旧飞书 Web 包未含新曲。Encore-Menu.zip 是更新后的 Chrome 轻量试玩包，主菜单保留参考版原 MP3，其他背景音乐用 Opus。
- src/thumbs.js、main.js 和 style.css 管理触屏。单人和局域网用独立触点。左手移动，右手直接点按或从中心滑出松手，上突进、右技能、下翻滚、左折时，滑回中心取消。设置保留拖动。同屏双人仍分半屏。横屏按钮请求全屏和方向锁定，被拒时提示手动旋转，竖屏继续可用。旋转、失焦、中断应释放操作。
- src/sim.js 管理战斗，world.js 和 rig.js 负责场景与镜头，link.js、lan.mjs、lobby.mjs 负责本地联机。README.md 记录操作，DEPLOY.md 记录平台边界与部署流程。

## 验收、发布、回退

Chrome 自动检查使用 puppeteer-core。qa/base.mjs 默认路径为 /Applications/Google Chrome.app/Contents/MacOS/Google Chrome，换平台先适配浏览器路径。构建后逐项执行，任一步失败先排查。

```sh
set -e
for suite in thumbs rotate platform network album encore laser festival checkpoints peripherals accept
do
  node "qa/$suite.mjs"
done
node qa/festival.mjs saved
```

node qa/encore.mjs 检查实际音频和循环，追加 web 作为参数可测本地 HTTP 站点。node forge/voice.mjs 可按字幕重建 voice/ 的逐句表与 lines.jsonl。录音为可选项目，未调用 TTS，不影响通关。重制过场预览依次运行 node qa/dub.mjs、node qa/screen.mjs film、node qa/encode.mjs。操作图解依次运行 node qa/thumbs.mjs、node qa/screen.mjs 和 node qa/review.mjs。

1. 已测 Mac Chrome 模拟九种触屏尺寸、双指顺序和取消，局域网用同机两个浏览器验证重连。仍需实际 Android Chrome、iPhone、iPad、Windows Chrome 和 Mac 验证。测试竖屏进入、拒绝锁屏、横屏安全区、两指交叉松手、后台恢复、关卡切换、首领激光、结局、声音解锁与持续发热。记录设备、浏览器版本和复现步骤。
2. 局域网在可信网络运行 `node lan.mjs --open`。异机验证 P1、P2、重连与独立试玩。不要将临时 HTTP 和 WebSocket 服务暴露到互联网。静态网页只提供单人和同屏双人。异地联机、微信小游戏及原生桌面安装包需要单独开发和验收。
3. 定稿后记录 Git 提交、部署项目、旧部署标识和上一份可用 Web 包。先用独立预览环境，将 Web.zip 解压后的根目录或 build/site 整体部署，入口是 index.html。检查所有 JPG、音频和许可文件可访问，MP3 不被回写为 HTML。无痕窗口和手机蜂窝网实测，再切换正式站点。固定域名有利于延续本地存档。不要上传个人工作区、Source、Play、母带、预览视频或 QA 目录。
4. 若出现黑屏、404、无声或触控卡死，回退到原部署或重新部署上一份完整 Web 包，刷新固定文件名的缓存。复核同一网址，回报版本、链接、校验值、平台实测和遗留问题。
