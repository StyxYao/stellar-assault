# 星海强袭 3D　Alpha 45.2　优先阅读

2026-12-30　最新工作目录 projects/stellar-assault-3d-alpha45，基于 44.1 独立副本。已上传 GitHub main 与 tag v2.0.0-alpha.45.2；未部署。先读 docs/qa45/report.md 及 MAINTENANCE.md 最后一节。

1. 玩家请选 Stellar-Assault-Alpha45.2-Play.zip。百度网盘另存有旧 45-Play，二者内容不同。预告为 Alpha45-Trailer，菜单实录与现场回放入口属于 45.1。
2. 先比较后合并，保留主线新提交。注意一起合并 brand、build.mjs、src/hangar45.js、src/carrier45.js、菜单音频、影院和渲染器相关改动。新首页和片尾片标共用「破环」。不要从 build/plates 反向覆盖 art。
3. Node 24 下 npm ci、npm run build、npm test，再按 report.md 回归。浏览器禁止自动有声播放时给首次真实输入解锁，保留用户静音与后台暂停。仅在测试 HTML 注入几何探针。
4. 保留 44.1 音效与音乐回退；art/encore 中 dawn44、encore4、encore5 已加入（44.1 kHz / 160 kbps / 约 -17.9 LUFS），第一关 2:58 换 encore1，第四、五关 3:03 换 encore4/encore5，首领接管优先。原始 WAV 保留在工作区 bgm-supplement，不随源码包发布。

---

# 星海强袭 3D　Alpha 44.1　优先阅读

2026-12-30　基于 Harness 主线 2dda6f5 的独立工作副本 projects/stellar-assault-3d-alpha44。请按 docs/qa44/report.md 和 MAINTENANCE.md 末节验收。旧版说明在分隔线后。未推送、未部署。

1. 核对主线差异，保留其他人的后续提交。先在工作分支合并。Node.js 24、FFmpeg、npm ci、npm run build、npm test。打包运行 python3 package.py。
2. 通常构建直接读取 art/foley44 三个成品及署名。仅重新剪辑才需要本地候选板、Python 和 NumPy。使用 forge/foley44.py 时传入带 manifest.json 和 audio 的候选目录。保留 43.2 的回退，不要恢复 43.1 整套音色。
3. 等待 art/encore 的 dawn44.mp3、encore4.mp3、encore5.mp3。见 docs/SUNO44.md。到齐后重建、实听、复测首领接管，再重新检查轻量包容量。
4. 玩家使用 44.1 Play。宣传片为 44 版《六秒之后》及 44.1 坍缩补镜。音乐来自项目既有《破碎地幔》，保留第三方署名与 art/foley44/CREDITS.md。

---

# 星海强袭 3D · 无名质量 · Alpha 43

## 2026-12-30　六秒之后

以 projects/stellar-assault-3d-alpha43 为准。alpha42 是上次发布的 42.1，保留回退。请先读 MAINTENANCE.md 最后一个章节，再在浏览器打开 docs/qa43/index.html 查看 30 帧和 43 秒独立试听。docs/TRAILER43.md 是 60 秒宣传片的剪辑单，本次未出视频。音效已回退为 Alpha 42.1 旧版音色层；配音交接在 voice，游戏默认用文字。

沿用 Node 24 和 FFmpeg。源码包完整解压，执行 npm ci、node forge/voice.mjs、npm run build、npm test。Chrome 路径参见 qa/base.mjs。专项脚本按需运行 node qa/pan43.mjs、node qa/net43.mjs。先运行 node qa/show43.mjs、node qa/field43.mjs、node qa/field43.mjs --portrait，再用 python3 forge/review43.py 刷新截图。Alpha 43.1 新增的 9 段 SoundBible 录音与 docs/SOUND43.md 已移除；

连续镜头和回卷分别从 src/setpiece41.js、src/splice43.js、src/reprise43.js 进入。星门变体从 src/gate43.js 进入。切勿用全局负时间重放战斗。联机以主机时钟为准，两端保持同版。上传 Web 包时不要包含已撤回的 SOUND43.md；不要将 Source、Handoff、联机服务或私有配置发布到网页。

## 历史记录 · Alpha 42.1

## 2026-12-30　逆时证词

项目 projects/stellar-assault-3d-alpha42，保留 alpha41 以便回退。Node 24、FFmpeg 和本地 Chrome，路径见 qa/base.mjs。执行 npm ci、npm run build、npm test。执行 python3 forge/compact.py 和 python3 forge/compact.py --chat 生成两种单文件。再执行 python3 package.py。Play、Chat、Chrome、Web 分别解压到 build/unpack42 同名子目录，用 node qa/unpack42.mjs 从入口实测。联机双方使用同一版本。

先查 docs/qa42/index.html、verification.txt 和 MAINTENANCE.md 末尾。背景切换与底图在 src/backdrop42.js，node qa/sky42.mjs 会模拟两种坏图和一次跨关迟到。node qa/fleet42.mjs --sweep 和 node qa/fleet42.mjs --dense 复查战舰间距和击杀构图。AEGIS 复活和中断见 qa/aegis42.mjs，双端同步见 qa/net41.mjs。音频用 qa/audio42.mjs 测离线混音。

演出的时间线和台词见 src/witness41.js，模型与材质见 salvage41.js、setpiece41.js、fault42.js，回看用 album25.js。主机维护倒计时。文字更新后执行 node forge/voice.mjs。用 node qa/evidence42.mjs 测影院，node qa/show42.mjs 和追加 --portrait 导出横竖屏分镜。node qa/preview42.mjs 后执行 python3 forge/preview42.py 制作预览。同步的预览文件沿用 Alpha42 名称，录制后调整了战斗舰队的构图及慢网贴图回退，预览配乐独立混合。UE 和 Blender 目录为历史工程，当前交付以浏览器为准。

## 历史版本 40.1　潮汐前线

