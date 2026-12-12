const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
class Element {
 constructor(tag){this.tag=tag;this.children=[];this.style={};this.classList={add(){},remove(){}}}
 setAttribute(){}
 append(...args){this.children.push(...args)}
 prepend(...args){this.children.unshift(...args)}
 replaceChildren(...args){this.children=args}
 add(x){this.append(x)}
 scrollIntoView(){}
 all(){return [this,...this.children.flatMap(n=>n.all())]}
}
const el=t=>new Element(t),stage=el('section'),frame=el('div'),options=el('div'),requests=[];
const input={lang:'es',URLSearchParams,URL,AbortSignal,location:{search:'?revision=1'},setTimeout,clearTimeout,window:{addEventListener(){}},Option:Element,document:{createElement:el,querySelectorAll:()=>[]},MutationObserver:class{observe(){}},$:id=>id==='options'?options:el('div'),frame,placeQuery:el('input'),placeResults:el('ul'),allPlaces:[],b3857:[-303568.25139325694,5283233.975546054,-290877.8294428238,5295561.814012188],photoXY:()=>[.5,.5],viewportScale:()=>1,maxZoom:()=>64,clamp:(n,a,b)=>Math.max(a,Math.min(b,n)),draw(){},geometry:[1100,800,700,680,0,0],cx:.5,cy:.5,z:1,
 fetch:async(url,params)=>{
  const p=JSON.parse(params.body);requests.push(p);
  assert(!url.includes('gt1_'));
  return {ok:true,json:async()=>url.endsWith('gasteiz_catalog')?[]:p.p_action==='propose'?{state:'pending'}:p.p_action==='detail'?{body:'Draft example',point:[-2.67,42.84],contrast:[-2.68,42.84]}:{items:[{id:'mon-25',kind:'test',title:'Fournier',lang:'es',decision:'conflict'}],expires:new Date(Date.now()+60000).toISOString()}};
 }};
Object.assign(frame,{clientWidth:1100,clientHeight:800});
vm.createContext(input);
vm.runInContext(fs.readFileSync('dist/atlas-catalog.js','utf8'),input);
const search=input.mountCatalog({stage,panel(){},clean:s=>s.toLowerCase()});
const get=text=>stage.all().find(n=>n.textContent===text);
(async()=>{
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(search('four').length,0);
 const file=stage.all().find(n=>n.type==='file');
 file.files=[{size:68,text:async()=>'gt1_'+'a'.repeat(64)}];
 await file.onchange();
 assert.equal(search('four').length,1);
 await search('four')[0].pick();
 assert(get('Draft example'));
 get('Proponer ubicación').onclick();
 stage.all().find(n=>n.tag==='textarea').value='example source';
 input.cx=.5;input.cy=.5;
 await get('Guardar propuesta').onclick();
 const p=requests.find(r=>r.p_action==='propose');
 assert(Math.abs(p.p_lon+2.67)<.01&&Math.abs(p.p_lat-42.85)<.01);
 get('‹ Fichas').onclick();get('Cerrar sesión').onclick();
 assert.equal(search('four').length,0);
 assert(!get('Draft example'));
 console.log('Private review DOM simulation OK');
})().catch(err=>{console.error(err);process.exit(1)});
