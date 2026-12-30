// Rebuild only the inline JS of a scratch page. Do not touch the shipping page.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
const page=fs.readFileSync('release/Stellar-Assault-3D.html','utf8')
const options={entryPoints:['src/main.js'],bundle:true,write:false,minify:true,format:'iife',legalComments:'inline'}
async function js(opts){
  return (await build(opts)).outputFiles[0].text.replace(/<\/script/gi,'<\\/script')
}
const original=await js(options)
const test=await js({...options,plugins:[{name:'key',setup(b){
  b.onLoad({filter:/setpiece41\.js$/},({path})=>{
    const contents=fs.readFileSync(path,'utf8').replace('return pass.prepare42(group, lens, scene)','sun.castShadow = true; return pass.prepare42(scene, lens, scene)')
    return {contents,loader:'js'}
  })
}}]})
assert(original!==test && page.includes(original))
fs.writeFileSync('build/trial42.html',page.replace(original,()=>test))