旧版目录 projects/stellar-assault-3d-alpha40。Alpha 39 独立保留，可回退。Node.js 24、FFmpeg 和 Chrome。源码完整解压后运行 npm ci、npm test、npm run build。试玩解压 Play 根目录点 00-启动游戏.html。Chat 与 Chrome 则直接打开压缩包内的 HTML。Web 包是待发布的静态资源，线上版本未改。

战斗在 src/sim.js。追踪弹沿用各机型各状态原周期，按旧版 60 Hz 齐射频率乘 0.6，保留跨帧余量。磁轨由 railHit40 在目标纵深结算一次球形溅射，命中时使用发射瞬间的弹级。src/rail40.js 只负责投影，合并重叠的光圈不会合并伤害。联机双方都请升级。

演出沿用飞行时钟。src/transit36.js 的 peaks40 与 epoch40 负责三段窗口，src/epoch40.js 排演，src/horizon40.js 绘制天体与舱板。src/theatre37.js 复用实例池。与旧时间表互斥，修改峰值后重跑 qa/acts40.mjs 和 qa/scene38.mjs。第三关侧翻闸门在 src/meridian22.js，朝下机位回归点为 131 秒。第五关残影预热见 src/afterimage40.js。片头片尾实时调度见 src/staging40.js、cinema.js 和 coverage.js。

先看 docs/qa40/index.html，再看 verification.txt。浏览器补测使用 node qa/cinema40.mjs、node qa/sound40.mjs、node qa/timing40.mjs 和 node qa/net38.mjs。生成轻量版后再跑 node qa/delivery36.mjs。若复拍预览，先跑 node qa/preview40.mjs，再运行 python3 forge/preview40.py。预览剪辑会露出结尾归航镜头，公开宣传前应另剪无剧透版。维护记录详见 MAINTENANCE.md。

## 历史交接

# 星海强袭 3D · 无名质量 · Alpha 39

## 2026-12-29 · 逆行航迹

续作目录为 projects/stellar-assault-3d-alpha39。沿用 Node.js 24、FFmpeg、本机 Chrome，使用锁文件安装依赖。交付时 Play 是带预录片段的完整离线版，Web 是站点资源，Chat 是最小试玩包。没有改线上站点。相对时间均用飞行秒。

- src/transit36.js 的 peaks39 按去程和回程索引。调整事件先核对关内星门、旧远景及中场演出。src/theatre37.js 复用同一实例池，src/spectacle39.js 输出十个可定位回放的场景。两套时间表不可重叠。近景伤害、同步和敌人生成照旧。
- src/slipstream36.js 的机械灯位与开合共用点火顺序。src/bounce39.js 在世界主光完成重置后混入背光。src/passage36.js 复用既有声音素材。减弱动态或低画质关闭新增远景、反光和复杂尾流。
- npm run build 后运行 python3 forge/compact.py 和 python3 forge/compact.py --chat，再运行 npm test。浏览器另跑 qa/sound39.mjs、qa/delivery36.mjs、qa/leak37.mjs、qa/net38.mjs、qa/accept.mjs、qa/network.mjs、qa/feel.mjs、qa/soak28.mjs。qa/look39.mjs 接收输出前缀与若干 关卡索引:秒数 参数。设置 W 和 H 可以复拍窄屏。
- 预览由 node qa/preview39.mjs 加 python3 forge/preview39.py 输出。使用脚本设置时刻与波次，逐帧渲染、离线混音。完整运行 python3 package.py，后续仅更新文档可附加 --docs-only。
- 下一轮优先用真实手机和 iPad 对比竖屏左右裁边、HUD 与触点、性能。再看不同翻滚次数改变前景遮挡的情况。外部发布之前复核目标环境、缓存和用户授权。

## 历史版本

## 2026-12-29 · 晶体余晖

历史目录 projects/stellar-assault-3d-alpha38。Alpha38 为镜头调整前的版本。运行环境为 Node.js 24、FFmpeg、桌面版 Chrome。npm ci 后先 npm run build 再 npm test。重新录制用 node qa/preview38.mjs 和 python3 forge/preview38.py。重新打包前执行 python3 forge/compact.py 以及 python3 forge/compact.py --chat，最后 python3 package.py。

- 三维光晕见 src/corona38.js。src/leak37.js 叠加流束、星点和接入刻度。半径 1.12，停留 0.38 秒，取值与 src/encounters.js 的判定同步。青环速射 5 秒，金环护体 1.65 秒。镜头调整仅限单人晶核战，保留四种手动视角。
- src/chase.js 中 paired 削弱横纵跟随和突进推镜。qa/framing38.mjs 检验机体、中心和环缘，qa/cruise38.mjs 通过真实终章演练测量渲染。实际测试有保护且禁用玩家炮火，切勿把它理解成全武器性能测试。qa/leak37.mjs 验证双人领环与余辉。
- 二次跃迁和货舰行为见 src/slipstream36.js、src/theatre37.js。src/transit36.js 为画面与声音提供同一时间轴，src/passage36.js 负责远处撞击的方向和低通。联机重连先读主机锁弹状态，详见 qa/net38.mjs。
- 只调高 AEGIS、PHANTOM 六至八级普通主光束对大型目标的倍率。跟枪和连战对照见 docs/qa38/aim.md。游戏以固定 60 Hz 计算，qa/aim38.mjs 中改变模拟步长与改变屏幕刷新率是两回事，勿据此直接修改全机型冷却。
- 手动在手机和平板的 Chrome 或 Safari 看左下和右下遮挡，尤其是进环后立刻翻滚。复测实体局域网、弱网和丢包。此次无公共部署，未改 UE5 与 Blender 资产。

## 历史 · Alpha 37

## 2026-12-28 · 另一条航线

