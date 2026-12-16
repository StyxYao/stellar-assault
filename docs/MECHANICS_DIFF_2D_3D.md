# STELLAR ASSAULT：2D 旧版 → 3D 新版 机制对照

> 目的：找出哪些是 3D 版有意重做、哪些是旧机制缺失、哪些可能是遗漏/文案不同步。  
> 对照基线：  
> 2D 旧版：`legacy/2d` / `legacy/2d-1.0.0-rc.1`（本机 `/Users/a123123/.dsh/im/stellar-assault-repo`）  
> 3D 新版：`main` / `2.0.0-alpha.14`（本机 `/Users/a123123/.dsh/im/stellar-assault-3d-main`）  
> 本文只读分析，没有修改玩法代码。

---

## 0. 一句话结论

3D 版继承的是旧版的**内容骨架**：

```text
5 个关卡/章节
5 个同名 Boss
3 机体 × 3 变体
4 类武器（标准/散射/激光/导弹）
旧版波次与 Boss 数据
```

但运行时战斗系统是**重写的**。目前最明显的差异不是单个数值，而是：

```text
旧版有中 Boss 层 -> 3D 没有
旧版有 Overdrive/炸弹 -> 3D 改成 折时 + 能量技能 + 连击超频
旧版 AEGIS Force/护盾 -> 3D 改成 3 格再生护盾 + 自动蓄力
旧版 PHANTOM 分身 HP/数量/充能 -> 3D 改成 4 秒技能期 + 额外弹道
旧版武器永久切换 -> 3D 武器改为 18 秒临时弹种
旧版 4 回响终章 -> 3D 5 回响终章
旧版 2D 平面机动 -> 3D 增加纵深/突进/翻滚
```

---

## 1. 中 Boss / 小 Boss

### 2D 旧版

旧版每个关卡都有 mid-stage mini boss，不是只放在最后一关。

`src/game/stage-flow.js:91-97` 直接生成：

```text
Stage 1: COORDINATE                 1 个
Stage 2: TOPOLOGY TURRET            1 个
Stage 3: MOBIUS HUNTER              1 个
Stage 4: AXIS CORE                  1 个
Stage 5: 3 对
  COORDINATE + TOPOLOGY TURRET
  MOBIUS HUNTER + AXIS CORE
  RECURSIVE + MIRROR DEFLECTION
```

合计 **10 场 mini boss**，6 种类型。

旧版 mini boss 不只是“大一点的敌人”：

- `src/game/enemies.js:105-169` 有独立技能名和攻击模式
- 会读玩家位置、发射环形/扇形/螺旋弹、激光、延时炸弹
- HP 采用 Boss 总血量比例
- Stage 5 是三对连续 mini，节奏明显
- 小 Boss 存活时，下一波会等待/延迟，阻止波次直接冲过去

### 3D 新版

新版源码中没有旧式 `mini` / `miniPair` 小 Boss 系统。

- `grep -R "mini" src` 没有旧式 mini 波次
- `src/encounters.js` 的 `minor` 只是 Boss 技能参数，不是中 Boss
- 终章有 **5 个回响节点**，但它们是最终 Boss 的组成部分，不是中途小 Boss

所以你的观察“没有小 Boss”是准确的；这不是某个小 Boss 漏了，而是整个 mid-boss 层没有迁进来。

### 决策建议

```text
[ ] 恢复旧版小 Boss 层（每关 1 个 + 第 5 关 3 对）
[ ] 只恢复部分（例如每关 1 个，或只恢复第 5 关 3 对）
[ ] 3D 版明确放弃小 Boss，保持现在的章节/终章结构
```

如果要恢复，不能只把 `MINI_NAMES` 塞回波次；需要补 3D 模型、预警、血条、受击反馈和三种新技能。建议先做一辆 mini，确认它在 3D 镜头下的可读性。

---

## 2. Overdrive、炸弹与技能资源

这是比“小 Boss”更大的差异。

### 2D 旧版：OD + 炸弹是两套系统

旧版：

