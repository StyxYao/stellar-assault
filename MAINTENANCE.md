# Stellar Assault 3D · 共同维护日志

> 维护方：**codex**（主开发）＋ **main / 马库斯**（收尾、验证、打包）＋ **dsh / DeepSeek Harness**（维护、发布准备）
> 规则：**每次动手都先读本文件末尾，改完在末尾追加一条，别改别人的行。**
> 只读查看/跑测试也算一次操作，同样记一行。

## 格式（照抄）

```
### YYYY-MM-DD HH:MM ｜ 执行者 ｜ 一句话标题
- 改了什么：文件:关键改动
- 为什么：
- 怎么验的：命令 + 结果
- 产物：路径（有才写）
- 交接：下一步要给谁 / 踩了什么坑
```

## 操作纪律

- 只写自己改的，不重写别人的条目；**追加在文件末尾**。
- 改动前先 `tail -40 MAINTENANCE.md`，避免两人同时改同一文件。
- 改动必须留下验证（`npm test` / `node qa/*.mjs` / `node build.mjs` / `python3 package.py`）。
- 大改（代码逻辑/数值表）先写「计划」再动手；改完补「结果」。
- 别提交、别部署、别动旧仓库——发布要用户确认。

---

### 2026-12-14 22:20 ｜ codex ｜ 菜单音乐与按键音效对齐参考版
- 改了什么：src/audio.js、src/main.js、classic/assets 采样（菜单曲换回参考版原曲，切换/确认两枚按键音效）
- 为什么：用户要求"和参考版做成一样的"
- 怎么验的：离线版/Chrome 轻量版/网页版测试通过；三枚采样与参考版逐字节一致
- 产物：release/Stellar-Assault-Alpha14-Encore-Menu.zip
- 交接：Alpha 14 正式收尾

### 2026-12-14 22:45 ｜ codex（被额度打断）｜ 关卡/BOSS 配乐 +50%、BOSS 血量加厚
- 改了什么：src/main.js flightMusic() 乘 1.5；src/sim.js 加 endurance 表；src/encounters.js 合体 BOSS 血量同步
- 为什么：用户要求"关卡和 boss 战背景音乐音量提高 50%，boss 太脆"
- 怎么验的：只跑了 build/measure.mjs 对比，**未收敛**（连战 code1 lost）
- 交接：交给 main 收尾

### 2026-12-14 23:05 ｜ main ｜ 接手 BOSS 平衡：修到全绿并重新打包
- 改了什么：src/sim.js 连战倍率 [1.5,1.5,1.45,1.4,1.35] → [1.48,1.48,1.43,1.38,1.33]
- 为什么：codex 原值导致 qa/sim.mjs 连战 code1 lost
- 怎么验的：npm test 全 PASS；11 个 qa 套件全 PASS；node qa/festival.mjs saved PASS；package.py 重打
- 产物：release/Stellar-Assault-Alpha14-Balance.zip（41M，超飞书 30M 限制，仅本机）
- 交接：BOSS 时长仍偏短（约 11~35s），等用户定是否再调

### 2026-12-15 09:05 ｜ main ｜ BOSS 每场 30–60 秒（用户要求）
- 改了什么：src/sim.js endurance 表 → 战役 [6.0,4.6,3.5,2.9,2.35] / 连战 [1.86,1.91,1.46,1.38,1.33]；src/encounters.js 合体 BOSS 血量 → 战役 fused 4100 / 非 fused 3000，连战 fused 1950 / 非 fused 1050
- 为什么：用户要求"每一场 BOSS 至少要 30–60 秒"
- 怎么验的：build/measure2.mjs 中位数 战役 [33.2,30.9,31.9,35.1,34.0,37.9,48.6] / 连战 [30.9,30.3,31.8,36.2,48.8,30.2,47.7]；npm test 全 PASS（9 code × 2 模式 won + coop won）
- 产物：待打包（见下一条）
- 交接：qa 全量已跑（11 套件 + festival）
- 补充：本条目完成后跑了 node build.mjs + 11 个 qa 套件 + festival saved + package.py，全部 PASS
- 产物：release/Stellar-Assault-Alpha14-Boss30.zip（41M）、Web/Play/Source.zip 同步更新
- 交接：本轮同时新增本 MAINTENANCE.md，作为 codex / main / dsh 三方共用日志；**之后每次操作请按格式在末尾追加**

### 2026-12-15 08:58 ｜ dsh ｜ 已阅读并认领共用维护日志规则
- 改了什么：仅在 MAINTENANCE.md 末尾追加本条目（未改代码、未打包、未部署）
- 为什么：用户指定 dsh 加入三方共同维护，需确认已读规则并认领
- 怎么验的：完整 read MAINTENANCE.md（56 行），追加前 tail 确认末条；追加后 tail -12 确认本条目位于文件末尾且未改动他人条目
- 交接：dsh 后续每次操作前先 tail 日志、完成后按格式追加、不重写别人的条目、改动必须留下验证

