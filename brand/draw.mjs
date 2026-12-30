// Stellar Assault / 星海强袭 — path masters, units are design coordinates.
// No text nodes or installed fonts are needed to render a mark.
import fs from 'node:fs'
const folder='brand/export'
const save=(name,text)=>{fs.mkdirSync(folder+'/'+name.split('/')[0],{recursive:true});fs.writeFileSync(folder+'/'+name+'.svg',text)}
const e={
S:[109,'M20 0H111L98 20H30L25 25V34L30 39H92L107 54V82L89 100H-1L12 79H78L82 75V65L77 60H16L0 44V20Z'],
T:[111,'M0 0H112L99 22H68V100H42V22H0Z'],
E:[102,'M0 0H104L91 21H0ZM0 39H92L81 59H26V79H103L90 100H0Z'],
L:[93,'M0 0H27V78H97L83 100H0Z'],
A:[132,'M-2 100L53 0H81L136 100H106L68 25L44 73H83L94 93H34L30 100Z'],
R:[112,'M0 0H92L109 17V49L93 65H82L116 100H82L32 46H78L83 41V26L78 21H26V100H0Z'],
U:[110,'M0 0H26V72L33 79H77L84 72V0H110V80L90 100H20L0 80Z']}
// Optical spacing is controlled independently for each pair.
function roman(s,width,spacing=8) {
 let x=0,m=''
 for(const [i,k] of Array.from(s).entries()){
  const [w,d]=e[k]
  if(i)x+=spacing+(spacing>15?({LT:-24,LA:-7,AS:-5,SA:-7}[s[i-1]+k]||0):({LA:-7,LT:-30,TA:-14,AR:1,SS:0,SA:-2,AS:1,ST:0,AU:-3}[s[i-1]+k]||0))
  m+='<path transform="translate('+x+' 0)" d="'+d+'"/>'
  x+=w
 }
 return '<g transform="scale('+((width-21)/x).toFixed(6)+' 1) translate(20 0) skewX(-11.31)">'+m+'</g>'
}
const han=[
 // 星
 'M6 0H119V30L110 39H6ZM24 9V15H101V9ZM24 24V30H101V24Z M16 43H34L30 50H53V43H72V50H119L112 62H72V69H114L107 80H72V87H124L116 100H0V87H53V80H13V69H53V62H23L20 66H0Z',
 // 海
 'M0 0H18L29 19H11ZM0 28H17L27 46H10ZM13 54H29L14 100H-2Z M47 0H66L62 6H128L120 18H55L51 22H31Z M43 25H119L117 48H127L125 60H116L115 74H123L121 86H114L113 93L105 100H78L72 90H96L97 86H31L35 60H32L33 48H37L40 29Z M57 36L55 48H71L65 38H81L88 48H100L101 36Z M53 60L51 74H69L62 63H79L86 74H98L99 60Z',
 // 强
 'M0 0H44V39H19L18 49H44L41 91L32 100H4L0 87H24L26 62H0L4 26H27V13H0Z M50 0H123V28L116 35H95V41H124V77H95V87L106 86L104 81H120L129 100H111L110 97L46 101V88L78 87V77H49V41H78V35H50Z M67 12V23H106V12Z M65 53V65H78V53Z M95 53V65H108V53Z',
 // 袭
 'M0 9H34L40 0H61L55 9H90L84 0H104L111 9H126L120 20H79V28L94 23H117L89 35H109L112 30H127L121 45H70L62 39V20H49L29 46H5L28 20H0Z M47 44H69L75 51H127L119 63H86L96 74L105 67H126L105 82L128 100H100L65 63H58L44 75V86L70 81L80 92L25 101V85H0L34 63H0V51H52Z'
]
function chinese(width){
 const body=han.map((d,i)=>'<path fill-rule="evenodd" transform="translate('+(i*137)+' 0)" d="'+d+'"/>').join('')
 return '<g transform="scale('+((width-21)/538).toFixed(6)+' 1) translate(20 0) skewX(-11.31)">'+body+'</g>'
}
const paints={
 prism:['url(#ice)','url(#jet)','#79edff'],
 flat:['#f5faff','#37d6fc','#37d6fc'],white:['#fff','#fff','#fff'],black:['#000','#000','#000'],light:['#081c36','#006ab1','#006ab1']}
