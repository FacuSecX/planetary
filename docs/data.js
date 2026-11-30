/* Fichas de referencia: NASA NSSDC / NASA Science. Valores redondeados. */
window.Data={
 bodies:[
 {id:'sun',en:'Sun',name:'Sol',type:'Estrella',radius:695700,visual:4.2,color:'#ffd690',rotation:609.12,tilt:7.25,temperature:'≈ 5.500 °C · fotosfera',pressure:'Depende de la profundidad',composition:'Hidrógeno y helio. La fusión nuclear libera energía en el núcleo.',atmosphere:'Fotosfera, cromosfera y corona.',description:'La estrella alrededor de la cual orbitan los planetas del sistema solar.',texture:'sun.jpg',source:'https://science.nasa.gov/sun/facts/'},
 {id:'mercury',en:'Mercury',name:'Mercurio',type:'Planeta rocoso',radius:2439.4,visual:.30,color:'#b4ada7',rotation:1407.6,tilt:.034,a:.38709927,period:87.969,temperature:'≈ 167 °C · media',pressure:'Exosfera extremadamente tenue',composition:'Núcleo metálico grande y manto de silicatos.',atmosphere:'Exosfera con oxígeno, sodio, hidrógeno, helio y potasio.',description:'Un paisaje de cráteres con enormes contrastes entre el día y la noche.',texture:'mercury.jpg'},
 {id:'venus',en:'Venus',name:'Venus',type:'Planeta rocoso',radius:6051.8,visual:.49,color:'#d8bd83',rotation:-5832.6,tilt:177.4,a:.72333566,period:224.701,temperature:'≈ 464 °C · superficie',pressure:'≈ 92 bar · superficie',composition:'Interior rocoso y metálico; superficie volcánica.',atmosphere:'Principalmente dióxido de carbono y nitrógeno; nubes de ácido sulfúrico.',description:'Su densa atmósfera oculta la superficie y mantiene un intenso efecto invernadero.',texture:'venus.jpg'},
 {id:'earth',en:'Earth',name:'Tierra',type:'Planeta rocoso',radius:6371,visual:.52,color:'#74b6f7',rotation:23.9344696,tilt:23.4393,a:1.00000261,period:365.256,temperature:'≈ 15 °C · media',pressure:'≈ 1,013 bar · nivel del mar',composition:'Núcleo metálico, manto de silicatos, corteza y océanos.',atmosphere:'≈ 78 % nitrógeno, 21 % oxígeno y gases minoritarios.',description:'Nuestro planeta: océanos de agua líquida, continentes y vida.',texture:'earth.jpg',atmosColor:'#548cff'},
 {id:'mars',en:'Mars',name:'Marte',type:'Planeta rocoso',radius:3389.5,visual:.38,color:'#dc9470',rotation:24.622962,tilt:25.19,a:1.52371034,period:686.98,temperature:'≈ −65 °C · media',pressure:'≈ 0,006 bar · superficie, variable',composition:'Roca, óxidos de hierro y núcleo metálico.',atmosphere:'Principalmente dióxido de carbono, con nitrógeno y argón.',description:'Desiertos fríos, volcanes gigantes y huellas de antiguos ambientes con agua.',texture:'mars-original.jpg',atmosColor:'#e89670'},
 {id:'jupiter',en:'Jupiter',name:'Júpiter',type:'Gigante gaseoso',radius:69911,visual:2.25,color:'#d4b79d',rotation:9.925,tilt:3.13,a:5.202887,period:4332.59,temperature:'≈ −110 °C · referencia atmosférica',pressure:'Sin superficie sólida; aumenta en profundidad',composition:'Principalmente hidrógeno y helio; interior a presiones extremas.',atmosphere:'Hidrógeno y helio, con trazas de metano, amoníaco y agua.',description:'Bandas de nubes, grandes tormentas y un enorme sistema de lunas.',texture:'jupiter.jpg'},
 {id:'saturn',en:'Saturn',name:'Saturno',type:'Gigante gaseoso',radius:58232,visual:1.95,color:'#e4d1a4',rotation:10.656,tilt:26.73,a:9.53667594,period:10755.699,temperature:'≈ −140 °C · referencia atmosférica',pressure:'Sin superficie sólida; aumenta en profundidad',composition:'Hidrógeno y helio; anillos formados principalmente por hielo.',atmosphere:'Hidrógeno y helio, con pequeñas cantidades de otros compuestos.',description:'Un mundo rodeado por anillos y una extensa familia de satélites.',texture:'saturn.jpg',ring:[1.24,2.32]},
 {id:'uranus',en:'Uranus',name:'Urano',type:'Gigante helado',radius:25362,visual:1.22,color:'#a8d8dc',rotation:-17.24,tilt:97.77,a:19.18916464,period:30685.4,temperature:'≈ −195 °C · referencia atmosférica',pressure:'Sin superficie sólida definida',composition:'Envoltura de hidrógeno y helio; interior rico en agua, amoníaco y metano.',atmosphere:'Hidrógeno, helio y metano.',description:'Su eje está tan inclinado que parece girar de costado.',texture:'uranus.jpg',ring:[1.65,2.05]},
 {id:'neptune',en:'Neptune',name:'Neptuno',type:'Gigante helado',radius:24622,visual:1.19,color:'#719bda',rotation:16.11,tilt:28.32,a:30.06992276,period:60189.018,temperature:'≈ −200 °C · referencia atmosférica',pressure:'Sin superficie sólida definida',composition:'Envoltura gaseosa e interior rico en compuestos de agua, amoníaco y metano.',atmosphere:'Hidrógeno, helio y metano.',description:'Un mundo lejano y frío con vientos atmosféricos intensos.',texture:'neptune.jpg'},
 {id:'pluto',en:'Pluto',name:'Plutón',type:'Planeta enano',radius:1188.3,visual:.27,color:'#c6b5a4',rotation:-153.2928,tilt:119.6,a:39.482,period:90560,temperature:'≈ −225 °C · media',pressure:'Atmósfera tenue y variable',composition:'Roca y hielos de agua, nitrógeno y otros compuestos.',atmosphere:'Principalmente nitrógeno, con metano y monóxido de carbono.',description:'Un planeta enano del cinturón de Kuiper, acompañado por Caronte y otras lunas.',source:'https://science.nasa.gov/dwarf-planets/pluto/facts/'}
 ],
 moonFacts:{
 '301':{en:'Moon',name:'Luna',aliases:['moon'],radius:1737.4,rotation:655.728,texture:'maps/lunar/color-2048.jpg',composition:'Corteza y manto rocosos; núcleo pequeño.',atmosphere:'Exosfera muy tenue.',pressure:'Exosfera; presión extremadamente baja',description:'Su rotación está acoplada a su órbita: muestra aproximadamente la misma cara hacia la Tierra.'},
 '401':{name:'Fobos',aliases:['phobos'],radius:11.1,rotation:7.65384,description:'La pequeña luna interior de Marte, de forma irregular.'},
 '402':{name:'Deimos',radius:6.2,rotation:30.312,description:'La luna exterior de Marte, pequeña y cubierta de regolito.'},
 '501':{name:'Ío',aliases:['io'],radius:1821.6,rotation:42.4593,composition:'Roca y silicatos; superficie con azufre y compuestos volcánicos.',atmosphere:'Muy tenue, dominada por dióxido de azufre.',description:'Su intensa actividad volcánica se alimenta del calentamiento de marea.'},
 '502':{name:'Europa',radius:1560.8,rotation:85.228,composition:'Corteza de hielo, interior rocoso y evidencias de un océano subsuperficial.',atmosphere:'Muy tenue, con oxígeno.'},
 '503':{name:'Ganímedes',aliases:['ganymede'],radius:2631.2,rotation:171.709,description:'La luna más grande del sistema solar, con campo magnético propio.'},
 '504':{name:'Calisto',aliases:['callisto'],radius:2410.3,rotation:400.536,description:'Hielo y roca bajo una superficie muy antigua y craterizada.'},
 '601':{name:'Mimas',radius:198.2,rotation:22.618},
 '602':{name:'Encélado',aliases:['enceladus'],radius:252.1,rotation:32.885,composition:'Hielo, interior rocoso y océano subsuperficial.',description:'Expulsa material rico en agua desde fracturas cercanas al polo sur.'},
 '603':{name:'Tetis',aliases:['tethys'],radius:531.1,rotation:45.307},
 '604':{name:'Dione',radius:561.4,rotation:65.686},
 '605':{name:'Rea',aliases:['rhea'],radius:763.8,rotation:108.42},
 '606':{name:'Titán',aliases:['titan'],radius:2574.7,rotation:382.69,temperature:'≈ −179 °C · superficie',pressure:'≈ 1,5 bar · superficie',composition:'Hielo y roca; lagos y mares de hidrocarburos.',atmosphere:'Principalmente nitrógeno, con metano y bruma orgánica.',description:'Una luna con atmósfera densa, nubes y un ciclo de metano.',atmosColor:'#dbad68'},
 '607':{name:'Hiperión',aliases:['hyperion'],radius:135,rotation:null,description:'Luna irregular de rotación caótica: no se le asigna un giro uniforme.'},
 '608':{name:'Jápeto',aliases:['iapetus'],radius:734.5,rotation:1903.7},
 '609':{name:'Febe',aliases:['phoebe'],radius:106.5,rotation:9.2735},
 '701':{name:'Ariel',radius:578.9,rotation:60.489},'702':{name:'Umbriel',radius:584.7,rotation:99.46},'703':{name:'Titania',radius:788.9,rotation:208.94},'704':{name:'Oberón',aliases:['oberon'],radius:761.4,rotation:323.12},'705':{name:'Miranda',radius:235.8,rotation:33.923},
 '801':{name:'Tritón',aliases:['triton'],radius:1353.4,rotation:-141.04,atmosphere:'Principalmente nitrógeno; muy tenue.',description:'Su órbita alrededor de Neptuno es retrógrada.'},
 '901':{name:'Caronte',aliases:['charon'],radius:606,rotation:-153.293,description:'Plutón y Caronte se muestran mutuamente casi la misma cara.'}
 },
 jpl:{
 mercury:[[.38709927,.20563593,7.00497902,252.2503235,77.45779628,48.33076593],[.00000037,.00001906,-.00594749,149472.67411175,.16047689,-.12534081]],
 venus:[[.72333566,.00677672,3.39467605,181.9790995,131.60246718,76.67984255],[.0000039,-.00004107,-.0007889,58517.81538729,.00268329,-.27769418]],
 earth:[[1.00000261,.01671123,-.00001531,100.46457166,102.93768193,0],[.00000562,-.00004392,-.01294668,35999.37244981,.32327364,0]],
 mars:[[1.52371034,.0933941,1.84969142,-4.55343205,-23.94362959,49.55953891],[.00001847,.00007882,-.00813131,19140.30268499,.44441088,-.29257343]],
 jupiter:[[5.202887,.04838624,1.30439695,34.39644051,14.72847983,100.47390909],[-.00011607,-.00013253,-.00183714,3034.74612775,.21252668,.20469106]],
 saturn:[[9.53667594,.05386179,2.48599187,49.95424423,92.59887831,113.66242448],[-.0012506,-.00050991,.00193609,1222.49362201,-.41897216,-.28867794]],
 uranus:[[19.18916464,.04725744,.77263783,313.23810451,170.9542763,74.01692503],[-.00196176,-.00004397,-.00242939,428.48202785,.40805281,.04240589]],
 neptune:[[30.06992276,.00859048,1.77004347,-55.12002969,44.96476227,131.78422574],[.00026291,.00005105,.00035372,218.45945325,-.32241464,-.00508664]]
 }
};
Data.bodies.forEach(function(b){b.source=b.source||'https://science.nasa.gov/'+b.id+'/facts/';});

/* NASA NSSDCA: solar days, distinct from sidereal rotation. Giant planets use reference atmosphere rotation. */
const solarDays={"mercury": 4222.6, "venus": 2802.0, "earth": 24.0, "mars": 24.6597, "jupiter": 9.9259, "saturn": 10.656, "uranus": 17.24, "neptune": 16.11, "pluto": 153.282};
Data.bodies.forEach(b=>{b.solarDayHours=solarDays[b.id];});