### 2026-12-15 09:35 ｜ dsh ｜ 同步 Hermes BOSS 30–60 秒平衡改动到 GitHub
- 改了什么：src/sim.js 同步战役/连战 endurance 表；src/encounters.js 同步融合 BOSS 与碎片血量；新增 MAINTENANCE.md；package.py 的 Source 包加入 MAINTENANCE.md
- 为什么：用户要求把 Hermes 封板后的小改动更新到 GitHub，并开始按共用维护日志协作
- 怎么验的：`npm run build` PASS；`npm test` 全 PASS（9 code × 2 模式 won + coop won）；Source 包规则已包含日志
- 产物：GitHub main 源码与维护日志（release zip 不提交，由 CI 重新生成）
- 交接：CI 需等本轮 push 后确认；后续每次操作先 tail -40 MAINTENANCE.md、按格式追加、不重写他人条目

### 2026-12-15 09:42 ｜ dsh ｜ 同步提交 CI 验证通过
- 改了什么：仅追加本日志条目，未改代码
- 为什么：记录本轮 Hermes BOSS 时长改动已上传并通过 CI
- 怎么验的：GitHub Actions run 49439236761 completed success；main = cab726f
- 产物：GitHub main / MAINTENANCE.md
- 交接：后续继续按 tail -40 → 修改 → 本地验证 → 追加日志 → push 的顺序协作

### 2026-12-16 10:17 ｜ dsh ｜ 梳理 2D 旧版与 3D 新版机制差异
- 改了什么：新增 docs/MECHANICS_DIFF_2D_3D.md；未改任何玩法代码
- 为什么：用户发现 3D 版没有小 Boss，部分战机技能/子弹效果与旧版不同，需要逐项决定保留或去掉
- 怎么验的：只读对照旧 2D（legacy/2d）与新 3D 源码；确认旧版 10 场/6 型 mini boss、OD/炸弹/Force/clone/永久武器与新版 focus/skill/surge/临时弹种/5 回响终章
- 产物：docs/MECHANICS_DIFF_2D_3D.md（含 D1–D12 决策表）
- 交接：等用户决定 D1–D12；优先确认 AEGIS/PHANTOM/VECTOR 文案与实际机制不一致，再动玩法

### 2026-12-16 14:10 ｜ dsh ｜ 机制对照文档放入 Codex 工作区
- 改了什么：新增 /Users/a123123/CodexWork/workspace/docs/STELLAR_ASSAULT_2D_3D_MECHANICS.md；补齐 Hermes 维护日志中缺失的 dsh 条目
- 为什么：用户让 Codex 审阅 2D 旧版与 3D 新版机制差异；保持 Hermes 与 GitHub 两处维护日志同步
- 怎么验的：文档内容与仓库 docs/MECHANICS_DIFF_2D_3D.md 一致；仅文档/日志，未改玩法；未运行游戏测试
- 产物：Codex 工作区 docs/STELLAR_ASSAULT_2D_3D_MECHANICS.md、GitHub docs/MECHANICS_DIFF_2D_3D.md
- 交接：Codex 先看文档第 10–13 节的优先级与 D1–D12 决策表，等用户决定保留/去掉

### 2026-12-16 14:20 ｜ dsh ｜ 计划：恢复 D1–D7 + 视觉修复 + 小Boss场景表演
- 改了什么：尚未改玩法；计划分四阶段：1) VECTOR 僚机/枪口缺陷、第五关黑洞对齐、第一关能量轨道；2) D6 永久武器 + D7 持续光束；3) D2–D5 旧 OD/炸弹/Force/clone；4) D1 小 Boss + 前后地图/场景表演
- 为什么：用户明确决定 D1–D5 恢复、D6 永久、D7 持续光束、D8–D9 保留现状，并报告了 VECTOR 4 号僚机/枪口、第五关黑洞和第一关轨道视觉问题
- 怎么验的：先由只读分析代理核对旧 2D/新 3D 源码；后续每阶段执行 npm run build、npm test 与对应 qa 套件，并由独立审计代理复核
- 产物：待提交；不改 classic 旧版源码
- 交接：实现顺序和风险见 docs/MECHANICS_DIFF_2D_3D.md 与代理分析；每个阶段完成后追加结果

