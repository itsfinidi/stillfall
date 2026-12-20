// Preferencias, idioma, diario y piloto. Sin DOM salvo almacenamiento opcional.
export const LUGARES='pueblo puente pesca molino bosque observatorio cascada tren ruinas globos arbol'.split(' ')
export const SUCESOS='ballena eclipse estrellas espejo celestes'.split(' ')

export const TEXTOS={
  es:{
    titulo:'Stillfall · Llanura de espejos', subtitulo:'Llanura de espejos',
    lienzo:'Llanura de espejos. Espacio o toque para saltar, mantén para planear. P pausa, M silencio, C foto, A ambiente.',
    comenzar:'Comenzar', continuar:'Continuar', ambiente:'Modo ambiente',
    toca:'Toca', pulsa:'Pulsa espacio', saltar:'para saltar', planear:'Mantén para planear',
    silenciar:'Silenciar (M)', sonar:'Activar sonido (M)', pausa:'Pausa (P)', pantalla:'Pantalla completa',
    foto:'Foto (C)', ajustes:'Ajustes y diario', cerrar:'Cerrar',
    pestanaAjustes:'Ajustes', pestanaDiario:'Diario',
    idioma:'Idioma', auto:'Auto', calidad:'Calidad', alta:'Alta', baja:'Baja',
    reducido:'Movimiento reducido', reducidoNota:'Sin zoom ni destellos',
    ambienteNota:'El viajero sigue las corrientes solo',
    musica:'Música', sonidoAmbiente:'Ambiente',
    grabar:'Grabar vídeo · 20 s', detener:'Detener grabación', grabando:'Grabando',
    grabado:'Vídeo guardado', errorGrabar:'No se pudo grabar',
    teclas:'Espacio salta · P pausa · M silencio · C foto · A ambiente',
    diarioVacio:'Aún sin descubrir', lugares:'Lugares', sucesos:'Sucesos',
    descubierto:'Descubierto', oculto:'Por descubrir',
    fotoTitulo:'Foto', horizontal:'Horizontal', vertical:'Vertical',errorFoto:'No se pudo crear la foto',
    guardar:'Guardar PNG', compartir:'Compartir', fotoGuardada:'Foto guardada',
    ambienteOn:'Modo ambiente', ambienteOff:'Control manual',
    pausado:'En pausa',
    l:{pueblo:'Pueblo sobre pilotes',puente:'Puente de piedra',pesca:'Pescadores',molino:'Molino',bosque:'Bosque inundado',
      observatorio:'Observatorio',cascada:'Cascada',tren:'Tren sobre el agua',ruinas:'Ruinas',globos:'Globos',arbol:'Isla del árbol'},
    s:{ballena:'Salto de ballena',eclipse:'Eclipse',estrellas:'Lluvia de estrellas',espejo:'Espejo del cielo',celestes:'Ballenas celestes'}
  },
  en:{
    titulo:'Stillfall · Mirror Plains', subtitulo:'Mirror Plains',
    lienzo:'Mirror Plains. Space or tap to jump, hold to glide. P pause, M mute, C photo, A ambient.',
    comenzar:'Begin', continuar:'Continue', ambiente:'Ambient mode',
    toca:'Tap', pulsa:'Press space', saltar:'to jump', planear:'Hold to glide',
    silenciar:'Mute (M)', sonar:'Unmute (M)', pausa:'Pause (P)', pantalla:'Full screen',
    foto:'Photo (C)', ajustes:'Settings and journal', cerrar:'Close',
    pestanaAjustes:'Settings', pestanaDiario:'Journal',
    idioma:'Language', auto:'Auto', calidad:'Quality', alta:'High', baja:'Low',
    reducido:'Reduced motion', reducidoNota:'No zoom or flashes',
    ambienteNota:'The traveler follows the currents alone',
    musica:'Music', sonidoAmbiente:'Ambience',
    grabar:'Record video · 20 s', detener:'Stop recording', grabando:'Recording',
    grabado:'Video saved', errorGrabar:'Recording failed',
    teclas:'Space jump · P pause · M mute · C photo · A ambient',
    diarioVacio:'Nothing found yet', lugares:'Places', sucesos:'Wonders',
    descubierto:'Discovered', oculto:'Undiscovered',
    fotoTitulo:'Photo', horizontal:'Landscape', vertical:'Portrait',errorFoto:'Could not create photo',
    guardar:'Save PNG', compartir:'Share', fotoGuardada:'Photo saved',
    ambienteOn:'Ambient mode', ambienteOff:'Manual control',
    pausado:'Paused',
    l:{pueblo:'Stilt village',puente:'Stone bridge',pesca:'Fishers',molino:'Windmill',bosque:'Flooded forest',
      observatorio:'Observatory',cascada:'Waterfall',tren:'Sea train',ruinas:'Ruins',globos:'Balloons',arbol:'Island tree'},
    s:{ballena:'Whale breach',eclipse:'Eclipse',estrellas:'Starfall',espejo:'Sky mirror',celestes:'Sky whales'}
  }
}