```text
OD 槽 0 → 100
满 100 自动进入 5 秒 Overdrive
Overdrive 期间：
  - 屏幕弹幕/机体行为变化
  - 武器形态变化
  - 玩家受击判定跳过（无敌）
  - 伤害 +20%
  - 结束后回到普通射击
```

代码证据：

- 充能和触发：`src/game/player-state.js:112-116`
- OD 无敌：`src/game/player-state.js:23`
- OD 伤害：`src/game/player-weapons.js:10`
- VECTOR OD 弹幕：`src/game/player-weapons.js:14-60`
- PHANTOM OD 5 分身：`docs/PHANTOM_MECHANICS.md`
- AEGIS OD 追加射击：`src/game/ships.js:669-677`

旧版还有独立的**炸弹/充能**：

```text
VECTOR：屏幕炸弹，清弹、200 伤害、0.8 秒无敌
AEGIS：炸弹键用于恢复/发射 Force
PHANTOM：炸弹键用 phase charge，进入潜行/分身体系
```

### 3D 新版：没有旧 OD 槽，改成三套独立资源

新版没有 `od` / `odT` / “100 槽 → 5 秒 OD”的旧系统，而是：

#### A. 折时（focus）

```text
focus 0 → 100（共享资源）
满 100 后按 Q / 手柄 Y
敌方、弹幕、航道时钟降到约 32% 速度
持续约 2.35 秒
己方操控和射击保持正常速度
```

- `src/sim.js:844-862`
- 双人共享 `this.focus`
- 开局 `focus = 100`（`src/sim.js:169`）
- 旧 OD 是每名玩家自己的状态，且开局是 0

#### B. 技能（energy）

三名机体各有一个技能，消耗 100 能量：

```text
VECTOR  僚机轰炸  (cast 1.0 秒)
AEGIS   力场脉冲  (cast 3.4 秒)
PHANTOM 幻影潜行  (cast 4.0 秒)
```

- `src/sim.js:28`
- `src/sim.js:728-749`
- 开局 `energy = 100`
- 技能期间有 `grace` 无敌
- VECTOR/AEGIS 释放时清空敌方子弹并对全场造成伤害
- PHANTOM 不造成全场伤害，转为潜行/分身期

#### C. 连击超频（surge）

```text
每 5 连击：
  - surge = 2.45 秒
  - 射速大幅提高
  - 每名队员 +12 能量
  - 共振线圈额外加 focus
```

新版代码里这个事件仍叫：

```js
this.event('overdrive', a)
```

但它是**连击超频**，不是旧版的 OD 弹幕系统。

### 关键差异

| 项目 | 2D 旧版 | 3D 新版 |
|---|---|---|
| OD/爆发槽 | 0–100，满后 5 秒 | 无旧 OD 槽 |
| 爆发触发 | 自动满槽 | 折时手动、技能手动、连击超频自动 |
| 受击保护 | OD 期间无敌 | 技能 cast 有 grace；折时不一定有 |
| 武器变化 | OD 专属弹幕/激光/分身 | 无旧 OD 弹幕 |
| 炸弹库存 | VECTOR/AEGIS/PHANTOM 独立 | 无炸弹库存，统一能量技能 |
| 双人资源 | 旧版是玩家个体字段 | 折时明确为队伍共享 |
| 开局资源 | OD 0、炸弹 3、技能按机体 | focus 100、energy 100 |

### 决策建议

```text
[ ] 保留新版：折时 + 能量技能 + 连击超频，不恢复旧 OD
[ ] 恢复旧 OD，但替换掉折时/技能中的一套，避免三种爆发叠加
[ ] 恢复旧 OD，同时保留新版系统，重新做资源平衡
[ ] 只恢复 VECTOR/PHANTOM 的 OD 特色，不恢复全量
```

我不建议直接把旧 OD 和新的 focus、skill、surge **四套同时叠加**。现在已经有三个主动/半主动爆发来源，再叠加旧 OD 会让资源、无敌帧、Boss 时长和双人平衡一起失控。

---

## 3. 三架战机

### 3.1 VECTOR

**2D 旧版**