工作目录为 projects/stellar-assault-3d-alpha37。新环境先 npm ci，再 npm run build 生成 src/heritage.js，然后 npm test。重新导出台词用 node forge/voice.mjs。真人配音未启用。art/captain37.png 是缄默号舰长的独立肖像，构建时合入通讯图集。保留这个文件及 classic 和 art 下的构建素材。

- src/transit36.js 控制两次可交战跃迁。src/theatre37.js 只画远景，不写入碰撞或无线电。过门时用镜头和景深表达时滞，保持模拟时间连续。第二次跃迁始末见 docs/qa37。先检查第四章远景货舰的第一次出现，再看第五章分形钟轮。
- src/sim.js 管理备用命和 3° 出膛修正。src/encounters.js 与 src/leak37.js 管理渗漏环。每对只可领取一次，按 slot 独立记账。异空间换相不复活耗尽两命的队员。终战回响队列用 echoSalvo37，五机合击另算。注意实际每轮总伤害与可见弹数分离。
- 维护日志中的 36.2 数值已复核。普通融合体 4613，连战 4050，练习连战 2175，体积系数 1.7，BGM 系数 3.75。保留旧存档和静音。
- npm test 后运行 node qa/delivery36.mjs、node qa/leak37.mjs、node qa/network.mjs。离线版先用 python3 forge/compact.py 和加 --chat 的命令分别构建。实机预览用 node qa/preview37.mjs 与 python3 forge/preview37.py。预览按指定时间跳转并触发五枚回响，非整局通关录像。python3 package.py 构建归档。
- 沿用 UE5 与 Blender 资产，本次更新运行于 Three.js。继续前看 MAINTENANCE.md 末尾。目录为本机独立副本，和远端合并前先核对 36.2 分支的 CI、素材跟踪与发布配置，避免覆盖。

## 历史 · Alpha 36

## 2026-12-28 · 六秒之后

当前目录为 stellar-assault-3d-alpha36。先运行 npm test 和 npm run build。用 Chrome 打开 release/Stellar-Assault-3D.html。运行 node qa/look36.mjs 抽帧，node qa/preview36.mjs 与 python3 forge/preview36.py 生成 30 秒实战预览。Web 版使用 build/site，Play 保留过场，Chrome 轻量包删去预录视频。

- 战役入门时刻由 src/transit36.js 同步实战、音效、摄影与无线电。qa/transit36.mjs 逐关检查敌人、弹道和两个方向的切换。不要把过门改成暂停模拟的 cross25。
- 第五关折射取自 art/vision36.jpg。更新图集用 qa/vision36.mjs，修改后重新构建。src/lightfold36.js 负责过场，src/slipstream36.js 负责实战。敌机副本只显示，不参与碰撞。
- 旧存档兼容。音乐一次性切到 1 档，保留静音。对话与证据联动，四条结局均归航。ADR 通过 node forge/voice.mjs 导出。
- 交接与测试数据看 MAINTENANCE.md 和 docs/qa36。本轮未改 UE 或 Blender 工程。

## 历史 · Alpha 35

## 2026-12-28 · 第六次敲门

完整解压 Play 后打开 00-启动游戏.html。Web 保持 ZIP 根目录结构。轻量 Chrome 包省略电影视频，双阶段黑洞由实时渲染器绘制。无需更换存档。

- 使用 Node 24 运行 npm ci、npm run build、npm test。构建会重新生成 src/heritage.js。发布时原子替换 index.html、iris27.mp4 与同批站点资源。不可混用旧的发光实心片段。
- src/director35.js 的时间表与 src/sim.js 的 course 共用秒表。手选视角优先到下一段。src/corridor33.js 的 faceRoute35 只管机头，碰撞仍在航道坐标中计算。qa/director35.mjs 与 qa/formation33.mjs 分别验证调度和实际投影。
- VECTOR 僚机不再从主机扣弹。检查 qa/weapons35.mjs、qa/rush16.mjs、qa/guidance20.mjs。主激光每段为直线，保留 OD 命中后的折射。更改任何射速需同时验证 30、60、120 Hz。导弹音效沿用本项目音库，播放速度为原来的 1.3 倍。
- 剧本见 docs/NAMELESS-MASS.md。运行 node forge/voice.mjs 可重建 151 条台词。战术台词按 furyCycle 取三种变体之一。没有打开语音。机体提示、强化和齿轮为原创合成，试听见 docs/qa35/Audio35.mp3。
- 调用 node qa/preview35.mjs 和 python3 forge/preview35.py 导出视频。node qa/crystal34.mjs 复核两阶段中心。node qa/audio35.mjs --preview 用本机 Chromium 离线渲染音效。桌面浏览器尺寸模拟不能代替真机。
- 后续优先复查低亮度手机上的白环与明亮地幔中的敌弹、实际外放预警和高火力下首领各招式的可见时长。旧版 Blender 及 UE 工程沿用 Alpha34，没有云端重烘。

## 历史记录 · Alpha34 · 晶核初光

从 stellar-assault-3d-alpha34 继续。Alpha33 留作对照。桌面试玩解压 Play，打开最外层「00-启动游戏.html」。Web 解压后从根目录部署。Chrome 版省去预渲染插片，保留实时演出。没有改联机数据、存档和武器数值。

