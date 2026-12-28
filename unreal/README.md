# Alpha 32 · 白热星芒

在 Stellar-Assault-3D 目录执行 python3 unreal/check32.py，需要 Pillow。它检查图集和材质采样公式。编辑器内导入与着色器编译仍待实测。

已有可写 UE 环境时，用非 root 账户执行 bash unreal/flight.sh optical32。新建 /Game/Optical32/T_Optical32 和 M_Optical32，不改关卡，不替换同名资产。看日志里的 OPTICAL32_READY，再检查已有资产和编译日志。贴图 4096×2048，sRGB，禁用流送与 mip，UI 无损压缩。材质双面，无光照，加法混合。

在机背核心放一个面向镜头的 2:1 平面，UV 占满全片。为每架机体创建独立动态材质实例。Radiance 初值 3，Frame 默认 31 即全黑。8×8 图集从左上逐行读取，每格 512×256。以实际事件驱动 Frame，不循环，不在 Niagara 二次分格。

- 预警期间设为 floor((0.5 − 剩余秒数) × 60)，限制在 0 到 29。第 15 格进入蓝弧阶段。避开来弹或取消就回到 31。
- 完美闪避时抢占，设为 32 + floor(经过秒数 × 60)，最多 63。结束回到 31。第 61 到 63 格在八位量化后归黑。
- 对照 docs/qa32/Emitter-*.jpg 检查白核位置和侧边色散。四张图来自 Blender Cycles。游戏网页使用实时分层合成，不依赖 UE 或图集。

# Alpha 31 · 机背光学陀螺

先在解压后的 Stellar-Assault-3D 目录执行 python3 unreal/check31.py。再在已有父材质的可写测试工程中，用非 root 账户运行 bash unreal/flight.sh pulse31。检查 PULSE31_READY 和 /Game/Pulse31 中的网格、八个材质实例与 Nanite。脚本复用已导入网格，重复运行会刷新该目录的专用材质。更新 FBX 后请先在编辑器里重新导入。

此步骤不拍摄、不修改关卡。FBX 已在 Blender 回读，UE 侧仅做离线检查。游戏使用 art/pulse31.bin 和实时着色器。

# Alpha 30 · 第二关雷暴掠飞

本版提供 DockAssets/Strata30.fbx、镜头及动态放电脚本。已完成离线检查，尚未通过 UE 编辑器实际渲染。不要将其标记为已拍摄素材或替换现用短片。

在完整工程根目录执行 python3 unreal/check30.py。确认八个父材质和 96 帧的机位、放电曲线通过。进入已配置 UE 5.9 的可写工程目录，以非 root 用户执行以下命令。每次拍摄使用独立的 SA_TAKE。

    cd unreal
    SA_TAKE=proof30a SA_PROOF=1 ./flight.sh strata30

先看两机位的光弧接点、晶面高光和转镜处，核实导入材质数、编辑器日志及输出帧完整性，再决定全量拍摄。没有云端资源变更。

# Alpha 29 · 晶冠展开

已导入 DockAssets/Corona29.fbx。使用 Content/Corona29/Corona29.uasset 和 Content/Python/corona29.py。进入 unreal 目录，以可写入工程的非 root 用户执行以下命令。再次拍摄须更换 SA_TAKE。

```sh
SA_WORK=/dev/shm SA_PROOF=1 SA_TAKE=corona29check bash flight.sh corona29
SA_WORK=/dev/shm SA_PROOF=0 SA_TAKE=corona29take2 bash flight.sh corona29
```

先看 16 帧构图，再出全长 96 帧。成片 3840×2160，24 fps。正式包使用缩至 1920×1080 的 4 秒视频，保留旧加载路径 art/iris27.mp4。使用临时存储时须在停机前取回产物。浏览器战斗使用实时模型。

# 星海强袭 3D · Alpha 28 · 回响突入

新增 DockAssets/Lock28.fbx，保留六个独立枢轴和倒角。重建源在 forge/Lock28.blend。尚未导入关卡。五组锁环的实机开合与释放见 Source 包 src/lock28.js。UE 镜头沿用下方版本，实机无需安装 UE。

# 星海强袭 3D · Alpha 27 · 第七秒

沿用下文的 Linux 编辑器环境。从工程根目录运行，使用新的 SA_TAKE。保留 Content/Python 内前版的共用布景、灯光和拍摄脚本。

```sh
SA_PROOF=1 SA_TAKE=proof27 bash unreal/flight.sh iris27
SA_PROOF=0 SA_TAKE=full27 bash unreal/flight.sh iris27
python3 unreal/conform27.py unreal/Saved/Iris27/full27 build/conformed27
```