export function idiomaDe(preferencia, idiomas=[]) {
  if (preferencia==='es' || preferencia==='en') return preferencia
  return idiomas.some(i=>/^(es|ca|gl|eu)\b/i.test(i)) ? 'es' : 'en'
}

export function porDefecto({reducido=false, modesto=false}={}) {
  return { idioma:'auto', calidad:modesto?'baja':'alta', reducido, musica:.8, ambiente:.8 }
}

const limitar=v=>Math.min(1,Math.max(0,Number(v)))
export function sanear(datos, base) {
  const a={...base}
  if (!datos || typeof datos!=='object') return a
  if (['auto','es','en'].includes(datos.idioma)) a.idioma=datos.idioma
  if (['alta','baja'].includes(datos.calidad)) a.calidad=datos.calidad
  if (typeof datos.reducido==='boolean') a.reducido=datos.reducido
  for (const k of ['musica','ambiente']) if (Number.isFinite(Number(datos[k])) && datos[k]!==null && datos[k]!=='') a[k]=limitar(datos[k])
  return a
}

export function leer(almacen, clave) {
  try { return JSON.parse(almacen?.getItem(clave) ?? 'null') } catch { return null }
}
export function escribir(almacen, clave, valor) {
  try { almacen?.setItem(clave, JSON.stringify(valor)); return true } catch { return false }
}

export function diarioVacio() { return { lugares:{}, sucesos:{} } }
export function sanearDiario(d) {
  const r=diarioVacio()
  for (const [grupo,lista] of [['lugares',LUGARES],['sucesos',SUCESOS]])
    for (const k of lista) if (Number.isFinite(d?.[grupo]?.[k])) r[grupo][k]=d[grupo][k]
  return r
}

// Un lugar cuenta cuando está en el centro de su tramo; un suceso cuando es claramente visible.
export function registrar(diario, s, fecha=Date.now()) {
  const nuevos=[]
  if (s?.lugar && LUGARES.includes(s.lugar) && s.paso>.3 && s.paso<.8 && !(s.lugar in diario.lugares)) {
    diario.lugares[s.lugar]=fecha; nuevos.push(['l',s.lugar])
  }
  if (s?.evento && SUCESOS.includes(s.evento) && s.intensidad>.5 && !(s.evento in diario.sucesos)) {
    diario.sucesos[s.evento]=fecha; nuevos.push(['s',s.evento])
  }
  return nuevos
}

// Piloto del modo ambiente: salta poco antes de cada corriente real y planea hasta posarse.
// proximas = corrientes(e.tiempo) de vuelo.mjs (segundos hasta cada centro).
export function pilotar(e, proximas) {
  if (e.altura===0 && e.velocidad===0 && e.pulsacion===null)
    return proximas.some(t=>t>.5 && t<.66) ? 'pulsar' : null
  if (e.pulsacion===null && e.altura>0 && e.velocidad>0) return 'pulsar'
  return null
}

export function nombreFoto(fecha, w, h, ext='png') {
  const p=n=>String(n).padStart(2,'0')
  const d=`${fecha.getFullYear()}${p(fecha.getMonth()+1)}${p(fecha.getDate())}-${p(fecha.getHours())}${p(fecha.getMinutes())}${p(fecha.getSeconds())}`
  return `stillfall-${d}-${w}x${h}.${ext}`
}