- 追踪弹取自本项目 classic/src/legacy/sfx-extra.js 的 p_missile。build.mjs 中的白名单、src/audio.js 和 src/score.js 的单排处理要一起保留。听感复查要在第一关连发及双人交替开火时做。
- src/shadow34.js 管理方向光投影。高、中档为 2048 和 1024，低档直出。地图实例的投影预算按顶点索引数限制。改预算时用 qa/look34.mjs 对比五关固定镜头。qa/solar34.mjs 会移动遮挡物并回读真实像素。
- src/response.js、slag34.js、ash.js、spectra.js、phase29.js 分别处理碎片、熔渣、烟、弹迹和光束。qa/particles34.mjs 测试合批、轨迹和回收。src/contact25.js 的镜头内标记和 AudioContext 的播放时间要分开。
- src/crystal34.js、heart.js、liminal.js、art/iris27.mp4 和 art/corona29.bin 务必同版发布。node qa/crystal34.mjs --film 仅在 build/ 里生成特写，验收后再替换成片。Bob 和 Blender 源及导出的 FBX 已更新，旧 UE 关卡仍须在编辑器里重新导入、检查材质和重烘。不要直接拿旧关卡渲染替换新版视频。
- Node 24 环境先 npm ci，再 npm run build 和 npm test。Chrome 回归入口见 docs/qa34/verification.txt。node qa/cache34.mjs 实跑三轮，node qa/alloc34.mjs 在临时离线页记录创建栈，第二轮预热后第三轮应无新增常驻几何体。生成预览用 node qa/preview34.mjs 再 python3 forge/preview34.py。打包用 python3 forge/compact.py 再 python3 package.py。
- 下一轮请优先检查真机深度图成本、超亮地幔上的敌弹边缘和外放时的导弹辨识度。桌面 Chrome 触屏模拟没有覆盖手机发热、内存峰值或扬声器。

## 历史交接 · Alpha 33


## 2026-12-28 · 弯道追击

本轮在 stellar-assault-3d-alpha32 的独立副本上修改。请从 stellar-assault-3d-alpha33 继续。Play 完整解压后打开最外层 00-启动游戏.html。Chrome 包的入口为 Stellar-Assault-Alpha33.html。Web 仅供部署，未发布公网。不要用老版本局域网客户端混连。

先看 docs/qa33/verification.txt、Guard33.jpg、Turn33.jpg 和 Energy33.mp3。源码包执行 npm ci、npm run build、npm test。下列浏览器测试需要本机 Chrome，可用 CHROME_PATH 指定。

- node qa/formation33.mjs 检查实际渲染坐标。碰撞、输入、回放和网络始终使用航道坐标。渲染前在 src/world.js 设置一次 course，在 src/corridor33.js 做 bank、偏航和爬升。已变换的坐标不要再传给 ribbons.line。长光束按深度弯曲，HUD 与世界复用相同变换。
- node qa/network.mjs 用两个 Chrome 测冷却、分身归属、晶体双穿、重连、触控与结局。保护以 guard33 和 cool 为准，晶体的 riposte 不能单独触发无敌。复查 src/sim.js、src/aegis33.js 和 src/guide27.js。
- node qa/sound33.mjs --pcm 以及 node qa/motor33.mjs 检查充能、分身和引擎的波形、声道与静音。更改 src/energy33.js 的锁定重音时间时，同步核对 src/spectra.js 的冲击环。
- node qa/contrast33.mjs、node qa/soak28.mjs 检验强光可读性与短程帧时间。用 node qa/preview33.mjs 再接 python3 forge/preview33.py 输出实机剪辑，需要 FFmpeg。
- 下一轮优先复核桌面暗部细弹、高亮地幔中的红弹边缘，以及真机外放中电流低频与提示音的平衡。低价安卓、iPad 和手柄需要实际设备验证。保留减弱动态效果、四种手选视角和既有星芒。UE 与 Blender 工程沿用 Alpha 32，以下为历史记录。

## 2026-12-27 · Alpha 32 白热星芒

本轮从 stellar-assault-3d-alpha31 独立续作。当前目录 stellar-assault-3d-alpha32。保留存档和原有反击数值，默认按左 Shift 或触屏翻滚。启动方式见 README.md。源码包先 npm ci，再 npm run build 与 npm test，构建会生成 src/heritage.js。64 个测试脚本通过。详细结果见 docs/qa32/verification.txt。

- src/optical32.js 分层处理白热核心、锐刺、细光束、横向光带、右紫左蓝镜像。src/star31.js 将光斑锚定机背，hud.js 在暂停、阵亡、切镜和返回菜单时清除。录制需在场景和 HUD 之间调用 qa.expose32。仅录主 canvas 会漏光。
- src/guide27.js 将单机提示让开来弹方向，近距双机使用分开的时机条。src/pulse31.js、riposte31.js、spectra.js 处理转子、翼尖和增益。src/response.js 与 strike27.js 修正波纹预乘透明，避免黑盘遮挡。修改后跑 qa/wave32.mjs 和 qa/boost32.mjs。
- src/warning29.js 单次高频提示，src/audio.js 负责有方向的闪避声，src/plume32.js 负责两者独享的立体声混响。暂停时截断总线，普通翻滚与完美闪避互斥。先用 qa/plume32.mjs 核对单声道、双机与暂停，再听外放。
- src/sim.js 以首次接触机体为准。src/timing28.js 统一半秒预警和 260 毫秒窗口，校准结算按误差中位数给提示。「再练一次」仅携带上一轮落点，不写战役记录。回归用 qa/contact32.mjs、qa/timing28.mjs、qa/academy28.mjs、qa/press32.mjs、qa/network.mjs。
- Blender 工程 forge/Optical32.blend 内已打包图集。需要更新图集时从源码根目录跑 node forge/optical32.mjs，再按 forge/README.md 重烘。网页不加载此图集。UE 侧离线自检通过，具体入口见 unreal/README.md。

下次先看 docs/qa32 的抽帧、性能和验证记录。优先核对手机外放和蓝牙延迟，低端设备两个光斑重叠时的帧时间，以及高亮云层上的红弹可读性。UE 编辑器可用时运行 optical32，验收 Frame 0、15、31、32、63 的绑定和边界，确认材质可用后再考虑实拍。保留原有镜像管理约定。本轮没有创建仙宫云实例。


## 2026-12-27 · Alpha 31 星芒反击

