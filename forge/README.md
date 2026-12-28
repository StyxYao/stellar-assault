# Alpha 32 · 白热星芒

直接打开 forge/Optical32.blend。光学图集已打包，96 帧，60 fps。时间轴第 13 帧预警，第 28 帧进入闪避窗口，第 34 帧触发完美闪避，第 66 帧复位。docs/qa32 中有第 1、16、34、54 帧的 Cycles 样张。

从源码包根目录重新生成时，先执行 npm ci 和 npm run build，安装 Chrome 或指定 CHROME_PATH。第一条命令烘焙同一套实时光学层。Blender 包已有图集和 FBX，可直接执行第二条。

    node forge/optical32.mjs
    blender -b --python-exit-code 1 --python forge/rig32.py

机背双转子使用 Pulse31 的八材质 FBX。摄影机光斑仅对镜头可见，装甲反光来自同步灯光。编排比实战固定，实战以首次接触时间和操作事件驱动。要重录 36 秒游戏预览，在源码根目录依次执行 node qa/preview32.mjs 与 python3 forge/preview32.py，需要 FFmpeg。

# Alpha 31 · 机背光学陀螺

从源码包根目录执行，先建好 art 和 unreal/DockAssets。Blender 包另含生成好的工程和 GLB。

    bob eval --scene forge/Pulse31.pipe --out forge/Pulse31.glb
    blender -b --python-exit-code 1 --python forge/pulse31.py
    blender -b --python-exit-code 1 --python forge/proof31.py

第三步从 FBX 独立回读并核对八个槽、UV、法线和 8988 个三角面。docs/qa31/Pulse31.jpg 是 Cycles 特写。游戏用 1452 面实时模型。

# Alpha 30 · 雷暴晶簇

在工程根目录执行，先创建 art 和 unreal/DockAssets 两个输出目录。

    bob eval forge/strata30.pipe --scene --out forge/Strata30.glb
    /Applications/Blender.app/Contents/MacOS/Blender -b -t 4 --python-exit-code 1 --python forge/strata30.py

Bob 构建绝缘器，Blender 5.3.1 加入七株晶体、倒角与八个材质分区。forge/Strata30.blend 为可编辑源文件，unreal/DockAssets/Strata30.fbx 为 9,770 三角面版。浏览器使用 art/strata30.bin 的 1,424 三角面版。修改材质时同时核对 src/strata30.js 和 unreal/Content/Python/strata30.py。执行 node qa/strata30.mjs 复核路径。

# Alpha 29 · 晶冠

在工程根目录执行 bob eval forge/corona29.pipe --scene --out forge/Corona29.glb，再执行 /Applications/Blender.app/Contents/MacOS/Blender -b -t 4 --python-exit-code 1 --python forge/corona29.py。确保 art、unreal/DockAssets 已创建。保留 8 个组件的材质分区。输出 Corona29.blend、带倒角的 Corona29.fbx 和实时渲染用的 art/corona29.bin。Alpha 34 改用实心菱形镶嵌，每片 532 个三角形。运行 `node qa/crystal34.mjs --film` 用实时模型重渲出场片段，检查 build/iris34.mp4 后复制到 art/iris27.mp4。

## Alpha 28 回响锁环

在 Source 根目录执行 blender --background --factory-startup --python forge/lock28.py。重建前另存手改文件。输出 forge/Lock28.blend、unreal/DockAssets/Lock28.fbx 和 art/lock28.bin。母版与 FBX 保存完整六瓣结构。游戏只装载一个扇区的 1232 个三角形，逐顶点记录 XYZ 乘 8192 及四档材质索引，均为小端有符号 16 位整数。五个封印共用同一组几何与材质。Blender 包单独重建时先建立 art 与 unreal/DockAssets 两个目录。

## Alpha 27 晶刃

在 Source 根目录用 blender --background --factory-startup --python forge/iris27.py 重建，先另存手改的同名文件。Iris27.blend 保存倒角母版，unreal/DockAssets/Iris27.fbx 供 UE 导入。art/iris27.bin 记录 2244 个三角面，每顶点用四个小端有符号短整数，依次为乘以 3200 的 X、Z、Y 和材质槽。不要单独旋转模组的原点。高画质围绕中心分三层实例化 6、12 和 24 次，低画质去掉最外层。