样片 16 帧。正式渲染 180 帧，前 84 帧为巨兽接近，后 96 帧为晶体展开，均采用 24 fps。设置 SA_WORK 时，用该目录替换 Saved/Iris27 所在路径。检查新片后把 contact2.mp4 和 iris27.mp4 放入 art，重新构建。正式游戏不依赖云端连接。

# 星海强袭 3D · Alpha 26 · 缄默号

沿用下文的 Linux 编辑器和非 root 运行环境。从包含 unreal 目录的工程根目录执行，每次使用新的 SA_TAKE。SA_PROOF=1 只拍样片，正式渲染前取消它。若指定 SA_WORK，请改用那个根目录下的对应 take。

```sh
SA_PROOF=1 SA_TAKE=check26 bash unreal/flight.sh ark26
SA_TAKE=final26 bash unreal/flight.sh ark26
python3 unreal/conform26.py unreal/Saved/Ark26/final26 art
```

脚本复用 lantern23.py 的布光与摄影机设置。已有 /Game/Ark26 资产会优先加载，替换 FBX 后请在编辑器内重新导入。正式序列为 3840×2160，24 帧每秒，shot0000.png 至 shot0239.png。96 帧进场，两个结局各 72 帧。合成程序在失火前使用与签收相同的前 16 帧，防止切镜时被近处结构遮挡。发版使用 art 下的 1080p 成片。游戏声音在 src/overture.js 触发。

重新构建游戏需使用 Source 包。运行 npm run build 后验证第四关两条路线和影院。

# 星海强袭 3D · Alpha 25 · 首领接触

Linux UE 5.9 运行于 RTX 4090 D，使用 Vulkan SM6。五个世界各拍一组 33 帧近景和 51 帧全景。分镜中的母舰、巨兽与天使来自项目原有的 Station17 与 Capital02 至 Capital05。本轮新增五套地平线材质与贴图、运动光源、路径和程序化光迹。游戏用 24 fps 的 1080p 视频，在最后 0.32 秒溶入实时机位。浏览器负责后续表演和战斗。

在本目录使用普通用户运行，每次使用新的 SA_TAKE。使用包内已导入的 Content/Orbital18、Kiln24、Lantern23 和 Arrival25。arrival25.py 依赖 lantern23.py 的公共场景与捕获程序。需要检查构图时把 SA_PROOF 改成 1，查看 25 张试拍帧。

```bash
export SA_TAKE="contact-$(date -u +%Y%m%d-%H%M%S)"
SA_PROOF=0 bash flight.sh arrival25
out="Saved/Arrival25/$SA_TAKE"
for i in 0 1 2 3 4; do
  ffmpeg -n -framerate 24 -start_number "$((84*i))" -i "$out/shot%04d.png" -frames:v 84 -vf scale=out_color_matrix=bt709,format=yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:v libx264 -crf 16 -preset slow -maxrate 16M -bufsize 16M -movflags +faststart "$out/contact$i.mp4"
done
```

确认日志出现 ARRIVAL25 CINEMA_OK 420，再校验每段 84 帧，复制到 Source 工程的 art 目录后重新构建。五个视频应保持原名。视频为无声素材，声音在浏览器中按倒计时触发。

# 星海强袭 3D · Alpha 24 · 点名

《点名》时长 7 秒，24 fps。第一段跟随零号舱架，第二段拉到 VECTOR 后方，第三段随三机编队穿门。第 48 和 108 帧切镜。已在 Linux UE 5.9 编辑器用 Vulkan SM6 拍摄。三个镜头在切点分别预热，498 次 4K 采样合成为 168 帧。游戏中使用 1080p 副本。

## 第三关高炉

工程带有已导入的 Kiln24、Lantern23 和 Orbital18 素材。高炉依赖星门材质，重做时先拍点名。每个任务使用独立的 SA_TAKE。拍摄目录位于 Saved/Kiln24，下列命令从 unreal 目录运行。

```bash
take=kiln-$(date -u +%Y%m%d-%H%M%S)
SA_PROOF=0 SA_TAKE="$take" bash flight.sh kiln24 >"$take.log" 2>&1
grep 'KILN24 CINEMA_OK 72' "$take.log" && ffmpeg -framerate 24 -i "Saved/Kiln24/$take/shot%04d.png" -vf 'scale=out_color_matrix=bt709,format=yuv420p' -color_primaries bt709 -color_trc bt709 -colorspace bt709 -c:v libx264 -crf 17 -maxrate 20M -bufsize 24M -movflags +faststart "$take.mp4"
```

镜头静音，游戏另行播放关卡配乐和字幕。首次重新导入 FBX 时，请在工程副本中操作，已有 Kiln24 静态网格会优先加载。

