/* Los recursos se sirven aparte y se piden solo cuando hacen falta. */
const RAIZ=document.documentElement.dataset.recursos;
function archivoLocal(ruta,mini=false){
  return RAIZ+ruta.replace(/\.(jpg|png)$/,(mini?'-min':'')+'.webp')
}
/* Los textos se escriben enteros, con sus huecos, para poder traducirlos sin
   depender del orden de las palabras en castellano. */
function texto(frase,datos){return frase.replace(/\{(\w+)\}/g,(m,k)=>datos[k]??m)}
const decimal=(n,d=1)=>n.toFixed(d).replace('.',',');
function guardarVista(estado,titulo,destino){
  try{history.replaceState(estado,titulo,destino)}
  catch(e){if(e.name!=='SecurityError')throw e}
}
// iPadOS presents itself as a Mac, so the touch screen gives it away.
const TACTIL=/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)||/Mac/.test(navigator.platform)&&navigator.maxTouchPoints>1;
const TELEFONO=TACTIL&&Math.min(screen.width,screen.height)<600;
/* A phone closes a page that uses too much memory and opens it again without
   saying why. Each opening leaves a mark that is removed on leaving. If it is
   still there, the page was closed from outside: the next opening is lighter.
   When not even that one manages to show the model, the visitor decides. */
const apertura={
  clave:'mendi-apertura',
  leer(){try{const [n,t]=(localStorage.getItem(this.clave)||'0 0').split(' ').map(Number);return Date.now()-t<600000?n:0}catch{return 0}},
  poner(n){try{n?localStorage.setItem(this.clave,n+' '+Date.now()):localStorage.removeItem(this.clave)}catch{}}
};
const fallos=TACTIL?apertura.leer():0,LIGERO=fallos>0;
if(fallos>1){
  // The shared frame shows the written history when a model does not start.
  setTimeout(()=>{
    const aviso=document.querySelectorAll('.reserva>p')[1],abrir=document.createElement('button');
    aviso.textContent='Este dispositivo ha cerrado la maqueta dos veces, seguramente por falta de memoria. Cierra otras aplicaciones y vuelve a intentarlo.';
    abrir.textContent='Abrir en modo ligero';abrir.onclick=()=>{apertura.poner(1);location.reload()};aviso.after(abrir)
  });
  throw Error('Maqueta en espera')
}
if(TACTIL){
  apertura.poner(fallos+1);
  // Leaving or hiding the page is not a failure.
  addEventListener('pagehide',()=>apertura.poner(fallos));
  document.addEventListener('visibilitychange',()=>apertura.poner(document.hidden?fallos:'listo' in document.documentElement.dataset?1:fallos+1))
}
