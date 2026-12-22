// These pairs use the same local, aligned crops as the historical map.
// Cameras point to the crop centres, not the visitor's location.
const TimeTrip = (() => {
  const stops = [
    {
      id:'nueva', year:1888, camera:'-2.676940,42.845300,16.9,0,0', story:'vg-catedral-nueva',
      es:['Catedral Nueva','¿Dónde está la catedral?', 'En el plano de Casañal de 1888 aún no aparece. Busca los árboles de La Florida y descubre cuánto espacio ocupa hoy el templo junto al parque.'],
      eu:['Katedral Berria','Non dago katedrala?', 'Casañalen 1888ko planoan ez da oraindik ageri. Bilatu Florida parkeko zuhaitzak eta ikusi zenbat leku hartzen duen gaur egun katedralak parkearen ondoan.']
    },
    {
      id:'vieja', year:1932, camera:'-2.672381,42.850814,17.4,0,0', story:'santa-maria',
      es:['Santa María','Los tejados de la Almendra', 'Busca la silueta de Santa María en el extremo norte del Casco Medieval. Sigue con la mirada las calles que la rodean. ¿Cuáles reconoces en las dos fotografías?'],
      eu:['Santa Maria','Almendrako teilatuak', 'Bilatu Santa Mariaren silueta Alde Zaharraren iparraldean. Jarraitu begiradaz inguruko kaleei. Zein ezagutzen dituzu bi argazkietan?']
    },
    {
      id:'trenico', year:1958, camera:'-2.666578,42.850541,15.7,0,0', story:'trenico',
      es:['El Trenico','Una calle por la que pasaba el tren', 'En 1958, las vías llegaban a la estación de Vitoria-Ciudad. Sigue la franja que dejan entre las casas y busca su huella en la calle Los Herrán.'],
      eu:['Trenikoa','Trena zebilen kalea', '1958an trenbidea Gasteiz Hiria geltokiraino iristen zen. Jarraitu etxeen arteko zerrendari eta bilatu haren arrastoa Herrandarren kalean.']
    }
  ];
  function mount({by, tr, make, atlas, storyURL, storyById}) {
    const input = by('reveal'), strip = by('tripStops'), box = input.parentElement;
    let active = stops[0];
    const buttons = stops.map(stop => {
      const button = make('button');
      button.onclick = () => {
        if (active === stop) return;
        active = stop;
        render();
      };
      strip.append(button);
      return button;
    });
    function reveal() {
      const split = input.valueAsNumber;
      const {year, camera} = active;
      for(const button of by('compareModes').children) button.setAttribute('aria-pressed',String(+button.dataset.split === split));
      by('thenLabel').hidden=split===0;
      box.querySelector('.nowLabel').hidden=split===100;
      box.style.setProperty('--split', split+'%');
      input.setAttribute('aria-valuetext', year+' · '+split+'%, 2025 · '+(100-split)+'%');
      by('tripMap').href = atlas({compare:1,left:year,right:2025,v:camera,split});
    }
    function render() {
      const {id, year, story} = active;
      const [place, title, clue] = active[lang];
      buttons.forEach((b,i) => {
        b.textContent = stops[i][lang][0];
        b.setAttribute('aria-pressed',String(stops[i] === active));
      });
      by('thenLabel').textContent = year;
      by('tripHeading').textContent = title;
      by('tripDates').textContent = year+' — 2025'+(id==='nueva'?tr(' · Plano y vista aérea',' · Planoa eta aireko ikuspegia'):tr(' · Vistas aéreas',' · Aireko ikuspegiak'));
      by('tripHint').textContent = clue;
      by('tripStory').textContent = tr('Leer la historia','Irakurri istorioa')+' →';
      by('tripStory').href = storyURL(storyById.get(story));
      for (const [img, date] of [[by('historic'),year],[by('modern'),2025]]) {
        const path = 'city/'+id+'-'+date+'.webp';
        if (img.getAttribute('src') !== path) img.src = path;
        img.alt = place+' · '+date;
      }
      const source = id === 'nueva' ? '1888 · Casañal, '+tr('Biblioteca del Instituto Geográfico Nacional','IGNko liburutegia')+' (CC BY 4.0, ign.es). ' :
        id === 'vieja' ? '1932 · Arabako Foru Aldundia / Diputación Foral de Álava. ' : '1958 / ';
      by('tripCredit').textContent = creditText(source+'2025 · Eusko Jaurlaritza / Gobierno Vasco, geoEuskadi. ',lang)+
        tr('Recortes con alineación aproximada.','Irudi zatiak gutxi gorabehera lerrokatuta daude.');
      reveal();
    }
    by('compareModes').addEventListener('click',e=>{
      if (e.target.dataset.split !== undefined) { input.value=e.target.dataset.split; reveal(); }
    });
    input.oninput = reveal;
    return render;
  }
  return {mount, stops};
})();