## 试拍与制作

从工程根目录运行以下命令。verify23 只用 Python 标准库。合成脚本需要 Python 3.10 以上、NumPy 和 Pillow 9.1 以上。成片还需要 FFmpeg、ffprobe 和 libx264。test23 用小尺寸测试图检查采样、切点、损坏帧拦截和音视频时长，不需要 UE。

```bash
cd unreal
python3 verify23.py
python3 test23.py
```

在已安装 Linux UE 5.9、支持 Vulkan SM6 的主机，以普通用户执行。UE_EDITOR 填编辑器的绝对路径。脚本不会创建或管理云实例。

```bash
export UE_EDITOR=/opt/UE59/Engine/Binaries/Linux/UnrealEditor
python3 render23.py proof
```

先查看输出目录的 review.jpg 和 levels.json。14 张 1080p 试拍图覆盖舱灯、两个切点前后和穿门段。核实舱窗没有被桁架遮挡，金属反光保留层次，三机未碰到内环，镜头切换没有上一镜残影。灯光、色调、UE API 兼容性和 Nanite 导入都需实拍确认。

选择一种成片模式。single 输出 168 张 4K 原图。shutter 以 144 度快门分三次采样，三个镜头首帧各只采一次，共 498 张 4K 原图。合成在显示色 sRGB 反变换后进行，再编码回 sRGB。这里使用的是 LDR 渲染目标，不提供场景线性 HDR 母版。保留充足磁盘空间，合成后另有 168 张 4K 图。

```bash
python3 render23.py single
# 或
python3 render23.py shutter
```

每次拍摄在 Saved/Lantern23 下新建目录和日志，已有目录会拒绝覆盖。先核对日志 LANTERN23 CINEMA_OK 后的数量。合成目录另存 review.jpg、levels.json、frame0000.png 至 frame0167.png 和 RollCall-4K.mp4。音轨使用 score23.m4a。仅需重做合成时，运行 python3 render23.py shutter --existing 原始序列所在目录，模式须与原始拍摄匹配。

## 工程内容

- DockAssets 中的 Race23、Leaf23、Lantern23、Relay23 四个 FBX 分别是轴承、扇叶、舱架与外环。每种复制 12 次。Content/Lantern23 为编辑器首次导入时生成的工作目录。原关卡 Orbital18/Approach 不存入本次临时演员。
- Content/Python/choreo23.py 管理镜头、灯组、材质和引擎曲线。lantern23.py 使用独立的采集循环，切镜时清空历史并预热 12 次。飞船从 4.48 秒开始加速，过门后收束尾焰。
- flight.sh 只为 lantern23 任务设置反射、锐化、各向异性、辉光和时域历史比例。只试拍可使用 python3 verify23.py --capture。
- Source 中的 forge/relay23.py 同时导出 Blender 模型、UE FBX 及浏览器网格。更换影片时先核实 168 帧和 7 秒音轨同步，再更新 art/rollcall23.mp4 及同名封面。Web 端单文件上限由打包脚本检查。

## Alpha 21　晶体峡谷

在 Linux UE 5.9、RTX 4090 D 上用 bash flight.sh reef21 拍摄。先设 SA_PROOF=1 试拍十帧，正式渲染时取消该变量。使用 DockAssets/Reef21.fbx、Content/Reef21 和既有飞行器，脚本复用 cinema18.py。Blender 包中有 Reef21.blend 和 fulgur21.py。

三镜各 48 帧。确认日志含 REEF21 CINEMA_OK 144。以 24 fps 将 Saved/Reef21/shot%04d.png 从 3840×2160 用 Lanczos 缩到 1920×1080，导出 H.264 到项目 build/Reef21.mp4。运行 python3 forge/reef21.py 制作影院声轨与封面。源码包附压好的成片，无需重新拍摄即可构建游戏。verified18.sha256 仅覆盖历史快照。


## Alpha 20　导弹镜头

本版增加 DockAssets/Dart20.fbx、Content/Salvo20/Dart20.uasset 与 Content/Python/salvo20.py，沿用 Orbital18 的轨道站、材质和相机。现有资产会直接载入。只替换 FBX 不会自动重导已存在的 uasset。镜头脚本与同版 cinema18.py 一起维护。导弹编队和镜头只在拍摄时生成，基础地图不变。

在有写权限的工程副本中，进入含 StationTrial.uproject 的目录，以普通用户运行。使用云镜像中的 ueprobe 时可从管理员终端执行以下命令。

