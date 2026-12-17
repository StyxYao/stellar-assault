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

### 2026-12-17 16:13 ｜ dsh ｜ D2–D5：OD、炸弹/Force/phase、3D 资源/输入/渲染/测试整体打通
- 改了什么：新增 src/arsenal.js（D2–D5 常量、OD/Force/charge/clone 辅助、resetPilotCombat）；src/sim.js（核心状态/输入/伤害/碰撞/克隆/OD/Force/蓄力）；src/main.js、src/hud.js、src/world.js、src/spectra.js、src/link.js、src/encounters.js、src/orbit.js、src/pilot.js、src/rig.js、src/loot.js、src/audio.js、src/score.js、src/response.js、src/thumbs.js、src/style.css；qa 全套按新语义更新；新增 qa/arsenal.mjs 并加入 package.json test
- 为什么：用户决定 D1–D5 恢复、D6 永久武器、D7 持续光束、D8–D9 保留现状；本轮只实现 D2–D5（D1 小 Boss 留给下一代理），保留新版共享 focus 折时（Q/逗号/手柄 Y）不动
- D2 实现：p.energy/skill/surge 从共享飞行员状态移除，改为每玩家独立 p.od(0–100)、p.odT(5s)；五连击 +12、擦弹 +6、完美规避 +22、power 满级/充能/穿环/共振等拾取给 OD；gainOd 在 OD 期间按 n×0.02 延长（上限 5s）；OD 期间 hurt 跳过、伤害 ×1.2、开火间隔改为 0.082；旧 combo surge 事件/字段移除，事件名保留 overdrive 但改为单人 OD 满槽触发；VECTOR 四形态 OD 弹幕（标准 3×5+两侧、散射 18 径向、导弹 4 向 12、激光两级折射链）在 3D 中按主炮伤害预算分摊，僚机保持原射击；PHANTOM 本体不切 VECTOR 弹幕；AEGIS OD 每 0.5s 自动释放蓄力炮并暂停普通射击
- D3 实现：VECTOR p.bombs 初始 3、上限 5；空格/炸弹键清空 hostile shots 与 game.beams，对全 actors 造成 80 伤害（旧 200 按 3D 血量约 0.4x 重标，echo 仍按 0.24 缩放），自身 grace 0.8s；flux 拾取可补炸弹，满后转 OD
- D4 实现：AEGIS 恢复 Force 盾 p.shield = round(60 × shieldMult)，受击/盾内清弹每发 -8，1.2s 后每秒 14 回充，归零破盾 7.5s 后恢复（至少 20 HP / 50%）；状态 attached/detached/returning/broken 完整；炸弹键按状态恢复/发射/回收（发射和恢复各消耗 1，回收不消耗）；Force 3D 纵深适配：发射前方 lane 清弹+160 伤害，detached 随 z 前进碰撞清弹和每个 actor 单次 160 伤害，z>80 自动回收；C 键改为旧式点按蓄力（满蓄力 0.35s 自动释放、再按提前释放、蓄力期间暂停普通射击），蓄力炮按当前 normal/spread/laser/missile 四形态，保留 AEGIS_CHARGE_BASE_DAMAGE = 0.5625 × 1.8 基础；Temporal 的 postOdBuff 以 postOd 2s 生效
- D5 实现：PHANTOM 恢复 phase charge 3→6，炸弹键每按消耗 1，潜行 3s（Raven 4s）、grace = 潜行+0.2、半透明（world ghostShip/setOpacity）、伤害 ×(1+cloakBuff)（旧 1.5 / Raven 2.5）；普通分身 cap Quantum 2 / Raven 1 / Butterfly 4、HP 3→6（flux 拾取提升并同步存活分身）、伤害 70%、寿命 25s、受击 1s 无敌、自主择敌与开火（克隆弹/激光/导弹）；OD 期间追加 5 个无敌随机武器分身，OD 结束清除；分身可拦截敌弹；本体不切 VECTOR OD 弹幕
- 输入/网络/渲染：main/link/thumbs/style 的 skill 输入改名 bomb（data-do 同步为 bomb / p2bomb，Enter/中键/手柄 A 仍触发）；LAN 白名单与 relay payload 增加 bomb/od/odT/bombs/shield/force/cloak/cloneHp/manual；HUD 每玩家显示 OD 条/倒计时、炸弹/Force状态/相位与分身上限、Force 破裂倒计时；world 渲染 Force 球（附着/分离）、半透明潜行机体、普通/OD 分身和 aura；spectra 渲染 Force 场/牵引线、分身光束、OD 激光链；audio/score/response 增加 bomb/force/phase/pulse/shieldBreak/shieldRestore/clone/cloneDown/odEnd 事件；教学/指南/菜单/拾取文案改为炸弹/Force/相位；日冕航线是独立 3D 模式，保留自身 o.energy 脉冲但改用 bomb 输入，不再占用 p.energy
- 复位/清理：begin、retry(rally/anchor/checkpoint)、assemble、fracture、swapPilot、死亡、boss exit、tutorial 步骤边界都会清理 bombs/od/odT/force/shield/clones/cloak/charge 等；resetPilotCombat 统一处理；focus 仍按原逻辑共享
- 怎么验的：`npm run build` PASS（Site HTML 8849155 / Offline build 59.5 MB）；`npm test` PASS（free/response/finale/timelines/ops/depth/ports/arsenal/sim/weapons，9 code × 2 模式 + coop 全部 won）；`node qa/balance.mjs` PASS；`node --check` 全部 qa/*.mjs 与改动 src PASS；`git diff --check` CLEAN
- 浏览器 QA 环境：`node qa/accept.mjs` 与自建 workspace profile 的 Chrome launch 均失败，Chrome 报 `The browser is already running for ...`（Puppeteer profile singleton；本会话无法启动可验证的 headless Chrome），未进入断言阶段；本轮未做 Chrome 视觉确认，正常环境需补跑 accept/album/reel 等浏览器套件
- 产物：本地工作区修改，未 commit、未 push；未改 classic/ 与 docs/MECHANICS_DIFF_2D_3D.md；未实现 D1 小 Boss/场景；D8 导弹溅射与 D9 5 回响未改
- 风险/交接：VECTOR 炸弹 80 / Force 160 是按 3D 血量重标的第一版数值，需实机确认 Boss 时长；AEGIS 蓄力从上一轮自动蓄力改回旧式 C 点按蓄力并暂停普通射击，若用户想保留自动蓄力需调整 updateAegis 的触发条件；OD 满槽后自动触发与 combo 充电节奏会改变 30–60s Boss 体验；PHANTOM 分身/OD 分身已有 Node QA 覆盖，但尚未截图确认 3D 尺寸/半透明/Force 球视觉；Chrome QA 环境恢复后优先补跑

### 2026-12-17 16:19 ｜ dsh ｜ D1：3D 战役恢复旧版小 Boss 层
- 改了什么：新增 src/miniboss.js（六型 mini 定义、时间表、血量/赏金/掉落、3D 悬浮入场、六套技能）；src/sim.js 接入 miniRun、阶段触发、波次/Boss 互斥、mini 受击/狂暴/击破与击杀奖励；src/models.js 新增 miniBoss(type) 模型；src/world.js 渲染 mini 模型、爆炸与受击；src/hud.js 显示 mini 名称/技能/血条/过载；src/main.js、src/audio.js 增加 mini 事件文案/音色/relay 字段；新增 qa/mini-boss.mjs 并加入 npm test
- 为什么：用户决定 D1 恢复旧版小 Boss（2D 前四关各 1 个、第五关三对，保持 COORDINATE/TOPOLOGY TURRET/MOBIUS HUNTER/AXIS CORE/RECURSIVE/MIRROR DEFLECTION 六名称与 LATTICE/FAN+LANCE/RING BARRAGE/BOMB ARRAY/TWIN SPIRAL/MIRROR FAN 六技能），但必须真正适配 3D 的 z 纵深、渲染、HUD、输入/伤害与检查点；不抢占第五关常规 typeId 9–14，不实现 D1 完整过场表演
- D1 生成/计时规则：仅战役 mode 0（非 practice/range/lesson/orbit）启用；前四关在 spawnTime * 0.50 触发 1 个 mini，类型依次 9/10/11/12；第五关在 spawnTime * 0.55 / 0.70 / 0.85 依次触发 (9,10) / (11,12) / (13,14) 三对；每对同时左右入场（x ±3.25）；miniWarn 在触发前 2.4s 发出；mini 存活时阻塞后续 addWave 与 Boss（spawnBoss 直接调用也拒绝），清完当前组后恢复；mini 生成时若 wave/Boss 同时到点，优先 mini
- D1 状态/重试语义：mini 进度存 Flight.miniRun（schedule/cleared/warned），不写入 rally/checkpoint/anchor 快照；rally/anchor retry 保留已清进度，checkpoint retry 通过 keepMini 保留同关进度，begin() 新开/换关重置；retry 清掉残留活体 mini 后按 cleared 决定是否按原时间表重出；已清 mini 不重复触发，未清 mini 重新入场一次；begin 后清空 miniRun；mode/practice/range/lesson/orbit 的 schedule 为空
- D1 实体：独立 mini/miniType/miniGroup/miniIndex 字段，不设置 typeId、不设置 big；kind=4 避开普通无人机的 wreck 池；r=1.68；入场 z=100→hover 36–42，按类型不同幅度/频率悬浮（9–14 各有 x/y 轨迹）；不走 sortie.fly 冲脸逻辑；普通敌人、Boss、node、echo 原有行为不变
- D1 六技能（全部走 g.shoot 的 3D 飞行弹、type 5 持续光束、type 6 延时危险区，按命中平面 x/y 布局、z 由 mini 当前位置计算）：9 LATTICE（瞄准 3 发 + 3×2 正交晶格）；10 FAN + LANCE（5 发轴切换扇形、beat 加 7 发、每 2 beat 光束）；11 RING BARRAGE（双高速弧 + 旋转 12 点环 + 中心双发）；12 BOMB ARRAY（双发 + 3 个延时爆炸区）；13 TWIN SPIRAL（双发 + 双臂双半径旋转螺旋）；14 MIRROR FAN（镜像三扇 + beat 六扇 + 每 2 beat 双光束）；血量 <50% 时 beat 3→2、射击间隔 ×0.78，并发出 miniRage；所有技能可被锁定/普通弹/OD/炸弹/Force/分身命中（共用 actors/hit 管线）
- D1 数值：mini 血量按 3D Boss 参考值（与 spawnBoss 相同 endurance/难度/双人系数）重标定：单只 0.24；第五关三对每只分别 0.105 / 0.12 / 0.135；实测单 mini 约 425–490 HP、第五关每只约 260–335 HP；赏金单只基数 1500+stage*200+(type-9)*50、成对 900 起；每只击破掉落 power/flux/repair 循环；Boss 目标时长未改，小 Boss 不与 Boss 同场
- D1 事件钩子：miniWarn（stage/group/at/miniTypes/names/text）、mini（单个实体）、miniGroup（组）、miniRage、miniDown（单个实体）、miniClear（stage/group/types/cleared）；供后续代理做出现前/后地图表演、转弯、坠毁过场
- 怎么验的：`npm run build` PASS（Site HTML 8857120 / Offline build 59.5 MB）；`npm test` PASS（free/response/finale/timelines/ops/depth/ports/arsenal/sim/weapons + 新增 qa/mini-boss.mjs，9 code × 2 模式 + coop 全部 won）；`node qa/balance.mjs` PASS（连续 5 关 clear/won，types=15、formations=13、hostile=8，未因 mini 改变常规 typeId/弹种断言）；全部 qa/*.mjs 与 src/miniboss.js `node --check` PASS；`git diff --check` CLEAN
- 浏览器 QA 环境：`node qa/accept.mjs` 在 Puppeteer 启动 Chrome 时失败，报 `The browser is already running for /Users/a123123/.openclaw/tmp/puppeteer_dev_chrome_profile-89Dn1f`（本会话沙箱无法启动可验证 headless Chrome），未进入断言阶段；本轮未做 Chrome 视觉确认，正常环境需补跑 accept/album/reel 等浏览器套件
- 产物：本地工作区修改，未 commit、未 push；未改 classic/ 与 docs/MECHANICS_DIFF_2D_3D.md；未实现 D1 完整场景表演；未改 D2–D7 既有语义
- 遗留/交接：下一代理可从 miniWarn/mini/miniGroup/miniDown/miniClear 事件接入地图表演/镜头/坠毁；若实机觉得单 mini 或第五关三对节奏偏长，只调 MINI_HP_FRACTION；mini 的 z 悬浮、模型缩放和 HUD 排版尚未经 Chrome 截图确认；qa/balance 仅跑 Node 逻辑，Chrome 套件需在正常环境补跑

### 2026-12-17 16:25 ｜ dsh ｜ D1 场景表演：小 Boss 预警/出现/击破的地图过场
- 改了什么：新增 `src/scenes.js`（纯状态机：弯道/侧滑、轨道磨损、背景坠毁计时，无 THREE 依赖）；`src/main.js` 在 `event(k,o)` 入口把 `miniWarn` / `mini` / `miniGroup` / `miniRage` / `miniDown` / `miniClear` 写入 `game.sceneCue`（含 `kind/stage/at/group/miniTypes/seq`），并跳过 guest、menu、orbit、practice/range/training/lesson；`src/world.js` 新增场景状态和渲染应用、背景坠落飞船、轨道/星空/地形/门/能量轨表现；`retry`/`start`/`resume`/`home`/`orbit`/`mod` 等轮次边界清空 `game.sceneCue` 并重置场景视觉；新增 `qa/scene.mjs` 并加入 `npm test`
- 状态机/触发：`miniWarn` 启动 1 次弯道（2.25s）并安排一艘背景母舰在约 0.62s 被击中后坠落；`mini`/`miniGroup` 启动 2 次左右转弯（2.5s，同组不重复生成坠毁船）；`miniRage` 为短促震动（0.9s）；`miniDown`/`miniClear` 启动短促后表演（1.55s/3s），`miniClear` 每组仅一次推进场景残破度并触发碎片火花；所有弯道/侧滑由 `env=sin(πu)*sin(π*beats*u)` 生成并带指数收尾，结束时回正，不累积歪斜。用 `sceneCue.seq` 去重，同一帧重复渲染不会重复触发；离开关卡/重开/进入菜单由 `clearTransient()` 和 `stepScene` 重置
- 视觉表现：`field`（地形/门）小幅 roll + 横向侧滑；`deck`（仅第一关能量轨）同步侧移/倾斜；星空点、速度线、岩石做反向视差偏移；非第五关的 `sky` 在 `chase` 基础上叠加轻微平移/旋转。第一关 `deckTrack` 从完整能量轨逐步变暗、降透明、降低发光，`rails` 颜色从青色偏移到残破橙红并降低透明度，`setDrawRange` 逐步截断线段（不透明度 0.3→0.15、rail 0.5→0.18、最多截断 32% 线段）；第二关实体 `deckSolid` 材质/几何未改；第五关 `alignSky4` 与 `sky4` transform 分支保持原样（stage===4 仍只走原 transform）。背景船复用 `flagship` 模型（`old(stage)`），击中和清场碎片复用 `plume.burst`（`ejecta`）与 `wreck.js` 的 `wreck.add`；未新增战斗几何体，未改 `sim.js`/伤害/弹道/输入/OD/Force/clone/focus 语义
- 降级：`settings.calm` 关闭弯道、背景坠毁与粒子（仍保留轨道磨损）；`quality===0` 将弯道幅度降到 0.55 并关闭背景坠毁船/粒子；`quality>0` 才显示坠毁船，避免低质量档额外负担
- 怎么验的：`npm run build` PASS（Site HTML 8862605 / Offline build 59.5 MB）；`npm test` PASS（free/response/finale/timelines/ops/depth/ports/arsenal/sim/weapons/mini-boss + 新增 `/qa/scene.mjs`，9 code × 2 模式 + coop 全部 won）；`node qa/balance.mjs` PASS（连续 5 关 clear/won，types=15、formations=13、hostile=8）；`node --check` 通过 `src/main.js`/`src/world.js`/`src/scenes.js`/`qa/scene.mjs`；`git diff --check` CLEAN
- 浏览器 QA 环境：`node qa/visual.mjs`、`node qa/alpha4.mjs` 均在 Puppeteer 启动 Chrome 时失败，报 `The browser is already running for .../puppeteer_dev_chrome_profile-...`；另用工作区 profile 探测仍报同一错误（本会话沙箱无法创建 Chrome profile socket），未进入断言阶段；本轮未做 Chrome 视觉确认，正常环境需补跑 visual/alpha4/accept/album/reel
- 产物：本地工作区修改，未 commit、未 push；未改 `classic/` 与 `docs/MECHANICS_DIFF_2D_3D.md`；改动 `src/world.js`、`src/main.js`、`package.json`，新增 `src/scenes.js`、`qa/scene.mjs`
- 风险/交接：背景坠毁船用当前关卡 `flagship` 模型缩至约 0.72 放在远处侧后方，首次触发会构建该关卡旗舰蓝图（与 Boss 共用缓存，可能有一次构建停顿，需实机确认）；`sky` 侧滑/旋转仅用于 stage 0–3，stage 4 保持原 transform 但 `sky` 的 chase 平移本身仍受既有逻辑影响；世界渲染中的 `applyScene` 每帧写材质/采样参数，未做 Chrome 帧率测量；若实机觉得弯道过大/过小，只调 `src/world.js` 中 `applyScene` 的 0.085/4.2/等系数

### 2026-12-17 16:20 ｜ dsh ｜ 独立审计修正：Force/蓄力/黑洞/回响光束/mini预警/cloneHp/OD链线
- 改了什么：src/sim.js 的 AEGIS Force lane 改为 x/y 球面判定；蓄力炮补 Temporal postOd 增伤；激光/分身光束/OD 链存 echo 并接入 rosette adjust；OD 链增加 0.12s 寿命；src/liminal.js 在 Stage5 Boss entry 期间按 Boss 投影对齐黑洞；src/miniboss.js 记录 warnAt 并让迟到/回退的 mini 预警重新给出完整 2.4s；qa/mini-boss.mjs 按预警提前量更新；src/encounters.js 终盘保留 cloneHp；src/arsenal.js 重置 OD 链
- 为什么：独立审计发现 7 项测试未覆盖的真实回归/视觉错位，用户要求子代理互相审计修正
- 怎么验的：`npm test` 全 PASS；`git diff --check` CLEAN；`node qa/mini-boss.mjs`、`node qa/arsenal.mjs` 通过；Chrome 视觉 QA 仍受本会话 profile/socket 限制
- 产物：本地工作区修改，未 commit/push；未改 classic/ 与 D8/D9 语义
- 交接：剩余仅 Chrome 实机视觉确认与 D1 场景截图验收

### 2026-12-17 17:05 ｜ codex ｜ Alpha 15 计划及基线检查
- 改了什么：只读核验 main-3d 155b062 干净工作树，归档到独立工作区，计划重写五关剧情、无线电、结局及演绎交接，打磨 D1 表演、战斗反馈、操作界面并做跨模块回归。
- 为什么：用户要求从 dsh 最新进度继续，保留 D1–D7 和 D8/D9 的既定取舍。
- 怎么验的：git status -sb、git log -1、日志和依赖检查。计划 npm test、build、Chrome 和打包检查。
- 交接：由 codex 统一记录本轮并行工作。保持 classic/ 原样，不提交或部署。

### 2026-12-17 17:52 ｜ codex ｜ Alpha 15 无名质量 · 开发与本地验收结果
- 改了什么：接续 155b062。重写 5 章、10 段过场、关内通讯、4 结局与 67 条配音工作单。新增仪器证据、黑匣子、六类活动截击模型、七组计时演练、分层预警与击破声、双目标读条、对准辅助、触控技能反馈、本地存档导入导出及撤销。修正截击窗口积压、入场与破盾同帧伤害、分身和锁定、读档重复回血、训练退出及 LAN 僚机盾值。更新打包、测试与交接。保留原曲及菜单、激光、命中音源，未加语音，未修改 classic/。
- 为什么：按用户要求在 dsh 进度上重做超自然科幻主线，连通关卡目标、仪表和结局，补 D1 实机验收并改善小屏可读性，保留既定 D8/D9 取舍。
- 怎么验的：检查原日志、版本、git 状态、差异、构建与依赖。npm run build、npm test、qa/balance.mjs、patterns.mjs、forge/voice.mjs、forge/compact.py、package.py 通过。模拟五章 501.2 / 494.7 / 507.4 / 495.2 / 663.6 秒，9 变体双模式和协作测试，4 路线通讯与 36 组续关迁移通过。Source 解压后复用本机 node_modules 重建，离线 HTML 与站点 28 个文件逐字节相同。
- 浏览器验收：本机 Chrome 无头 visual、alpha4、album、reel quick、accept、festival 两分支、marathon、network、platform、thumbs、rotate、peripherals、play、framing、checkpoints、feel、afterimage、menu-audio、laser、audio、encore 离线与网页、academy15、transfer15、contact15、course15 等通过。修正旧 feel 用例片头未跳过和 course15 同 URL 重入问题后复跑。cadence 五场短测 59.75–60 fps。影院实跑 123.14 秒，少数帧最长约 67 ms。触控与手柄为模拟，LAN 为同机双浏览器。
- 产物：release/Stellar-Assault-3D.html、build/site、release/Stellar-Assault-Alpha15-*（Chrome / Web / Play / Blender / Source / Handoff / Flight / Intercept）。两条预览分别含结局和脚本安排的战斗剪辑。已将预览及便携 ZIP 发给请求人。
- 交接：主工作树保留本地未提交改动和新文件，无推送、部署。先看 HANDOFF-DEEPSEEK.md、docs/NAMELESS-MASS.md。验证真机温升、异机延迟和移动端 JSON 下载仍需设备。旧离线地址的浏览器存档不会自动跨路径移动。

### 2026-12-17 18:20 ｜ dsh ｜ Alpha 15 上传 GitHub
- 改了什么：提交 Codex Alpha 15（无名质量）全部源码/测试/文档与新文件；更新 HANDOFF 的 GitHub 状态；保留 alpha14 与 legacy/2d 分支/tag
- 为什么：用户要求把 Codex 新版本更新到 GitHub
- 怎么验的：`npm run build` PASS；`npm test` PASS（含新增 sentinel/flight15/blackbox15/drill15/progress15）；`node qa/balance.mjs` PASS；`python3 package.py` PASS；`git diff --check` CLEAN
- 产物：GitHub main、tag v2.0.0-alpha.15；本地 release/Stellar-Assault-Alpha15-*（zip 不提交，由 CI 重新生成）
- 交接：旧版 main 可通过 alpha14 tag/155b062 回退；未部署到 EdgeOne/Cloudflare
