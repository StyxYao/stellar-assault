import {Euler, Quaternion, Vector3} from 'three'

// Azimuth / elevation / roll / dolly / lens / silhouette / rim hue.
// The orbit pivots on the ship, retaining room on the left for controls.
const views = {
 menu:      [0,0,0,9,42,0,0x99dfff],
 school:   [-.42,.33,-.13,8.7,39,.12,0x83faff],
 drills:   [-1.14,-.15,.09,8.1,38,.22,0x82dfff],
 archive:  [1.35,-.23,.18,8.4,36,.88,0xffb365],
 guide:    [.22,.72,-.55,9.2,40,.13,0x5fe8ff],
 options:  [-1.16,.14,.08,7.65,38,.22,0x71cbff],
 access:   [-.62,-.32,-.18,8.5,40,.28,0x89eeff],
 keys:     [.37,-.49,.26,8.65,38,.29,0x8bd6ff],
 gallery:  [1.9,.27,-.22,8.45,39,.52,0xffac65],
 dispatch: [-1.86,.08,.16,8.7,38,.68,0x8dedff],
 files:    [.74,.45,.54,8.55,39,.39,0x98b5ff],
 trace:    [1.47,.36,.12,8.15,39,.58,0xa7baff],
 orbitInfo:[.88,-.26,.26,8.76,40,.49,0xffd691],
 rush:     [-.63,.25,.22,8.4,41,.3,0xff946e],
 duo:      [.38,-.29,.06,8.8,41,.26,0x9fc8ff],
}
export function hangarDirector(){
 const offset=new Vector3(), orbit=new Quaternion(), euler=new Euler()
 const v=views.menu.slice(), from=v.slice()
 let key='', progress=1, heading=0, crop=0, startCrop=0
 const startColor=new Vector3(), endColor=new Vector3()
 return (name,dt,t,calm,camera,hero,sun,edge,world,sky)=>{
   const a=camera.aspect, portrait=a<1.06
   if(!views[name]) name='menu'
   if(key!==name){
     for(let i=0;i<6;i++) from[i]=v[i]
     heading=Math.atan2(Math.sin(views[name][0]-from[0]),Math.cos(views[name][0]-from[0]))
     startCrop=crop
     startColor.set(edge.color.r,edge.color.g,edge.color.b)
     edge.color.setHex(views[name][6])
     endColor.set(edge.color.r,edge.color.g,edge.color.b)
     progress=key?0:1
     key=name
   }
   progress=calm?1:Math.min(1,progress+Math.max(0,dt)/.84)
   const u=progress**3*(10+progress*(6*progress-15)), shot=views[name]
   for(let i=0;i<6;i++) v[i]=from[i]+u*(i?shot[i]-from[i]:heading)
   if(progress===1) v[0]=shot[0]
   const move=4*u*(1-u), sub=!['menu','rush','duo'].includes(name)
   crop=startCrop+u*(Number(sub)-startCrop)
   const drift=calm?0:Math.sin(t*.8)*.11
   camera.fov=v[4]+move*1.8
   const radius=v[3]+.64*move, lens=radius*Math.tan(camera.fov*Math.PI/360)/3.455
   // Film-plane offsets: ship clears the text, including on a portrait phone.
   const x=portrait?-.76*a:a*1.38
   const slide=portrait?0:Math.min(.43,Math.max(0,1.65-a)*.7)
   hero.position.set(x,portrait?1.35:1.01+drift,0)
   orbit.setFromEuler(euler.set(v[1],v[0],v[2],'YXZ'))
   offset.set(-(x+slide*crop)*lens,-(portrait?1.35+.91*crop:.21+(.8+drift)*(1-crop))*lens,radius)
   camera.position.copy(hero.position).add(offset.applyQuaternion(orbit))
   camera.quaternion.copy(orbit)
   const shadow=v[5]
   sun.userData.shade45=shadow
   world.environmentIntensity=.57-.48*shadow
   edge.intensity=3.25+shadow*1.25
   edge.color.setRGB(startColor.x+(endColor.x-startColor.x)*u,startColor.y+(endColor.y-startColor.y)*u,startColor.z+(endColor.z-startColor.z)*u)
   edge.position.set(-4,3,-5).applyQuaternion(orbit).add(hero.position)
   sky.style.transform='scale(1.12) translate('+((calm?0:Math.sin(t*.15)*1.7)-Math.sin(v[0])*2.7)+'%,'+v[1]*3+'%)'
 }
}