## Alpha 26 三套模型

从 Source 工程根目录使用 Blender 5.3.1 运行下列命令。先另存手改的母版和导出文件，脚本会重写同名文件。

```sh
blender -b --factory-startup -P forge/ark26.py
blender -b --factory-startup -P forge/nozzle26.py
blender -b --factory-startup -P forge/spire26.py
```

- Ark26 保留货舱分段、桥楼和引擎。UE 端导入 DockAssets 下的 FBX。网页端使用 5760 三角面的版本，喷流和损伤叠层独立驱动。
- Nozzle26 按三类引擎制作。九架机体使用各自的喷口挂点。高、中两档用于机库近景，战斗沿用轻量喷口。
- Spire26 的 2344 三角面版本通过实例化沿第四关航路放置。塔灯相位绑定塔的编号，避免其他塔离开视野时跳亮。

母版和导出脚本都可单独使用，无需安装第三方技能。

## 模型工程

### Alpha 24　地幔裂谷

从项目根目录运行 `mkdir -p unreal/DockAssets && blender -b --python-exit-code 1 -P forge/kiln24.py`。每座高炉的浏览器网格为 11,520 个三角面，倒角后的拍摄网格为 33,024 个三角面。保留导出前的三角化，避免 Interchange 处理非平面多边形时生成空的 LOD0。Web 文件中每个顶点占十字节，位置使用毫米，法线为有符号字节，最后一字节为材质索引。浏览器和 UE 使用同一组槽名顺序。

### Alpha 23 Studio　外环

从根目录执行 blender -b --python-exit-code 1 -P forge/relay23.py，创建 art/relay23.bin、forge/Relay23.blend 与 unreal/DockAssets/Relay23.fbx。外环每段在浏览器用 10904 个三角面，拍摄用 14040 个三角面。下方拍摄步骤依赖此资产。脚本使用相同的建模坐标，通过轴向变换适配各端。

### Alpha 23　点名

以下命令在完整 Source 的项目根目录执行。几何生成读取上版星门工程。独立 Blender 包只含模型制作所需内容。拍摄还需 unreal 目录的天空、机体和共用镜头轨迹。

```bash
blender -b forge/Meridian22.blend --python-exit-code 1 -P forge/lantern23.py
blender -b --python-exit-code 1 -P forge/validate23.py
mkdir -p build release
LANTERN_GPU=1 LANTERN_WIDTH=1280 LANTERN_SPP=8 blender -b -t 6 --python-exit-code 1 -P forge/proof23.py -- $(seq 0 167)
python3 forge/mix23.py
npm run build
node qa/lantern23.mjs video
python3 forge/show23.py
```

本机使用 Blender 5.3.1 和 Metal。混音及预览另需 Python、NumPy、SciPy、FFmpeg、本地 Chrome 和 npm ci 安装的依赖。预览由 33 秒固定航线实机录制和 7 秒《点名》剪辑组成。

### Alpha 22　星门

在项目根目录运行 blender -b -t 4 -P forge/meridian22.py，生成 forge/Meridian22.blend 与 art/meridian22.bin。每圈实例化十二块弧段与十二片活动扇叶，合计 118944 个三角面。中高档位启用，低档位和减弱动态下隐藏。每次导出后运行 node qa/rescue22.mjs 和 npm run build。

### Alpha 20　分轨齐射

在工程根目录用 Blender 5.3.1 运行以下命令。脚本会写入指定的模型文件。若有手工修改，请先另存副本。

```sh
mkdir -p art build unreal/DockAssets
blender -b --factory-startup --python-exit-code 1 -P forge/dart20.py
```

Dart20.blend 与 unreal/DockAssets/Dart20.fbx 为 17,600 三角面的近景资产。art/dart20.bin 是同一轮廓的 360 三角面实时版。每顶点含三个 int16 坐标、两个填充字节和 RGBA，坐标除以 30000。游戏用 +Z 作弹头方向，src/missile19.js 按弹速旋转实例，发射尾迹另绘。修改几何请同步导出这两份。单独的 Blender 包不含整个网页工程，网页重建使用 Source。