```text
- 初始炸弹 3（上限 5）
- 炸弹：清弹 + 200 伤害 + 0.8 秒无敌
- D 升级僚机，最多 4 架
- 僚机只加火力，不挡弹
- 武器：标准/散射/激光/导弹
- 有 OD 专属弹幕
```

**3D 新版**

```text
- 无炸弹库存
- 火力升级 level 1–8
- 僚机数量随 level 增加（2 架一级跳）
- 技能：僚机轰炸（1 秒）
  - 清空敌方子弹
  - 全场敌人 55 伤害
  - 技能期间 VECTOR 自身伤害 ×2
- 有标准自动锁定/追踪式射击
- 没有旧版 OD 专属弹幕
```

**确认到的文案/数值不一致**

新版仍继承旧版 `SHIP_SKINS` 的说明：

```text
STARFALL WING：+1 SHOT，+20% DAMAGE
ABYSS BLADE：+2 SHOT，+40% DAMAGE
```

但新版实际伤害乘数是：

```js
[1, 0.87, 0.76][p.variant]
```

也就是：

```text
第 1 变体：1.00
第 2 变体：0.87
第 3 变体：0.76
```

同时第 2/3 变体确实多子弹，但“+20% / +40% damage”与代码方向相反。  
这可能是重平衡，也可能是迁移时漏改；**需要优先确认**。

---

### 3.2 AEGIS

**2D 旧版**

```text
- Force 60 HP 护盾
- 护盾受击消耗，1.2 秒后回充，14/秒
- 护盾破：7.5 秒
- Force 可附着/分离/回收
- 炸弹可用于恢复/发射 Force
- 蓄力炮有 4 种武器形态：
  normal / spread / laser / missile
- 蓄力基础伤害 ×1.8
```

**3D 新版**

```text
- 没有 60 HP Force 对象
- barrier 格数 = round(3 × shieldMult)
  - 默认 3 格
  - 每 3.8 秒恢复 1 格
- 自动蓄力，约 2.2 秒
- 按住 C 保留满蓄力，松开释放
- 蓄力伤害为固定 16 × chargeDamageMult
- 技能：力场脉冲（3.4 秒）
  - 清空敌方子弹
  - 全场 27 伤害
- 有 barrier 护盾视觉，但没有旧版 Force 抛出/回收/破裂时长
```

**确认到的文案不一致**

旧皮肤数据仍写：

```text
SHIELD 60
FORCE DMG 400
```

但新版运行时只使用 barrier 格数，没有 60 HP 护盾，也没有旧版 `FORCE DMG 400` 的 Force 对象。  
这不是“手感不同”，而是 **UI 文案还在描述旧系统**，应优先修正或恢复旧系统。

---

### 3.3 PHANTOM

**2D 旧版**

```text
- 无僚机、无普通炸弹
- 炸弹/技能键用 phase charge
- phase charge 3 起，上限 6
- 潜行 3 秒（RAVEN 4 秒）
- 潜行期间无敌/半透明
- 分身：
  - HP 3，可升到 6
  - 数量上限：Quantum 2 / Butterfly 4 / Raven 1
  - 伤害为玩家基础伤害 70%
  - 会自主瞄准/开火
- 旧 OD 期间额外 5 个无敌分身
  - 随机武器
  - 等级跟随玩家
  - 本体不使用 VECTOR OD 弹幕
```

**3D 新版**

```text
- 无 phase charge 库存
- 技能：幻影潜行（4 秒）
- 技能期间：
  - 隐身的 grace
  - 根据变体产生额外分身弹道（2/1/4）
  - 潜行伤害加成：1 + cloakBuff × 0.7
- 没有分身 HP、分身数量上限、分身充能
- 没有旧 OD 5 分身
```

**确认到的文案不一致**

新版皮肤说明仍保留：

```text
CLONE HP 3→6
CAP 2 / 4 / 1
```

但新版运行时的分身是技能期的弹道/表现，不存在旧版 clone HP/cap/phase charge 系统。  
这很可能是你感觉“PHANTOM 技能/子弹效果有出入”的直接原因之一。

---

## 4. 子弹与武器效果

### 2D 旧版

