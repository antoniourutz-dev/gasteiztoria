/* Ofrece al navegador una copia ligera de cada fotografía y deja que elija según
   el tamaño en pantalla. Las copias de city/mini/ salen de scripts/build_thumbnails.py. */
(() => {
  function light(src) {
    const photo = /^\/?city\/photos\/([a-z0-9-]+)\.webp$/.exec(src);
    if (photo) return ['/city/mini/' + photo[1] + '.webp 640w', '1600w'];
    return /^\/?1888\.webp$/.test(src) ? ['/1888-640.webp 640w', '1000w'] : null;
  }
  // `sizes` describe el ancho con el que se ve la imagen, como en HTML.
  function set(img, src, sizes = '(max-width:700px) 92vw, 420px') {
    const small = light(src);
    if (small) {
      img.sizes = sizes;
      img.srcset = small[0] + ', /' + src.replace(/^\//, '') + ' ' + small[1];
      img.onerror = () => { img.onerror = null; img.removeAttribute('srcset'); };
    } else {
      img.removeAttribute('srcset');
    }
    img.src = src;
    return img;
  }
  window.Pictures = {set};
})();