打开 Blender 包里的 forge/Parallax.blend 可检查八类部件，qa/foundry.jpg 是 Cycles 静帧。Three.js 负责舰体、活动结构和实时装配，Blender 提供喷口、散热盖、关节甲、反应堆外圈、头盔、舱盖、颚部与面甲。

在解压后的 Stellar-Assault-3D 目录执行 `blender -b --factory-startup -t 6 --python-exit-code 1 -P forge/workshop.py` 会重新生成场景、静帧和 art/foundry.bin。脚本在 Blender 5.3.1 上运行过，按参数生成部件，不读取编辑后的 .blend 文件。请把手工修改另存后再运行。执行 `node forge/lighting.mjs` 可重新生成 art/orbit.hdr。源码包已附网格和环境贴图，常规构建无需 Blender。


## Alpha 17 轨道站

Station17.blend 是可编辑的增量装甲、异化结构和升降塔，主体仍由游戏拼装。Station17-Full.blend 是从游戏抽取的静态整站，包含近景细节。切勿用整站文件反烘焙覆盖外壳。以下命令从完整源码包项目根目录执行。

```sh
blender -b forge/Station17.blend --python-exit-code 1 -P forge/station17.py -- --export-only
npm run build
npm test
node forge/extract17.mjs
blender -b --factory-startup --python-exit-code 1 -P forge/export17.py
blender -b --factory-startup --python-exit-code 1 -P forge/check17.py
```

导出取自游戏运行时模型。FBX 使用合并调色板和材质槽，未迁移运行时贴花、面板着色器或粒子。build/Station17-Full.blend 随 Blender 包提供。

## Alpha 18 机体和装甲

Blender 5.3.1 打开 Vector18.blend 可直接检查带光照的近景模型，X 朝右、Y 向前、Z 向上。三件可独立调整的部件分别为主机身和左右翼面。请另存手工修改，下面的脚本从参数重建，覆盖生成文件。建模与发包分开进行，直接构建游戏无需执行下列步骤。

在完整源码包根目录执行。贴图脚本使用 NumPy、SciPy 和 Pillow。

```sh
mkdir -p build unreal/DockAssets
blender -b --factory-startup --python-exit-code 1 -P forge/vector18.py -- --render
blender -b --factory-startup --python-exit-code 1 -P forge/dock18.py
python3 forge/surface18.py
cp art/sky0.png unreal/DockAssets/HighOrbit.png
cp art/orbit.hdr unreal/DockAssets/Orbital.hdr
npm run build
npm test
```

原 15 项资产沿用 Alpha 17 轨道站快照。extract17.mjs 有意不载入新机体，避免覆盖旧 VECTOR 母版。dock18.py 在独立目录拼接这些网格和新机体，保留材质槽、以米为基准铺设 UV0，并检查每个轴向尺寸。UV0 用于平铺装甲，无法直接烘焙静态光照。近景机体 27,876 三角面，飞行网格 10,248 三角面。二进制文件包含独立翼面、玻璃和发光区域。

Armor_N 使用 DirectX 法线，Armor_Masks 的 RGB 分别控制底色明暗、粗糙度、金属度。网页端的 armor18.bin 为 512 × 512，依次存储明暗、粗糙度和 OpenGL 法线 XY。只改材质时需要同步更新两边，确保法线绿色通道方向正确。

## Alpha 19 蜂巢碳纤维

运行 python3 forge/surface18.py 可重建网页端 art/armor18.bin 和 forge/Carbon19 内两张 2048 × 2048 PNG。网页贴图从母图降采样至 512²，单次解码后共享。材质由法线、粗糙度和织纹共同呈现。航道另用运行时生成的方向标记。

UE5 包中保留 Orbital18 的既有验证快照。新母图在 forge/Carbon19，尚未导入。复制材质实例后，将 Armor_N 设为 Normalmap，Armor_Masks 关闭 sRGB 并使用 Masks。先在独立关卡检查斜射光下的凹凸方向与高光，确认后再迁移。不要改写 verified18.sha256 指向的旧快照。
