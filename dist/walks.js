// Ordered stops. Atlas markers link places, not surveyed pedestrian tracks.
const walks=[
 {id:'muinoa',cover:'portalon-1955',name:{es:'La vida dentro de la muralla',eu:'Harresi barruko bizitza'},stops:[
 ['portalon','¿Dónde pasaba la noche un mercader? Empieza en la antigua posada.','Non egiten zuen lo merkatari batek? Hasi ostatu zaharrean.'],
 ['torre-anda','Al girar hacia la torre, imagina esta esquina sin la plaza que tienes delante.','Dorrerantz biratzean, irudikatu izkina hau aurreko plazarik gabe.'],
 ['catedral-vieja','Mira la cabecera desde abajo. La iglesia también defendía el borde de la villa.','Begiratu burualdeari behetik. Elizak hiribilduaren ertza ere babesten zuen.'],
 ['casa-cordon','Aquí un comerciante hizo su casa envolviendo una torre anterior. ¿La adivinarías desde la calle?','Merkatari batek etxea egin zuen aurreko dorrea barruan hartuta. Kaletik igarriko zenuke?'],
 ['nevera-olave','Terminamos junto a la muralla. En el siglo XIX los vecinos necesitaban este rincón para guardar hielo.','Harresi ondoan bukatuko dugu. XIX. mendean izotza gordetzen zuten txoko honetan.']]},
 {id:'trena',cover:'dato-1911',name:{es:'Cuesta abajo hasta el tren',eu:'Aldapan behera treneraino'},stops:[
 ['arquillos','Baja contando los niveles. Olaguíbel aprovechó la cuesta para conectar dos alturas de la ciudad.','Jaitsi mailak zenbatuz. Olagibelek aldapa baliatu zuen hiriaren bi altuera lotzeko.'],
 ['plaza-nueva','Entra en la plaza. Después de las calles de la colina, ¿qué cambia en la forma de caminar?','Sartu plazan. Muinoko kaleetatik hona, zer aldatu da ibiltzeko moduan?'],
 ['dato','Sigue el eje de la antigua calle de la Estación hacia el sur.','Jarraitu Geltoki kale zaharrari hegoalderantz.'],
 ['estacion','Mira hacia atrás. Estás viendo el camino que hacían los recién llegados a Vitoria.','Begiratu atzera. Gasteizera iritsi berriek egiten zuten bidea duzu aurrean.']]},
 {id:'arratsaldea',cover:'san-prudencio-entrada-vesa-160177',name:{es:'Una tarde de cine y pelota',eu:'Zinema eta pilota arratsaldea'},stops:[
 ['virgen-blanca','Quedamos debajo de San Miguel. Encuentra el punto de partida de Celedón.','San Migel azpian elkartuko gara. Bilatu Zeledonen abiapuntua.'],
 ['fronton-vitoriano-san-prudencio','En San Prudencio 7 había que mirar más allá de la fachada para encontrar la cancha.','San Prudentzio kaleko 7an fatxadaren atzean bilatu behar zen pilotalekua.'],
 ['teatro-principal','En el número 29, busca el teatro que los vecinos ayudaron a financiar.','29an bilatu herritarren ekarpenei esker irekitako antzokia.'],
 ['gran-cinema-vesa-opera-1951','Y justo al lado, el arco de un cine. Cambia las fotos para verlo aparecer.','Aldamenean, zinema bateko arkua. Txandakatu argazkiak nola agertu zen ikusteko.']]},
 {id:'azoka',cover:'abastos-lateral-1963',name:{es:'El viaje de la compra',eu:'Erosketen bidea'},stops:[
 ['alhondiga-municipal-1904','Antes de llenar la cesta había que almacenar las mercancías y pagar impuestos.','Saskia bete aurretik salgaiak gorde eta zergak ordaindu behar ziren.'],
 ['plaza-fueros','Camina hacia el antiguo mercado. Abre el volumen para ver el espacio que ocupaba.','Joan azoka zaharrera. Ireki bolumena zenbat toki hartzen zuen ikusteko.'],
 ['santa-barbara','Sigue el camino que hicieron los puestos en 1975 hasta Santa Bárbara.','Jarraitu saltokiek 1975ean Santa Barbararaino egin zuten bideari.']]},
 {id:'senda',cover:'augustin-bellas-artes-1951-25385',name:{es:'Las casas de La Senda',eu:'Ibilbideko etxeak'},stops:[
 ['palacio-zulueta-senda','Empezamos en el palacio de Alfredo de Zulueta. Guarda el apellido. Volverá a aparecer en otro jardín.','Alfredo Zuluetaren jauregian hasiko gara. Gogoan izan abizena. Beste lorategi batean agertuko da berriro.'],
 ['casa-zuloaga-paseo-senda-1901','Busca la linterna que sobresale del tejado. Julio Saracíbar dibujó la casa en 1901.','Bilatu teilatuaren gainetik ateratzen den linterna. Julio Saracíbarrek 1901ean diseinatu zuen etxea.'],
 ['casa-jaquecas-fray-francisco-1901','El mismo arquitecto y el mismo año. Esta vez cuenta las figuras que cargan con los miradores. ¿De dónde vendrá el apodo de la casa?','Arkitekto bera eta urte bera. Zenbatu begiratokiei eusten dieten irudiak. Nondik ote dator etxearen ezizena?'],
 ['palacio-ajuria-enea','Fíjate en el contraste entre la madera y la fachada blanca de la antigua casa familiar de Serafín Ajuria.','Erreparatu zuraren eta fatxada zuriaren arteko aldeari Serafin Ajuriaren familiaren etxe zaharrean.'],
 ['augustin-zulueta','Aquí reaparece el apellido. Abre la foto de 1951 y compara el camino del jardín con el del primer palacio.','Hona berriro abizena. Ireki 1951ko argazkia eta alderatu lorategiko bidea lehen jauregikoarekin.']]},
 {id:'postas',cover:'general-loma-1974-99462',name:{es:'Una carta por la calle Postas',eu:'Gutun bat Posta kalean'},stops:[
 ['convento-san-antonio','Empieza de espaldas a la iglesia de San Antonio. Delante tienes la plaza donde vamos a buscar un rótulo.','Hasi San Antonio elizari bizkarra emanda. Aurreko plazan errotulu baten bila ibiliko gara.'],
 ['plaza-general-loma','Abre la foto de 1974. Localiza las letras de Kolkay a la derecha y orienta la plaza con la torre de San Miguel.','Ireki 1974ko argazkia. Aurkitu Kolkay izena eskuinean eta kokatu plaza San Migel dorrearen laguntzaz.'],
 ['postas-del-arrabal','Sigue hacia el este por la antigua calle del Arrabal. En 1825 ya se escribía Postas en un documento.','Jarraitu ekialderantz, garai bateko Errebal kalean barrena. 1825eko agiri batean Postas izena ageri da dagoeneko.'],
 ['fournier-primer-taller-plaza-nueva','Entra en la Plaza Nueva y busca el número 5. Cerca de aquí empezó a imprimir Heraclio Fournier en 1870.','Sartu Plaza Berrian eta bilatu 5. zenbakia. Hemendik gertu hasi zen Heraclio Fournier inprimatzen 1870ean.'],
 ['edificio-correos-postas-1928','Terminamos en Postas, 9. Cuando la oficina de Correos abrió aquí en 1928, la calle llevaba más de un siglo con ese nombre.','Posta kaleko 9an amaituko dugu. 1928an posta bulegoa hemen zabaldu zenean, kaleak mende bat baino gehiago zeraman izen horrekin.']]},
 {id:'zaramaga',cover:'zaramaga-99737-0',name:{es:'Zaramaga industrial',eu:'Zaramaga industriala'},stops:[
 ['mercado-ganado-zaramaga-plaza-tres-marzo','Localiza el antiguo mercado y busca en la foto los bloques de viviendas.','Kokatu azoka zaharra eta bilatu etxebizitza blokeak argazkian.'],
 ['forjas-alavesas-zaramaga','Compara el tamaño de las naves con el de las manzanas de viviendas.','Alderatu lantegien eta etxebizitza etxadien tamaina.'],
 ['pabellones-portal-gamarra-27-2011','Termina en el Portal de Gamarra. ¿Qué trazado conserva el acceso a la zona industrial?','Amaitu Gamarrako Atean. Zer trazadura du industrialderako sarbideak?']]},
 {id:'armentia-lasarte',cover:'armentia-basilica-portada-59892',name:{es:'De Armentia a Lasarte',eu:'Armentiatik Lasartera'},stops:[
 ['palacio-casa-del-santo-armentia-1806','Empieza en la Casa del Santo y busca la fachada que da al camino.','Hasi Santuaren Etxean eta bilatu bidera ematen duen fatxada.'],
 ['basilica-san-prudencio-san-andres-armentia','Rodea la basílica por las campas. Sigue caminos públicos señalizados hacia Lasarte.','Inguratu basilika zelaietatik. Jarraitu Lasarterako bide publiko seinaleztatuei.'],
 ['iglesia-asuncion-lasarte','En Lasarte busca las figuras de la Anunciación en la ficha de la iglesia.','Lasarten bilatu Deikundeko irudiak elizaren fitxan.'],
 ['bolera-concejil-lasarte','Termina en la bolera. ¿Qué actividad reunía aquí al vecindario?','Amaitu bolatokian. Zer jarduerak elkartzen zituen auzotarrak?']]},
 {id:'judimendi-adurtza',cover:'judimendi-campa-1959',name:{es:'De Judimendi a Adurtza',eu:'Judimenditik Adurtzara'},stops:[
 ['judimendi-parque-memoria','Compara la campa de 1959 con el parque y busca el monolito.','Alderatu 1959ko landa eta parkea, eta bilatu monolitoa.'],
 ['puente-san-cristobal-1935','Sigue los pasos peatonales hacia el puente. Localiza la línea del tren.','Jarraitu oinezkoentzako bidea zubirantz. Bilatu trenbidea.'],
 ['plazuela-de-los-naipes-adurtza','Encuentra en el nombre de la plazuela la huella de Fournier.','Bilatu Fournierren aztarna plazatxoaren izenean.'],
 ['mercado-de-adurtza','Busca los locales a pie de calle. ¿Cómo se accedía al interior de la manzana?','Bilatu kaleko lokalak. Nondik sartzen zen jendea etxadi barrura?']]}
];
