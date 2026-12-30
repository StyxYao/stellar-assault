// D2-D5 constants and tiny pure helpers shared by the flight simulation, HUD and QA.
// Legacy 2D values live in classic/src/game/player-state.js, ships.js and phantom.js.
// Anything numeric that had to be rescaled for 3D health is called out below.

export const RUSH_INTERVAL = 7
export const RUSH_PACKS = 7
export const OD_MAX = 100
export const OD_TIME = 5
export const OD_DAMAGE = 1.2
// Legacy VECTOR overdrive cadence (0.033 s) was tuned for 2D volleys; the 3D
// surge cadence already read as "fast fire", so keep that timing for OD.
export const OD_FIRE = 0.082

export const BOMB_START = 3
// VECTOR / AEGIS / PHANTOM stock caps (legacy: 5 / 9 / 6).
export const BOMB_CAP = [5, 9, 6]
// Legacy screen bomb dealt 200 and Force 400 against 2D HP. 3D enemies and
// bosses use roughly 0.4x that scale, so 80 / 160 keeps the same feel.
export const SCREEN_BOMB_DAMAGE = 80
export const SCREEN_BOMB_GRACE = 0.8

export const FORCE_SHIELD_MAX = 36
export const FORCE_SHIELD_COST = 8
export const FORCE_REGEN_DELAY = 1.2
export const FORCE_REGEN = 8.4
export const FORCE_BREAK_TIME = 7.5
export const AEGIS_PURGE_RADIUS = 6.5
export const FORCE_RADIUS = 1.9
// Echo nodes are the 3D finale's sub-targets. Keep screen-clearing effects
// from deleting them so the five-echo fight still has its phase structure.
export const ECHO_AOE = 0.24

export const AEGIS_CHARGE_MAX = 1.3
export const AEGIS_CHARGE_BASE_TIME = 0.5625
export const AEGIS_CHARGE_BASE_DAMAGE = 0.5625 * 1.8 // 1.8x legacy charge base
export const AEGIS_AUTO_RELEASE = 0.08
export const AEGIS_HOLD_MIN = 0.35
export const AEGIS_CHARGE_COOLDOWN = 0.45
export const AEGIS_CHARGE_PROFILES = {
  normal: { kind: 'lance', count: 1, color: 0x9fe8ff, range: 560 },
  spread: { kind: 'fan', count: 5, color: 0xffb36b, range: 1200 },
  laser: { kind: 'beam', count: 1, color: 0xff7ad5, range: 900 },
  missile: { kind: 'swarm', count: 2, color: 0xffd36b, range: 620 },
}

export const PHASE_CAP = 6
export const CLONE_CAP = [2, 1, 4] // quantum / raven / butterfly
export const CLONE_HP = 3
export const CLONE_HP_MAX = 6
export const CLONE_DAMAGE = 0.7
export const CLONE_LIFE = 8
export const CLONE_INVULN = 1
export const OD_CLONES = 5
export const CLONE_FIRE = [0.1, 0.16, 0.08, 0.65]

export const bombCap = (p) => BOMB_CAP[p.type] || 0
export const cloneCap = (p) => CLONE_CAP[p.variant] || 0
export const cloakDuration = (p) => (p.variant === 1 ? 4 : 3)
export const forceShieldMax = (p) => Math.round(FORCE_SHIELD_MAX * (p.skin?.shieldMult || 1))
export const forceRadius = (p) => FORCE_RADIUS * (p.skin?.radiusMult || 1)
export const aegisChargeSeconds = (p) =>
  AEGIS_CHARGE_MAX * AEGIS_CHARGE_BASE_TIME * (p.skin?.chargeTimeMult || 1)
export const aegisReady = (p) => p.charge * aegisChargeSeconds(p) >= AEGIS_HOLD_MIN - 1e-8
export const aegisAction = (p) =>
  p.odT > 0 ? '自动' : p.charging ? (aegisReady(p) ? '释放' : '聚能') : p.chargeQueued ? '待发' : p.chargeHeld ? '松开' : p.aegisCool > 0 ? '冷却' : '蓄力'
// Keep the physical latch and cooldown. An interrupted hold cannot start another shot.
export function cancelAegisCharge(p) {
  p.charge = p.chargeAuto = 0
  p.charging = p.chargeQueued = false
}
export const aegisProgress = p => p.odT > 0 ? 1 : p.charging ? p.charge :
  p.aegisCool > 0 ? Math.max(0, 1 - p.aegisCool / AEGIS_CHARGE_COOLDOWN) : 1
export const aegisPower = (p) => Math.max(1, Math.min(4, Math.ceil((p.level || 1) / 2)))
export const aoeScale = (a) => (a.echo === undefined ? 1 : ECHO_AOE)

// Every old 3D energy/skill source now feeds these multipliers only.
export function pilotDamage(p) {
  return (
    (p.odT > 0 ? OD_DAMAGE : 1) *
    (p.type === 2 && p.cloak > 0 ? 1 + (p.skin?.cloakBuff || 0) : 1) *
    (p.type === 1 && p.postOd > 0 ? 1 + (p.skin?.postOdBuff || 0) : 1)
  )
}

// Reset the D2-D5 combat resources. Called at stage start, every retry path
// and the tutorial step boundary. Does not touch hp, level, weapon or position.
export function resetPilotCombat(p) {
  p.resonance37 = null
  p.recall37 = 0
  p.od = 0
  p.odT = 0
  p.bombs = BOMB_START
  p.shield = p.type === 1 ? forceShieldMax(p) : 0
  p.force = 'attached'
  p.forceT = 0
  p.clones = []
  p.odSpawned = false
  p.cloneHp = p.skin?.cloneHp || CLONE_HP
  p.cloak = 0
  p.charge = 0
  p.charging = false
  p.chargeHeld = false
  p.chargeQueued = false
  p.chargeAuto = 0
  p.aegisCool = 0
  p.nBurstLeft = 0
  p.nBurstT = 0
  p.nBurstDamage = 0
  p.nBurstCount = 0
  p.odShotT = 0
  p.postOd = 0
  p.manual = 0
  p.bombHeld = false
  p.regen = 0
  p.rapid = 0
  p.held = false
  p.beam = null
  p.lance19 = null
  p.laserTick = 0
  p.odLinks = null
  p.odLinkT = 0
  return p
}
