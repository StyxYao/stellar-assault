// Snapshot the same mesh graph used for flight, without HUD, sprites or far LODs.
import { launch } from '../qa/base.mjs'
import { build } from 'esbuild'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
const bundle = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
import * as T from 'three'
import {flagship,core,jet,emitter17} from './src/models.js'
import {articulate} from './src/foundry.js'
window.capture=(i)=>{
 const boss=i<5, model=boss?flagship(i):i===14?emitter17():jet(i-5)
 if(boss){articulate(model,i);if(i===4)model.add(core(i))}
 model.updateMatrixWorld(true)
 const parts=[]
 model.traverseVisible(m=>{
   if(!m.isMesh||m.material.isShaderMaterial)return
   const g=m.geometry, {position:p,color:c}=g.attributes
   const material=m.material, glow=!!material.isMeshBasicMaterial
   const matrix=new T.Matrix4(), v=new T.Vector3(), color=new T.Color()
   const points=[], colors=[], idx=[]
   const unit=boss?100:i===14?12:5
   for(let k=0;k<(m.isInstancedMesh?m.count:1);k++){
     if(m.isInstancedMesh){m.getMatrixAt(k,matrix);matrix.premultiply(m.matrixWorld)}
     else matrix.copy(m.matrixWorld)
     const offset=points.length
     for(let j=0;j<p.count;j++){
        v.fromBufferAttribute(p,j).applyMatrix4(matrix).multiplyScalar(unit)
        points.push([v.x,-v.z,v.y].map(x=>Math.round(x*10000)/10000))
        color.copy(material.color)
        if(c&&material.vertexColors)color.multiply(new T.Color().fromBufferAttribute(c,j))
        colors.push(color.getHex())
     }
     for(let j=0;j<(g.index?.count??p.count);j+=3)
       idx.push([0,1,2].map(l=>offset+(g.index?g.index.getX(j+l):j+l)))
   }
   parts.push({points,colors,idx,glow,joint:m.userData.joint??0})
 })
 return parts
}`,
  },
  bundle: true,
  write: false,
  format: 'iife',
})
const { b, p } = await launch()
try {
  mkdirSync('build/meshes17', { recursive: true })
  await p.evaluate(
    (a) => (window.ASSETS = a),
    Object.fromEntries(
      ['foundry', 'station17', 'armor18'].map((k) => [
        k,
        'data:application/octet-stream;base64,' + readFileSync('art/' + k + '.bin').toString('base64'),
      ]),
    ),
  )
  await p.addScriptTag({ content: bundle.outputFiles[0].text })
  for (let i = 0; i < 15; i++) {
    const name =
      i === 0
        ? 'Station17'
        : i < 5
          ? 'Capital0' + (i + 1)
          : i === 14
            ? 'Emitter17'
            : ['Vector', 'Aegis', 'Phantom'][Math.floor((i - 5) / 3)] + (((i - 5) % 3) + 1)
    const parts = await p.evaluate((j) => window.capture(j), i)
    if (!parts.length) throw Error(name)
    console.log(
      name,
      parts.reduce((a, x) => a + x.idx.length, 0),
    )
    writeFileSync('build/meshes17/' + name + '.json', JSON.stringify(parts))
  }
} finally {
  await b.close()
}
