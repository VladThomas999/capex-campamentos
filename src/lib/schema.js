// Estructura del Excel CAPEX_nov_2026: hojas, columnas (misma letra que en Excel), tipos y listas.
// Tipos: id | camp | ro (solo lectura) | t texto | n número | d fecha | ta texto largo | gps | fot (fotos: oculto en la app, vacío en el Excel) | c calculado | Lst* lista
export const LS={LstSiNo:["Sí","No"],LstSiNoNA:["Sí","No","No aplica"],LstEstado:["Bueno","Regular","Malo","No existe"],LstUso:["Hombres","Mujeres","Mixto"],LstConstr:["Hormigón / bloque","Madera","Caña o mixta","Contenedor modular","Estructura metálica / prefabricado"],LstTipoBod:["Balanceado","Químicos","Peróxido de hidrógeno","Insumos","Combustible y lubricantes","Otros materiales","Mixta"],LstTipoTal:["Soldadura","Mecánico","Aireación (aireadores)","Eléctrico","Carpintería","Mixto","Moto","Fuera de borda","AQ1"],LstFuenteAg:["Red pública","Pozo","Tanquero","Río o estero con potabilización","Agua lluvia","Mixta"],LstTratam:["Cloración","Filtración","Filtración + cloración","Ósmosis / UV","Ninguno"],LstAnalisis:["Cumple","No cumple","Sin análisis"],LstAguasN:["Alcantarillado público","Pozo séptico","Biodigestor","Planta de tratamiento","Letrina / pozo ciego","Baño portátil","Descarga directa"],LstNecesidad:["Ninguna","Reparar","Reconstruir","Reemplazar","Construir nuevo","Ampliar","Adecuar","Adquirir equipo"],LstEnergia:["Red eléctrica","Generador","Red + generador","Solar"],LstVent:["Ver diagnóstico de ventilación","Adecuada","Insuficiente"]};
export const CAMPS=[["CAMARON","Christian"],["INDUCAM","Christian"],["ISLA JOSEFINA","Christian"],["ISLA JOSEFINA SUR","Christian"],["MARCHENA","Christian"],["ACUALIT","Daniel"],["BIOREY","Daniel"],["CAMINO REAL","Daniel"],["COAQUE","Daniel"],["FINCACUA","Daniel"],["GRANMAR","Daniel"],["JUANANU","Daniel"],["NORTEMATEX OFICINA","Daniel"],["OPERADORES","Daniel"],["SOLCAMARON","Daniel"],["BIOFINA","Franklin"],["BIOSUPER","Franklin"],["ESTEROMAR","Franklin"],["GOLFOMAR","Franklin"],["KAMACLUSA","Franklin"],["LARVIQUEST 1","Franklin"],["LARVIQUEST 2","Franklin"],["LARVIQUEST 3","Franklin"],["LARVIQUEST 4","Franklin"],["MARGOLFO","Franklin"],["MARICULTURA","Franklin"],["RIO NILO S.A.","Franklin"],["EMBARCACIONES","Hellen"],["JOSEFINA","Hellen"],["LANCONOR","Hellen"],["NATURISA","Hellen"],["NATURISA OFICINA","Hellen"],["PESJOYA","Hellen"],["SEGURIDAD FISICA","Hellen"],["TALLER 701","Hellen"],["TALLER 702","Hellen"],["BONANZA","Jean"],["LOS GELICES","Jean"],["ROBLEMAR","Jean"]];
export const ENC=["Christian","Daniel","Franklin","Hellen","Jean"];
// Administrador de cada campamento (columna D de Datos generales). Si el campamento está en la lista, el campo es fijo y no editable. Sin correos: la página es pública.
export const ADMIN={"CAMARON":"VILLACRES MOSQUERA WASHINGTON BOLIVAR","INDUCAM":"VELIZ CENTENO CHRISTIAN ADRIAN","ISLA JOSEFINA":"TORRES ACOSTA ROBERTO CARLOS","ISLA JOSEFINA SUR":"TORRES ACOSTA ROBERTO CARLOS","MARCHENA":"VILLACRES MOSQUERA WASHINGTON BOLIVAR","ACUALIT":"RAMIREZ ANDRADE MARIA SOLEDAD","BIOREY":"VILLACRES MOSQUERA WASHINGTON BOLIVAR","CAMINO REAL":"VILLACRES MOSQUERA WASHINGTON BOLIVAR","COAQUE":"RESABALA DIAZ LUIS ALBERTO","FINCACUA":"RAMIREZ ANDRADE MARIA SOLEDAD","GRANMAR":"COTRINA MARTILLO STAVROS FRANCISCO","JUANANU":"OLEAS VASCONEZ JOSE ENRIQUE","NORTEMATEX OFICINA":"CAROFILIS MACIAS JAVIER FERNANDO","OPERADORES":"ESPAÑA QUIÑONEZ WILSON GERMAN","SOLCAMARON":"No aplica","BIOFINA":"ROBERTO REYES","BIOSUPER":"DIXON VALERO","ESTEROMAR":"AGUIRRE MOROCHO EDGAR AUGUSTO","GOLFOMAR":"TOMALA ALVIA CARLOS ELOY","KAMACLUSA":"BAMBA VILELA EDWIN EDULFO","LARVIQUEST 1":"ROCA SOLANO JIMMY ELEUTERIO","LARVIQUEST 2":"REYES FIGUEROA EDER FABIAN","LARVIQUEST 3":"SUAREZ BAQUERIZO GUILLERMO EDUARDO","LARVIQUEST 4":"PEÑAFIEL MENA JOSE RAMON","MARGOLFO":"AGUIRRE MOROCHO EDGAR AUGUSTO","MARICULTURA":"BAMBA VILELA EDWIN EDULFO","RIO NILO S.A.":"MORA MEDRANDA YOEL ALEXANDER","EMBARCACIONES":"MANRIQUE SEVILLANO ARNOLD SADOC","JOSEFINA":"FRANCO VELEZ RONALD VIDAL","LANCONOR":"HIDALGO ROMERO YONAIRA ELIZABETH","NATURISA":"TORRES ACOSTA ROBERTO CARLOS","PESJOYA":"TORRES ACOSTA ROBERTO CARLOS","SEGURIDAD FISICA":"BELTRAN GUTIERREZ ALEX FERNANDO","TALLER 702":"GOMEZ ARREAGA EDUARDO","BONANZA":"RAMOS SUAREZ LUIS WALTER","LOS GELICES":"MACAS PIGUAVE DANIEL ENRIQUE","ROBLEMAR":"RAMOS SUAREZ LUIS WALTER"};
// Campamentos quitados de la lista. Sus datos guardados (celular y nube) NO se borran;
// si alguno ya tiene fichas, el campamento se sigue mostrando para no ocultar información.
export const EXCLUIDOS = ['ACUALIT 2', 'AQUANATURISA S.A.S.']
// Devuelve los datos del campamento con el administrador de la lista; si el campamento no está en la lista, no cambia nada.
export const withAdmin=(n,c)=>(ADMIN[n]&&c&&c.D!==ADMIN[n]?{...c,D:ADMIN[n]}:c);
// Código de la ficha que ve el usuario (campo A, lo escribe él). Las fichas creadas antes de este cambio
// no tienen A: muestran su código automático (_id). El _id sigue existiendo, oculto, para sincronizar.
// ---------- ID de cada ficha (desde capex-v0.8.0-beta) ----------
// [Abreviatura del campamento]-[Área]-[Correlativo de 2 dígitos], p. ej. BF-DOR-05. Se genera solo,
// igual que la fórmula de la columna A del Excel: el número es el orden de la ficha dentro de su
// campamento y área (empieza en 01). Abreviaturas = hoja Listas (columnas P y Q) de la plantilla.
// Si el campamento no tiene abreviatura sale "SIN-ABREV". El _id interno no cambia nunca.
export const ABREV = {"CAMARON": "CA", "INDUCAM": "IN", "MARCHENA": "MH", "ACUALIT": "AL", "ACUALIT 2": "AL2", "BIOREY": "BR", "CAMINO REAL": "CR", "COAQUE": "CO", "FINCACUA": "FI", "GRANMAR": "GR", "JUANANU": "JU", "NORTEMATEX OFICINA": "NX", "BIOFINA": "BF", "BIOSUPER": "BS", "ESTEROMAR": "ES", "GOLFOMAR": "GO", "KAMACLUSA": "KA", "LARVIQUEST 1": "LQ1", "LARVIQUEST 2": "LQ2", "LARVIQUEST 3": "LQ3", "LARVIQUEST 4": "LQ4", "MARGOLFO": "MG", "MARICULTURA": "MA", "RIO NILO S.A.": "RN", "EMBARCACIONES": "EMB", "JOSEFINA": "JO", "LANCONOR": "LA", "NATURISA": "NA", "PESJOYA": "PE", "TALLER 701": "TA701", "TALLER 702": "TA702", "BONANZA": "BO", "LOS GELICES": "GE", "ROBLEMAR": "RO"}
// Orden de las fichas: _o (orden asignado al crear o importar) y, si no lo tiene, el _id
const ordKey = (r) => (r._o != null ? 'A' + String(r._o).padStart(15, '0') : 'B' + r._id)
export const recOrder = (a, b) => { const x = ordKey(a), y = ordKey(b); return x < y ? -1 : x > y ? 1 : 0 }
let CODES = new Map()
let CODES_FOR = null
export function refreshCodes(D) {
  if (!D || D === CODES_FOR) return
  const m = new Map()
  for (const k of ['DOR', 'COC', 'BOD', 'TAL', 'SSH', 'AGU', 'ANE']) {
    const cnt = {}
    for (const r of [...(D.recs[k] || [])].sort(recOrder)) {
      cnt[r.B] = (cnt[r.B] || 0) + 1
      m.set(r._id, `${ABREV[r.B] || 'SIN-ABREV'}-${k}-${String(cnt[r.B]).padStart(2, '0')}`)
    }
  }
  CODES = m; CODES_FOR = D
}
export const recCode = (r) => CODES.get(r._id) || r._id;
export const recName=(r)=>recCode(r).trim()||"Sin código";
export const P={m2Cama:4,altDorm:2.3,sepLit:1.5,m2Trab:2,altLocal:3,umbralCom:50,m2Com:1.2,trabLlave:50,ltsP:150,ltsD:50,distSSHH:75};
export const tail=(f,o,n,d,c)=>[["#","Registro e inversión CAPEX"],[f,"Fotos (códigos)","fot"],[o,"Observaciones","ta"],[n,"Necesidad CAPEX","LstNecesidad"],[d,"Descripción de la inversión propuesta","ta"],[c,"Costo estimado USD","n"]];
export const DG={n:"Datos generales",d:"Una fila por campamento. Población: contar a todos los que usan las instalaciones (propios y contratistas). Si un centro no tiene campamento, marcar \"No\" en la columna C y dejar el resto en blanco.",cols:[
["#","Identificación"],["A","Campamento","ro"],["B","Encargado SISO","ro"],["C","¿Tiene campamento con pernocta?","LstSiNo"],["D","Administrador del campamento","t"],["E","Fecha de levantamiento","d"],["F","Zona / ubicación","t"],["G","Coordenadas (GPS)","gps"],["H","Energía","LstEnergia"],["I","Distancia a la población más cercana (km)","n"],
["#","Población"],["J","Pernoctan – Hombres","n"],["K","Pernoctan – Mujeres","n"],["L","Total que pernoctan","c"],["M","Solo de día – Hombres","n"],["N","Solo de día – Mujeres","n"],["O","Total hombres","c"],["P","Total mujeres","c"],["Q","Total personas","c"],
["#","Servicios"],["R","Máximo de comensales por turno","n"],["S","Turnos de comida","n"],["T","Fuente de agua","LstFuenteAg"],["U","Sistema de aguas negras","LstAguasN"],["V","Comedor exigido (≥50 trab. y >2 km)","c"],["W","Observaciones generales","ta"]]};
export const SH=[
{k:"DOR",n:"Dormitorios",d:"Una fila por dormitorio o habitación. Medir largo, ancho y altura libre. Contar plazas reales y personas que duermen ahí hoy. La ventilación ya está evaluada: solo referenciar el diagnóstico.",tl:"C",st:"AB",cols:[
["#","Identificación"],["A","ID","id"],["B","Campamento","camp"],["C","Bloque / habitación","t"],["D","Uso","LstUso"],["E","Tipo de construcción","LstConstr"],
["#","Medidas y capacidad"],["F","Largo (m)","n"],["G","Ancho (m)","n"],["H","Altura (m)","n"],["I","Área (m²)","c"],["J","Camas sencillas","n"],["K","Literas (n°)","n"],["L","Plazas existentes","c"],["M","Personas que duermen hoy","n"],["N","Aforo según norma (área / 4 m²)","c"],["O","Déficit de plazas","c"],["P","Altura ≥ 2,30 m","c"],
["#","Condiciones (Art. 35)"],["Q","¿Literas de más de 2 niveles?","LstSiNo"],["R","Separación entre literas ≥ 1,5 m","LstSiNoNA"],["S","Aforo señalizado","LstSiNo"],["T","Energía eléctrica y tomacorrientes","LstSiNo"],["U","Paredes lisas y lavables","LstSiNo"],["V","Piso impermeable (inundado)","LstSiNo"],["W","Estado del techo/losa","LstEstado"],["X","Mallas antimosquito","LstSiNo"],["Y","Ventilación","LstVent"],["Z","Colchones y ropa de cama","LstEstado"],["AA","Casilleros / guardarropa","LstSiNo"],["AB","Resultado Art. 35","c"],
...tail("AC","AD","AE","AF","AG")]},
{k:"COC",n:"Cocina y comedor",d:"Normalmente una fila por campamento. Si hay más de un comedor o cocina, una fila por cada uno. Los comensales por turno se toman de Datos generales.",tl:"",st:"W",cols:[
["#","Identificación"],["A","ID","id"],["B","Campamento","camp"],
["#","Cocina"],["C","Cocina – largo (m)","n"],["D","Cocina – ancho (m)","n"],["E","Área de cocina (m²)","c"],["F","Campana / extracción de humos","LstSiNo"],["G","Cilindros de gas afuera, en caseta ventilada","LstSiNo"],["H","Refrigeración / cámara fría","LstEstado"],["I","Fregadero con agua potable","LstSiNo"],["J","Trampa de grasa","LstSiNo"],["K","Mallas contra vectores","LstSiNo"],["L","Paredes y piso lavables","LstSiNo"],["M","Residuos en recipientes con tapa","LstSiNo"],["N","Extintor en cocina","LstSiNo"],["O","Estado de la cocina","LstEstado"],
["#","Comedor"],["P","Comedor – largo (m)","n"],["Q","Comedor – ancho (m)","n"],["R","Área de comedor (m²)","c"],["S","Puestos (sillas) existentes","n"],["T","Comensales por turno (de Datos generales)","c"],["U","Puestos faltantes","c"],["V","Área de comedor requerida (m²)","c"],["W","Área de comedor suficiente","c"],["X","Alejado de bodegas de químicos y combustibles","LstSiNo"],["Y","Lavamanos antes del comedor","LstSiNo"],["Z","Estado del comedor","LstEstado"],
...tail("AA","AB","AC","AD","AE")]},
{k:"BOD",n:"Bodegas",d:"Una fila por bodega: balanceado, químicos, peróxido, insumos, combustible, otros materiales. En bodegas de químicos, peróxido y combustible las columnas T a W son obligatorias.",tl:"C",st:"AC",cols:[
["#","Identificación"],["A","ID","id"],["B","Campamento","camp"],["C","Tipo de bodega","LstTipoBod"],["D","Nombre / ubicación","t"],
["#","Medidas y contenido"],["E","Largo (m)","n"],["F","Ancho (m)","n"],["G","Altura (m)","n"],["H","Área (m²)","c"],["I","Producto","t"],["J","Cantidad típica almacenada","t"],["K","Capacidad suficiente","LstSiNo"],["L","Tipo de construcción","LstConstr"],
["#","Condiciones"],["M","Piso impermeable","LstSiNo"],["N","Ventilación adecuada","LstSiNo"],["O","Pallets / estibas","LstSiNoNA"],["P","Protegida de sol y lluvia","LstSiNo"],["Q","Instalación eléctrica en buen estado","LstSiNo"],["R","Extintor","LstSiNo"],["S","Señalización / rombo NFPA","LstSiNo"],["T","Kit para derrame","LstSiNo"],["U","Control de plagas","LstSiNoNA"],["V","Cubeto o contención de derrames","LstSiNoNA"],["W","Separación de incompatibles","LstSiNoNA"],["X","Hojas de seguridad (SDS) disponibles","LstSiNoNA"],["Y","Ducha de seguridad / lavaojos","LstSiNoNA"],["Z","¿Químicos o peróxido junto a balanceado o combustibles?","LstSiNoNA"],["AA","Estado del techo","LstEstado"],["AB","Estado general","LstEstado"],["AC","Alerta","c"],
...tail("AD","AE","AF","AG","AH")]},
{k:"TAL",n:"Talleres",d:"Una fila por taller: soldadura, mecánico, aireación (mantenimiento de aireadores), eléctrico, carpintería. Si un mismo galpón tiene varias áreas, una fila por área.",tl:"C",st:"Y",cols:[
["#","Identificación"],["A","ID","id"],["B","Campamento","camp"],["C","Tipo de taller","LstTipoTal"],["D","Nombre / ubicación","t"],
["#","Medidas (Art. 32)"],["E","Largo (m)","n"],["F","Ancho (m)","n"],["G","Altura (m)","n"],["H","Área (m²)","c"],["I","Trabajadores que usan el taller","n"],["J","m² por trabajador","c"],["K","Cumple 2 m² por trabajador","c"],["L","Altura ≥ 3 m","c"],
["#","Condiciones"],["M","Estado del techo","LstEstado"],["N","Estado del piso","LstEstado"],["O","Ventilación / extracción de humos","LstSiNoNA"],["P","Pantallas o biombos de soldadura","LstSiNoNA"],["Q","Cilindros de gases asegurados y separados","LstSiNoNA"],["R","Tablero eléctrico con tapa y protecciones","LstSiNo"],["S","Puesta a tierra","LstSiNo"],["T","Resguardos en esmeril y máquinas","LstSiNoNA"],["U","Extintor","LstSiNo"],["V","Iluminación suficiente","LstSiNo"],["W","Área demarcada y señalizada","LstSiNo"],["X","Orden y almacenamiento de herramientas","LstSiNo"],["Y","Estado general","LstEstado"],
...tail("Z","AA","AB","AC","AD")]},
{k:"SSH",n:"Baterías sanitarias",d:"Una fila por batería sanitaria. Contar solo artefactos que funcionan; los dañados van aparte. La comparación con la norma (Art. 40) se hace sola en la hoja Resumen, por sexo.",tl:"D",st:"U",cols:[
["#","Identificación"],["A","ID","id"],["B","Campamento","camp"],["C","Uso","LstUso"],["D","Ubicación","t"],
["#","Artefactos"],["E","Inodoros funcionando","n"],["F","Inodoros dañados","n"],["G","Urinarios funcionando","n"],["H","Lavamanos funcionando","n"],["I","Duchas funcionando","n"],["J","Duchas con agua caliente","n"],["K","Duchas dañadas","n"],
["#","Condiciones (Art. 40)"],["L","Cabinas de al menos 1,5 × 1,5 m","LstSiNo"],["M","Puertas con cierre interior","LstSiNo"],["N","Ventilación","LstSiNo"],["O","Piso antideslizante","LstSiNo"],["P","¿Fugas o humedad?","LstSiNo"],["Q","Jabón, papel y basurero con tapa","LstSiNo"],["R","Descarga a","LstAguasN"],["S","Distancia al dormitorio o área de trabajo (m)","n"],["T","Distancia ≤ 75 m","c"],["U","Estado general","LstEstado"],
...tail("V","W","X","Y","Z")]},
{k:"AGU",n:"Agua potable",d:"Una fila por campamento (o por sistema si hay más de uno). La autonomía compara la capacidad almacenada con el consumo estimado (litros por persona en Parámetros).",tl:"C",st:"Y",cols:[
["#","Identificación"],["A","ID","id"],["B","Campamento","camp"],["C","Fuente de agua","LstFuenteAg"],["D","Tratamiento","LstTratam"],
["#","Almacenamiento"],["E","N° de cisternas","n"],["F","Capacidad total de cisternas (m³)","n"],["G","N° de tanques elevados","n"],["H","Capacidad de tanques elevados (m³)","n"],["I","Capacidad total de almacenamiento (m³)","c"],["J","Tapa hermética y candado","LstSiNo"],["K","Última limpieza de cisterna","d"],["L","Último análisis de agua","d"],["M","Resultado del análisis","LstAnalisis"],["N","Bomba / hidroneumático","LstEstado"],["O","Frecuencia de abastecimiento (tanquero u otro)","t"],
["#","Consumo y puntos de agua (Art. 39)"],["P","Cómo se entrega el agua para beber","t"],["Q","Puntos de agua para beber","n"],["R","Personas que pernoctan","c"],["S","Personas solo de día","c"],["T","Consumo diario estimado (m³)","c"],["U","Autonomía (días)","c"],["V","Puntos de agua requeridos (1 por 50)","c"],["W","Puntos de agua suficientes","c"],["X","Red de agua no potable independiente y señalizada","LstSiNoNA"],["Y","Estado general","LstEstado"],
...tail("Z","AA","AB","AC","AD")]},
{k:"ANE",n:"Aguas negras",d:"Una fila por sistema (pozo séptico, biodigestor, planta, etc.). Preguntar al administrador cuándo se limpió por última vez y quién lo hace.",tl:"C",st:"T",cols:[
["#","Identificación"],["A","ID","id"],["B","Campamento","camp"],["C","Tipo de sistema","LstAguasN"],["D","Ubicación","t"],["E","Qué descarga (baterías, cocina, duchas)","t"],["F","Capacidad (m³)","n"],["G","Año de construcción","n"],
["#","Mantenimiento y condiciones"],["H","Última limpieza / evacuación","d"],["I","Frecuencia de limpieza","t"],["J","Gestor autorizado para la evacuación","LstSiNoNA"],["K","¿Olores o afloramiento?","LstSiNo"],["L","¿Fugas o rebose?","LstSiNo"],["M","Distancia a cisterna o pozo de agua (m)","n"],["N","Distancia a estero, piscina o canal (m)","n"],["O","¿Descarga sin tratamiento a un cuerpo de agua?","LstSiNo"],["P","Trampa de grasa (cocina)","LstSiNoNA"],["Q","Tapas y registros en buen estado","LstSiNo"],["R","Permiso o registro ambiental","LstSiNoNA"],["S","Estado general","LstEstado"],["T","Alerta","c"],
...tail("U","V","W","X","Y")]}];
export const SHK = Object.fromEntries(SH.map((s) => [s.k, s]))
export const BADV = { LstSiNo: 1, LstSiNoNA: 1, LstUso: 1, LstEstado: 1, LstAnalisis: 1, LstVent: 1 }
export const fotCol = (k) => SHK[k].allCols.find((x) => x[2] === 'fot')[0]
export const costCol = (k) => SHK[k].allCols[SHK[k].allCols.length - 1][0]

