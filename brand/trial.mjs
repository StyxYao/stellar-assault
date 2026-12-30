// Imported by build.mjs. Direct execution also emits a local check page for the compact build.
import fs from 'node:fs'
import assert from 'node:assert/strict'
const uri=k=>'data:image/svg+xml;base64,'+fs.readFileSync('brand/export/'+k+'.svg').toString('base64')
export function withLogo(source,variant='bilingual'){
 if(source.includes('class="sa-title"')) return source
 assert.ok(['bilingual','en','zh'].includes(variant))
 const marks=[
  ['<link rel="icon" href="data:,">','<link rel="icon" type="image/svg+xml" href="'+uri('flat/micro')+'">'],
  ['</style>','\n'+fs.readFileSync('brand/menu.css','utf8')+'</style>'],
  [/<div class="brand"><i class="mark"><\/i> [^<]*<\/div>/,'<div class="brand"><i class="signal"></i>无名质量<small>NAMELESS MASS</small></div>'],
  [/<h1>STELLAR<br><span>ASSAULT<\/span><\/h1><div class="sub">[^<]*<\/div>/,'<h1 class="sa-title"><img alt="星海强袭 · Stellar Assault" src="'+uri('prism/'+variant)+'"></h1><div class="sub sa-caption">一千二百人困在同样的六秒里。</div>']]
 for (const [needle,value] of marks){
   const next=source.replace(needle,()=>value)
   assert.notEqual(next===source,true,'Title or layout changed, update the trial selectors')
   source=next
 }
 return source
}
if(process.argv[1]?.endsWith('/trial.mjs')){
 fs.mkdirSync('build/brand',{recursive:true})
 fs.writeFileSync('build/brand/Logo-Preview.html',withLogo(fs.readFileSync('build/Chat.html','utf8')))
}
