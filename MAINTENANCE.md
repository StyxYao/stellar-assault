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

### 2026-12-18 08:50 ｜ codex ｜ Alpha 16 计划与基线
- 改了什么：基于 dsh 2311504 干净快照分工迭代，计划修复连战开局与补给、通用火力等级、弹种拾取控制，重做 Vector 爆弹音画、细化机体与场景。核验 UE5 云端路径。
- 为什么：Alpha 15 实机试玩反馈。
- 怎么验的：核对 git、日志与依赖，计划数值模拟、浏览器及打包检查。
- 交接：由 codex 汇总记录各专项工作，保留 classic，不提交部署。

### 2026-12-18 09:10 ｜ codex ｜ Alpha 16 连战空投与爆弹
- 改了什么：从 2311504 接续。连战 LV.04 起步，五场首领与两个异空间阶段独立定向空投，单独校准连战血量。异种弹药取消磁吸，缩小拾取范围，加入双人独立弹种锁、预计投送时间与分机反馈。修正激光、换弹冷却、蓄力、分身强化和触控遮挡。重制 VECTOR 爆弹、消弹、震动与立体声。更新 9 种主机、15 种敌机、5 个章节首领、补给模型和 LOD，精细画质增加表面细节恢复与亮部残影抑制。保留原音源与 classic/。新增云端 UE5 研究文档。
- 为什么：按玩家实测修正连战起点、补给、换弹手感与强制拾取，兼顾协作、公平与低画质可读性。原代码换弹不直接清空 p.level。
- 怎么验的：npm run build、npm test、qa/balance.mjs 和 patterns.mjs，含九机连战、满级换弹实伤、72 组拾取、双人补给与重试。Chrome 验证 lock16、network、thumbs、platform、peripherals、accept、feel、cadence、art16、bomb16、bomb16-sound。五场短测 60 fps，p95 16.7–16.8 ms。Chrome 便携文件复测了锁弹、特效与音频。qa/reel.mjs salvo 渲染 1800 帧，剪辑含预设机体等级、输入与镜头跳转。
- 产物：release/Stellar-Assault-3D.html、build/site 和 release/Stellar-Assault-Alpha16-*。详见 HANDOFF-DEEPSEEK.md、docs/UE5-CLOUD.md。
- 交接：本机工作树保留未提交修改和新文件，未推送或部署。局域网为同机双浏览器，触控与手柄为模拟，手机实测、异机网络、持续性能与云机验证待补。

### 2026-12-18 09:11 ｜ codex ｜ Alpha 16 打包复核
- 改了什么：修正 forge/compact.py 中压缩包内 HTML 文件名，保留既有 HTML 内容。
- 为什么：干净目录解压验收发现旧版名称残留。
- 怎么验的：重跑 compact.py、package.py，解压后将 Alpha16.html 与 build/Chrome.html 逐字节比较。
- 交接：便携版入口 Stellar-Assault-Alpha16.html。

### 2026-12-18 ｜ codex ｜ Alpha 17 轨道站
- 改了什么：战役和连战第一关加入可独立破坏的激光阵列、阵列读秒和停火反馈。新增 Blender 站体细节，与原有模型共用绘制批次。整理 15 个静态网格及 UE5 试装工程。
- 为什么：让首领的造型与能被打断的攻击对应，为跨引擎实测固定一组可回读资产。
- 怎么验的：npm test、四种视口锁弹测试、本机双浏览器联机、16 秒战斗录制、Blender 5.3.1 回读 15 FBX 和 1 GLB，核对尺寸、面数与材质槽。修正单炮预警与双拆后的无效倒计时。
- 交接：未在 UE 编辑器中运行。仙宫云原镜像只验过独立 UE5 基准，未新增租机。工程与恢复步骤见 unreal/README.md。

### 2026-12-19 ｜ Codex ｜ Alpha 18 离港

- Blender 重做首架 VECTOR。游戏使用独立襟翼、双喷口、过热提示与平铺装甲，三个机型共用新尾焰。兼容 Alpha 17 的存档与联机协议。
- UE 5.9.0 在 RTX 4090 D 上导入 16 个 FBX，构建 35 个材质实例，保存后重开地图，核对 Nanite、材质和三个相机。离屏拍摄在设置 gamma 后重新指定尺寸并核对每张 PNG 的实际尺寸，防止编辑器将画幅改为正方形。
- Play 与 Web 在飞行学院的航迹影院加入《离港》。暂停或关闭时不推进游戏进度。网页端按需加载，Chrome 便携版保留十段实时过场。
- 回归覆盖 npm test、qa/vector18.mjs、qa/art16.mjs、qa/accept.mjs、qa/lock16.mjs、qa/network.mjs 和 qa/orbit18.mjs。移动视口使用 Chrome 模拟。新增 UE 工程恢复步骤见 unreal/README.md。没有发布到公网。

### 2026-12-19 ｜ Codex ｜ Alpha 19 折光航线

- 以 Alpha 18 和 DSH 维护目录对照，独立构建 Alpha 19。浏览器端更新九架机体的六边形碳纤维、八架副型号的结构、敌机与旗舰材质。菜单喷流由独立喷口驱动。UE 仍是 Alpha 18 烘焙快照，新母图在 forge/Carbon19 待导入。
- 实体追踪弹按等级齐射，过载双排。导弹机身容量 1024，极端密度时压缩尾迹。光束分八级，过载从第一目标分叉，后两段伤害系数 0.5 和 0.25。AEGIS 蓄力判定与绘制共享发射瞬间的轴线，已移除旧固定圆柱。修正输入边沿、反馈和联机蓄力。三变体护盾上限 36、22、41。PHANTOM 主动和过载分身分别限时 8 秒和 5 秒。
- 每章 360 秒，关底另算。截击按 55% 或 50/55/60% 触发，单双截击同步调整模型、判定、火力和生存时间。截击演练以 Lv.5 出击。第五章晚段幻影顺延。每章十个航段，镜头与地形同步转向、俯仰和加减速，追逐和航道分离均为场景演出。
- 已跑 npm test、qa/accept.mjs、qa/control19.mjs、qa/lock16.mjs、qa/network.mjs、qa/transfer15.mjs、qa/orbit18.mjs、qa/art16.mjs、qa/encore.mjs 和解压后的 Chrome 便携包。电脑上模拟触控和手柄，局域网用双浏览器回环，未做实体手机测试。qa/show19.mjs 使用固定靶队列和战役采样，录制时须等待编码器标准输入的 drain 事件。没有改动公网发布和付费云实例。

### 2026-12-19 ｜ Codex ｜ Alpha 20 计划
- 以 19 为基线，分别校准导弹、各武器追踪、离子束形态、机库喷流、超频表现及 VECTOR 震动。结合 Blender 和 UE5 资产流程，优先在可玩包中验收。计划复测专项、全量、浏览器、打包与回读。由 Codex 汇总各专项日志。

### 2026-12-19 ｜ Codex ｜ Alpha 20 分轨齐射

- 机库尾焰按五倍时间推进，独立于实战。过载金光，VECTOR 爆轰蓝白喷流，AEGIS 蓄力向内汇聚，PHANTOM 相位粒子。三档每机 16、36、64 颗离子与六个光点共用一批。减少动态保留稳态光。移除 VECTOR 保护期机体振荡，爆轰清除本次连锁命中的镜头反冲，保留正常受击与手柄反馈。
- 60 Hz 下常态导弹由 17/18/17 步改为 24/26/24 步。分身装填由 28 步改为 39 步。按发射口左右分流，参考友机和已发射导弹的占用，目标死亡后重新分配。锁框跟随在途弹，客机接收目标编号。标准、散射、激光基础辅助瞄准范围乘 0.74、0.55、0.7，散射保持扇形。导弹直击增加内环与放射火花，溅射反馈回到邻机位置。32 个命中环合并成一次绘制。
- 统一光束材质。固定标尺下八级发光宽度依次为 4.08、7.28、11.19、15.33、20.53、25.74、32.15、38.48 像素，过载 100.29。局部脉冲 10 次每秒，轴线固定，按投影收尾，减弱动态冻结脉冲。新增 11 靶试飞、等级和过载切换。换机保留弹种与等级。
- Blender 5.3.1 生成 Dart20 高模和实时版。UE 5.9 在云端 4090 D 上导入并重开资产，输出 144 帧 1080p 成片。取回视频和资产并核对摘要，保存私有镜像，确认可用且实例销毁。航迹影院新增「分轨齐射」。实时战斗仍为 Three.js。Play 和 Source 顶层均可打开 00-启动游戏.html。
- 通过 npm test、balance、controls20、salvo20、orbit18、network、accept、lock16、transfer15、control19、art16、encore、bomb16、beam20、impact20、album。导弹 144 轮移动靶逐发检查，1,584 发各命中对应目标。六种 Chrome 视口试飞，四种视口运行便携包压力场景。局域网在同机双浏览器验证重连、触控、蓄力和五目标锁定。待补实体移动设备、跨机弱网测试。

## 2026-12-19 · Codex · Alpha 21 穿越雷晶

- 基于 Alpha 20。只保留导弹制导。统一航向、枪口、弹道与光束判定，恢复换弹弱吸附与锁弹保护。延长离子光束和过载尾段，机库尾焰相位速度再乘十，保留减弱动态模式。
- 关卡配乐增益翻倍，收束混音峰值。光束命中沿用普通命中，敌方激光统一首领采样，恢复原版拾取。加强第二关晶体和放电分支，电弧边界与伤害判定共用采样点。
- Blender 晶体场景和 UE 5.9 三段运镜已并入影院和第二关横屏开场。npm test、实机 Chrome 光束、六种试飞视口、联机、影院回放与音乐输出探针通过。真机移动端与跨机弱网未测。详见 HANDOFF-DEEPSEEK.md。

## 2026-12-20 · Codex · Alpha 22 第七秒

- 五章救援主线，25 组双人问答，十段过场按任务结果切换，暂停和结算显示救援资料。新增通信预充、护航装甲，保留四种通关结果。配音交接按当前台词和时序再生成。
- 五套拦截队和五套首领弹幕，15 型敌机、6 型截击机、5 艘首领更新关节与材质。新增 Blender 星门，整合镜头、舱盖、记录仪、灯阵和时钟音效。修复终战异构网格合并和小屏暂停按钮遮挡。
- npm test、三档终战、四种暂停视口、80 帧过场检查、局域网双浏览器与离线回归。Chrome 采样的桌面和手机尺寸不能代表真实移动设备。未新增云实例。

## 2026-12-21 · Codex · Alpha 23 点名

- 从 Alpha 22 独立复制。本地版本。新增十二座舱架、1200 扇信号窗及三段镜头。高画质舱架随星门活动，中档保留机械扇叶，低档及减弱动态隐藏。星门主体与舱架合计每圈 220128 个三角面。
- 玩家、敌机和首领分区调整涂层，环境光跟随航道和遮光。修正时间抗锯齿历史深度单位，并限制重投影色彩范围。
- 第五关横屏开场插入两秒舱窗特写。影院《点名》为 Blender Cycles 720p 24 fps，168 帧。新增 UE 5.9 导入、材质实例、镜头灯光与渲染脚本，FBX 已回读，离线检查通过，尚未用 UE 编辑器拍摄。没有变更云资源。
- npm test、影院横竖屏、暂停跳过、旧片、结局和双客户端联机回归通过。本机 Chrome 飞行采样 1920×1080 高档 59.96 fps，844×390 中档 60.00 fps，后者为模拟触屏。均无超过 100 ms 的帧间隔。固定路线测试结果不能代表整关或真机。

## 2026-12-21 · Alpha 23 Studio · 星门外环

- 从 Alpha 23 源码包独立构建。外环增加 12 段桁架、双管线、散热片、灯座与检修梯。高画质新增一个实例批次，整圈静态模型和活动部件合计 350976 个三角面。中画质首次飞越不会解码舱架和外环，支持转动中换档。
- UE、Blender 共用 8 种材质参数、12 路舱灯位置和加速曲线。修复原 UE 模板在第 8.9 秒才加力的问题。额外设置引擎照明、切镜预热和独立输出。离线测试覆盖 14 张试拍、168 帧单次拍摄及 498 个时间样本。UE 实拍待验证。
- 新版短片由 Blender 本机拍摄。浏览器预览使用固定操纵航线。未启动云实例，未替换历史版本或部署到线上。

## 2026-12-21 · Alpha 24 · 地幔裂谷

- 从 Alpha 23 Studio 独立构建。三系九种机体更新活动部件、座舱和碳纤维涂层，前五名首领增加独立动态细节。增加半分辨率遮蔽和反射的深度边缘过滤，改进熔岩反光。
- Blender 制作高炉，倒角三角化后每座 33,024 个三角面。高画质第三关实例化八座 11,520 面实时网格及喷溅，两次绘制。UE 5.9 实拍 14 座高炉，72 帧静音过场。第五关和影院改用 UE 重拍的《点名》，4K 498 次采样，合成 168 帧，游戏播放 1080p。横屏暂停、跳过、竖屏与减弱动态回退已测。
- 玩家机炮、散射、导弹、折射光束及命中碎光升级。八类来弹合批，同一固定镜头空场到 74 弹的绘制调用增量由 286 降至 1，碰撞与伤害沿用之前逻辑。连发和锁定参数未调整。
- 36 组 npm 测试和独立 Chrome 武器、联机、影院、结局测试通过。桌面 Chrome 1920×1080 高档第二、三关和 844×390 中档第二关模拟触屏，固定航线分别采样 28、25、24 秒，平均均为 60 fps，帧间隔 P99 均 16.8 ms。结果不代表整关或移动真机。50 秒预览中武器演示为固定靶阵列。