- 基于 A30 独立目录，保留原存档。src/sim.js 的完美闪避仍给 2.1 秒反击、22 OD、30 折时能量和 450 分。预警与可触发窗口分开，调整观感优先查 guide27、warning29、star31 与 hud。突进下降段和折时由 boostContact31 预测，回归用 qa/dash31.mjs。五位首领的束流与炸弹增加预判显示。
- 八芒星对齐机背核心，成功扩散、翼端粒子与双螺旋同步。触屏翻滚键跟色，减弱动态模式收敛闪光。声音从 warning29 进入，score 只对配乐做短时频段衰减，audio 中完美翻滚抑制普通翻滚音，局域网保留 slot、dir、perfect。不要给同次事件再叠冲击音。
- 本轮合并曾把脚本误写入 style.css，导致触控按钮离屏。已恢复布局并合并光效。build.mjs 校验样式，发布前须实点 qa/network.mjs 中平板副驾驶的武器锁定键。仅看 HUD 录屏无法覆盖 DOM。
- 从工程根目录运行 npm test、npm run build。Chrome 逐项运行 node qa/文件名.mjs，项目为 flare31、air31、mix31、network、academy28、guide27-screen、escape28、phasegpu29、soak28。检查九机和两种手机方向、一次叮、成功后增益消退、蓝光校准、联机副驾驶、终战与资源回收。录制用 qa/preview31.mjs 与 forge/preview31.py。轻量包用 python3 forge/compact.py，其余用 python3 package.py。
- 下一轮先在真机外放和蓝牙耳机测预警延迟，确认教学关与高密度终战体验一致。随后查同屏两机重叠时的星芒归属、低画质可读性和陀螺在 UE 编辑器的材质。当前只通过 Blender 回读与 UE 离线检查。

## 2026-12-27 · Alpha 30 晶脉雷暴

- 沿用 A29 关卡、存档和封印命中坐标。sun30、coating23、optics 统一主光和材质反射，lens30 联动 duel25 的登场和变形。高画质模式下只在交还操作前做变焦与景深，保留减弱动态路径。
- 第二关的 strata30.bin 来自 Bob 和 Blender，接入实时航线。UE5 的 strata30 已有离线校验和拍摄脚本，尚待编辑器实拍。已有过场沿用上一版，详见 unreal/README.md。
- 终战 rosette30 让回响沿中线折叠，内外圈反向运动。不要改动判定坐标来追随装饰。对称叶片使用偶数波峰，避免破封后偏心。HUD 将合奏和入环提示按玩家及招式合并，重新挑战首领优先看到尚未出现的招式。
- 回归检查先执行 npm test 和 npm run build，再运行 node qa/escape28.mjs、node qa/network.mjs、node qa/soak28.mjs。浏览器验收需本机 Chrome 和 WebGL。录制预览用 node qa/preview30.mjs 和 python3 forge/preview30.py。发布请用同一构建产出的 Web.zip，解压到站点根目录。

## 2026-12-26 · Alpha 29 相消合奏

- 从 A28 建立独立目录。warning29.js 预测半秒内的接触，含扫射激光。机体先发亮，机翼亮蓝才是翻滚窗口。校准、声音、静音和减弱动态分别验证。
- fury29.js 为五关各加三招。herald29.js 以同一倒计时驱动五套蓄力和释放姿态。chorus29.js 复用招式的标志动作，单招与双招交替，击碎任一正在蓄力的回响打断整次合奏。锁定物理扇区，回归测试遍历非目标封印的移除组合，确保其不改变已预告的招式。
- 标准晶核 3000 → 4500，融合体 4100 → 6150，每枚封印 75 → 99。五机齐射每发 6.8 → 22，保留玩家最后一击。嵌套花环容量 560 → 910，晶核脉冲用双环表达相消和充能。
- 初始槽变成可再拾取的磁轨弹，保留存档索引。穿透一个轻型目标后保留 55%。常规光束按等级加粗 50% 至 80%，命中处增加碎光。PHANTOM 本体过载不套 VECTOR 特效，保留伤害射速加成，强化分身进退。
- Bob、Blender 5.3.1 和 UE5.9 重做晶冠。4090 D 渲染全长 96 帧。网页仍为 Three.js。镜像 A29 已可用，云实例数为零，已清理旧 A27。渲染命令见 forge 和 unreal 的 README。
- 复现用 npm ci、npm run build、npm test。另跑 node qa/alertview29.mjs、node qa/alertsound29.mjs、node qa/phasegpu29.mjs、node qa/escape28.mjs 和 node qa/soak28.mjs。演示用 node qa/preview29.mjs 和 python3 forge/preview29.py。预览含预设状态、伤害与跳切，勿据此测算击杀时间。
- 续作起点为本目录。下轮先读五小时及周额度，核对本日志末尾和实际发布包。先在触屏真机验证双招到达时的遮挡和帧间隔，再测正常火力与低火力的击杀时间、第三轮招式的可见率、双人打断和高延迟联机。静态安全区扫描未覆盖同时到达的普通子弹。保留 A29 对照，改动后重新跑全套测试。

# 星海强袭 3D · 无名质量 · Alpha 28

## 回响突入

保持原来的存档版本和章节编号。用 Source 根目录执行 npm ci、npm run build、npm test。npm test 含 47 组，另跑 node qa/academy28.mjs、node qa/escape28.mjs、node qa/signal28.mjs、node qa/soak28.mjs、node qa/axis.mjs 和 node qa/network.mjs。预览用 node qa/preview28.mjs 与 python3 forge/preview28.py 重拍。受控演示有预设伤害和跳转。发布前先运行 python3 forge/compact.py 和 python3 package.py。归档时保留原有版本。

