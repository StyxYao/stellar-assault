import assert from 'node:assert/strict'
import * as T from 'three'
import { drone, miniBoss, flagship } from '../src/models.js'
import { poseFleet } from '../src/fleet22.js'
import { hitPaint } from '../src/response.js'

const classes = [0, 1, 1, 2, 2, 3, 1, 3, 2, 0, 2, 3, 2, 1, 2]
const tris = (m) => m.geometry.attributes.position.count / 3
let maximum = 0
for (const [id, kind] of classes.entries()) {
  const source = drone(kind, id)
  const m = source.clone()
  const a = { t: 3, kind, id, fire: 1.2 }
  const aperture = () => m.children[0].morphTargetInfluences[0]
  assert.equal(m.children.length, 2)
  maximum = Math.max(
    maximum,
    m.children.reduce((s, c) => s + tris(c), 0),
  )
  for (const [i, part] of m.children.entries()) {
    const g = part.geometry
    assert.equal(g, source.children[i].geometry)
    assert.equal(g.morphAttributes.position.length, 1)
    assert.ok(g.morphTargetsRelative)
    const delta = g.morphAttributes.position[0]
    assert.equal(delta.count, g.attributes.position.count)
    assert.ok(delta.array.every(Number.isFinite))
    assert.ok(delta.array.some((v) => Math.abs(v) > 0.16))
    g.computeBoundingSphere()
    assert.ok(g.boundingSphere.radius < 3)
  }
  poseFleet(m, a, 0, false, 2)
  assert.ok(aperture() < 0.2)
  a.fire = 0.001
  poseFleet(m, a, 0, false, 2)
  hitPaint(m, { ...a, flash: 0.09 }, false)
  assert.ok(aperture() > 0.83)
  assert.equal(aperture(), m.children[1].morphTargetInfluences[0])
  assert.equal(source.children[1].morphTargetInfluences[0], 0)
  a.fire = 2
  const hold = aperture()
  poseFleet(m, a, 0, false, 2)
  assert.equal(aperture(), hold)
  a.t += 0.12
  poseFleet(m, a, 0, false, 2)
  assert.ok(aperture() < hold * 0.5)
  poseFleet(m, a, 0, true, 2)
  assert.equal(aperture(), 0)
  poseFleet(m, a, 0, false, 0)
  assert.equal(aperture(), 0)
}
assert.ok(maximum < 1700)
let most = 0
for (let id = 9; id <= 14; id++) {
  const m = miniBoss(id)
  let draws = 0,
    count = 0
  m.traverse((o) => {
    if (o.isMesh) {
      draws++
      count += tris(o)
    }
  })
  assert.equal(draws, 6)
  assert.ok(count < 3000)
  most = Math.max(most, count)
  const bounds = new T.Box3().setFromObject(m, true).getSize(new T.Vector3())
  assert.ok(Math.max(...bounds.toArray()) < 3.5)
}
for (let stage = 0; stage < 5; stage++) {
  const source = flagship(stage),
    m = source.clone()
  const pick = (joint, basic) =>
    m.children.find((p) => p.userData.joint === joint && !!p.material.isMeshBasicMaterial === basic)
  const lit = pick(1, true),
    intact = lit.material,
    damaged = pick(2, false),
    metal = damaged.material
  const b = { t: 5, big: true, beam: 0.04, hp: 100, max: 100 }
  poseFleet(m, b, stage, false, 2)
  assert.notEqual(lit.material, intact)
  assert.ok(lit.material.color.r > 2)
  b.beam = 4
  b.hp = 50
  poseFleet(m, b, stage, false, 2)
  assert.equal(lit.material, intact)
  assert.notEqual(damaged.material, metal)
  assert.equal(damaged.material.normalMap, metal.normalMap)
  assert.ok(damaged.material.roughness > metal.roughness)
  assert.equal(source.children[m.children.indexOf(damaged)].material, metal)
  b.hp = 100
  poseFleet(m, b, stage, false, 2)
  assert.equal(damaged.material, metal)
}
console.log(
  'PASS 15 independent wing actuators, 6 articulated sentries, 5 charge and damage palettes. Max raider and sentry triangles',
  maximum,
  most,
)
import {procession,spiral} from '../src/prism.js'
const blueprints=Array.from({length:5},(_,i)=>flagship(i))
const stream=procession(i=>blueprints[i].clone())
for(const [i,m] of stream.children.entries()){
 assert.ok(tris(m)>500)
 assert.ok(m.geometry.attributes.color.count===m.geometry.attributes.position.count)
 assert.ok(blueprints[i].children.some(child=>child.geometry.attributes.uv))
}
for(const q of [0,1,2]){
 spiral(stream,3.1,q,false)
 for(const m of stream.children){
  assert.ok(m.instanceMatrix.array.every(Number.isFinite))
  assert.equal(m.count,[3,6,10][q])
 }
}
console.log('PASS fusion LOD triangles per capital', stream.children.map(tris))