## 2026-12-21 · Alpha 25

- 调整五关开场的镜头与台词。空间站、光翼和主钟留到正式接敌，开场只给行动目标与线索。Chrome 逐关检查 40 个时点。
- 各关首轮中段交战后加入 4.5 秒转场。五名首领的 7.6 秒入场从 UE 5.9 的 3.5 秒近景接回实机，2.8 秒变招与后续武装姿态连贯。沿用跳过、减少动态与联机同步逻辑。最终裂隙战独立处理。
- 航迹影院新增首领档案，可单独重放 15 段。Play 与 Web 收录 5 条新短片，Chrome 轻量版使用实机镜头。UE 工程和重拍脚本另归档。预览为 74.5 秒，720p30，包含五关配乐与转场音效。
- 39 组项目测试通过。Chrome 回归覆盖入场、档案、开场、触屏操作、联机、画幅、影院、过场和结局。未覆盖实体移动设备全程通关。

## 2026-12-21 · Codex · Alpha 26 缄默号

- 基于 A25 独立制作。机库喷流时间倍率从 50 提到 500，另加可辨的移动激波带。战斗和减弱动态保持原速。三组近景喷口适配九架战机。
- Blender 5.3.1 交付 Ark26、Nozzle26、Spire26 母版和导出脚本。第四关塔群共用实例批次，塔灯相位按塔编号保持。护航舰发动机反映损伤，追兵显示接近距离和临界警示。
- UE 5.9 制作第四关入场、签收、失火。240 帧 4K 素材合成三条 1080p24 短片，沿用实机飞行与字幕层。失火开头与签收共用前 16 帧，修正遮挡。影院单独提供失火入口。中途解码失败立即隐藏影片。修正竖屏暂停键和章节提示重叠。
- 命中粒子细分离子、弹头、护盾、金属熔滴和蒸气，联机转发补齐 ion、missile、damage。第四关追兵击中运输舰时同步喷溅。
- npm test 通过 41 组。Chrome 两端用实际追兵模拟护航成功和失败，核对主客机结局、暂停和跳过。新增 qa/escort26.mjs。解码中断、减弱动态、轻量版影院 15 段、重连和双指操作通过。第四关三档固定步长场景各约 60 fps，P99 为 16.8 毫秒。数据来自本机 Chrome，移动端为视口与触控模拟。

## 2026-12-22 · Alpha 27 第七秒

- Blender 晶刃分为电影与实时两套几何。UE 重拍巨兽与晶核，终战以螺旋收束、反向张开、逐层断裂区分三个时刻。半血机构延续到实战，解除巨兽步足误绑。
- 五关首领受击半径从 2.15 提至 2.66–2.88，晶核 2.97、融合体 2.34。无敌或未破盾仍按原规则。连续受击按接触点补火星。
- 机翼与触屏翻滚键同步。支线显示方位、时间和任务反馈。重写五章来源线索和六秒重试谜题，126 条配音记录保留为可选交接。
- 旧自动驾驶只按七单位距离猜子弹，机体 2 战役第二关失败。qa/sim.mjs 现在按玩家可见的翻滚信号行动，保留九机战役与连战通关断言。另测三种机体按提示延迟 6、10 帧均完成战役，13 帧和 17 帧各有一架失败。此项模拟不代表真人难度测试。

## 2026-12-23 · Alpha 28 回响突入

- Codex 从 Alpha 27 建立独立工程，未改上版。Blender 生成六瓣锁环，五个封印同批绘制。修正竖屏视角、弹道和回响位置，增加镜面、破盾波纹和友机原位脱离。没有启动云实例，UE5 沿用 Alpha 27 片源。
- 预警期间击破正在蓄能的回响可打断施法。五机在破盾后 1.12 秒合击并保留最后一击。解除硬直后平滑扩大移动范围。晶核战以前的缺口固定在左右，现按青框方向转动，144 组走位获得奖励且无伤。
- 新增蓝光校准、回响突入两项练习。保留战役存档。第五章黑匣子加入五段留言与四种回信，统一三二一节奏。联机补传回响命中序号。
- npm test 47 项通过。qa/soak28.mjs 在桌面 Chrome 以 1920×1080、844×390、390×844 各重试三次。竖屏首轮曾出现一次大于 100 毫秒的帧间隔。分帧准备模型并回收独立尾焰材质后，同一脚本九轮未复现。按请求帧回调计时，预热 30 帧，测试屏蔽玩家自动开火并模拟封印破碎。结果仅代表本机受控场景。详见 qa/signal28.mjs、qa/escape28.mjs 和 qa/academy28.mjs。

## 2026-12-26 · Alpha 29 相消合奏

- 从 A28 建立独立目录。warning29.js 预测半秒内的接触，含扫射激光。机体先发亮，机翼亮蓝才是翻滚窗口。校准、声音、静音和减弱动态分别验证。
- fury29.js 为五关各加三招。herald29.js 以同一倒计时驱动五套蓄力和释放姿态。chorus29.js 复用招式的标志动作，单招与双招交替，击碎任一正在蓄力的回响打断整次合奏。锁定物理扇区，回归测试遍历非目标封印的移除组合，确保其不改变已预告的招式。
- 标准晶核 3000 → 4500，融合体 4100 → 6150，每枚封印 75 → 99。五机齐射每发 6.8 → 22，保留玩家最后一击。嵌套花环容量 560 → 910，晶核脉冲用双环表达相消和充能。
- 初始槽变成可再拾取的磁轨弹，保留存档索引。穿透一个轻型目标后保留 55%。常规光束按等级加粗 50% 至 80%，命中处增加碎光。PHANTOM 本体过载不套 VECTOR 特效，保留伤害射速加成，强化分身进退。
- Bob、Blender 5.3.1 和 UE5.9 重做晶冠。4090 D 渲染全长 96 帧。网页仍为 Three.js。镜像 A29 已可用，云实例数为零，已清理旧 A27。渲染命令见 forge 和 unreal 的 README。
- 复现用 npm ci、npm run build、npm test。另跑 node qa/alertview29.mjs、node qa/alertsound29.mjs、node qa/phasegpu29.mjs、node qa/escape28.mjs 和 node qa/soak28.mjs。演示用 node qa/preview29.mjs 和 python3 forge/preview29.py。预览含预设状态、伤害与跳切，勿据此测算击杀时间。
- 续作起点为本目录。下轮先读五小时及周额度，核对本日志末尾和实际发布包。先在触屏真机验证双招到达时的遮挡和帧间隔，再测正常火力与低火力的击杀时间、第三轮招式的可见率、双人打断和高延迟联机。静态安全区扫描未覆盖同时到达的普通子弹。保留 A29 对照，改动后重新跑全套测试。

### 追加验证与下一轮起点

- qa/pacing29.mjs 分别测三款基础机、四种弹药、一级和四级共 24 套配置，逐套打五个首领和两个晶核阶段。测试设置无敌、固定弹种、不用技能与 OD，测持续输出，不能当作实际玩家耗时。
- 针对低火力长时间磨晶核的情况，成功入环一次加一级，五级封顶，已达五级以上不改等级。沿用锁弹并刷新分身火力，同步联机提示。qa/gate28.mjs 验证八个等级、两侧入口、三种机型、三种步长。node qa/recovery29.mjs 的一级光束对照组为 535.2 秒，主动接住头四波为 202.5 秒。
- 已在桌面 Chrome 模拟横竖屏。下一轮先核对多人各自入环、窄屏提示与真机触控，补测满级叠加、连续过载和三款变体对二阶段时长的影响。不要据一级无技能数据直接降低全局血量。

### 本地封包复验 · 2026-12-26

- 最后一次 npm test 的 52 组脚本通过。单跑 qa/network.mjs 在两套本机 Chrome 会话验证平板尺寸重连、两指操作、僚机提示、五个追踪目标、五枚封印和片尾。qa/escape28.mjs 的桌面、竖屏手机、横屏手机和平板坐标检查通过。没有在真机上采样。
- 运行 node qa/audit29.mjs 可复测九机单人战役。脚本复用当前 qa/sim.mjs 中的驾驶逻辑，结果见 docs/qa29/campaign.jsonl。九次均通关，进入首领战时火力均为八级。五关首领战时长中位数为 38、27、29、32、30 秒。完整释放三种二阶段招式的次数依次是 9、7、6、8、6 场，每场至少放两招。晶核区间 36–73 秒，中位 59 秒。融合战区间 49–85 秒，中位 57 秒，cycle 包括被打断的合奏。
- 下轮优先复现第三、五关各三场未见第三招的情况。先试跨重试变化起手顺序，保持落点和起手提示同步。不要靠锁血拖长战斗。继续测局域网低火力双人同圈充能、真实触控和回响双招遮挡。
- qa/soak28.mjs 预热 30 帧，每种分辨率连续三轮，受控回放关闭自动开火并指定解封时机。1920×1080、844×390、390×844 的帧回调均值在 59.86–60 fps，p99 最大 16.8 ms，无超过 100 ms 的间隔。原始数据 docs/qa29/soak.txt，仅代表本机。
- 首次 Source 封包发现复制时缺少隐藏文件 .gitignore，已从 A28 补齐，单独重打 Source 并复核其余包。七个 ZIP 均通过 CRC，Play、Chrome、Source 断网实启进入学院并切换编队，无外部请求。qa/audit29.mjs 和 docs/qa29 属于封包后的本地复测记录。飞书 42 秒演示早于锁定双招扇区和弱火力入环补级的末次调整。

### 交付与续作

- 飞书私发已返回成功，发送标记 build/preview29.sent。42 秒，1280×720，1,260 帧。不要重复发送。
- 百度网盘 Stellar Assault 3D 目录中 Alpha29 的 Play、Chrome、Web、UE5、Blender、Handoff 和 Preview 共七项已分别下载至 build/cloudread 并与 release 逐字节比对一致。505,020,871 字节 Source 包仅存本地 release。校验清单 docs/qa29/sha256.txt。
- 下轮从本版本独立复制，保留 .gitignore，勿覆盖已交付的 A29。优先读本节及上一节，重新获取额度。云端已有 sa-ue59-a29 镜像，配置表已更新，实例已销毁。没有待处理的云任务。

### 2026-12-27 04:27 ｜ Codex ｜ Alpha 30 晶脉雷暴

- 从 projects/stellar-assault-3d-alpha29 独立复制到 projects/stellar-assault-3d-alpha30，保留旧包和旧存档。A30 牌号见 package.json、package.py、forge/compact.py。
- 过去的轮廓容易淹没在橙雾和泛光里。sun30 按航区同步环境反射、侧逆光和光源位置，coating23 与 capitals 为装甲和座舱增加有方向的高光。optics 调整亮部、远景对比度、光晕和高画质光线采样。修复变形时橙色气柱和极光遮挡的突跳。lens30 在登场与变形时追随活动关节，变焦补偿主体大小。仅高画质 HDR 演出使用六点景深，减弱动态保留稳定视角。
- 第二关晶簇用 Bob 和 Blender 5.3.1 制作。9,770 三角面 FBX、1,424 三角面实时模型，按雷暴时钟和弯道位置批量绘制。单独检查 4,320 个时间样本。unreal/check30.py 校验 96 帧、288 道电弧、8 个材质父项和镜头片段。未启动付费实例，未实跑 UE 编辑器，实机画面中使用浏览器渲染和既有过场。新镜头需按 unreal/README.md 在 UE 5.9 上试拍。
- 终战高画质最多 910 片四十面折翼和 42 枚晶刃，低画质减少为单层回响和 18 枚晶刃。五重奇数波在破封测试偏心 0.114 像素，改为对称的六重和十重，未放宽 0.1 像素误差上限。四种比例和连续破封共 24 项复测通过。定机位图见 docs/qa30/flight.jpg 和 battle.jpg，左 A29 右 A30。
- 击中装甲时按武器方向喷出碎片并冷却，五种样式合批。首领首次交锋保留原顺序，重试轮换尚未见过的招式。入环和双招倒计时与实际判定同步。qa/network.mjs 双浏览器复核主客机同进一环同时补级和断线重连。
- npm test 58 组通过，npm run build 通过，另跑过双指、光环、低画质、减弱动态和 GPU 回退。镜头采样 8,715 帧。qa/soak28.mjs 在本机 Chrome 用 1920×1080、844×390、390×844 各三轮，59.86–60 fps，p99 16.8 ms，超过 100 ms 的帧为零。详见 docs/qa30/soak-final.txt，未测真机。
- 飞书已核验本人收件地址并私发 42 秒 720p 实机脚本演示，标记 build/preview30.sent，勿重复发送。续作前先看本节后续交付记录，保留已发包，按独立目录再迭代。

#### Alpha 30 封包后复核与下一轮入口