```text
N 标准：直线弹，2–7 发（随 specialPower）
S 散射：3–9 发扇形
L 激光：持续光束，有 OD 折射链版本
M 导弹：2–5 发追踪导弹
```

特点：

- 武器是**永久切换**，不自动过期
- 旧版 OD 会改变四种武器的弹幕形态
- 旧版 AEGIS 蓄力按当前武器变换形态
- 旧版激光是持续光束；OD 激光有链式折射
- 旧版导弹追踪，但没有新版这种范围溅射
- 旧版普通射击不依赖目标锁定框
- 旧版有爆炸/清屏炸弹

### 3D 新版

```text
标准：自动锁定目标，弹道向目标修正
散射：扇形，18 秒临时弹种
激光：贯穿弹，不是持续光束；最多贯穿 1 个普通敌人，穿透后伤害 ×0.71
导弹：追踪齐射，命中后对附近敌人 39% 范围伤害
```

代码证据：

- `src/sim.js:752-799` 生成四类弹
- `src/sim.js:1009-1022` 激光穿透/导弹溅射
- `src/sim.js:664-665` 弹药倒计时，归零回标准
- `src/sim.js:1052-1056` 拾取后 `ammo = 18`
- `src/sim.js:964-973` 所有非敌弹都会向 `target` 修正

### 关键差异

| 项目 | 2D 旧版 | 3D 新版 |
|---|---|---|
| 武器持续时间 | 永久 | 18 秒，切换重置 |
| 标准弹 | 直线 | 自动锁定/弹道修正 |
| 激光 | 持续光束 | 贯穿弹 |
| 激光 OD | 链式折射 | 无 |
| 导弹 | 追踪 | 追踪 + 范围溅射 |
| AEGIS 蓄力 | 4 种武器形态 | 固定蓄力弹 |
| OD 弹幕 | 有 | 无 |
| 拾取武器 | N/S/L/M 永久切换 | 临时 18 秒 |

---

## 5. 成长、生命、检查点

### 2D 旧版

```text
生命 3
1UP 可加命
炸弹 3
specialPower 1–4
powerXp 升级
options / wingman 最多 4
AEGIS Force / PHANTOM clone 独立成长
Stage Select 选择已解锁关卡
失败从关卡/战役重新开始
```

### 3D 新版

```text
没有独立 lives 数值：
  - 机体 HP
  - 全员 HP 归零才 lost
  - AEGIS 有 barrier 格
level 1–8 火力
保留 check-point：
  - 章节内检查点
  - 关闭页面后可 continue
  - 章首 resume
每章结束有模块升级：
  - 火控升级
  - 纳米修复
  - 超频核心
  - 共振线圈
```

代码证据：

- `src/sim.js:525-527` 全员 HP 归零才 lost
- `src/main.js:1054-1055` checkpoint
- `src/main.js:680-700` 章节模块
- `src/main.js:854` 解锁下一章节

### 关键差异

- 旧版是“命数 + 炸弹 +  Permanent 武器 + Stage Select”
- 新版是“机体 HP + 每章检查点 + 临时弹种 + 模块升级”
- 新版没有旧版 1UP 命数体系
- 新版没有旧版炸弹，爆发由 energy/skill/focus 承担
- 新版关卡选择/继续逻辑与旧版不同

---

## 6. Boss 与终章

### 相同

5 个 Boss 名字继承旧版：

```text
VOID SOVEREIGN
ABYSS DEVOURER
STAR BEHEMOTH
SERAPHIC WINGS
CHRONOS ECHO
```

### 不同

**旧版**

- 5 关，每关有小 Boss
- 终章第 5 关从 `startBossFusion()` 进入 **FOUR ECHOES** 融合
- 有旧版阶段阈值/终极技/旧 BulletML 模式
- 旧版通关后 finale → 结果 → cast

**新版**

- 5 章，每章 6 个航段
- 没有中 Boss
- 第 5 关先打 Chronos Echo，再进入裂隙
- 终章有 **5 个回响节点**，最后融合为分形 Boss
- `encounters.js:292` 的 `guard: fused ? 5 : 0` / 5 个 node
- 以 3D 的 `bossPattern`/`encounters` 重写，不用旧 BulletML

