# 第二关 · 晶脉雷暴试拍

Strata-Blender-Previs.mp4 是 4 秒无声镜头测试。Blender Cycles 用实际 FBX、相机轨迹、场景天幕和独立的近似材质拍摄，FFmpeg 合成光晕。用途是核对光弧发起点、相机间距和动作节奏。画面不代表 UE 成片。游戏正式包未启用这段镜头。

## 重拍

使用 Blender 5.3.1，从补充包解压目录运行。默认仅出 12 张选帧，完整重拍可用以下命令。macOS 可把 blender 换成 /Applications/Blender.app/Contents/MacOS/Blender。

    SA_RES=768 SA_SPP=4 SA_FRAMES=$(seq -s , 0 95) blender -b -t 7 --python-exit-code 1 --python forge/proof30.py
    bash forge/conform30.sh

## UE 工程

把 Alpha30-UE5.zip 解压到独立工作目录，再把补充包同名文件合入该副本。保留原压缩包作对照。镜头的修改在 unreal/Content/Python/strike30.py 和 strata30.py。第一机位提前移向电弧中心。每道电弧有六条分枝，三盏局部光随电弧变亮。第二机位从第 38 帧开始后撤。

    python3 unreal/check30.py
    cd unreal
    SA_PROOF=1 SA_TAKE=arc30b ./flight.sh strata30

第二条命令需已配置 UE 5.9。若镜头名已存在，请使用新的 SA_TAKE。重点核对 22、27、37、38、74 帧，检查封边发白和接缝。试拍正常后再出正式素材。没有在 UE 中实拍的镜头请保持待验状态。
