// Ayuntamiento de Vitoria-Gasteiz, directorio de entidades locales menores (15-12-2026).
const Rural=(()=>{
 const places=[
  ["Aberásturi","u_4e9996a6_163d3559d75__7f19","Junto al río Errekaberri, a 8 km del centro.","Errekaberri ondoan, erdigunetik 8 km-ra."],
  ["Abetxuko","u_4e9996a6_163d3559d75__7f1a","Zona rural noroeste del municipio.","Udalerriko ipar-mendebaldeko landa eremuan."],
  ["Amarita","u_4e9996a6_163d3559d75__7f16","Al norte de la ciudad.","Hiriaren iparraldean."],
  ["Andollu","u_4e9996a6_163d3559d75__7f10","Junto a un arroyo en la carretera a Estella.","Lizarra aldera doan errepidean, erreka baten ondoan."],
  ["Antezana / Andetxa","u_4e9996a6_163d3559d75__7f13","Al noroeste, junto al aeropuerto de Foronda.","Ipar-mendebaldean, Forondako aireportuaren ondoan."],
  ["Arangiz","u_4e9996a6_163d3559d75__7f11","A 5 km al noroeste de Vitoria.","Gasteiztik 5 km ipar-mendebaldera."],
  ["Aretxabaleta","u_4e9996a6_163d3559d75__7f0e","A 2 km al sur del centro urbano.","Erdigunetik 2 km hegoaldera."],
  ["Argandoña","u_4e9996a6_163d3559d75__7f0c","Zona rural oriental de Vitoria-Gasteiz.","Gasteizko ekialdeko landa eremuan."],
  ["Ariñiz / Ariñez","u_4e9996a6_163d3559d75__7f0a","A 8,5 km al oeste, junto a la N-102.","Mendebaldera 8,5 km-ra, N-102 errepidearen ondoan."],
  ["Arkaia","u_4e9996a6_163d3559d75__7eea","A 4 km al este del centro urbano.","Erdigunetik 4 km ekialdera."],
  ["Arkauti / Arcaute","u_4e9996a6_163d3559d75__7f07","Al este del municipio, junto a un afluente del Zadorra.","Udalerriaren ekialdean, Zadorraren ibaiadar baten ondoan."],
  ["Armentia","u_4e9996a6_163d3559d75__7f60","Al suroeste, en el barrio de Mendizorrotza.","Hego-mendebaldean, Mendizorrotza auzoan."],
  ["Arriaga","u_4e9996a6_163d3559d75__7f63","Concejo del municipio de Vitoria-Gasteiz, en Álava.","Arabako Gasteiz udalerriko kontzejua."],
  ["Artatza-Foronda","u_4e9996a6_163d3559d75__7f4e","En la ladera del monte Armikelo.","Armikelo mendiaren magalean."],
  ["Askartza","u_4e9996a6_163d3559d75__7f4d","A 5 km de Vitoria-Gasteiz.","Gasteiztik 5 km-ra."],
  ["Asteguieta","u_4e9996a6_163d3559d75__7f4b","Entre Antezana y Crispijana.","Andetxa eta Krispiña artean."],
  ["Berrostegieta","u_631d57c1_163f761d803__7ca4","Entre Armentia y el Condado de Treviño.","Armentia eta Trebiñuko konderriaren artean."],
  ["Betoño","u_4e9996a6_163d3559d75__7f47","Al nordeste de Vitoria, al sur de Durana.","Gasteizko ipar-ekialdean, Duranaren hegoaldean."],
  ["Bolívar","u_4e9996a6_163d3559d75__7f45","En la margen izquierda del arroyo de Mendigurena.","Mendigurenako errekaren ezkerreko ertzean."],
  ["Castillo / Gaztelu","u_4e9996a6_163d3559d75__7f6a","A 6,9 km de Vitoria, en la zona rural suroeste.","Gasteiztik 6,9 km-ra, hego-mendebaldeko landa eremuan."],
  ["Ehari / Ali","u514fa1d9_1641b6e3319__7f62","Al sur de Gobeo y Lopidana.","Gobeu eta Lopidanaren hegoaldean."],
  ["Elorriaga","u_4e9996a6_163d3559d75__7f44","Al norte de Arkaia y al oeste de Arcaute.","Arkaiaren iparraldean eta Arkautiren mendebaldean."],
  ["Eskibel","u_4e9996a6_163d3559d75__7f68","En un valle al suroeste de Vitoria.","Gasteizko hego-mendebaldeko haran batean."],
  ["Estarrona","u_4e9996a6_163d3559d75__7f66","Sobre un cerro de la Llanada, cerca del aeropuerto.","Lautadako muino batean, aireportutik gertu."],
  ["Foronda","u_4e9996a6_163d3559d75__7f61","Junto al río Zalla, a 517 metros de altitud.","Zalla ibaiaren ondoan, 517 metroko altueran."],
  ["Gamarra Mayor / Gamarra Nagusia","u_4e9996a6_163d3559d75__7f5e","En la orilla derecha del Zadorra.","Zadorraren eskuineko ertzean."],
  ["Gamarra Menor","u_4e9996a6_163d3559d75__7f5b","Al norte de Vitoria, en la zona rural noroeste.","Gasteizko iparraldean, ipar-mendebaldeko landa eremuan."],
  ["Gámiz","u_4e9996a6_163d3559d75__7f59","Zona rural este del municipio.","Udalerriko ekialdeko landa eremuan."],
  ["Gardelegi","u_4e9996a6_163d3559d75__7f56","En la vertiente norte de los Montes de Vitoria.","Gasteizko Mendien iparraldeko isurialdean."],
  ["Gereña","u_4e9996a6_163d3559d75__7f40","Zona rural noroeste del municipio.","Udalerriko ipar-mendebaldeko landa eremuan."],
  ["Gobeo","u_4e9996a6_163d3559d75__7f55","A 6 km de Vitoria-Gasteiz.","Gasteiztik 6 km-ra."],
  ["Gometxa","u_4e9996a6_163d3559d75__7f53","A 5 km de la ciudad, en la zona rural suroeste.","Hiritik 5 km-ra, hego-mendebaldeko landa eremuan."],
  ["Hueto Abajo / Otobarren","u_4e9996a6_163d3559d75__7f4f","Al pie de la sierra de Badaia, a unos 12 km de la ciudad.","Badaiako mendilerroaren oinean, hiritik 12 km ingurura."],
  ["Ilarratza","u_4e9996a6_163d3559d75__7f3c","Entre Junguitu al norte y Otazu al sur.","Jungitu iparraldean eta Otazu hegoaldean ditu."],
  ["Junguitu","u_4e9996a6_163d3559d75__7f3a","Entre dos afluentes del Alegría, a 7 km del centro.","Dulantziren bi ibaiadarren artean, erdigunetik 7 km-ra."],
  ["Krispiña / Crispijana","u_4e9996a6_163d3559d75__7f39","A 6 km al oeste de la ciudad, junto al Zadorra.","Hiritik 6 km mendebaldera, Zadorra ondoan."],
  ["Lasarte","u_4e9996a6_163d3559d75__7f38","Entre Gardelegi al norte y Berrostegieta al sur.","Gardelegi iparraldean eta Berrostegieta hegoaldean ditu."],
  ["Legarda","u_4e9996a6_163d3559d75__7f37","Zona rural noroeste del municipio.","Udalerriko ipar-mendebaldeko landa eremuan."],
  ["Lermanda","u_4e9996a6_163d3559d75__7f36","A 6 km al oeste, al pie de los montes de Lermanda.","Mendebaldera 6 km-ra, Lermandako mendien oinean."],
  ["Lopidana","u7aab7c2e_163864de028__7f8a","Junto al Zadorra, entre Ihurre y Gobeo.","Zadorra ondoan, Ihurre eta Gobeu artean."],
  ["Lubiano","u_631d57c1_163f761d803__7caf","Zona rural este de Vitoria-Gasteiz.","Gasteizko ekialdeko landa eremuan."],
  ["Mandojana","u_631d57c1_163f761d803__7ca5","Comparte junta administrativa con Artatza-Foronda y Legarda.","Artatza-Forondarekin eta Legardarekin partekatzen du administrazio batzarra."],
  ["Margarita","u_4e9996a6_163d3559d75__7f01","Al oeste, junto a la A-1, a 11 km de Vitoria.","Mendebaldean, A-1 errepide ondoan, Gasteiztik 11 km-ra."],
  ["Martioda","u_4e9996a6_163d3559d75__7eff","A 11 km de la ciudad, en la zona rural noroeste.","Hiritik 11 km-ra, ipar-mendebaldeko landa eremuan."],
  ["Matauko","u_4e9996a6_163d3559d75__7efe","En un valle al lado del río Alegría, a 8 km de Vitoria.","Dulantzi ibaiaren ondoko haranean, Gasteiztik 8 km-ra."],
  ["Mendiguren","u_4e9996a6_163d3559d75__7efc","En el llano junto al monte Araca.","Araka mendiaren ondoko ordokian."],
  ["Mendiola","u_4e9996a6_163d3559d75__7ef9","A la salida de dos valles.","Bi haranen irteeran."],
  ["Mendoza","u_4e9996a6_163d3559d75__7ef8","En el extremo occidental de la Llanada Alavesa.","Arabako Lautadaren mendebaldeko muturrean."],
  ["Miñano Menor / Miñao Gutxia","u_4e9996a6_163d3559d75__7ef6","Entre Miñano Mayor y Ciriano.","Miñao eta Zirianoren artean."],
  ["Monasterioguren","u_4e9996a6_163d3559d75__7ef3","Al sureste, en una hondonada a unos 600 m de altitud.","Hego-ekialdean, 600 metroko altuera inguruko sakonune batean."],
  ["Oreitia","u_4e9996a6_163d3559d75__7ef1","En la orilla izquierda del río Alegría, junto al ferrocarril.","Dulantzi ibaiaren ezkerreko ertzean, trenbide ondoan."],
  ["Otazu","u_4e9996a6_163d3559d75__7eee","A unos 5 km del centro, al pie de los Montes de Vitoria.","Erdigunetik 5 km ingurura, Gasteizko Mendien oinean."],
  ["Otogoien / Hueto Arriba","u_4e9996a6_163d3559d75__7f51","Al pie de la sierra de Arrato, a 12,5 km de la ciudad.","Arratoko mendilerroaren oinean, hiritik 12,5 km-ra."],
  ["Retana","u_4e9996a6_163d3559d75__7f42","En el llano a 8 km al norte de Vitoria.","Ordokian, Gasteiztik 8 km iparraldera."],
  ["Subijana de Álava / Subillana Gasteiz","u_4e9996a6_163d3559d75__7f4c","En una ladera de los Montes de Vitoria.","Gasteizko Mendietako magal batean."],
  ["Ullibarri-Arrazua","u_4e9996a6_163d3559d75__7f43","A 9 km de Vitoria, en la zona rural oriental.","Gasteiztik 9 km-ra, ekialdeko landa eremuan."],
  ["Ullibarri-Olleros","u_4e9996a6_163d3559d75__7f48","Zona rural oriental del municipio.","Udalerriko ekialdeko landa eremuan."],
  ["Ullibarri-Viña / Uribarri Dibiña","u_4e9996a6_163d3559d75__7f46","Zona rural noroeste de Vitoria-Gasteiz.","Gasteizko ipar-mendebaldeko landa eremuan."],
  ["Villafranca","u_4e9996a6_163d3559d75__7f3f","Junto al cerro de Estíbaliz.","Estibalizko muinoaren ondoan."],
  ["Yurre / Ihurre","u_4e9996a6_163d3559d75__7f3e","Al sur de Antezana y Arangiz.","Andetxaren eta Arangizen hegoaldean."],
  ["Zerio","u_4e9996a6_163d3559d75__7f3d","Junto al arroyo de Cerio, a unos 7 km de la ciudad.","Zerioko errekaren ondoan, hiritik 7 km ingurura."],
  ["Zuazo de Vitoria / Zuhatzu","u_4e9996a6_163d3559d75__7eec","A 5 km al oeste de Vitoria.","Gasteiztik 5 km mendebaldera."],
  ["Zumeltzu","u_4e9996a6_163d3559d75__7eeb","A 9 km al suroeste, al pie de los Montes de Vitoria.","Hego-mendebaldera 9 km-ra, Gasteizko Mendien oinean."]
 ];
 const shared=['Artatza-Foronda','Legarda','Mandojana'];
 const council=name=>shared.includes(name)?shared.join(' · '):name;
 const councils=new Set(places.map(([name])=>council(name)));
 const heritage=new Set([
  'termas-romanas-arkaia',
  'crucero-otazu-1636',
  'molino-hidraulico-arkaia',
  'puente-viejo-abetxuko',
  'puente-historico-gamarra-mayor',
  'puente-zadorra-ihurre',
  'puente-iturzabaleta-ihurre',
  'fuente-mayor-y-puente-otazu',
  'molino-hidraulico-otazu-vit218',
  'crucero-gamarra-nagusia-vit96',
  'crucero-gamarra-gutxia-vit102',
  'crucero-gobeo-vit115-1587',
  'fuente-andetxa-vit19-1778',
  'casa-juntas-hijosdalgo-elorriaga',
  'molino-arangiz-vit27',
  'molino-askartza-vit56',
  'molino-presa-gobeo-vit117',
  'molino-panaderia-ihurre-vit251',
  'crucero-iturriberri-ehari-vit73',
  'puente-historico-gobeo',
  'fuente-ehari-vit74-1862',
  'puente-errekaberri-askartza-vit57',
  'bolera-arkaia',
  'antigua-estacion-ferrocarril-otazu',
  'bolera-gamarra-nagusia-vit98',
  'bolera-betono-vit68',
  'fuente-abrevadero-aretxabaleta-vit28',
  'fuente-lavadero-lopidana-vit160',
  'bolera-gobeo-vit116',
  'bolera-arangiz-vit25',
  'bolera-armentia-vit269',
  'bolera-mendiola-vit188',
  'cruz-cubo-molino-askartza-vit54',
  'puente-de-arriba-arkaia-vit42',
  'huertas-urarte-abetxuko-2007',
  'bolera-zuhatzu-vit258',
  'crucero-ninive-armentia-vit43',
  'bolera-concejil-lasarte',
  'puente-historico-astegieta-vit59',
  'zubigarai-puente-dehesa-vit223'
 ]);
 function render(lang){
  const tr=(a,b)=>lang==='eu'?b:a;
  const by=id=>document.getElementById(id),box=by('rural'),q=by('ruralFilter');
  const url='https://www.vitoria-gasteiz.org/wb021/was/contenidoAction.do?idioma='+lang+'&uid=';
  by('ruralSource').href=url+'u_288ad294_133aad788ec__7f9f';
  by('ruralTotal').textContent=places.length+tr('/63 núcleos rurales','/63 landa herrigune')+' · '+councils.size+tr('/61 concejos','/61 kontzeju');
  function filter(){
   const terms=GasteizSearch.clean(q.value).split(' ');
   let n=0;
   for(const row of by('ruralList').children){
    row.hidden=!terms.every(t=>row.dataset.search.includes(t));
    if(!row.hidden)n++;
   }
   by('ruralCount').textContent=n+' / '+places.length;
  }
  q.oninput=filter;
  const list=by('ruralList');
  list.replaceChildren();
  for(const [name,uid,es,eu] of places){
   const row=document.createElement('details');
   row.id='rural/'+uid;
   row.dataset.search=GasteizSearch.clean(council(name)+' '+es+' '+eu);
   function add(tag,text){
    const child=document.createElement(tag);child.textContent=text;row.append(child);return child;
   }
   add('summary',name);
   add('small',tr('Concejo','Kontzejua')+' · '+council(name));
   add('p',tr(es,eu));
   const src=add('a',tr('Ficha municipal','Udal fitxa')+' ↗');
   src.href=url+uid;src.target='_blank';src.rel='noopener noreferrer';
   const anchor=add('a',tr('Enlace directo','Esteka zuzena')+' ↗');
   anchor.href='?lang='+lang+'#'+row.id;
   const copy=add('button',tr('Copiar enlace','Kopiatu esteka'));
   copy.onclick=async()=>{
    try{await navigator.clipboard.writeText(anchor.href);copy.textContent=tr('Copiado','Kopiatuta')}
    catch{anchor.focus()}
   };
   list.append(row);
  }
  filter();
  focus();
  function focus(){
   const hash=location.hash.slice(1);
   if(hash==='rural'||hash.startsWith('rural/')){
    box.open=true;q.value='';filter();
    const row=by(hash)||box;row.open=true;
    requestAnimationFrame(()=>row.scrollIntoView({block:'start'}));
   }
  }
 }
 return {render,heritage};
})();