- release 内 Play、Chrome、Web、UE5、Blender、Source、Handoff 七个 ZIP 的 CRC 通过。Play、Chrome、Source 在断网 Chrome 中进入学院，切换编队和武器，未发生外部请求。Source 仅存本机。独立解压源码后需要先 npm ci 再 npm run build，否则会在复制 three/LICENSE 时失败。按说明用缓存离线安装依赖再构建，输出 HTML 与交付版逐字节一致。
- 解压 Web 的 42 项文件逐项核验，本机 HTTP 在 1440、844、390 三种宽度都进入终战。首次切到竖屏时测试复用了同一哈希地址，等待菜单超时。改为每轮从 about:blank 独立载入后通过，竖屏截图见 build/web390.jpg。未发布到公网。
- 百度网盘 Stellar Assault 3D 目录中的 Alpha30 Play、Chrome、Web、UE5、Blender、Handoff 和 Preview 已全部下载到 build/cloudread 与本地 release 比对一致。
- 封包后用 Blender 重新导入 FBX，检验十组晶柱和 96 帧摄影机。首拍第 27 帧电弧被绝缘器遮住，调整第一机位后最小表面距离由 2.6152 增至 4.2613 个 Blender 单位。新增每道电弧六条渐细分枝和三盏局部反照灯。离线检查 288 道弧和 1,728 条分枝。补充文件独立交付，合入工程副本后再试拍。既有 Play 和 Web 无需补丁。
- 04:36　Strata.zip 含两张 A29/A30 对照图、Blender 96 帧试拍、独立重拍资产、改进的 UE 机位和校验器。macOS seq 在末尾多输出逗号，首轮完整写出 96 帧后解析空项报错。已修正参数读取，重跑最后两帧正常退出，重新合成并解码复核 4 秒 96 帧。Strata 也已网盘回读一致，合计八项。docs/qa30/sha256.txt 九项全部校验通过，含仅本地 Source。
- 下一轮先读额度，从本机 A30 独立复制保留隐藏文件。若从压缩包恢复，须将 Strata.zip 合入工程副本。优先在 UE 5.9 依 docs/qa30/Strata.md 试拍十二帧，检查亮斑、遮挡、时间抗锯齿残影，再决定是否接入第二关。补真机触屏与发热测试。不要重复发送 A30。五小时额度余约 9%，未新开云实例，未改动已有镜像。


## 2026-12-27 · Alpha 31 星芒反击

- 基于 A30 独立目录，保留原存档。src/sim.js 的完美闪避仍给 2.1 秒反击、22 OD、30 折时能量和 450 分。预警与可触发窗口分开，调整观感优先查 guide27、warning29、star31 与 hud。突进下降段和折时由 boostContact31 预测，回归用 qa/dash31.mjs。五位首领的束流与炸弹增加预判显示。
- 八芒星对齐机背核心，成功扩散、翼端粒子与双螺旋同步。触屏翻滚键跟色，减弱动态模式收敛闪光。声音从 warning29 进入，score 只对配乐做短时频段衰减，audio 中完美翻滚抑制普通翻滚音，局域网保留 slot、dir、perfect。不要给同次事件再叠冲击音。
- 本轮合并曾把脚本误写入 style.css，导致触控按钮离屏。已恢复布局并合并光效。build.mjs 校验样式，发布前须实点 qa/network.mjs 中平板副驾驶的武器锁定键。仅看 HUD 录屏无法覆盖 DOM。
- 从工程根目录运行 npm test、npm run build。Chrome 逐项运行 node qa/文件名.mjs，项目为 flare31、air31、mix31、network、academy28、guide27-screen、escape28、phasegpu29、soak28。检查九机和两种手机方向、一次叮、成功后增益消退、蓝光校准、联机副驾驶、终战与资源回收。录制用 qa/preview31.mjs 与 forge/preview31.py。轻量包用 python3 forge/compact.py，其余用 python3 package.py。
- 下一轮先在真机外放和蓝牙耳机测预警延迟，确认教学关与高密度终战体验一致。随后查同屏两机重叠时的星芒归属、低画质可读性和陀螺在 UE 编辑器的材质。当前只通过 Blender 回读与 UE 离线检查。

### Alpha 31 · 封包前复核

- 首次打开源码包先 npm ci，再 npm run build 生成 src/heritage.js，最后 npm test。开发目录已有生成文件可先测再构建。
- 校准结算曾只测八个节点的文字，漏掉时间轴样式。现在会验证混合结果六个菱形的实际宽度和位置，两次未按不绘点。截图见 docs/qa31/mixed844.jpg 和 mixed390.jpg。用 qa/academy28.mjs 复核。
- 检查过五场首领战、终战控制权交还、平板副驾驶、离线音频混合与三档持续压力测试。Chrome 模拟触控不代表真机性能。实机预览由游戏画布录制，另混入游戏声音，不用于判断扬声器延迟。

### 2026-12-27 11:31 · Alpha 31 交付与续作

5 小时窗口已用 93%，周窗口已用 14%。当前工作目录 stellar-assault-3d-alpha31。飞书本人私聊发送 42 秒实机剪辑成功。百度网盘 /apps/bypy/Stellar Assault 3D 中的 Alpha31 Play、Chrome、Web、Preview、Blender、UE5 和 Handoff 已回读，逐文件比对和 SHA-256 均一致。源码包 Source 仅本地。校验表在 docs/qa31/sha256.txt 与 cloud.sha256。大包并行传输遇到重试，分片返回 31064，最后用定稿后串行整包上传解决。后续先完成封包与解压验收再传，上传期间不要改写文件。

63 组脚本通过。源码包用已有依赖先构建再测试通过。最终三个离线入口均实点通过，Web 在本机回环服务测试三种尺寸。校准图在三个视口核对过完美、偏早、偏晚、未按，九款机体和手机两种方向核对核心像素与只响一次。双指、联机重连及通关字幕通过。未做手机真机或 UE 编辑器验收，未开云实例。

下次从这里继续，先测手机外放与蓝牙对叮声时机的影响，再做同屏双机重合时的预警辨识测试。用 qa/flare31.mjs 的 22、41、47、67 帧分别核对准备、判定、扩散和反击。用 unreal/check31.py 和 forge/proof31.py 核对材质后再做 UE 实导，避免把 Cycles 资产预览计为 UE 游戏画面。

## 2026-12-27 · Alpha 32 白热星芒

本轮从 stellar-assault-3d-alpha31 独立续作。当前目录 stellar-assault-3d-alpha32。保留存档和原有反击数值，默认按左 Shift 或触屏翻滚。启动方式见 README.md。源码包先 npm ci，再 npm run build 与 npm test，构建会生成 src/heritage.js。64 个测试脚本通过。详细结果见 docs/qa32/verification.txt。

- src/optical32.js 分层处理白热核心、锐刺、细光束、横向光带、右紫左蓝镜像。src/star31.js 将光斑锚定机背，hud.js 在暂停、阵亡、切镜和返回菜单时清除。录制需在场景和 HUD 之间调用 qa.expose32。仅录主 canvas 会漏光。
- src/guide27.js 将单机提示让开来弹方向，近距双机使用分开的时机条。src/pulse31.js、riposte31.js、spectra.js 处理转子、翼尖和增益。src/response.js 与 strike27.js 修正波纹预乘透明，避免黑盘遮挡。修改后跑 qa/wave32.mjs 和 qa/boost32.mjs。
- src/warning29.js 单次高频提示，src/audio.js 负责有方向的闪避声，src/plume32.js 负责两者独享的立体声混响。暂停时截断总线，普通翻滚与完美闪避互斥。先用 qa/plume32.mjs 核对单声道、双机与暂停，再听外放。
- src/sim.js 以首次接触机体为准。src/timing28.js 统一半秒预警和 260 毫秒窗口，校准结算按误差中位数给提示。「再练一次」仅携带上一轮落点，不写战役记录。回归用 qa/contact32.mjs、qa/timing28.mjs、qa/academy28.mjs、qa/press32.mjs、qa/network.mjs。
- Blender 工程 forge/Optical32.blend 内已打包图集。需要更新图集时从源码根目录跑 node forge/optical32.mjs，再按 forge/README.md 重烘。网页不加载此图集。UE 侧离线自检通过，具体入口见 unreal/README.md。

下次先看 docs/qa32 的抽帧、性能和验证记录。优先核对手机外放和蓝牙延迟，低端设备两个光斑重叠时的帧时间，以及高亮云层上的红弹可读性。UE 编辑器可用时运行 optical32，验收 Frame 0、15、31、32、63 的绑定和边界，确认材质可用后再考虑实拍。保留原有镜像管理约定。本轮没有创建仙宫云实例。

### 2026-12-27 19:31 · Alpha 32 交付与下轮入口

收尾检查时五小时窗口已用 90%，周窗口已用 29%。当前工程 projects/stellar-assault-3d-alpha32。飞书本人私聊已发送 36 秒 720p60 实机剪辑。百度网盘 /apps/bypy/Stellar Assault 3D/ 中的 Alpha32 Play、Chrome、Web、Preview、Optical、Handoff、Blender、UE5 共八项 528324122 字节，回读 cmp 与 SHA-256 一致。Source 仅本地。哈希清单在 docs/qa32/sha256.txt 和 cloud.sha256。发完后追加的交付记录与校验表保留在工作区。大包串行用 bypy 整包上传通过，彩排时先别覆盖同名云端文件。

- 断网 Chrome 实点三个离线包，进入学院和训练场通过。Web 解压后回环服务实测三种尺寸。Source 解压后复用本机依赖构建，生成的 HTML 与正式版 SHA-256 相同，64 个回归脚本再过一遍。
- build/density32.mjs 对解压出的轻量版跑了 96 组采样，含 1.25、2、3 倍像素密度，图层中心与机背投影偏差最大 0.0097 CSS 像素。见 docs/qa32/density.txt。真机仍需验证，尤其蓝牙延迟、强光云层可读性和热降频。
- 用 build/emitter32.py 回读 Blender 包内工程并实渲 96 帧。build/sync32.mjs 从 Play 包取三种机型的原声，build/cycles32.sh 做 6.4 秒对照。中间一次画面半速，音色与混响按原速，后续若拼接 Cycles JPEG 特写先统一 setsar=1。抽帧表 docs/qa32/cycles32.jpg。此片属于机背组件特写。UE 仍待实际编辑器验证，未开云实例或发布公网。
- 下轮从本节和上一节的验证入口继续。还有可辨识度提升空间，建议先对同色弹幕与高亮背景做动态遮挡抽样，再决定是否只在红弹轮廓局部压光。保留白热星芒中心及横向光带，避免把提示改回彩色圈。

### 2026-12-28 · Alpha 33 弯道追击

工程在 projects/stellar-assault-3d-alpha33，基线 Alpha 32 保留，原存档可用。所有运行时改动作用于实际 WebGL 游戏。没有启动计费实例，UE 与 Blender 资产保持上一版。

1. 晶体相消充能改为三次短断流、上扫电流、163 ms 锁定重击与扩散光环。src/energy33.js 在每个 AudioContext 烘焙一次，score.js 按玩家合并重复触发。break 和 sever 同步换声。Phantom 分身到期或被击破有带方位的能量爆破，过载阵列撤收时合成一记较低的爆破。网络事件包含 owner 和 slot。新增 src/airflow33.js，气流随速度、偏航、机型和本地玩家变化。完美闪避时为原星芒提示音留空间。
2. 航道是判定与传输的基准。src/corridor33.js 统一地形滚转、爬升与曲线，位置、方向、敌弹头尾、导弹、掉落物、护盾、分身、补给标识及双方长光束按对应深度变换。激光额外细分。机头沿航道切向，敌机加入自身横纵向速度。仅导弹锁敌。src/chase.js 在手选视角上加入追逐、刹车与转向运镜，双人减幅，减弱动态效果时关闭新增自动演出。
3. 完美翻滚的 grace 至少覆盖全部 1.65 秒冷却，独立 guard33 保护机体和 AEGIS 盾量，六边形光罩与倒计时标明剩余时间。普通翻滚仍为 0.50 秒，反击加成仍为 2.10 秒。晶体充能不会误发无敌。修正重开和特殊模式标志残留，避免同一附着护盾被重复绘制。
4. 来弹增加分隔暗边。五关抽样中，844×390 高亮背景亮度差低于 50 的样本从 58/376 降至 24/376。1280×720 高亮组 32/384 降至 21/384，全场景却由 37/1200 至 40/1200。不能据此认为所有背景都有提升。src/labels33.js 为星门与救援舱标注留出通讯、通告和侧栏区域，极窄位置保留引导环、方向与任务进度。
5. npm test 通过 68 条命令。qa/guard33.mjs 覆盖 9 机型、3 种步长、正常和慢速共 54 组。qa/formation33.mjs 在三种尺寸、单人及双人、五关共 270 帧抽检 1755 个世界坐标，误差小于 0.000001。qa/network.mjs 双端重连、触摸、分身归属、保护状态与同一缺口双人充能通过。qa/soak28.mjs 三种窗口各三轮短测，59.86 至 60 fps，p99 16.8 ms，未见超过 100 ms 的停顿。详见 docs/qa33。只代表本机 Chrome，未实测移动设备。
6. 下次从 docs/qa33/verification.txt 和 HANDOFF-DEEPSEEK.md 开始。优先固定粒子随机种子复查 1280×720 的暗部细弹和同色火花，跟踪连续多帧轮廓而非单帧分数。验证中低端手机外放、蓝牙延迟以及转弯中触控双指瞄准。进一步检查极窄屏星门标签与其他拾取物标签交错。UE 侧仍需实际编辑器检查 Alpha 32 光学组件的锚点与边界。

