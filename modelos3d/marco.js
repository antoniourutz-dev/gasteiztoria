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