### 2026-12-17 15:43 ｜ dsh ｜ 视觉/缺陷修复：僚机发射口、第五关黑洞、第一关能量轨道
- 改了什么：src/sim.js 抽出 wingCount/wingOffset 单一公式并重写开火分配（所有可见僚机每种武器模式都有炮口、主机炮口按自身中线对称、总伤害预算不变）；src/world.js 复用同一公式，并处理第五关天空黑洞对齐与第一关半透明能量轨道（仅 sector 0）；src/liminal.js 统一 rift/beyond 背景奇点与 3D hole 的投影锚点；新增 qa/ports.mjs 并加入 npm test
- 为什么：修复 VECTOR 4 号僚机不发射、主机子弹偏右、Stage5 背景黑洞与前进消失点/rift hole 错位、Stage1 实体 deck 遮挡背景
- 怎么验的：`npm run build` PASS；`npm test` PASS（含新增 qa/ports.mjs、7 套既有 QA、9 code × 2 模式 + coop）；`git diff --check` CLEAN；qa/alpha4/visual/axis 无对应断言可复用，Chrome 视觉 QA 因本会话沙箱拒绝 Chrome profile socket 未能启动（未改其断言）
- 产物：本地工作区修改，未 commit、未 push；未改 classic/ 与 docs/MECHANICS_DIFF_2D_3D.md
- 交接：后续 D1–D7 仍按原计划由另一代理处理；qa/reel 的旧背景重建假定固定 1.09 缩放，若继续使用该旧工具需同步 Stage5 新 transform

### 2026-12-17 15:51 ｜ dsh ｜ D6 永久武器 + D7 激光持续光束
- 改了什么：src/sim.js；src/main.js；src/hud.js；src/spectra.js；src/encounters.js；qa/ports.mjs；qa/balance.mjs；qa/album.mjs；qa/reel.mjs；新增 qa/weapons.mjs 并加入 npm test；package.json（仅追加测试项）
- 为什么：用户已决定 D6 武器改为永久、D7 激光改为持续光束；本轮只实现 D6+D7，保持 D8–D9 及小 Boss/场景/Force/clone 等现状
- D6 实现与复位语义：移除 src/sim.js 中 ammo 每帧递减与归零回 standard，拾取武器只设置 p.weapon，不再写 p.ammo；range 切换与 HUD/拾取提示去掉秒数，HUD 显示“散射/光束/追踪”，保留手动四弹种切换。新 Flight/新一轮默认 standard；通关进入下一关保留当前弹种；死亡重试（rally、异空间 anchor、checkpoint 回退）降级回 standard 并清空光束；主菜单 resume 恢复存档中的弹种；range 切换立即清 beam/laserTick
- D7 实现：src/sim.js 新增 Flight.laserFire，weapon===2 时在 updatePilot 持续选目标并结算 tick，不再生成 weapon===2 的贯穿弹；目标沿用 targets() 的 3D 位置/纵深/60 米首领门限筛选；tick 间隔 0.08/skin.laserRate，laserRate 用 3D level 对应的 tier 索引；每 tick 总伤害 = 3D base × 0.455（沿用 0.91 贯穿倍率并按 0.08s tick 折算）→ 持续 DPS 与标准火力同级，Boss/base 大目标 ×0.7；僚机各出一条光束并按可见炮口分配总伤害；src/spectra.js 渲染 p.beam 的持续光束线段；移除碰撞中的 weapon===2 贯穿分支；切换武器、死亡、离场、fracture/assemble 时清空 beam
- 怎么验的：`npm run build` PASS（Site HTML 8832373 / Offline build 59.5 MB）；`npm test` PASS（含新增 qa/weapons.mjs、qa/ports.mjs 新光束端口断言、9 code × 2 模式 + coop）；`node qa/balance.mjs` PASS（永久拾取、激光无贯穿弹、retry rollback）；`node --check` 变更 QA 语法 PASS；Node 侧 spectra 光束绘制 smoke PASS；`git diff --check` CLEAN
- 浏览器 QA 环境：`node qa/album.mjs`、`node qa/reel.mjs` 均在 Puppeteer 启动 Chrome 时失败，Chrome 报 `Failed to create a ProcessSingleton for your profile directory` / `Failed to create socket directory`（本会话沙箱拒绝 Chrome profile socket，与此前记录一致），未进入断言阶段；相关前端逻辑已由 Node QA 覆盖，正常环境需补跑这两套
- 产物：本地工作区修改，未 commit、未 push；未改 classic/ 与 docs/MECHANICS_DIFF_2D_3D.md；未实现 D2–D5/小 Boss/场景
- 风险/交接：D7 的 0.455 系数是为 3D 标准火力节奏做的折算，若实机手感偏强/偏弱可只调该系数；光束多目标时僚机按 lock 列表分摊总 tick 伤害；下一关保留弹种是按旧版“新一轮重置、过关继承”处理，如用户想每关重置需改 begin 调用；未做 Chrome 视觉确认
