// Lane coordinates stay authoritative for collisions, replay and network play.
// Convert scaled coordinates to world space exactly once at the render boundary.
import { Vector4, Euler, Quaternion } from 'three'
export const bendUniform33 = new Vector4(0, 0, 1, 0)
let bank = 0
export let curved33 = false
export function setRoute33(route) {
  const r = route?.active ? route : null
  bank = r?.bank || 0
  bendUniform33.set(r?.yaw || 0, r?.rise || 0, Math.cos(bank), Math.sin(bank))
  curved33 = !!(bank || bendUniform33.x || bendUniform33.y)
}
export const distance33 = (d) => d * (0.4 + (0.6 * Math.max(0, d)) / (52 + Math.max(0, d)))
export const tangent33 = (d) => 1 - 0.6 * (52 / (52 + Math.max(0, d))) ** 2
export function bend33(v) {
  if (!curved33) return v
  const r = bendUniform33,
    x = v.x,
    y = v.y,
    w = distance33(-v.z)
  v.x = x * r.z - y * r.w + w * r.x
  v.y = x * r.w + y * r.z + w * r.y
  return v
}
const e = new Euler(),
  rotation = new Quaternion()
function slope(d, dx, dy, roll) {
  const r = bendUniform33,
    k = tangent33(d)
  const x = k * r.x + dx * r.z - dy * r.w,
    y = k * r.y + dx * r.w + dy * r.z
  return e.set(Math.atan2(y, Math.hypot(1, x)), -Math.atan(x), bank + roll, 'YXZ')
}
// All player noses share the asymptote of the route centreline. Lane
// offsets and near-field curvature affect positions, never the aiming axis.
export function faceRoute35(m, roll) {
  const { x, y } = bendUniform33
  m.rotation.set(Math.atan2(y, Math.hypot(1, x)), -Math.atan(x), bank + roll, 'YXZ')
}
export function attitude33(m, d, dx, dy, roll = 0) {
  m.rotation.copy(slope(d, dx, dy, roll))
}
export function orient33(m, d, dx, dy) {
  m.quaternion.premultiply(rotation.setFromEuler(slope(d, dx, dy, 0)))
}
export const bendGLSL33 = `
  uniform vec4 lane33;
  vec3 bend33(vec3 p) {
    float d=max(0.,-p.z);
    p.xy=mat2(lane33.z,lane33.w,-lane33.w,lane33.z)*p.xy
         -p.z*(.4+.6*d/(52.+d))*lane33.xy;
    return p;
  }`
