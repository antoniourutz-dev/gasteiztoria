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