// ---------- Plantilla oficial CAPEX_DE_CAMPAMENTOS (dic 2026) ----------
// La app muestra y exporta solo las columnas de esta plantilla, con su letra en el Excel.
// Las claves internas de cada ficha (letras de CAPEX_nov_2026) NO cambian: así los datos ya guardados
// en celulares y en la nube siguen sirviendo. Los campos que la plantilla ya no tiene quedan guardados
// en la ficha pero no se muestran ni se exportan. "PER" es el campo nuevo Personal (columna D de Dormitorios).
export const XL = {"DG":{"A":"A","C":"B","D":"C","E":"D","F":"E","G":"F","H":"G","I":"H","J":"I","K":"J","L":"K","M":"L","N":"M","O":"N","P":"O","Q":"P","R":"Q","S":"R","T":"S","U":"T","V":"U","W":"V"},
  "DOR":{"A":"A","B":"B","C":"C","D":"E","E":"F","F":"G","G":"H","H":"I","I":"J","J":"K","K":"L","L":"M","M":"N","N":"O","O":"P","P":"Q","Q":"R","SEP":"S","S":"T","U":"U","W":"V","X":"W","AB":"X","AD":"Y","AE":"Z","PER":"D"},
  "COC":{"A":"A","B":"B","C":"C","D":"D","E":"E","F":"F","G":"G","H":"H","I":"I","J":"J","K":"K","L":"L","M":"M","N":"N","O":"O","P":"P","Q":"Q","R":"R","S":"S","T":"T","U":"U","V":"V","W":"W","X":"X","Y":"Y","Z":"Z","AB":"AA","AC":"AB"},
  "BOD":{"A":"A","B":"B","C":"C","D":"D","E":"E","F":"F","G":"G","H":"H","I":"I","J":"J","K":"K","L":"L","M":"M","N":"N","P":"O","Q":"P","R":"Q","S":"R","T":"S","U":"T","V":"U","W":"V","X":"W","Y":"X","Z":"Y","AA":"Z","AB":"AA","AC":"AB","AE":"AC","AF":"AD"},
  "TAL":{"A":"A","B":"B","C":"C","D":"D","E":"E","F":"F","G":"G","H":"H","I":"I","J":"J","K":"K","L":"L","M":"M","N":"N","O":"O","P":"P","Q":"Q","R":"R","T":"S","U":"T","X":"U","Y":"V","AA":"W","AB":"X"},
  "SSH":{"A":"A","B":"B","C":"C","D":"D","E":"E","F":"F","G":"G","H":"H","I":"I","K":"J","L":"K","M":"L","N":"M","R":"N","U":"O","W":"P","X":"Q"},
  "AGU":{"A":"A","B":"B","C":"C","D":"D","E":"E","F":"F","G":"G","H":"H","I":"I","J":"J","N":"K","O":"L","R":"M","S":"N","T":"O","U":"P","V":"Q","X":"R","Y":"S","AA":"T","AB":"U"},
  "ANE":{"A":"A","B":"B","C":"C","D":"D","E":"E","F":"F","G":"G","I":"H","K":"I","L":"J","Q":"K","S":"L","T":"M","V":"N","W":"O"}}
;[['DG', DG], ...SH.map((x) => [x.k, x])].forEach(([k, S]) => {
  S.allCols = S.cols.slice()
  if (k === 'DOR') {
    S.allCols.splice(S.allCols.findIndex((c) => c[0] === 'C') + 1, 0, ['PER', 'Personal', 't'])
    // Desde capex-v0.8.5: la separación entre literas se mide en metros (SEP). R (Sí/No) queda para fichas antiguas.
    S.allCols.splice(S.allCols.findIndex((c) => c[0] === 'R') + 1, 0, ['SEP', 'Separación entre literas (m) – mín. 1,5 m', 'n'])
  }
  const vis = []
  S.allCols.forEach((c) => {
    if (c[0] === '#') vis.push(c)
    else if (XL[k][c[0]]) vis.push([c[0], c[1], c[2], XL[k][c[0]]])
  })
  // Quita títulos de sección que quedaron sin campos
  S.cols = vis.filter((c, i) => c[0] !== '#' || (vis[i + 1] && vis[i + 1][0] !== '#'))
})
