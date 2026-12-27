/* Marco común de los modelos 3D. Se ejecuta antes que el modelo. */
(()=>{
  const raiz=document.documentElement;
  // Si el modelo no llega a arrancar, se muestra su historia en lugar de una pantalla vacía.
  function reserva(){
    if('listo' in raiz.dataset||document.querySelector('.reserva'))return;
    const plantilla=document.getElementById('reserva');if(!plantilla)return;
    const caja=document.createElement('main');caja.className='reserva';caja.append(plantilla.content.cloneNode(true));
    raiz.classList.remove('opening');document.body.append(caja)
  }
  let avisado=false;
  const avisar=()=>{if(avisado)return;avisado=true;document.readyState==='loading'?addEventListener('DOMContentLoaded',reserva):reserva()};
  addEventListener('error',e=>{if(e.target===window||e.target.tagName==='SCRIPT')avisar()},true);
  addEventListener('unhandledrejection',avisar);
  // Al cambiar de idioma se conserva la escena que se está viendo.
  addEventListener('click',e=>{
    const enlace=e.target.closest?.('.idioma');
    if(enlace)enlace.hash=location.hash
  },true)
})();
/* Calidad de la imagen, común a los estadios. La visita empieza en modo rápido; «Más realismo» se recuerda entre visitas y edificios. */
window.calidad3d||(window.calidad3d=(()=>{
  const clave='gasteiztoria-realismo',pedida=new URLSearchParams(location.search).get('calidad');
  const guardado=()=>{try{return localStorage.getItem(clave)==='1'}catch{return false}};
  return{
    pedida,realismo:['alta','prueba'].includes(pedida)||!['rapida','baja'].includes(pedida)&&guardado(),
    elegir(v){this.realismo=v;try{localStorage.setItem(clave,v?'1':'0')}catch{}},
    /* Mide cuánto tarda en llegar cada imagen mientras algo se mueve. Si el equipo no da abasto sube el nivel de
       ahorro, y lo baja cuando va sobrado. Hay que avisar con dibujada() después de cada imagen en movimiento. */
    ritmo(niveles){
      let previa=0,ultima=0,nueva=false,activo=false,media=0,cuenta=0,bajadas=0;
      const r={nivel:0,cero(){r.nivel=media=cuenta=bajadas=0},
        dibujada(){nueva=true;ultima=performance.now();if(!activo){activo=true;previa=0;requestAnimationFrame(latido)}}};
      const latido=t=>{
        const salto=t-previa;
        if(previa&&nueva&&salto<700){
          media=cuenta++?media*.87+salto*.13:salto;
          if(cuenta>9&&media>25&&r.nivel<niveles){r.nivel++;cuenta=0}
          else if(cuenta>150&&media<17.6&&r.nivel&&bajadas<2){r.nivel--;bajadas++;cuenta=0}
        }
        nueva=false;previa=t;
        if(performance.now()-ultima<160)requestAnimationFrame(latido);else activo=false
      };
      return r
    }
  }
})());