旧版是 **4 echoes**，新版是 **5 echoes**；这是终章结构变化，不应把新版 5 个 node 误认为旧版小 Boss。

### Boss 耐久

最近 Hermes 的改动：

```text
战役 BOSS 目标时长 30–60 秒
连战 BOSS 目标时长 30–60 秒
```

这是按用户要求做的平衡调整，不是旧版怪物数据原样。  
因此旧版 Boss 血量、新版 Boss 血量不能直接按数字对照。

---

## 7. 模式与功能

### 旧版模式

```text
LOCAL SOLO
LOCAL CO-OP
LAN CO-OP
```

旧版 `src/app/modes.js` 里的 `BOSS RUSH` 只是合同定义，`available: false`，没有真正实现。

### 新版模式

```text
五章战役
首领连战（Boss Rush，已实现）
飞行学院
  - 基础试飞
  - 光痕试飞
  - 终章演练
航迹影院（10 段/68 镜）
日冕航线（独立自由飞行）
本地双人
LAN 双人
```

所以新版并不是“少了模式”，而是：

- 删/弱化了旧版 Stage Select 式的 5 关选择
- 新增了 Boss Rush、学院、影院、日冕航线
- 旧版原计划但未实现的 Boss Rush，新版补上了

---

## 8. 3D 新增、旧版没有的操作

这部分不算“旧机制丢失”，但会明显改变手感：

```text
纵深 z 轴
R/F 前后移动
E 突进
Shift 翻滚 + 完美规避
折时（Q）
技能（空格）
自动锁定/目标框
3D 镜头切换
```

旧版是 2D 平面纵向射击；新版加入了深度控制与闪避动作。  
如果你觉得“旧版的味道变了”，这部分与技能/OD 改动一样重要。

---

## 9. 共同点总结

这些是保留的：

```text
5 个关卡/章节与 5 个 Boss 名字
3 机体 × 3 变体
4 类武器骨架
旧版波次/Boss 数据作为内容基础
本地双人
LAN
同一套 BGM/关卡音乐顺序
同类威胁/首领/救援/护航等叙事素材
```

这些是重新实现的：

```text
战斗模拟
武器弹道与命中
Boss 模式
成长/资源
技能/爆发
3D 镜头与操作
终章回响结构
存档/检查点
```

---

## 10. 建议的优先级（不是最终决定）

### 第一优先：确认是不是漏迁

这些看起来像“旧系统还在文案里，但运行时已经换掉”：

1. **AEGIS**：皮肤文案仍写 `SHIELD 60 / FORCE DMG 400`，运行时是 3 格 barrier + 力场脉冲
2. **PHANTOM**：皮肤文案仍写 `CLONE HP / CAP`，运行时没有 clone HP/cap
3. **VECTOR**：皮肤文案仍写 +20%/+40% 伤害，运行时是 1 / 0.87 / 0.76

这三项建议先定性：  
**保留新机制就更新文案；想恢复旧机制就补运行时代码。**

### 第二优先：玩家能直接感知的缺失

```text
[ ] 小 Boss 层
[ ] 旧 OD（以及 VECTOR/PHANTOM 的 OD 弹幕/分身）
[ ] AEGIS Force 与 60 HP 护盾
[ ] PHANTOM phase charge / clone HP / clone cap
[ ] VECTOR 屏幕炸弹
[ ] 旧武器永久切换
[ ] 旧激光持续光束
[ ] 旧 4 回响终章
```

### 第三优先：可保留的新版增补

```text
[ ] Boss Rush
[ ] 日冕航线
[ ] 飞行学院
[ ] 航迹影院
[ ] 3D 纵深/突进/翻滚
[ ] 章节 checkpoint + 模块升级
[ ] 自动锁定
```

---

## 11. 我的初步建议

不建议直接“把旧版整套搬回来”。3D 版目前已经形成一套新的操作和爆发节奏，直接叠加旧 OD/炸弹/Force/分身会同时影响：