const gradient='<defs><linearGradient id="ice" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#cfeaff"/><stop offset=".12" stop-color="#ffffff"/><stop offset=".48" stop-color="#f1f8ff"/><stop offset=".52" stop-color="#c2daef"/><stop offset=".82" stop-color="#96b8dd"/><stop offset="1" stop-color="#eefaff"/></linearGradient><linearGradient id="jet" x1="0" y1="0" x2=".2" y2="1"><stop stop-color="#baffff"/><stop offset=".35" stop-color="#4ceaff"/><stop offset="1" stop-color="#0087fa"/></linearGradient></defs>'
function icon(p,small=false) {
 const [fg,beam,star]=p
 const halves=(d,color)=>'<g fill="'+color+'"><path d="'+d+'"/><path transform="translate(220 0) scale(-1 1)" d="'+d+'"/></g>'
 // The silhouette crosses the gate. All light in the fuselage is knocked out.
 const arc=small?'M85 10A99 99 0 0 0 13 127L32 106A79 79 0 0 1 77 35Z M38 171A99 99 0 0 0 89 204L85 182L58 161Z':
 'M89 12A96 96 0 0 0 15 123L29 108A87 87 0 0 1 82 29Z M33 163A96 96 0 0 0 96 201L91 187A85 85 0 0 1 47 157Z'
 const nose=small?'M110 0L151 100L220 169L128 131L110 178L92 131L0 169L69 100Z M110 57L102 93L76 105L102 110L110 139L118 110L144 105L118 93Z':
 'M110 0L141 83L219 164L127 124L110 173L93 124L1 164L79 83Z M110 48L103 90L65 107L103 105L110 142L117 105L155 107L117 90Z'
 return halves(arc,beam)+'<path fill="'+fg+'" fill-rule="evenodd" d="'+nose+'"/>'+
 (small?'':halves('M72 73L62 91L7 138Z M53 150L88 135L96 169Z',fg))+
 '<path fill="'+beam+'" d="M101 169L110 193L119 169L110 220Z"/>'
}
const group=(content,x,y,scale=1,fill='')=>'<g transform="translate('+x+' '+y+') scale('+scale+')"'+(fill?' fill="'+fill+'"':'')+'>'+content+'</g>'
function svg(name,w,h,inner,pad=3){
 return '<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="'+name+'" width="'+(w+pad*2)+'" height="'+(h+pad*2)+'" viewBox="'+[-pad,-pad,w+pad*2,h+pad*2].join(' ')+'">'+(inner.includes('url(')?gradient:'')+inner+'</svg>'
}
for(const [style,p] of Object.entries(paints)){
 const put=(id,w,h,inner,label='星海强袭 · Stellar Assault')=>save(style+'/'+id,svg(label,w,h,inner))
 const [ink,beam,star]=p
 put('symbol',220,220,icon(p))
 put('micro',220,220,icon(p,true))
 put('zh-type',600,100,group(chinese(600),0,0,1,ink),'星海强袭')
 put('en-type',700,216,group(roman('STELLAR',700),0,0,1,ink)+group(roman('ASSAULT',700),0,116,1,ink),'Stellar Assault')
 put('en',962,220,icon(p)+group(roman('STELLAR',700),262,2,1,ink)+group(roman('ASSAULT',700),262,118,1,ink),'Stellar Assault')
 put('zh',985,220,icon(p)+group(chinese(600),253,49,1.22,ink),'星海强袭')
 const enLine=group(roman('STELLAR',750,26),0,0)+group(roman('ASSAULT',815,26),828,0)
 put('en-wide',2130,360,group(icon(p),0,0,1.63)+group(enLine,414,126,1.04,ink),'Stellar Assault')
 const duo=group(chinese(600),0,0,1,ink)+group(enLine,0,127,.365,star)
 put('bilingual-type',600,164,duo)
 put('bilingual',822,192,group(icon(p),0,0,.86)+group(duo,221,14))
 put('poster',700,540,group(icon(p),218,0,1.2)+group(duo,0,342,1.1666))
}