#### Alpha 33 打包后复验

- 解压 Play、Chrome 和 Source，Chrome 断网分别从外层入口进入训练靶场。Web 包逐文件与构建目录比对，在回环地址以 1440、844、390 三种宽度进入战斗。源码复用本机同版本 node_modules 后先 npm run build 生成 src/heritage.js，再 npm test 通过。重新构建的单文件 SHA-256 为 6606e28a86a5944c84d141929a3e547013cb3fa908c26cd98616b1e4ef53bb93，与 Play 一致。
- docs/qa33/postpack.txt 记录轻量包四种像素密度的星芒中心、相位和碎片回归。用 node docs/qa33/journey33.mjs 复验解压在 build/offline-Play 的发布包。脚本自动回血并切换武器，按 60 Hz 连续推进，每 12 步采样渲染，不用于推断真实帧率或难度。共 113274 步，9447 帧，3236 帧明显转弯，五关均在 360 秒后约 14 毫秒内进入首领。敌机受击模型在 src/response.js 存在 flash × 4.2 的纵向后坐，测量坐标前需单独还原。扣除动画后实绘和预期最大偏差低于 0.000004 世界单位。结果见 docs/qa33/journey-final.txt。

### 2026-12-28 01:16 · Alpha 33 交付与下次起点

本机读到五小时额度已用 93%，周额度已用 43%。30 秒 720p60 预览通过飞书本人私聊发出。百度网盘 /apps/bypy/Stellar Assault 3D/ 内 Alpha33 的 Play、Chrome、Web、Preview、Handoff 均已回读，逐字节及 SHA-256 比对通过。release 内保留 Source、Blender、UE5，后两项无新引擎资产，未重复上传。无公网发布、无新增云实例。打包后补充记录仅在本机，见 docs/qa33/sha256.txt、postpack.txt、journey-final.txt 和 cache-final.txt。

下一轮先看 build/cache33.mjs。连续三轮按同样输入进入五关首领，renderer.info.memory.geometries 各轮峰值为 656、711、712。第二轮各关 684/695/711/696/688，第三轮分别多 1。还不能排除每趟滞留一个资源。先按几何体 UUID 跟踪创建、复用和 dispose，分离运输舰、支线和各关临时模型，比较多轮清场后的存量。不要贸然释放共用网格。随后按上文复查强光弹头与交叠标注。

### 2026-12-28 07:45 · Codex · Alpha 34 晶核初光

独立目录 stellar-assault-3d-alpha34，保留 Alpha33。三组并行负责导弹、特效、晶核，我负责阴影、过场计时、生命周期和发布回归。

- 追踪弹按参考版 p_missile 每排触发、降调和替换尾音。三种采样率与原播放器逐样本对照，差值小于 0.00000012。保留原射速和 AEGIS 独立蓄力炮。修复 contact25 同名 at 遮蔽音频时钟的问题，晶体和各首领镜头声效按当前播放头起音。
- 机库、飞行和实时过场加入随镜头及主光方向移动的 PCF 投影、增强接触阴影，保护尾焰和弹芯高光。大批量远景只接收投影。第三关指定镜头高档首轮 1029698 三角形，收紧远景预算后 675162，Alpha33 为 601262。低档无动态阴影。
- 击破增加倒角受热碎甲、喷射火花、烟尘和熔渣。40 次爆炸压力下碎片模块高档 4 次绘制，低档 3 次。光束受击与溅射合批。时间晶体去除黑孔和金环，Bob、Blender 把叶片镂空改为菱形实心件，重制 4 秒实时引擎预渲染特写。FBX 已导出。未启动云实例或 UE 编辑器，UE 旧地图未重烘。
- qa/alloc34.mjs 定位到 foundry.detail 每次第一关重新生成远景环。改用共享几何体并回收首领实例缓冲。三轮五关的第二、三轮几何峰值同为 654/664/666/655/665。详见 docs/qa34/verification.txt、cache.txt、soak-final.txt。npm test 70 组已过。
- 下一轮优先复测 390 竖屏首次长帧与中档亮底弹幕，实机记录温升、显存和外放。UE 重新导入 DockAssets/Corona29.fbx 后再核对旧关卡的材质 ID、动画与出场剪辑。轻量版省略视频，实时版本持续单独检查。

### 2026-12-28 07:59 · Alpha34 交付复核

- 飞书本人私聊已发 30 秒预览。百度网盘 /apps/bypy/Stellar Assault 3D/ 内 Alpha34 Play、Chrome、Web、Preview、Handoff、Blender 和 UE5 已逐字节回读并与 SHA-256 核对。源码包保留本地。未公开发布。未开云实例。
- 解压 Play、Chrome、Source 后从外层入口断网启动，Web 解压后在本地服务跑 1440、844、390 宽度。Source 复用本机依赖构建，70 条测试通过，离线 HTML 和 Web 首页与发行版逐字节相同。UE5 包的 README.md、flight.sh 与历史快照有差异，未重新运行 UE 编辑器。
- docs/qa34/delivery34.mjs 从三个发行包验证视频播放、暂停、恢复、退出及实时回退。重放晶核特写要先构造完整的关末计时与战斗状态并确认 g.phase 为 rift。按真实晶核的移动投影取样，WebGL 纵坐标转换到 Canvas 时应上下翻转。四个特写帧的晶核中心绿色通道均为 255，回到实时画面的峰值为 243。低中高切换的阴影贴图尺寸正确。
- docs/qa34/portrait34.mjs 断网复测竖屏。五次重新加载，每次进入和重试各一场。前 30 帧之后未复现大于 34 ms 的长帧。首次加载存在 374–443 ms 和 175–217 ms 主线程任务，下一轮先在 performance 面板分开定位离线 HTML 解码、着色器编译和场景预热。保留初测一次大于 100 ms 的记录。桌面 Chrome 不能代表手机真机。
- 本地归档 docs/qa34/compare34.html 可断网使用，含八组同机位对比，已测图片解码与分界线。上述交付后复测脚本、原始数据、对照页和本节留在本地工程。以 docs/qa34/sha256.txt 为发行包核验依据。

### 2026-12-28 · Alpha35 · 第六次敲门

- 从 Alpha34 独立复制工程。保留存档和旧包。本轮使用 Three.js、WebGL 和 Web Audio，未启动计费实例或重烘 UE5 资产。
- VECTOR 主炮保留全数，僚机额外发射。直射武器平行前进，追踪弹离架后分配目标。僚机伤害 30%，宽度 50%。直线光束保留首次命中后的 OD 折射。修复 60 Hz 光束频率取整吞掉机型差异、切入 OD 继承普通光束冷却和同帧激光命中叠音。ABYSS BLADE 用 1.4 倍单发、七门主炮、三点耐久。训练时注意区分单发伤害与全齐射。
- 飞行段五组镜头表，每关十个航段。中段截击和关底回归手选视角。机头对准航道远处的消失点，压坡独立。敌弹在一次实例绘制里计算偏侧亮斑、半透明暗部和尾焰。
- 重构两阶段晶体遮挡与嵌套，保留稳定的中心暗区。特写重新渲染 192 帧，实时中心检查 78 点。异空间相消带改为白热微粒，淡入、消隐和换向有粒子余辉。五关剧情从六秒循环推进到高维意识接触。重建 136 条配音交接，修复生成器仍读取旧 HUD 固定战术台词的问题。三种狂暴开场均有独立对应行。
- 新增齿轮咬合、棘爪冲击与箱体余响，追踪弹按参考版音源 1.3 倍速。预警提高音调，加短电子头音和回声。完美闪避为原创破空、低频冲击和延后 110 ms 的上行强化音。未使用《黑神话：悟空》原声。试听、测试和对照页在 docs/qa35。
- 72 组 npm test、五关三轮缓存、三档终战和画面对比已跑。预览已发本人飞书。新版本预览取自最终手动视角优先逻辑和末段无线电调整前的构建，演示不涉及这两处修改。
- 下一轮先从 844 横屏中档亮底敌弹入手，保留热核可读性，复核低对比处。用实体手机检查白环与机腹镜头的遮挡、音量和温升。比较三款 VECTOR 的实战击杀时间，检查高火力会不会跳过首领招式。再定位离线版首次解码和着色器预热，最后去 UE 编辑器实测旧场景 FBX 重导入。未授权公开发布。

### Alpha35 · 交付复测与下一轮起点

- 完整版、轻量版、源码版解压后从外层入口断网启动通过。Web 本机复测 1440、844、390 宽度。解压源码后复用本机依赖，离线 HTML 和站点首页与发行版逐字节相同，72 组测试再过一轮。
- docs/qa35/delivery35.mjs 覆盖成片播放、暂停、恢复、退出和实时回退。对准投影取样，四个特写帧中心绿色通道为 36、42、42、43。Chrome 轻量版走实时分支。三包的阴影精度切换均为 2048 → 关闭 → 1024 → 2048。
- docs/qa35/controls35.mjs 从三种宽度的离线 Play 实测「飞行设置 → 跟随航段运镜」开、关、重新加载与恢复，在单独的浏览器配置中运行。九次从导航到检测到菜单为 1.03–1.85 秒，其中竖屏三次为 1.85、1.27、1.30 秒。包含浏览器读取 HTML 的时间。桌面 Chrome 模拟触屏，不能以此估计手机速度。
- 运行 node docs/qa35/duel35.mjs > docs/qa35/duels.csv，再用 docs/qa35/compare35.py 重建对照页。九机型 × 五首领 × 四弹种 × 三种操作，共 540 场。自动射击时三款 VECTOR 磁轨均值 44.82、33.50、25.43 秒，含技能、蓄力、主动闪避的相同测试为 31.57、24.69、18.25 秒。均值包含首领飞入，时钟只算破裂前，关闭电影。全套测试允许自动 OD，免伤或受击即回满，所以不能据此预测玩家存活率。
- 540 场均进入二阶段。7 场在大招开始前结束，分别为自动射击 PHANTOM 三变体第四关，主动打法 ABYSS 第三、五关和 RAVEN 第二、四关，全为磁轨。保留爆发速杀的收益。下一轮以这些配置为重放样本，先尝试把起手预兆与半血变形衔接起来，避免增加锁血。重点复核不蓄力的 AEGIS 光束，均值约 127–132 秒，主动操作后约 20–38 秒。分开测蓄力、闪避反击、擦弹 OD 各自贡献再决定调参幅度。优先做触屏蓄力引导和真机音画测试。
- 对照页的 10 组图、72 种筛选组合和试听定位在 1280 与 390 宽度下通过。修复试听刚启动就暂停触发的未处理 AbortError。新交接包附原始 CSV、测试脚本与本节。无需重新上传旧的 UE 和 Blender 母版。

### Alpha35 · 网盘核验与后续性能定位

- 2026-12-28 10:53 已回读百度网盘 /apps/bypy/Stellar Assault 3D/ 的 Alpha35 Play、Chrome、Web、Handoff、Preview，五项 SHA-256 与本地一致。校验结果见 docs/qa35/cloud.txt。本地八项发行文件通过 docs/qa35/sha256.txt 验证。源码、Blender、UE5 包保存在本地。下述追加诊断仅在本地工程。
- 起点一，优先减少首次点击阻塞。桌面 Chrome 模拟 390 × 844，直接从冷启动进入回响突入，五次首次预热最大帧间隔 550–683 ms。之后每次采集的 418 帧未见超过 100 ms 的长帧。先打开设置，Play 首次操作 423 ms，随后进融合战逻辑 23 ms，首次绘制 225 ms。Chrome 轻量版依次为 363、17、209 ms。见 docs/qa35/portrait35.mjs、cold35.mjs、gesture35.mjs 及对应 txt。以 launchMS 和 warmMax 比较冷启动，firstRAF 用浏览器回调时间戳，可能早于脚本起始时刻。
- soundcost35.mjs 把音频初始化单独测量。44.1 和 48 kHz 下 foley 含 prepareDetonation 为 264–292 ms，金属齿轮仅 6–8 ms。先分出爆破声库的耗时，再试离线预烘或工作线程。保留同步可用的菜单操作音和第一声预警，核对采样率、相位、首发延迟与尾响。首帧模型和着色器预热另测，避免把全部时间归因于 GPU。
- 起点二，node docs/qa35/edge35.mjs > build/edge35.csv 再运行 python3 docs/qa35/edge35.py。844 × 390 中画质五关八时刻，1200 枚敌弹的 9600 条径向采样中，按每弹八方向的内外亮度差中位数，8 枚低于 50，均在近场 z=4。亮背景 284 枚无一低于此阈值，个别方向仍有低差值。第二关 155 秒第四枚是最低值。优先实机复现遮挡与低对比，再调局部高光，保留软边。数据见 edge.txt。
- 追加分测已完成。splitcost35.mjs 先调用 prepareDetonation 让其进入缓存，再测 foley 余项。爆破单独 13–14 ms，剩余拟音 287–290 ms。不同运行的绝对时间有波动。优先优化 src/foley.js 里 body、plate、cut 的多层合成，保留爆破不变，详见 splitcost.txt。

## Alpha 36 · 六秒之后 · 2026-12-28

从 Alpha35 独立复制到 projects/stellar-assault-3d-alpha36。未开启付费实例，UE 和 Blender 存档沿用旧版。改动运行在 Three.js 实战和过场。保留旧存档，第一次启动把未静音音乐调到 1 档。