- 直接练习复用 assemble 和飞行输入。保留 opts.practice，避免存档污染。timing28.js 仅安排训练目标，闪避由 sim.js 判定。黑匣子从第五关 evidence 读取结局，signal28.js 共用电影、实战和留言节拍。切页取消待播放的敲击。
- 锁环使用 art/lock28.bin。花环中心、友机脱离和弹道显示共用 rosette.js 的投影。五机齐射用 timeline 伤害，给玩家保留最后一击。晶核缺口与充能圈共用 gap 和 aperture。若需改弹幕，同时跑 qa/gate28.mjs。
- 联机两端一起升级。impact 补传 echo，特别保留索引 0。场景和结算仍由主机裁定。部署整个 Web 包，清理旧首页缓存。浏览器实时绘制本版改动，UE5 包沿用已有工程并增加 Lock28.fbx，未重拍影片。

## 第七秒

整包部署 Web。刷新缓存时特别核对 index.html、contact2.mp4 和 iris27.mp4，后者取自 2.25 到 6.25 秒的第一次裂隙演出时段。服务器支持视频 Range 和 video/mp4。不要单独替换 HTML。关掉过场、纵屏、低画质和减弱动态时，按设置跳过或回落到实机画面。联机双方都更新再测。

从 Source 根目录执行 npm ci、npm run build、npm test。Chrome 补测包括 node qa/reveal27.mjs、node qa/iris27.mjs、node qa/guide27-screen.mjs、node qa/axis.mjs 和 node qa/network.mjs。旧版 qa/preview27.mjs 使用受控战斗时间与预设伤害剪出预览，接着运行 python3 forge/preview27.py。预览含剧透。用 forge/compact.py 生成单页轻量包，再用 package.py 生成其他包。

src/armature27.js 控制半血机构。巨兽腿与下颌各有独立关节。src/iris27.js 用同一晶刃批量绘制三层，src/heart.js 按相机视线校正轴心。src/strike27.js 绘制命中火花，现有粒子池另补碎屑。src/guide27.js 和模拟层共用同一闪避窗口。支线含双人指引，客机按本地席位选取下一目标。对白与演绎表按 voice/lines.jsonl 的 ID 对照，不自动合成语音。

## 第四关护航与机库

Web 版同步部署 inbound26.mp4、safe26.mp4、lost26.mp4 及 index.html，保留旧关影片。Chrome 轻量包无影片。实机渲染用 Three.js，UE 5.9 只在离线制作阶段需要。播放失败保持剧情时间推进并显示实机画面。核对第四关开场和两种结局请运行 node qa/ark26.mjs。机库九种外观用 node qa/bay26.mjs，命中特效用 node qa/impact26.mjs --gpu，双人同步用 node qa/network.mjs。

请让局域网两端都更新。主机会随 impact 发送 ion、missile、damage 三个字段。调整 src/main.js 的转发列表时保留这些字段。实体命中判定在 src/sim.js，喷溅材质在 src/impact26.js。追兵提示只显示纵向间距。

完整解压 Play 直接打开 00-启动游戏.html。看「飞行学院 → 航迹影院 → 首领档案」。新章节包含途中、首领登场与首次半血表演。旧版影院十段剧情仍有独立按钮。首次公开发布前仍需单独决定部署渠道。

- Web 整包同目录部署。保留 contact0.mp4 到 contact4.mp4 和旧片，配置 video/mp4 与分段读取，同步更新 index.html 和缓存。Chrome 包删除视频保留实时演出。
- src/sim.js 管理倒计时。两端更新同一版本，主机负责跳过。crossing25.js 在隔离位置拍途中镜头。duel25.js 与 rig.js 控制关节，world.js 负责跟随和返航。contact25.js 以模拟时钟触发影片与声效。album25.js 使用临时飞行实例。主战役关卡时间和数值沿用上一版。不要把影像插在关卡开场。
- Node.js 24、FFmpeg、桌面 Chrome。Source 中进入 Stellar-Assault-3D 执行 npm ci、npm run build、npm test。接着运行 node qa/openings25.mjs、node qa/arrivals25.mjs、node qa/album25.mjs 和 node qa/network.mjs。重新生成预览执行 node qa/preview25.mjs 和 python3 forge/preview25.py。录制按固定时钟渲染，混入五首游戏音乐，不代表实时帧率。
- 打包先跑 python3 forge/compact.py 与 python3 package.py。不要发布 build 工作目录。UE5 工程步骤见 unreal/README.md。本轮视频没有新增配音，node forge/voice.mjs 从字幕提取本次 15 句，连同旧分支共 126 条。T 组无署名战术提示保留可选。

## 上一版说明


保留 Alpha 23 Studio 归档。游戏运行于浏览器，UE 5.9 在仙宫云拍摄《点名》和第三关高炉，Blender 制作两端共用的模型。此版未替换线上站点。部署请完整使用 Web 包，保留 kiln24.mp4 与原路径的 rollcall23.mp4，并刷新旧视频缓存。Chrome 包移除了影片。

在 Source 的 Stellar-Assault-3D 目录安装依赖并执行 npm run build 和 npm test。Chrome 回归依次跑 qa/volley24.mjs、qa/ordnance24.mjs、qa/screen23.mjs、qa/theatre23.mjs 和 qa/soak23.mjs。第一项固定相同镜头，比较空场和 74 弹的绘制调用。第三项检查第三、五关开场和降级。性能单独跑，避免同时录屏。预览用 node qa/lantern23.mjs video 后接 python3 forge/show23.py。过载武器段固定靶位，其他段取自游戏场景。

## 历史记录 · Alpha 23　点名

保留 Alpha 22 归档。浏览器运行 Three.js。新增舱架、机体分区涂层、转向光照、历史深度修正和《点名》。完整包里的新短片由 Blender Cycles 渲染，旧版三部影片沿用原片。新 UE5 场景尚待 Linux 编辑器实拍。当前没有发布到线上。

在 Source 解压后的 Stellar-Assault-3D 目录运行 npm ci、npm run build、npm test，再用本地 Chrome 跑 node qa/screen23.mjs、node qa/theatre23.mjs、node qa/soak23.mjs。分别检查第五关镜头切换、影院横竖屏和帧间隔。旧片回归用 qa/screen21.mjs 和 qa/reef21.mjs。联机测试用 qa/network.mjs。

