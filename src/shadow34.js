// Local solar shadow volume. Track the action instead of fitting the entire starfield.
import { PCFShadowMap, Vector3 } from 'three'

const opaque = (m) =>
  !!(
    m?.visible &&
    m.depthWrite &&
    !m.transparent &&
    (m.isMeshStandardMaterial || m.isMeshPhongMaterial || m.isMeshLambertMaterial)
  )
export function solar34(renderer) {
  const dir = new Vector3(),
    saved = new Vector3(),
    target = new Vector3(),
    center = new Vector3()
  const up = new Vector3(0, 1, 0),
    right = new Vector3(),
    vertical = new Vector3()
  renderer.shadowMap.type = PCFShadowMap
  let casters, receivers, lite, profile
  function collect(m) {
    if (!m.isMesh) return
    if (!(Array.isArray(m.material) ? m.material.every(opaque) : opaque(m.material))) {
      m.castShadow = m.receiveShadow = false
      return
    }
    m.receiveShadow = true
    receivers++
    const g = m.geometry
    const verts = (g.index || g.attributes.position)?.count || 0
    // Large instanced city fields can receive a fighter shadow. Keep fine
    // distant greebles out of the depth pass on integrated GPUs.
    m.castShadow =
      !g.isPlaneGeometry &&
      g.type !== 'PlaneGeometry' &&
      (!m.isInstancedMesh || (m.count > 0 && m.count * verts < (lite ? 66000 : 165000)))
    if (m.castShadow) {
      casters++
      if (profile)
        profile.push([
          m.name || m.parent.name || m.geometry.type,
          m.isInstancedMesh ? m.count : 1,
          Math.round(verts / 3),
        ])
    }
  }
  return (world, camera, q, { sun, bay, shadowAim, focusGame: game }) => {
    renderer.shadowMap.enabled = !!(q && sun)
    if (sun) sun.castShadow = renderer.shadowMap.enabled
    if (!renderer.shadowMap.enabled) {
      renderer.render(world, camera)
      return { size: 0, casters: 0, receivers: 0 }
    }
    casters = receivers = 0
    profile = globalThis.qa?.cost34 ? [] : null
    lite = q === 1
    world.traverseVisible(collect)
    const shadow = sun.shadow,
      lens = shadow.camera
    const size = Math.min(renderer.capabilities.maxTextureSize, lite ? 1024 : 2048)
    const boss = game?.boss
    const radius = bay
      ? 3.8
      : shadowAim
        ? Math.min(58, Math.max(9, camera.position.distanceTo(shadowAim) * 1.15))
        : boss
          ? 35
          : 42
    if (shadowAim) center.copy(shadowAim)
    else center.set(0, 0, boss ? -Math.max(17, Math.min(55, boss.z * 0.73)) : -26)
    shadow.mapSize.set(size, size)
    Object.assign(lens, {
      left: -radius,
      right: radius,
      top: radius,
      bottom: -radius,
      near: 1,
      far: 6 * radius,
    })
    lens.updateProjectionMatrix()
    const pitch = (2 * radius) / size
    shadow.normalBias = 0.64 * pitch
    shadow.bias = (-0.17 * pitch) / lens.far
    shadow.radius = lite ? 1.38 : 2.05
    shadow.intensity = bay ? 0.92 : 0.89
    saved.copy(sun.position)
    target.copy(sun.target.position)
    dir.subVectors(saved, target).normalize()
    right.crossVectors(up, dir).normalize()
    vertical.crossVectors(dir, right)
    for (let i = 0; i < 2; i++) {
      const axis = i ? vertical : right
      const d = axis.dot(center)
      center.addScaledVector(axis, Math.round(d / pitch) * pitch - d)
    }
    sun.target.position.copy(center)
    sun.target.updateMatrixWorld()
    sun.position.copy(center).addScaledVector(dir, 3 * radius)
    try {
      renderer.render(world, camera)
      return { size, casters, receivers, radius, profile }
    } finally {
      sun.position.copy(saved)
      sun.target.position.copy(target)
      sun.updateMatrixWorld()
      sun.target.updateMatrixWorld()
    }
  }
}