- Boss 时长
- 无敌来源
- 双人共享资源
- 武器持久性
- 最终章节奏

更稳的顺序是：

1. 先确认并修正 **AEGIS/PHANTOM/VECTOR 的文案与实际不一致**；
2. 决定 **Boss Rush/日冕/学院/影院** 这些新版增补是否保留；
3. 再决定 **小 Boss、OD、Force、分身、旧武器** 哪些要恢复；
4. 恢复一项就补一项回归测试，不同时重做多个系统。

---

## 12. 证据索引

### 2D 旧版

```text
src/game/stage-flow.js:91-97        mini boss 波次
src/game/enemies.js:105-169         mini boss 技能
src/game/player-state.js:1-160      炸弹/拾取/生命/成长
src/game/player-state.js:112-116    OD 充能触发
src/game/player-weapons.js:10      OD 伤害
src/game/player-weapons.js:14-60   OD 弹幕
src/game/ships.js:3-49             VECTOR/AEGIS/PHANTOM 定义
src/game/ships.js:669-677          AEGIS OD
docs/PHANTOM_MECHANICS.md           PHANTOM 潜行/分身/OD
```

### 3D 新版

```text
src/sim.js:28                      技能名称
src/sim.js:92-125                  机体初始状态
src/sim.js:664-665                 临时弹种倒计时
src/sim.js:728-749                 技能释放
src/sim.js:752-799                 四类武器
src/sim.js:844-862                 折时/共享 focus
src/sim.js:964-973                 自动锁定
src/sim.js:1009-1022               激光穿透/导弹溅射
src/sim.js:1052-1056               武器拾取 18 秒
src/encounters.js:235-320          终章 5 回响
src/heritage.js:9-23               旧皮肤数据
src/heritage.js:159                5 Boss 名称
src/main.js:175                    五章战役/首领连战
src/main.js:1054-1055              检查点
```

---

## 13. 给用户的决策模板

可以直接在这个表里填：

| ID | 机制 | 2D 旧版 | 3D 新版 | 建议 | 你的决定 |
|---|---|---|---|---|---|
| D1 | 小 Boss | 10 场 / 6 型 | 无 | 先确认是否恢复 |  |
| D2 | 旧 OD | 0→100 / 5s / 弹幕 | 无，改为 focus/skill/surge | 三选一 |  |
| D3 | VECTOR 炸弹 | 清屏 200 | 技能清屏 55 + 2x | 确认 |  |
| D4 | AEGIS Force | 60 HP / 破裂 / 4 蓄力形态 | 3 格 barrier / 自动蓄力 / 力场脉冲 | 文案先修 |  |
| D5 | PHANTOM 分身 | HP / cap / phase charge | 4s 技能 + 额外弹道 | 文案先修 |  |
| D6 | 武器持续 | 永久 | 18 秒 | 确认 |  |
| D7 | 激光 | 持续光束/OD 折射 | 贯穿弹 | 确认 |  |
| D8 | 导弹 | 追踪 | 追踪 + 范围溅射 | 确认 |  |
| D9 | 终章 | 4 echoes | 5 echoes | 确认 |  |
| D10 | 3D 操作 | 2D 平面 | 纵深/突进/翻滚/折时 | 保留 |  |
| D11 | Boss Rush/日冕/学院/影院 | 无/未实现 | 已实现 | 保留 |  |
| D12 | 检查点/模块 | 无 | 章节检查点 + 模块 | 保留 |  |

---

## 14. 结论

```text
不是“3D 版少了几个小 Boss”这么简单：

旧版：2D 平面 + 小 Boss + OD + 炸弹 + 永久武器 + 4 echoes
新版：3D 纵深 + 无小 Boss + focus/skill/surge + 临时弹种 + 5 echoes
```

最影响“旧版味道”的五项是：

```text
1. 没有小 Boss
2. 没有旧 OD/炸弹
3. AEGIS 没有 Force、护盾变成 3 格
4. PHANTOM 没有 clone HP/cap/phase charge
5. 武器从永久变成 18 秒临时弹种
```

建议先决定这五项，其余数值/文案差异再逐项处理。