按 unreal/README.md 先做离线检查，再在具备引擎的环境验收试拍。留意第一排舱灯、两个切点的拖影和第六秒穿门间隙。验收并完成全片调色后，保持原本 168 帧、24 fps 及音轨同步，才可替换 art/rollcall23.mp4 和封面，再重新构建。整包部署 Web，原子更新首页与媒体文件。

## 第七秒

1. 以 Alpha 21 为基线。新增资源 art/meridian22.bin，由 build.mjs 内嵌。保留旧归档。线上更新时替换整个 Web 包，刷新 index.html 缓存，勿混用不同版本的主机与客机。
2. 战役分支见 docs/NAMELESS-MASS.md。运行 npm test 后用 node qa/cine22.mjs、node qa/recap22.mjs、node qa/ending22.mjs、node qa/network.mjs 复验字幕、小屏暂停、两次裂隙与五名友机、双人连接。终战的远景残影只取位置、法线与顶点色。不要原位删掉共享模型的贴图坐标。
3. node forge/voice.mjs 导出 111 条带演绎和时间窗的台词，包含互斥分支。本版使用字幕。node qa/reel22.mjs video 录实机，python3 forge/reel22.py 混合游戏音效、关卡配乐与三段影院节选。视频含为展示设定的固定靶、时间跳转和强制阶段切换。
4. 复验后用 python3 forge/compact.py 制作 Chrome 便携包，python3 package.py 生成其他包。当前未公开发布。新资产由本机 Blender 制作，沿用三部已有 UE 影片。移动端机型、实网延迟与低电量模式留给真机验收。

## 21 版发布与复验

1. 先检查工作区现有更改。保留 .gitignore 中 art/reef21.mp4、art/salvo20.mp4 和 art/flyby18.mp4 的例外。源码使用 Node.js 24、FFmpeg 和 Python 3。在工程根目录依次运行 npm ci、npm run build、npm test、python3 forge/compact.py、python3 package.py。公开部署仅使用 build/site 内容或 Web 包。工程、私人配置、服务端和存档均不应放入站点。
2. Play 和 Source 的启动页在压缩包顶层，引用同包内的完整离线 HTML。Chrome 便携版不带三部离线电影，双人大厅用 Play。检查旧存档导入、武器锁、过场跳过和免安装入口。旧存档字段保持兼容，主客机应使用同一版本。联机发送在途导弹的目标编号，客机无需得到整份目标对象。
3. npm test 包含 guidance20、power20、range20。另运行 node qa/screen21.mjs、node qa/reef21.mjs、node qa/controls20.mjs、node qa/beam20.mjs、node qa/impact20.mjs、node qa/bomb16.mjs、node qa/salvo20.mjs、node qa/network.mjs。Chrome 路径可用 CHROME_PATH 指定。实体 iOS、安卓、Windows 和跨设备网络仍需实测。
4. 60 Hz 战斗逻辑下，VECTOR 和 PHANTOM 常态每 24 步齐射，AEGIS 每 26 步，三者过载分别按 13、13、40 步。AEGIS 过载采用自动蓄力。八级常态正面单靶不计溅射，理论导弹直伤每秒约为标准弹的 88% 至 90%。调平时同时看小怪覆盖率、单靶火力和每秒齐射次数。
5. 试飞场数字 7 切 11 靶。左上数字统计受伤靶数，含溅射。独立制导用 qa/guidance20.mjs 隔离一轮齐射验证。在途目标改由弹体持有，散射无飞行中追踪。AEGIS 蓄力光轴按发射瞬间保存。机库喷流单独加速，保留减弱动态选项。
6. 21 版预览使用 qa/show21.mjs video 的 24 秒实机编排与 6 秒 UE 镜头。战役插入画面复用原剧情音轨，独立短片自带立体声。Web 部署请保留三个 MP4，检查服务器可对媒体响应 Range 请求。
7. 复验时优先看飞行学院的 11 靶、第二关开场和电弧、联机双人转弯。跟踪弹保留分配逻辑。其余主炮关闭辅助瞄准，折射须先直击。勿把演出偏航再加到相机补偿后的枪口。换弹吸附弱于普通物品，锁弹时不应吸来异种武器。八首关卡曲增益为 0.212 乘音乐档位，首领曲为 0.106 乘档位。

## 19 版复验

1. 使用同版主客机。输入新增可选字段 chargeEdge，联机快照包含首段目标、分支端点、蓄力轴线和截击机缩放系数。旧存档无需清空。脚本 qa/network.mjs 在一台电脑启动两份浏览器，验证客机蓄力、断线重连和双指触控。
2. 用 npm test 检查战斗和材质。构建后按顺序运行 node qa/control19.mjs、node qa/lock16.mjs、node qa/accept.mjs、node qa/show19.mjs。最后一个脚本在 build 下写实机图，使用固定目标编队辅助复现，未修改发布包。加 video 参数可输出 26 秒 720p 静音录像和 44.1 kHz 双声道 s16le 原始音效。
3. 计时以 sim.js 的战斗时钟为准。不要把剧情节点写成 480 秒。第五章晚段幻影使用 story.js 的 omenTime。中间的截击波允许顺延。route19.js 的转弯和航道破坏只影响场景，不对玩家追加碰撞，联机不必同步每块板的矩阵。
4. 升级测试要覆盖真机 iOS 与 Android、触屏边缘的双手按键、满级双人过载。780 枚导弹是极端并发容量用例，不能据此推断移动端帧率。浏览器客户端使用新的蜂巢图，UE5 仍保留上次验证的镜头和烘焙快照。两张新母图须在独立材质中导入验证。

## 构建与发布

