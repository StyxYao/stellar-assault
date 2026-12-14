## 模型工程

打开 Blender 包里的 forge/Parallax.blend 可检查八类部件，qa/foundry.jpg 是 Cycles 静帧。Three.js 负责舰体、活动结构和实时装配，Blender 提供喷口、散热盖、关节甲、反应堆外圈、头盔、舱盖、颚部与面甲。

在解压后的 Stellar-Assault-3D 目录执行 `blender -b --factory-startup -t 6 --python-exit-code 1 -P forge/workshop.py` 会重新生成场景、静帧和 art/foundry.bin。脚本在 Blender 5.3.1 上运行过，按参数生成部件，不读取编辑后的 .blend 文件。请把手工修改另存后再运行。执行 `node forge/lighting.mjs` 可重新生成 art/orbit.hdr。源码包已附网格和环境贴图，常规构建无需 Blender。