```bash
runuser -u ueprobe -- env SA_PROOF=1 bash ./flight.sh salvo20
runuser -u ueprobe -- bash ./flight.sh salvo20
ffmpeg -framerate 24 -i Saved/Salvo20/shot%04d.png -frames:v 144 -c:v libx264 -crf 12 -pix_fmt yuv420p Salvo20.mp4
```

先核对 10 张 proof，再确认日志含 DART20 CINEMA_OK 144。成片 1920 × 1080，三组镜头各 48 帧。把无声输出放到完整 Source 工程的 build/Salvo20.mp4，安装 NumPy、SciPy 和 FFmpeg 后在工程根目录运行 python3 forge/salvo20.py 混音并生成封面，随后 npm run build。游戏包已包含混音成片，不需要再次渲染。

打开 StationTrial.uproject，编辑器地图为 /Game/Orbital18/Approach。在大纲选择 SA18 Camera A、B 或 C 并使用「驾驶」查看三个机位。A 看编队与轨道站，B 看喷口与翼根，C 看阵列与站体。蓝图玩法和打包客户端尚未制作。游戏战役、弹幕、操作与联机现阶段在独立的 Three.js 版本中。

## 用已有镜像恢复

从本人私有的 UE 5.9 镜像创建支持 Vulkan SM6 的 NVIDIA 实例。测试配置为 4090 D 24 GB、14 核、56 GiB 内存。镜像可用于编辑器、Python、资产导入与离屏渲染，未带全套平台 SDK、C++ 静态库、样例和调试符号。引擎不随工程包分发。启动实例后先检查驱动、引擎和项目。按用户许可使用私有环境，勿发布含引擎的镜像。

```bash
nvidia-smi
cd /home/ueprobe/StationTrial
test -x /opt/UE59/Engine/Binaries/Linux/UnrealEditor
runuser -u ueprobe -- bash ./orbit-check.sh
```

自检加载场景，重新生成 10 张 1920×1080 的 proof 图片，检查尺寸与 PNG 尾标。日志保存在 Saved/check18.*。脚本不申请或释放云资源。镜像以外的机器可用非 root 用户设置 UE_EDITOR 指向 Linux UnrealEditor 后直接执行 bash ./orbit-check.sh。需要可用的 Vulkan 环境、显示服务以及工程写权限。镜像自带的 /opt/ue-probe/run-ue 会处理离屏环境。

## 重做场景或镜头

对工程副本操作。以下每条命令独立启动编辑器，等上一条完全退出再启动下一条。重复拍摄前另存 Saved 下的同名文件。更新几何时先在编辑器中重新导入所改的 FBX。stage18 会复用已有资产、重建材质与 SA18 开头的场景对象，并保存地图。要从纯素材导入时，先在空工程副本中将 EditorStartupMap 设为 /Engine/Maps/Entry。

```bash
runuser -u ueprobe -- bash ./flight.sh probe18
runuser -u ueprobe -- bash ./flight.sh stage18
runuser -u ueprobe -- bash ./flight.sh shoot18
runuser -u ueprobe -- bash ./flight.sh cinema18
```

1. probe18 输出 DOCK18 PROBE_OK 和版本信息。
2. stage18 输出 DOCK18 READY。DockAssets 收录 16 个静态网格、2K 装甲法线和遮罩、轨道背景与 HDR 环境。Stock、Paint 及地图生成在 Content/Orbital18 下，35 个材质实例供模型共用。
3. shoot18 核对 VECTOR、轨道站、Capital05 的 Nanite 和材质，再输出 Saved/Reel18/Orbit0.png 至 Orbit2.png。检查 DOCK18 RELOAD_VERIFIED 与 EXPOSED。
4. cinema18 对场景做临时运动与镜头编排，逐帧渲染出击、伴飞、阵列交火三个镜头。编辑器修改 gamma 时会限制渲染目标的尺寸，脚本在修改后重新设置宽高，并逐帧核对 PNG 文件头。完整拍摄输出 DOCK18 CINEMA_OK 288。Saved/Flyby18/shot0000.png 至 shot0287.png 对应 12 秒，24 fps。

```bash
ffmpeg -framerate 24 -i Saved/Flyby18/shot%04d.png -vf 'scale=out_color_matrix=bt709,format=yuv420p' -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:v libx264 -crf 16 -preset fast -movflags +faststart Saved/OrbitUHD.mp4
```

上述视频为无声画面。在源码包的项目根目录中运行 npm ci 和 npm run build，准备好 Python 3、numpy、scipy 和 ffmpeg，将成片复制为 build/OrbitUHD.mp4。运行 python3 forge/preview18.py --uhd 合成配乐、推进器和两次阵列开火声。替换游戏短片后再执行 npm run build。视频只在影院主动点播，不会改变战役计时或存档。