- 当前可玩端是 Three.js。发布只用 Web.zip 中的站点文件。禁止将 UE、私有镜像、场景素材及云配置放到公开站点。保留原版媒体的使用边界。
- 运行 npm ci、npm run build、npm test。Chrome 验证用 node qa/art16.mjs 和 node qa/accept.mjs。python3 forge/compact.py 之后可用 node qa/accept.mjs build/Chrome.html 复验轻量版。python3 package.py 会检查发包完整性。
- 新增 art/vector18.bin 和 art/armor18.bin。首架 VECTOR 的动态翼面与喷口只影响表现。换装复查机库转动、左右翻滚、冲刺喷流、隐形和受击，不要把近景网格替换到每架僚机上。
- Blender 源资产操作见 forge/README.md，UE 平台验证见 unreal/README.md。旧版 15 项清单仍代表原始几何快照，DockAssets 另有 16 项单网格清单。

- 航迹影院用 art/flyby18.mp4。Web 目录请原样部署，支持 video/mp4 和 HTTP Range 请求。普通构建已将视频变成外部文件，QA 用 node qa/orbit18.mjs 检查离线与移动视口。便携包会跳过这段视频。
- 4K 母版保存在独立的 Orbit4K 包，换片时注意同步替换 720p 版和母版。源码已含本轮 UE 资产，确认 Content/Orbital18/Approach.umap 和 59 个 uasset 文件齐备。云端操作说明见 unreal/README.md。

# 星海强袭 3D · 无名质量 · Alpha 17

2026-12-18　接续 Alpha 16，工作树基线 2311504。浏览器和局域网版本仍然独立运行。私有交付，未公开发布。

- 战役与连战第一关增加两座独立阵列。阵列存活位为左 1 右 2。战斗事件和显示均按炮位 id 追踪，提前击毁不会在升盾时复活。保留教学和其他关卡的逻辑。新增 qa/station17.mjs 并纳入 npm test。
- 修改 Blender 轨道站外层后按 forge/README.md 烘焙，重跑 npm run build、npm test、python3 forge/compact.py 和 python3 package.py。检查单文件与 build/site 两个版本。首领连战录制脚本 node qa/reel.mjs station17，输出分离画面与 44.1 kHz 立体声原始音轨。
- UE5 工程入口见 unreal/README.md。打包发布仅使用 Web 包，不要上传工作目录、模型源文件或云配置。重新构建模型需要 Blender 和本机 Chrome，普通浏览器构建无需安装 UE5。

# 星海强袭 3D · 无名质量 · Alpha 16

2026-12-18　2.0.0-alpha.16。从 main-3d 的 2311504 接续。保留本机未提交修改与新增文件，未推送或部署。下方 Alpha 15 和更早章节是历史记录。

- 连战独享 LV.04 开局及按人空投。七个阶段使用各自的投送计数，首包强化，另六包按七秒战斗时间间隔，按机体状态给武器、维修或充能。单独重标定连战耐久。换弹不改等级，修正冷却、残留激光、分身及蓄力强化。
- 锁弹按 X、同屏 P2 分号、手柄十字上或点武器栏。异种弹药关闭磁吸，收取半径 1.12。局域网发送绝对开关值，双人物资归属用 supplySlot 判断，锁弹不影响任务物品。
- VECTOR 爆弹有三档特效、敌弹轨迹、消弹数量、动态压限、立体声与手柄震动。主机、敌机、Boss 和补给重做局部结构与远景细节层级。精细档改善时域重影、暗部轮廓与表面质感。
- 发布前核查 git status 中所有源文件和测试均已纳入。依次执行 npm run build、npm test、node qa/balance.mjs、python3 forge/compact.py、python3 package.py。另跑 node qa/lock16.mjs、node qa/network.mjs、node qa/bomb16.mjs、node qa/bomb16-sound.mjs、node qa/art16.mjs 和 node qa/cadence.mjs。node qa/reel.mjs salvo 生成五场连战的预览素材，含分镜跳转和预置等级。
- UE5 只做云端方案研究，见 docs/UE5-CLOUD.md。当前 HTML 和存档仍完全在浏览器运行。优先补测实体手机、分机 LAN 与高延迟网络。

---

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

### 追加验证与下一轮起点

- qa/pacing29.mjs 分别测三款基础机、四种弹药、一级和四级共 24 套配置，逐套打五个首领和两个晶核阶段。测试设置无敌、固定弹种、不用技能与 OD，测持续输出，不能当作实际玩家耗时。
- 针对低火力长时间磨晶核的情况，成功入环一次加一级，五级封顶，已达五级以上不改等级。沿用锁弹并刷新分身火力，同步联机提示。qa/gate28.mjs 验证八个等级、两侧入口、三种机型、三种步长。node qa/recovery29.mjs 的一级光束对照组为 535.2 秒，主动接住头四波为 202.5 秒。
- 已在桌面 Chrome 模拟横竖屏。下一轮先核对多人各自入环、窄屏提示与真机触控，补测满级叠加、连续过载和三款变体对二阶段时长的影响。不要据一级无技能数据直接降低全局血量。

### 40.1 补充验证
用 python3 forge/compact.py 和 python3 forge/compact.py --chat 生成两份轻量版。python3 package.py 生成 Play、Web 等包。把 Play、Web、Chrome、Chat 各自解压到 build/unpack401 下的同名子目录。依次执行 node qa/unpack40.mjs、node qa/range40.mjs、node qa/formation40.mjs、node qa/net40.mjs、node qa/gallery40.mjs。保留打包好的 docs/qa40 页面即可离线查看。重新拍摄时，forge/gallery40.py 需用 build/peak-run-* 和 phone-run-* 无界面截图、cinema40 分镜、sound40/ab.json、proof.jpg 和 range40-*.jpg，音频样本位于 docs/qa40/cue*.mp3。40.1 修订只改变冲击环合成，原有 40 视频和章节截图可沿用。
