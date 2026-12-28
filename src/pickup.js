// The pilot switch affects only modules which would change the current weapon.
// Mission items, stock and upgrades retain their normal collection behaviour.
export const modules = ['rail', 'spread', 'laser', 'missile']
export const isAmmo = a => modules.includes(a.kind)
export function swapsWeapon(p, a) {
  const next = modules.indexOf(a.kind)
  return next >= 0 && next !== (p.weapon || 0)
}
export function canTake(p, a) {
  return (a.supplySlot == null || a.supplySlot === p.slot) && !(p.weaponLock && swapsWeapon(p, a))
}
export function magnetRange(p, a) {
  if (!canTake(p, a)) return 0
  if (isAmmo(a)) return 2.1
  if (a.supplySlot != null) return 20
  return a.kind === 'repair' ? 5.2 : 3.34
}
export function catchRadius(p, a, base) {
  return swapsWeapon(p, a) ? 1.12 : base
}