- sim.js 仅在发射时对非追踪弹做 1° 内的齐射修正。保留扇形、僚机间隔和直束，追踪弹沿用原制导。qa/assist36.mjs 覆盖 432 组配置、6 组分身、边界与三种刷新率。
- director35.js 与 chase.js 保持开场 30 秒所选视角。transit36.js、slipstream36.js、passage36.js 统一控制战役星门、航向、加速与进出音效。五关在 78/116、79/117、77/115、80/118、78/119 秒进出。qa/transit36.mjs 共 18378 步和 20 个声音边沿，连续战斗。
- cinema.js、edits.js、lightfold36.js、overture.js、passage22.js 连接跨关出发与抵达。地幔双翼炮先于矿石爆炸 310 毫秒发射。终局解体展开，六声敲击后舰队返航。story.js 等重写时钟投影和晶体线索。四个结局都救回 1200 人，32 条路径通过，voice 中 136 条 ADR，未生成语音。
- world.js、atmosphere.js、parallax36.js 将前四章实战 32 帧置入两侧巨钟，避免挡准星。qa/vision36.mjs 生成 art/vision36.jpg。敌机复制共享静态顶点和法线，避开 morph 权重错误。heart.js、liminal.js、qa/crystal34.mjs 与 art/iris27.mp4 对齐晶体及畸体，画面宽高按 1.5 和 2 倍放大，五个目标判定不变。融合外缘有意出画。
- npm test 全 74 套通过。终版 qa/look36.mjs 和 qa/cine22.mjs 通过，三种视口 80 帧过场字幕回归。见 docs/qa36。30 秒 900 帧实战预览已发本人飞书，预览中回放位于中央，发布版改在两侧。完整包 release/*36-Play.zip 解压后开 00-启动游戏.html。
- 百度 bypy 多次刷新授权失败，未上传。授权恢复后先运行 bash build/stage36.sh Play.zip Chrome.zip Web.zip Preview.mp4 Handoff.zip，再运行 bash build/back36.sh Play Chrome Web Preview Handoff 核实。源码留本机。没有公开发布。
- 下轮先看手机真机第五关帧率、发光弹密度与外圈裁切，试听星门音效和结局敲击。复查前版拟音初始化与窄屏敌弹可见度。重新打包时用 python3 package.py --docs-only 单独刷新交接和源码。
- 飞书本人私聊已收到服务端发送成功回执的文件为预览与 25,253,117 字节的 Chat 试玩包。试玩包省略预录视频，保留实时过场，音乐转为 36 kbps Opus。复现用 python3 forge/compact.py --chat。完整包、Chrome 版与飞书版已运行 node qa/delivery36.mjs，检查默认值、静音、旧存档和用户再次修改音量，实战均运行至 92.2 秒。详情见 docs/qa36/delivery.txt。本机发布件校验见 docs/qa36/sha256.txt。

### 2026-12-28 17:57 ｜ main / 马库斯 ｜ Alpha36 网盘补传 + 回读校验

- 改了什么：无代码改动。用 alpha24 的 bypy 环境把 release/ 的 Alpha36 Play、Chrome、Web、Preview、Handoff 传至百度网盘 /apps/bypy/Stellar Assault 3D/，再用 build/back36.sh 回读 cmp。
- 为什么：codex 本轮日志记「百度 bypy 多次刷新授权失败，未上传」，用户要求补传。
- 怎么验的：bash build/back36.sh Play Chrome Web Preview Handoff → Play / Chrome / Web / Preview / Handoff 全部 byte match。
- 产物：网盘路径同 Alpha35 目录。
- 交接：源码仍留本机；UE5/Blender 沿用旧版，未重传。

### 2026-12-28 18:10 ｜ dsh ｜ Alpha 36.1：背景音乐全局增益 +150%
- 改了什么：src/score.js 增加 BGM_VOLUME_SCALE=2.5 与 bgmLevel()；src/main.js 的菜单、关卡、Boss、裂界、菜单外/过场 BGM 路径统一乘 2.5 并单路 clamp 至 1.0；音效、引擎声、视频音量、玩法与全部 Alpha36 内容不变；版本号改为 2.0.0-alpha.36.1，README/HANDOFF/LEGACY、package.py、forge/compact.py、forge/preview36.py 的 36.1 命名同步；加入 .github CI 与 LEGACY.md
- 为什么：用户要求 Codex Alpha36 基础上仅把背景音乐音量调大 150%，定位 36.1，并更新 Git/百度
- 怎么验的：`npm ci` PASS；`npm run build` PASS（Site 15.6 MB / Offline 223.6 MB）；`npm test` PASS（全部 72 组）；`python3 package.py` PASS；`python3 forge/compact.py` PASS；版本/包名为 Alpha36.1
- 产物：本地 release/Stellar-Assault-Alpha36.1-Play/Chrome/Web/Handoff/Source/Blender/UE5；Baidu 上传进行中；未推送前工作树为 main-36
- 交接：BGM 按“增加 150%”= ×2.5 处理；若用户本意是调到 150% 应只留 1.5，常量在 src/score.js

### 2026-12-28 18:20 ｜ dsh ｜ Alpha 36.1 百度网盘上传与校验
- 改了什么：无代码改动；用 alpha24 的 bypy24 把 Alpha36.1 Play/Chrome/Web/Handoff 四个发布包上传到 `/apps/bypy/Stellar Assault 3D/`；Source/Blender/UE5 按既有规则留本机；GitHub main 与 tag 已推送
- 为什么：用户要求维护后更新 Git 并传百度
- 怎么验的：bypy list 网盘大小逐项一致：Play 166053367、Chrome 32111992、Web 164446865、Handoff 1361396；本地 npm test、npm run build、package.py、compact.py 均 PASS；GitHub main=e551280，tag=v2.0.0-alpha.36.1
- 产物：`/apps/bypy/Stellar Assault 3D/Stellar-Assault-Alpha36.1-{Play,Chrome,Web,Handoff}.zip`；本地 release 同版
- 交接：BGM 以 Alpha36 为基准 +150%（×2.5，clamp 1.0）；若实际听感过响，只需把 src/score.js 的 BGM_VOLUME_SCALE 改回 1.5；未部署公网

### 2026-12-28 19:05 ｜ dsh ｜ Alpha 36.1 CI 修复：补齐被 .gitignore 排除的构建视频
- 改了什么：`.gitignore` 增加 art/iris27.mp4、inbound26.mp4、safe26.mp4、lost26.mp4、kiln24.mp4、contact0–4.mp4 例外，并把这 10 个构建必需视频纳入 Git；未改代码、BGM、玩法或已上传发行包
- 为什么：GitHub CI 的 Build 步骤失败；本地有这些视频而远端没有，`build.mjs` 在读取 art/iris27.mp4 时报错。Alpha36 Source.zip 原本包含这些视频，但 GitHub 源码入库时被 `.gitignore` 过滤
- 怎么验的：本地同一提交重新 `npm run build`、`npm test`、`python3 package.py`、`python3 forge/compact.py`；逐个确认 10 个文件已 tracked；CI 结果见后续 commit
- 产物：GitHub main 更新；tag 将指向包含全部构建素材的 36.1 提交；Baidu 包体内容不受影响
- 交接：以后新增被 gitignore 的 mp4/音频/模型，必须核对 build.mjs 依赖并在 CI 里验证

### 2026-12-28 20:20 ｜ dsh ｜ Alpha 36.2：BGM 再 +50%，融合二阶段血量/体积下调
- 改了什么：`src/score.js` 的 BGM_VOLUME_SCALE 由 2.5 提到 3.75（在 36.1 基础上再 +50%，单路仍 clamp 1.0）；`src/encounters.js` 融合二阶段 HP 按 200%→150% 折算为 0.75 倍：普通 6150→4613、连战 2900→2175、g.rush 5400→4050，晶核第一阶段 4500 与五回响不变；`src/world.js`/`src/liminal.js` 融合分形畸体画面放大 2.0→1.7（2.0 是 200%，1.7 是 170%），晶核 1.5 不变；qa/crystal34.mjs 的视觉镜像同步；版本/README/HANDOFF/LEGACY/包名改为 36.2
- 为什么：用户要求 BGM 再大 50%、二阶段分形畸体血量由 200% 降到 150%、体积由 200% 改到 170%，其他不变
- 怎么验的：`npm run build` PASS；`npm test` PASS（全部 72 组）；`python3 package.py` PASS；`python3 forge/compact.py` PASS；`git diff --check` 待提交检查
- 产物：本地 release/Stellar-Assault-Alpha36.2-Play/Chrome/Web/Handoff/Source/Blender/UE5；百度上传进行中
- 交接：血量按当前 6150 为 200% 的 0.75 倍折算；若用户本意是“原 4100 的 150%”，应改回 6150；体积 1.7 只作用于融合态，不作用晶核 1.5

### 2026-12-28 20:30 ｜ dsh ｜ Alpha 36.2 GitHub/百度收尾
- 改了什么：无代码；补记 36.2 上传与 CI 结果；HANDOFF/README 等版本说明已随代码提交
- 为什么：完成用户要求的三项调整并同步发布
- 怎么验的：GitHub CI 两次均 success（52292382716 main、52292371930 tag）；bypy 网盘大小与本地一致：Play 166053372、Chrome 32111974、Web 164446872、Handoff 1362687；本地 npm test（72 组）、build、package.py、compact.py 均通过
- 产物：GitHub main=ccce6ae、tag=v2.0.0-alpha.36.2；百度 `/apps/bypy/Stellar Assault 3D/Stellar-Assault-Alpha36.2-*`
- 交接：血量按 6150 为 200% 的 0.75 倍折算为 4613；若应按原版本 4100×1.5=6150，请改回；体积为融合态 1.7（晶核 1.5 不变）

### 2026-12-28 ｜ Codex ｜ Alpha 37 · 另一条航线

- 本地独立目录 projects/stellar-assault-3d-alpha37。基于 Alpha 36 工作副本。该副本含 36.2 的维护日志，运行代码仍是旧值。已按日志恢复三级音乐增益系数 3.75 并限制单路音量，融合体比例 1.7，HP 按普通、连战练习、正式连战分别为 4613、2175、4050。未覆盖旧目录。
- 每章两段跃迁，保留实战。加速前压缩、冲刺、出门惯性与分面隧道按关卡时间驱动，远景有碎片、雷暴、熔流、货舰遇袭与嵌套钟轮。低档和减弱动态效果关闭额外交火。穿门复用原声，背景撞击未单独配音。
- 战役和连战每人每关共两命。首次致命伤原地满 HP，保护 3 秒，不重置弹种、火力或炸弹库存。最后一命耗尽后等待队友，不因晶体换相自动复活。普通弹限出膛修正 3°，追踪弹保留跟踪。
- 异空间加入跃迁流光。晶体双环各自显色，同一对每人限一次，停留 0.38 秒或接住脉冲即可。青环速射、金环保护，共享规则为加 25 OD、250 分、短时增伤和五级以下升一级。友机具备满级表现、援护解封和五机合击，保留玩家击破权。
- 对话从失踪名单、敲击、重复落物和无人残骸推进到失踪的五个自己，回收父亲线索。更新中国籍舰长肖像与 136 条台词交接。保留四条结局。未启用 TTS。
- npm test 共 76 项通过。另跑三种离线页面、完整训练与重试、双端 Chrome 联机与触控重连、三档视口双环和 9 轮终战。性能结果来自本机 Chrome，未代替实体手机、iPad 或远程网络测试。实机剪辑 30 秒 900 帧，以脚本切换航段和触发五机解封。飞书私聊已发预览和 Chat 包。详见 docs/qa37/index.html、verification.txt 与 regression.txt。
- 下次先在实体手机确认竖屏双环与低档远景，再用不同延迟的双端验证复归无敌倒计时，比较普通与连战的核心击破时间。检查第四章货舰首帧、飞船残骸近距遮挡和两次跃迁的声音区分。未启用付费云实例，未重烘 UE5 或 Blender，未公开发布。

### Alpha 37 ｜ 发行后补测

- qa/finish37.mjs 按 60 Hz、普通难度、满级、不主动使用技能、长保护、瞄准最近一枚回响的条件运行 72 场。脚本记录在 docs/qa37/finish.csv。战役、连战 36 组均可击破，外环全开时间中位数分别 13.25 和 9.97 秒，整场中位数分别 76.47 和 53.95 秒。战役磁轨、散射、光束、追踪弹中位数分别为 63.7、87.7、88.1、76.2 秒。此为算法对照，不代表玩家平均表现。再测横移跟枪、短距散射与弱点持续照射后再决定是否改倍率。此附加脚本与 CSV 在打包后新增，仅留工作目录。
- qa/balance.mjs 通关，覆盖 15 类敌机、13 类编队、8 类敌弹。Source 抽查核心脚本、肖像、测试、台词均在包中。UE5 对照基准报 README.md、flight.sh 不同，本轮未变更这两项。
- bypy 默认分片曾报 31064，退出码仍为 0。以后用大于成品的整文件阈值，并检查远端目录和真实下载 SHA-256。一次上传失败先确认是否已落盘，避免重复。

### Alpha 37 ｜ 交付完成
- 百度网盘 /apps/bypy/Stellar Assault 3D/ 的 Alpha37 Play、Chrome、Web、Handoff、Preview 五项回读 SHA-256 均一致，见 docs/qa37/cloud.txt。本地九项见 docs/qa37/sha256.txt。飞书已发本人 Chat 版与预览。5 小时额度读数用量 93%，本轮收尾。

### 2026-12-29 ｜ Codex 联机 ｜ Alpha 38 计划
- 验证两端复归、晶体双环、折时、横竖屏触控、刷新重连。复现并修复 P2 重连时锁弹意图丢失风险。仅用回环地址。

### 2026-12-29 ｜ Codex 联机 ｜ Alpha 38 结果
- 已复现 P2 刷新后默认解锁反写主机。src/main.js 首帧从主机读回 P2 的弹种锁，后续仍由本地操控。src/link.js 断连和离开战斗时清除旧对象缓存。
- node qa/net38.mjs 对本地发行 HTML 双进程 Chrome 测试通过。两机致命伤后保留弹种等级和炸弹、同帧再受击不扣血。折时刷新、自动暂停、重连后保护按实际模拟秒递减，关卡计时按 0.32 倍推进。晶核同一波青金环两人各领一次。P2 阵亡后晶核换相未重新复活。
- docs/qa38/net38.json 与 net38-landscape.jpg、net38-portrait.jpg。回环网络，重连后在 P2 消息层加下行 120 ms、上行 40 ms 延迟，390×844、844×390 为触屏模拟。未测真实移动设备及丢包。

### 2026-12-29 08:25 ｜ Codex ｜ Alpha 38.1 晶体余晖

- 从 Alpha 37 独立复制到 projects/stellar-assault-3d-alpha38，保留前版。以 2.0.0-alpha.38.1 为最终镜头版。前一份 Alpha38 仍有部分视角下远侧环出画的问题。
- 在 src/world.js 接入 src/corona38.js 的四个复用平面，青金光晕经过 HDR 管线。环心透明，环缘反向流动，入环蓄能、接入脉冲和上一波余辉可共存。src/leak37.js 的流束、刻度和星点沿相机投影倾斜，保留 1.12 判定半径。调整 src/cues30.js、src/hud.js 的分人提示，src/score.js 按环别区分接入音调。减弱动态时关闭高速流动。
- 实测连续战斗时，旧斜后镜头会将另一侧光晕推出屏幕。src/chase.js 只在单人晶核战拉远 2.7 个单位、减少横纵跟随和深度推拉。qa/framing38.mjs 静态覆盖四视角、九宽高比、三档深度、单人与双人以及八个角度。15552 个中心投影越界 3066 → 0，环缘越界 24658 → 0，玩家中心越界 0。仅统计视锥边界，不能代表遮挡和移动动画。
- 第二段星门加入多层棱镜和分段扫频，降低入门出门中心过曝。第四关货舰规避、护航与翻滚。远景碰撞由 src/transit36.js 统一给 src/theatre37.js 和 src/passage36.js 提供时钟，立体声低通处理，低档及减弱动态关闭额外远景。具体采样见 docs/qa38/scene38.md。
- 只提高 AEGIS 和 PHANTOM 六至八级普通主光束对大目标的倍率。前后各 288 格与 72 场终战，战役光束中位用时 88.10 → 80.75 秒，连战 68.05 → 64.67 秒。连战 4 号机个例慢了 3.94 秒，详见 docs/qa38/aim.md。固定步长 60 Hz，保留 OD 和僚机原值。
- 构建顺序与命令见 HANDOFF-DEEPSEEK.md。npm test 79 项通过。三种离线入口、静音与存档迁移、双人领环、重连保留锁弹、晶核换相均复测通过。预览 30 秒、900 帧、H.264/AAC，脚本指定航段并触发五机解封。无新增云算力，沿用 Blender 和 UE5 资产。下轮重点为实体手机摇杆和 HUD 遮挡、局域网实际抖动丢包、入环翻滚时的跟拍。

### 2026-12-29 08:28 ｜ Codex ｜ 38.1 验收
- qa/cruise38.mjs 每档 1000 帧，保护、停火，每轮接住 6 波。本地 Chrome 预警采样中两环中心同时在画面内由 39/45 提至 45/45。qa/soak28.mjs 九轮融合战均记录到五机齐射。离线启动页从实际 Play 压缩包提取，已验证能进入飞行学院并看到终章演练。qa/guide38.mjs 验证本地回看页跳转、0.5 倍速和对照滑杆。
- Handoff 和 Source 内 docs/qa38/index.html 为离线取景对比和接入演示。复制视频时用 ffmpeg 从对应 Preview 截取头 8 秒，960×540，命名为 halo38.mp4。私聊先发 Alpha38 基线，再发 Alpha38.1 镜头修订版及更新录像。以带 38.1 的文件为准。UE 基准中的 README.md 和 flight.sh 差异继承自前版。

### 2026-12-29 08:42 ｜ Codex ｜ 38.1 交付与追加复核
- 私有百度网盘 /apps/bypy/Stellar Assault 3D/ 下 Alpha38.1 的 Play、Chrome、Web、Preview、Handoff 五份逐项回下载。文件长度、下载 SHA-256 与 docs/qa38/sha256.txt 三方匹配。docs/qa38/cloud.txt 另有原先两个 Alpha38 版本的记录。飞书私聊已交付 38.1 的 Chat 及 Preview。未公开发布，Source、Blender、UE5 仅在本机。
- 交付后额外写了 qa/motion38.mjs 和 qa/dwell38.mjs，未改游戏或覆盖已发压缩包。前者模拟六种比例、单与双人各 90 秒的冲刺、翻滚与切换镜位。129600 次环心投影与全部机体中心均在视锥内，仅几何检查。后者覆盖八个角度、两侧、正常和折时共 32 组双人测试，含半径及深度临界、换侧重计、脉冲最后一帧领取、同波防双领。输出在 docs/qa38/motion.txt 与 dwell.txt。补测和本段仅在工作目录。
- 下次从此目录开始，先核对 5 小时余额与是否有其他维护者的新分支。手机实机检查入环时手指遮挡、竖屏热区和对比度。压测双人掉线后立即翻滚与领环的同步，再看实际设备上的发热和动态分辨率。交接目录 index.html 可直接回看光晕和原取景差异。
- 收尾读取 5 小时窗口已用 89%，剩约 11%。当前版本已完成交付与验证。

### 2026-12-29 14:57 ｜ Codex ｜ Alpha 39 场景演出计划
- 以 38.1 为基线保留独立工作副本。目标为五章差异化、演出视线与声音同步、三档渲染和可复现验收。

### 2026-12-29 ｜ Alpha 39 逆行航迹
- 新增五章各两段动态场景。去程分别在第 54、57、54、55、57 秒，回程在 238、241、235、238、254 秒触发主动作。飞行计时驱动画面和音效。演出与弹幕碰撞独立，保留操控。镜头顺序沿用现有导演逻辑。
- 星门逐组点火，28 组机械滑块与发光灯位联动。出门尾流 2.58 秒。事件光照复用背光，增加方向性和材质反射变化。竖屏以航道弯曲后的纵深位置为中心等比缩小演出。品质最低档及减弱动态模式降级。
- 第一轮天梯、地幔、舰队受前景遮挡。调整纵深并按十个机位分别校准高度与侧移。首轮预览跳到后半程时会补触发中场敌人，已按通过中场后的状态重录。未改正式关卡的敌人表和时间线。
- 验证脚本、构建顺序及后续优化见 HANDOFF-DEEPSEEK.md 首节。工程只改动浏览器实时渲染与声音，未启动收费云端实例。
- 最终 83 项脚本和 7 组浏览器测试通过。详见 docs/qa39/index.html 与 verification.txt。飞书私发 Preview 和 Chat 成功。网盘回读状态见 docs/qa39/cloud.txt。
- 下轮从 alpha39 开始。第五关第二次出门 324.53 秒长帧跨两版复现。先运行 node qa/timing39.mjs，build/repeat.mjs 比较两版，build/profile39.mjs 采集调用栈。热点在 getProgramInfoLog，先定位具体材质和程序缓存，再实验预热。对照不跳关的完整航程，避免把脚本跳转时的编译成本算成常规帧耗。
- 15:25 收尾。百度网盘私有目录 Stellar Assault 3D 下 Alpha39 的 Play、Chrome、Web、Preview、Handoff 已回下载并与本地 SHA-256 比对通过。交接包二十张分镜和索引齐全。收尾前读数为 5 小时已用 89%，未更新线上站点。

### 2026-12-29 ｜ Alpha 40.1 潮汐前线

当前工程 projects/stellar-assault-3d-alpha40，保留独立 39。以 Alpha40.1 包为准。完整更新与测试范围在 docs/qa40/verification.txt，双击同目录 index.html 可查横竖屏、过场分镜和首趟门进出音效。初版 30 秒视频拍摄于光圈修订前，末段含结局。

- sim.js 调整追踪齐射，以原 60 Hz 实际节拍乘 0.6，保留跨帧余量及每轮弹数。磁轨弹改为首次命中引爆，满额直伤加总量至多 55% 的三维距离衰减溅射，半径 1.2 至 2.6。单发至多结算一个重装部件。rail40.js 复用 48 个实例，光圈与伤害解耦。局域网沿用三位小数传输，测试断言也按线上的舍入规则比较。
- 40.1 在解压 Play 固定光圈机位的合成图上发现 8 级冲击波给背景盖了暗盘。原因是透明 WebGL 画布混合时未发光区域也写入统一 alpha。现改为预乘发光量，覆盖度随局部亮度变化。qa/range40.mjs 除比较亮像素，还限制背景变暗的像素数。以后需在明亮天空上测透明合成，单看 WebGL 层不足以发现问题。此修订不改战斗和演出时间。
- passage36.js 在原机械声上叠加居中下潜和短谐波，入门 146→46 Hz，出门 127→39 Hz。40 组双采样率对照通过。减弱动态效果同步降低增量。
- transit36、epoch40、horizon40、theatre37 等增加五章 15 段，双坞编队与电磁弹射、晶暴冰崩、潮汐喷发和卫星凌越、日镜聚焦及返航、六秒折桥倒放。按飞行时钟求位置，避开旧演出。第三章 131 秒用相机视线定位到侧闸遮挡，在 meridian22 修正。cinema、coverage、staging40 重排十段实时过场，保留跳过、剧情时长、原视频和降低动态选项。
- 第五章 324 秒的偶发耗时与残影着色器首次使用相关，afterimage40 复用材质并提前编译。见 repeat.json。不要把预热后的 60 帧解释成冷启动无卡顿。实例池峰值尤其关注岩块 98/100。
- 40.1 的 npm test 共 86 脚本通过。另过 formation40 776 次、net40 八级双端、range40 合成图、delivery36、unpack40 四包解压启动与 gallery40 音画对照。75 个浏览器热身窗口最高 P95 16.8 ms。先生成两个 compact 轻量包再跑 delivery36。版本由 package.py、forge/compact.py、package*.json 和解包脚本共同标记。改文档后 python3 package.py --docs-only 仅刷新源码和交接包。
- 下轮先测第五关首次预热开销和实机手机低频、竖屏遮挡及热降频。用真实玩家跟踪追踪弹调整后的首领战用时，观察弱火力是否单调。再做第四章镜阵背光下的敌弹辨识、第五章舰影与玩家碰撞边界的可读性。当前为 Three.js 浏览器版本，未新开云端实例、未更新 UE5 或 Blender 资产，未部署公网。网盘下载校验清单保留于项目 docs/qa40/cloud.txt，完整包摘要见 sha256.txt。

### 2026-12-29 18:58 ｜ 40.1 交付后的独立复测

- 已私发 40.1 Chat。百度网盘 /apps/bypy/Stellar Assault 3D/ 的 40.1 Play、Chrome、Web、Handoff 全部逐字节回读一致。30 秒预览名为 Alpha40-Preview。旧包保留。交接包解压后实测画廊播放。回读清单见 docs/qa40/cloud.txt。以下冷启复测在打包完成后追加，仅在工作目录留存。
- 首次进第五关确有启动代价。每次全新 Chrome、1920×1080 高档、关闭电影、菜单等 30 帧后选关并启动，固定步进 120 帧。各三次，39 首帧 83.3/100/83.4 ms，40.1 首帧 116.7/133.3/116.7 ms。仅首帧超过 50 ms。控制变量实验只在 build 内的本地测试副本禁用 visitors40.prime。关闭时 83.3/100/83.3，开启时 133.3/116.7/116.6 ms。开启的 JS 首帧中位数 104.1，关闭 72 ms。见 docs/qa40/cold401.json 和 prime401.json。脚本 build/cold401.mjs、build/prime401.mjs。测试副本不可发布。
- 下次优先把准备舰体和着色器预编译分摊到选关后的空闲帧与过场，兼顾直接开战、读档、跳过和联机。不能直接去掉预编译。对照第五关第一帧、第一次舰影、324 秒三个位置，避免把停顿转移到另一个时间点。注意弱设备和菜单内存增长。

### 2026-12-29 22:35 ｜ 下一窗口待办，尚未改动 40.1

已核对转交的 12 项反馈，完整记录在工作区上一级 bridge/CHECKPOINT_USER_20261229.md。当前窗口已用 95%，预计 23:12:16 重置。下次从 40.1 独立开版。以下均为待验证项目。

1. 先补回归。查 src/score.js 30–31 的曲目分组和过场、片尾独立增益，统一音量控制并保留静音。以慢解码和并发切关复现星门出口黑帧，查 src/world.js 711、842 的背景切换和过渡遮罩。AEGIS 查 src/sim.js 1534–1600 的按下、松开及自动释放，测连点、按住、触控和联机。大招按破盾与否分为回盾清弹、清弹加免费 OD，验证半径及充能条。
2. 再做追踪命中爆炸、星门与 VECTOR 大招的复合音效。逐章设计编队、武器和物理退场，重点是巨炮击落巨舰、星门分段解体，检查穿帮。安排短暂安全观演、镜头焦点与观察对话，确保控制交还时无贴脸弹幕。先给证据和疑问，再给角色推论。
3. 继续比对第五章预编译时机，记录冷启动和 324 秒帧时间。留存真实演出录像、音量对照和检查结果。新版本验收前保留现行下载。

### 2026-12-29 23:46 ｜ Alpha 41 · 第六秒的目击者

从 40.1 独立开版，保留旧版。以下对应 22:35 记录的十二项。游戏改动集中在浏览器运行时，本轮没有重新渲染 UE5 或 Blender 资产。

- AEGIS 三变体的蓄力至少 0.35 秒，手动释放后锁定 0.45 秒，连点不能绕过。大招耗一枚库存，清除周围 6.5 单位内的敌弹，含导弹，持续激光保留。破盾时回满盾，护盾尚在时免费开 5 秒 OD，保留充能。同步更新触控、提示、声画和联机事件。
- 出门后即使壁纸已解码，跃迁着色器仍会把背景挡住。slipstream36.js 调整叠加层的预乘颜色和透明度，world.js 预解码。十个出口在出门 1.6 秒时上方取样区平均透过率从 0 提到 68.81% 至 83.73%。慢网冷缓存仍待测。
- level41.js 按 26 首本地配乐的 EBU R128 测量结果统一三档增益，过场和片尾跟随，保留静音。sonic41.js 等补追踪弹命中爆炸，重做星门、VECTOR、重爆、观演及 AEGIS 分层声效。压力样本峰值 0.7434。
- fleet41 等增加三种舰体，共五类舰体、五种阵形、四类进攻，调整 25 场编队战的离场轨迹和击毁过程，取消缩小退场。74,232 帧模拟测到的是舰心间距，舰翼轮廓仍需逐镜检视。
- witness41、setpiece41、salvage41 等在战役五章分别于 47、126、164、47、250 秒安排 9.6 秒三镜头演出。依次为巨炮截断巨舰、星门崩成八段、重影天体碰撞、护航舰展开散热翼挡束、标记残片逆向拼回。第五章原选 282 秒与第二星门重叠，改至 250 秒并补时间窗检查。观演冻结战斗和掉落、清弹及光束，交还控制至少保护一秒。可禁用过场，单机或主机可空格、回车或点按跳过。
- story.js 让角色先对舰号、五份残骸的同一时间戳和敲击节奏产生疑问，再用改变节奏的回应验证猜想，最后揭示时钟与晶体的关系。node forge/voice.mjs 更新台词交接，新增 15 条，共 151 条，尚未配音。
- world.js、afterimage40.js 修正第五章预热舰型，将真正首次出现的第 4 种舰影提前到空闲时准备。1080p 高档独立 Chrome 各三次，起飞首帧中位 116.6 → 83.3 ms。首次舰影和 324 秒出口采样峰值不超过 16.8 ms。qa/warm41.mjs 对照基线 build/first41.html 仅留在工作目录。

验收见 docs/qa41/index.html 和 verification.txt。npm test 89 项通过，含 AEGIS 162 种组合和观演 50 个用例。Play、Chat、Chrome 离线及 Web 本地 HTTP 均启动并起飞。双端 Chrome 实测主机破盾恢复、清四弹、客机收事件及跳过权限。预览为 60 秒固定步长重演剪辑及离线混音，拍摄后只改预热调度。飞书已发本人预览和轻量包。正式包解压后在 Chrome 打开 00-启动游戏.html。

下次先在慢网空缓存连穿两门并切关，测解码竞态。再做安卓和 iOS 实机双指、低音、发热检查。复查大型舰翼掠过、第二与第五章碎片正逆运动辨识度，测试减少镜头运动及字幕阅读时间。继续拆解 83 ms 起飞首帧，检查首次演出着色器编译尖峰。保留本版截图和时间窗测试作为对照。

交付复核（本地补记，12-29 23:50）　百度网盘 /apps/bypy/Stellar Assault 3D/ 下 Alpha41 的 Play、Web、Chrome、Handoff 与 Preview 五件均已上传，完整回读的大小、SHA-256 均匹配。见 docs/qa41/cloud.txt 与 sha256.txt。解压 Handoff 后执行 node qa/gallery41.mjs build/review41/Stellar-Assault-3D/docs/qa41，40 张分镜、2 张对比图及 8 段音频通过离线检查。源码、UE5 和 Blender 包留在本机 release，未公开部署。

补测记录（交付后）　解压 Web 在本机 HTTP 服务对 0.jpg 至 4.jpg 各延迟 3 秒，不主动等待 sky.decode()。跳关并在同一任务中强制快进时，第五章第一处出口发现 sky.naturalWidth 为 0，4.jpg 出现重复请求。给未就绪背景从出口前 3 秒到出口后 1.6 秒的 4.6 秒实际加载时间后，十处均通过图片就绪与透明度检查。脚本 build/slow41.mjs，记录 build/slow41.log、build/slow41b.log。此用例只检查采样点，不保证中间帧无空白。下轮首项查 4.jpg 重取，验证旧背景保留到新图完成解码、快速反向换关和失败回退。未改动交付包。

### 2026-12-30 04:45 ｜ codex ｜ Alpha 42.1 逆时证词

工作目录 projects/stellar-assault-3d-alpha42，保留 alpha41。试玩选 Alpha42.1-Play，完整解压后点 00-启动游戏.html。Alpha42-Preview.mp4 是这一轮的共用预览。较早的 Alpha42 无小版本包缺少最后一次战斗构图修正。联机双方用同一版本。

- 上次断点为第五关背景 4.jpg 被重复请求。build.mjs 内嵌六幅 512 宽底图。src/backdrop42.js 让游戏、过场、异空间与晶体共用高清图，解码后只替换当前关。网络未就绪时，DOM 和三维材质都能使用底图。qa/sky42.mjs 禁用缓存，第二关 503，第三关坏 JPEG，第五关延迟跨关。十次出门 80 个抽样点背景图宽非零，六图各取一次，异空间材质从 512 换回高清。加载失败本局留底图，刷新重试。
- AEGIS 继承 0.35 秒蓄力门槛、0.45 秒冷却、6.5 范围净空和破盾修复或免费 OD 双分支。区分中断与松键，修复复活仍按住、过场跳过、触控取消和副驾驶同帧按放的误发。同步双人状态提示。qa/aegis41.mjs 162 组及 qa/aegis42.mjs 通过，Chrome 主客机联测见 net41.json。
- src/fleet41.js、theatre37.js 增加舰体挂点、编队和进攻方式，调整受击翻滚、尾迹、残骸惯性和撤离。首轮默认镜头检查通过后，偏航扫查仍发现 9/368 个重舰击毁中心靠边。42.1 拉开对向舰阵，内收窄屏受击舰路径并降低常规航道交战高度。qa/fleet42.mjs --dense 检查 148512 帧，--sweep 以五种画幅加四角极限位置测 920 次击毁，两项未检出舰体相交、重点越界或退场滞留。包围盒不覆盖所有碎片和遮挡。
- src/fault42.js、setpiece41.js、salvage41.js、witness41.js 分别强化地面炮线圈后坐与舰体断裂、星门两侧焊疤及电弧、双卫星矿道对照、护航舰穹盾拦截与灯语、绿标碎片逆行复位。调整冲击光带、减少镜头运动模式和问答节奏。飞行学院 → 航迹影院 → 目击记录，五段 48 秒，可暂停切段，不写战役存档。演绎交接共 151 条，仍为文字对白。
- src/mix42.js、sceneAudio42.js、sonic41.js、score.js、overture.js 调整配乐衔接、低频及密集效果余量。五段分开配音效，保留追踪弹命中、星门、VECTOR 和重爆炸层，末段 6.14 秒锁回。qa/audio42.mjs 离线测量见 report.json。十段过场采样峰值最高 0.898，密集混合 0.802，跳过后为零。无真机外放结论。

验证资料在 docs/qa42/index.html、verification.txt。npm run build 与 npm test 91 项通过。四种包解压后用 qa/unpack42.mjs 本地试飞，菜单、键鼠、模拟触控、双端通信、旧影院 15 段和新回看通过。预览为五段现场与三段战斗固定步长录制、离线混音，录制后补了三维底图和偏航构图。没有启动云实例、重制 UE 或 Blender 资产、公开部署。历史 UE 包清单仍提示 README.md 与 flight.sh 有改动，未作为本轮新资产发布。

下一轮从首帧和镜头预热开始。qa/profile42.mjs 的 JS 计时显示冷启动 46–64 ms 在 WebGL 同步查询组，重点看 getProgramInfoLog。qa/shadowTrial42.mjs 只构建 build/trial42.html，试验将临时场景的太阳阴影状态与正式绘制对齐，并预编译含公共特效的场景。再执行 node qa/cost42.mjs hotfix 和 node qa/cost42.mjs trial。一次独立 1080p 高档测量，切入帧 JS 中位 41.7 降至 14.3 ms。脚本第 34 帧跳时开销不能忽略。qa/steady42.mjs 按每帧 0.1 秒场景时间连续扫过，第一关预热窗口仍有 50 ms，第四关低档切入两版均 33.3 ms。实验未合入 42.1。先分别做阴影开关与完整场景预热的对照，按质量分支处理直接画布与 HDR，再测低档与连续关卡显存。其后检查手动视角、遮挡、真机发热与低音、弱网丢包及坏图重试。

交付复核（2026-12-30 04:50 本地补记）

百度网盘 /apps/bypy/Stellar Assault 3D/ 选 Stellar-Assault-Alpha42.1-Play.zip，完整解压，Chrome 打开 00-启动游戏.html。另有同版本 Chrome、Web、Handoff 及共用的 Stellar-Assault-Alpha42-Preview.mp4。目录里也留有偏航修正前的 42 三个包。本次没有删除旧文件。五项交付均已完整回读，大小、SHA-256 一致。云端回读的三种可玩包均已在本机启动、从飞行学院进入目击记录并切章退出、重新进入游戏并起飞。回读 Handoff 的 40 张分镜、两张回放图、八段音频全部通过。FFmpeg 完整解码回读视频，音画均为 60 秒。记录见 docs/qa42/cloud.txt、cloud-test.txt、sha256.txt。校验记录在打包后追加，仅在本地保留。

本地 Source 包在 build/source421 解压，链接同一项目已安装的 node_modules 后执行 npm run build，离线 HTML 和 Web 首页与构建产物逐字节相同。复跑 AEGIS 中断和舰队 920 个构图通过。未测试全新环境安装。仅在本地保留源码、历史 UE/Blender 工程和 Chat 包。未发外部群聊，未部署公开站点。

## 2026-12-30 上午 · Alpha 43 · 六秒之后

工程 projects/stellar-assault-3d-alpha43，保留 alpha42 的 42.1 供回退。分支是浏览器版。此次没有启动收费云实例或制作新 UE5 资产。飞书已向原请求人发送 60 秒宣传片拍摄单和 Chat 试玩包。百度网盘私有目录 /apps/bypy/Stellar Assault 3D/ 中的 Stellar-Assault-Alpha43-Play.zip、Web、Chrome 均已完整回读，SHA-256 相同，实际从回读件解压进入战斗。Play 完整解压后双击 00-启动游戏.html。压缩包内 README 首页仍写 42.1，版本认准压缩包和启动说明，交接与源码里的 README 已更新。

### 镜头和时间

- 关一 47 秒、关三 164 秒、关四 47 秒。src/world.js 与 setpiece41.js 把炮台、双星、护航舰放入本关场景，同一架摄影机从跟机角度转向现场，再回跟机位置。移除主线这三处全屏黑遮罩，保留字幕与跳过。开场清理来袭投射物，观察时冻结交战、角色与掉落计时，结束保留至少 1 秒保护。第二和第五关保留焊痕、标记物近景。航迹影院 → 目击记录可单独回看。
- 关三 255 秒入口左下受袭，关四 118 秒出口折断，关五 324 秒出口自组。src/gate43.js 和 slipstream36.js 只替换这三次过门。标准 360 秒战役启用过场、且无正在对决的小首领时，前 5.2 秒至后 0.7 秒保留操作，挡住新波次与小首领入场、推迟敌人开火，走廊内刷新保护。移动建议不是硬碰撞要求。第二关通讯交代改道，没有制作独立分支地图或失败结局。
- src/splice43.js 驱动 14 句现场通信，第三关片内 5.05 秒开始倒放卫星、喷流、冲击碎片。src/reprise43.js 和 echoHull43.js 只改局部舰群的时间。关四两次爆心 151.51 / 157.51 秒，关五 35.12 / 41.12 秒。后者多两次短停。去掉两处穿过舰体的装饰闸门。src/optics.js 增加错行、水平同步带和颜色偏移，舒缓与基础画质不走这层效果。回卷不回滚玩家、任务、判定、联机时钟。
- 录音来自 SoundBible 七项公开素材，详见 docs/SOUND43.md。art/sfx43 包含九个剪辑和来源哈希。src/recordings43.js、score.js、sonic41.js 等负责层叠、声像、密集触发衰减与解码回退。保留游戏原有音色层。forge/voice.mjs 生成 165 条含互斥分支的台词，G43 为新增现场通话，保留文字呈现。
- docs/TRAILER43.md、TRAILER43-cuts.csv、TRAILER43-markers.csv 供剪辑代理执行。主片 60p 共 3600 帧，12 个剪辑段，20 个声画点。用户本轮只要计划，没有输出宣传片。打开 docs/qa43/index.html 可检查 30 帧与 43 秒效果声。画面是脚本选点并合成天空、WebGL 和 HUD，天空裁切有微小差异。复测命令和打包步骤见 HANDOFF-DEEPSEEK.md。

### 复测与下轮起点

- npm test 两轮通过，最终 94 项脚本。20 次过门，8100 次门姿态，16 个投影击点，最小净半径 11。回卷 4078 个采样，3119 个矩阵。qa/pan43.mjs 以 24 Hz 测三机位与三组设置，进出与常规机位夹角四舍五入至 0.000°，最大相邻角度 2.469°。QA 截图发现站体和塔尖挡炮击，抬高侧向机位后复查通过。竖屏的支撑断点也已调整。
- qa/net43.mjs 的真实本机双端确认提示包、主机跳过、双方保护及到期。qa/sky42.mjs 的 503 来自主动模拟异常，80 个采样通过。qa/audio43.mjs 离线混音，护盾两种起音约 7 和 14 ms，10 段过场采样峰不超过 0.899。未做实体手机扬声器、耳机、弱网异机及全流程人工通关。
- 上轮预热实验已纳入。按实际质量、阴影环境和所在场景编译，公用爆炸与材质一起准备。qa/cost43.mjs final 在本机 1080p 高档的单次测量，进入观察镜头为 16.6–16.7 ms，首次进关仍为 83.3–133.3 ms。qa/profile43.mjs 单独插桩，第三、四关首帧 JS 约 113、115 ms，同步 WebGL 查询 62、72 ms。两套数字不可相加，也不代表所有设备帧率。
- 下一轮先在选关停留时按机型和关卡分批预编译飞行材质。快速切关、最低画质、掉帧和编译期间按下开始都要对照测试，避免拖慢机库或污染历史帧。其后测真实飞行路程与偏航靠边时的前景遮挡，尤其高塔和残骸。再考虑让第二关改道成为可操纵的分岔路线，保留六分钟主线时钟。正式发版前请在手机外放和耳机上 A/B 对比护盾与连爆。

### Alpha 43 交付后核对

- Handoff 回读包已在本地解压。qa/review43.mjs 验证 30 张图可解码、两组屏宽无水平溢出、10 个试听按钮、起播和跳转。私有网盘共四个 Alpha43 包，远端校验记录在 docs/qa43/cloud.txt。飞书发出的是 Chat 包和拍摄单，剪辑 CSV 在 Handoff 的 docs 目录。
- 解压 Source 到独立目录，复用本机同版本 node_modules 运行 npm run build，逐个对比离线 HTML 和 build/site，文件一致。打包提示两项旧 UE 归档索引差异，已比对 unreal/README.md 和 flight.sh 均与 alpha42 一致。没有重新执行引擎。测试解压副本与临时页面已移到废纸篓，正式包留在 release 和 build。可执行 python3 qa/release43.py 核对当前交付的八包摘要、音频署名和剪辑帧号。这条记录及该校验脚本留在工作目录。
- 额度记录在收尾期间先后出现两个不同的五小时重置时间，勿把新窗口数值当成这轮旧窗口的余量。下轮按当前账户和同一重置时间重新确认。

### 2026-12-30 10:50 ｜ dsh ｜ Alpha 43.2：音效回退至 Alpha 42.1
- 改了什么：删除 Alpha43.1 新增的 art/sfx43 九段 SoundBible 录音、src/recordings43.js、docs/SOUND43.md、qa/audio43.mjs、forge/sound43.py；把 src/score.js、src/audio.js、src/sonic41.js、src/passage36.js、src/overture.js、src/credits.js 恢复为 Alpha42.1 版本；build.mjs 与 package.py 去掉 sfx43 嵌入/打包，版本/包名改为 43.2
- 为什么：用户认为 Alpha43.1 新选的音效整体不合适，要求先恢复上一版（Alpha42.1）音效；43.1 的非音频内容保留
- 怎么验的：`npm ci` PASS；`npm run build` PASS；`npm test` PASS（全部 72 组）；release HTML 与 src/build 中已无 sfx43/recordings43；旧 qa/audio42.mjs 因本机 Chrome 沙箱未能启动
- 产物：本地 Alpha43.2 源码与构建；未提交/未推送；音效候选试听页在工作区 sfx-candidates-43
- 交接：BGM 仍为 3.75 倍；下一步等用户从候选板选音效，再接入 43.3

### 2026-12-30 11:10 ｜ dsh ｜ Alpha 43.2 音频回退发布与候选音效
- 改了什么：无代码；记录 Alpha 43.2 的 GitHub/百度发布与 CI；候选 14 段试听页在工作区 sfx-candidates-43（未接入游戏）
- 为什么：用户要求先撤回 43.1 的新音效并继续挑选电影级机甲音效
- 怎么验的：GitHub CI 两次 success（52666115307 / 52666124576）；release HTML 中无 sfx43/recordings43；bypy 网盘大小与本地一致：Play 166305196、Chrome 32363893、Web 164698800、Handoff 8879989
- 产物：GitHub main=174032f、tag=v2.0.0-alpha.43.2；百度 /apps/bypy/Stellar Assault 3D/Stellar-Assault-Alpha43.2-*
- 交接：等用户从 14 条候选和 Boom/A Sound Effect/Sonniss 整库中选音效；候选页在 /Users/a123123/.dsh/im/sfx-candidates-43/index.html

## 2026-12-30　Alpha 44.1　六秒之后

- 基线取自 DeepSeek Harness 已回退旧音效的 2dda6f5，工作目录为 projects/stellar-assault-3d-alpha44。未变更其主线和线上部署。
- 联系 Harness 后从候选板取六条 CC0 素材。forge/foley44.py、art/foley44、score、sonic41、splice43 接入机械锁扣、舰体撕裂、倒带失速。保留常规战斗音色。回源见 CREDITS.md。
- transit36、chase、slipstream36、gate43 改过门冲刺、三关伤门和四关残骸。theatre37、world、epoch40、horizon40、route19 改天体纵深、穿模和五关内坍。44.1 修正横屏视线及残骸离场。
- story、rescue22、witness41、splice43 调整危机揭露与现场反应。主线和四结局见 voice/lines.jsonl。build.mjs、main.js 接受三首可选曲，缺曲时沿用旧安排。
- 98 个测试脚本、双画幅 1984 点遮挡检查、离线启动与曲目切换通过。镜头表、预告片测量和复测命令见 docs/qa44/report.md。完整版选 release/Stellar-Assault-Alpha44.1-Play.zip。预告片为 Alpha44-Trailer，另有 44.1 独立坍缩片段。
- 下轮先听三首正式音乐，再实机复查小屏第五关碎片、宽屏第三关门沿和多人偏航。确认新采样听感后再推广到更多事件。未启动 UE5 实例。

## 2026-12-30　Stellar Assault 标志提案 01「破环」　待确认

- 项目希望定稿后统一菜单、图标与宣传用标志。当前仅制作提案，未将新标志写入发行版或线上站点。试装页在 build/brand/Logo-Preview.html，先读 brand/README.md。中英文及组合版共用同一图标，章节名称独立。
- brand/draw.mjs 是矢量绘制源。推荐母版 brand/export/prism/bilingual.svg，小图标 flat/micro.svg。brand/trial.mjs 提供可复用的 withLogo。八个 Chrome 视口通过，竖屏平板已修正按钮与标题相交问题。六秒无声片标 1080p60、360 帧。素材包 release/Stellar-Assault-Identity-01.zip 已随总览、菜单试装和短片发至原请求人的飞书。
- 下次若确认，先核对用户意见，再同步后续主线、预告片、片尾和社交图。项目的 44.1 发行包和先前交接补丁早于本次设计，均不包含本提案。

## 2026-12-30　Alpha 45 / 45.1　机库、救援航道、现场回放与新版预告

- 以 Alpha 44.1 为起点。45.1 为最新可玩版，45 为预告录制基线。交付及重建见 docs/qa45/report.md。保留旧版玩家包，不改线上主线。
- 主页品牌使用 brand/trial.mjs 的 withLogo，随 build.mjs 打入双语「破环」和图标。菜单布局适配横窄屏、竖屏及超宽屏。机库 15 个镜位由 src/hangar45.js 管理，角度、焦距和轮廓光随菜单联动，可打断过渡。首屏直接尝试播放音乐，受浏览器限制时可点空白、按键或触摸唤醒，隐藏页面暂停。
- src/carrier45.js 给第一关大舰安排五次顺向经过，航线净空、六喷口、尾迹和辉光随舰姿态运动。src/setpiece41.js 将受击亮点和局部光照锁到弹头命中时刻。45.1 另收束贯穿后的光束尾部。第四关抬高环舰回卷及炮线 10.5 个场景单位，环形装甲分层，协调自动镜头与拱门净空，保留手动视角。
- 45.1 飞行学院 → 航迹影院 → 现场回放提供五段即时实机片段。复用章节渲染和声音时钟，不影响存档。注意保留原航迹影院与离线兼容。
- 本地回归 npm test、五章视线、分离、音频、存档、离线、双浏览器联机及片尾、机库八视口、终战短采样。qa/space45.mjs 独立开发页累计 8006 帧，可见地形等 54 处粗筛候选逐面复核通过。移动端为模拟。详见 docs/qa45。
- 预告 66 秒，经典曲目《破碎地幔》配实机演出和六秒片标。完整玩家包及高清预告均已百度网盘下载回验。聊天版和 720p 预览、无声菜单实录单独发送。勿将 QA 图片写入材质缓存。
- 后续优先移动端真机、手势与长期性能，检查正片加入更多回放点时的章节时间、飞行距离、回卷事件重置，再接入待补三首曲目。接手前核对 Harness 后续差异，切勿直接覆盖主线。
- 补充验收。离线镜头回看在 docs/qa45/index.html，亦可用独立 Review 包。含机库与五段无声实机采样、十帧命中对照及局部放大慢放。node qa/review45.mjs 从播放器的前进时钟采样，需同时绘制 sky 与 view 两层。运行 node qa/checkReview45.mjs、python3 forge/review45.py 检验与打包。完整离线版八视口布局另测通过。qa/cycle45.mjs 在四种视口下共 684 次快速操作，覆盖九种机体变体。使用本机依赖从 Source 空目录解包重建，离线 HTML 与站点逐项相同。打包比对旧 UE 清单时 README.md 与 flight.sh 为既有差异，本轮未运行 UE 编辑器。

### 2026-12-30 22:20 ｜ dsh ｜ Alpha 45.2：加入三首委约配乐
- 改了什么：把用户补充包中的 `失联之前`、`最后一艘船`、`没有第七秒` WAV 转为 `art/encore/dawn44.mp3`、`encore4.mp3`、`encore5.mp3`（44.1 kHz / 160 kbps，实测约 -17.9 LUFS，峰值约 -5.9 至 -6.8 dBFS）；`src/level41.js` 加入三首响度记录；版本/README/HANDOFF/LEGACY/包名改为 45.2
- 为什么：用户要求按补充包说明加入三首配乐；原始 WAV 保留在工作区 bgm-supplement，不随源码包发布
- 怎么验的：`npm ci` PASS；`npm run build` PASS（Site HTML 16.16 MB / Offline 240 MB）；`npm test` PASS（72 组）；`python3 package.py` PASS；`python3 forge/compact.py` PASS；release HTML 中已有 bgm-dawn44、bgm-encore4、bgm-encore5
- 产物：本地 release/Stellar-Assault-Alpha45.2-Play/Chrome/Web/Handoff/Source/Blender/UE5；Git/Baidu 发布进行中
- 交接：第一关 2:58 切 encore1，第四/五关 3:03 切 encore4/encore5，首领接管优先；保持 44.1 音效回退

### 2026-12-30 23:00 ｜ dsh ｜ Alpha 45.2 BGM 发布收尾
- 改了什么：无代码；补记 BGM 加入后的 GitHub/百度发布与 CI；HANDOFF 更新为已上传状态
- 为什么：用户补充了三首委约配乐，按 Alpha44/45 预留接口接入
- 怎么验的：GitHub CI 两次 success（52767717086 main、52767739206 tag）；bypy 大小与本地一致：Play 178430606、Chrome 36768947、Web 176723718、Handoff 158324387；npm test（72 组）、build、package.py、compact.py 均 PASS
- 产物：GitHub main=ace015c、tag=v2.0.0-alpha.45.2；百度 /apps/bypy/Stellar Assault 3D/Stellar-Assault-Alpha45.2-*；原始 WAV 保留在 /Users/a123123/.dsh/im/bgm-supplement
- 交接：三首配乐文件为 art/encore/dawn44.mp3、encore4.mp3、encore5.mp3；首领/过场/片尾仍优先
