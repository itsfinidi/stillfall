import { crear, pulsar, soltar, avanzar, corrientes } from './vuelo.mjs'
import { dibujar } from './paisaje.mjs'
import { escena } from './oceano.mjs'
import * as musica from './musica.mjs'
import { TEXTOS, LUGARES, SUCESOS, idiomaDe, porDefecto, sanear, leer, escribir,
  diarioVacio, sanearDiario, registrar, pilotar, nombreFoto } from './controles.mjs'

const $ = selector => document.querySelector(selector)
const $$ = selector => [...document.querySelectorAll(selector)]
const canvas = $('canvas')
const ctx = canvas.getContext('2d',{alpha:false})
const e=crear()
const demo=new URLSearchParams(location.search)
const automatico=demo.get('demo')==='1'
const limpio=demo.get('clean')==='1'
const reel=demo.get('view')==='reel'
const CLAVE='stillfall.ajustes', CLAVE_DIARIO='stillfall.diario'
let almacen=null
try { almacen=localStorage } catch {}
const ajustes=sanear(leer(almacen,CLAVE), porDefecto({
  reducido:matchMedia('(prefers-reduced-motion: reduce)').matches,
  modesto:navigator.connection?.saveData || navigator.deviceMemory<=2
}))
const diario=sanearDiario(leer(almacen,CLAVE_DIARIO))
const tactil=!matchMedia('(pointer:fine)').matches
let fase='inicio', silenciado=false, dedo=null, anterior=0, reloj=0
let enDeriva=false, previa='inicio', porPuntero=false, foto=null, grabacion=null
let T=TEXTOS.es

const flags=()=>({ reducido:ajustes.reducido, bajo:ajustes.calidad==='baja' })
const guardar=()=>escribir(almacen,CLAVE,ajustes)
const abierto=()=>$('dialog[open]')

function ajustar() {
  if (reel) { canvas.width=1920; canvas.height=1080 }
  else {
    const techo=ajustes.calidad==='baja' ? [1.25,1440] : [2,2160]
    const escala=Math.min(devicePixelRatio, techo[1]/Math.max(innerWidth,innerHeight), techo[0])
    canvas.width=Math.round(innerWidth*escala)
    canvas.height=Math.round(innerHeight*escala)
  }
  dibujar(ctx,e,reloj,flags())
}

// ——— Idioma ———
function traducir() {
  const idioma=idiomaDe(ajustes.idioma, navigator.languages || [navigator.language])
  T=TEXTOS[idioma]
  document.documentElement.lang=idioma
  document.title=T.titulo
  for (const n of $$('[data-t]')) n.textContent=T[n.dataset.t]
  for (const n of $$('[data-t-aria]')) n.setAttribute('aria-label',T[n.dataset.tAria])
  for (const n of $$('[data-t-title]')) { n.title=T[n.dataset.tTitle]; n.setAttribute('aria-label',T[n.dataset.tTitle]) }
  $('nav').setAttribute('aria-label', idioma==='es'?'Controles':'Controls')
  $('#gesto').textContent=tactil?T.toca:T.pulsa
  $('#comenzar span').textContent=fase==='pausa'?T.continuar:T.comenzar
  marcarSonido()
  marcarGrabacion()
  pintarDiario()
}

// ——— Estado ———
function cambiar(nueva) {
  fase=nueva
  const jugando=fase==='partida'
  $('#pausa').hidden=!jugando
  $('#comenzar').disabled=jugando
  $('#comenzar span').textContent=fase==='pausa'?T.continuar:T.comenzar
  $('footer').inert=fase!=='inicio' && fase!=='pausa'
  $('header').inert=$('footer').inert
  document.body.dataset.estado=jugando?'navegando':fase
  anterior=performance.now()
}

function despertarAudio() {
  if (silenciado || fase!=='partida') return
  musica.activar()
  musica.volumenes?.(ajustes.musica, ajustes.ambiente)
}
function empezar() {
  if (fase==='partida' || fase==='foto') return
  cambiar('partida')
  despertarAudio()
}
function pausar() {
  if (fase!=='partida') return
  dedo=null
  soltar(e)
  musica.pausar()
  cambiar('pausa')
}
function marcarSonido() {
  $('#sonido').setAttribute('aria-pressed',String(silenciado))
  const texto=silenciado?T.sonar:T.silenciar
  $('#sonido').title=texto
  $('#sonido').setAttribute('aria-label',T.silenciar)
}
function sonido() {
  silenciado=!silenciado
  marcarSonido()
  musica.silenciar(silenciado)
  despertarAudio()
}

// ——— Avisos discretos ———
const cola=[]
let avisando=false
function avisar(texto, etiqueta='') {
  if (limpio) return
  cola.push([texto,etiqueta])
  if (!avisando) siguienteAviso()
}
function siguienteAviso() {
  const item=cola.shift()
  const caja=$('#aviso')
  if (!item) { avisando=false; return }
  avisando=true
  caja.replaceChildren()
  if (item[1]) { const s=document.createElement('small'); s.textContent=item[1]; caja.append(s) }
  caja.append(item[0])
  caja.classList.add('visible')
  setTimeout(()=>{ caja.classList.remove('visible'); setTimeout(siguienteAviso,900) }, 3200)
}

// ——— Modo ambiente ———
let ocultar=0
function deriva(valor) {
  valor=Boolean(valor)
  $('[name=ambiente]').checked=valor
  if (valor===enDeriva) return
  enDeriva=valor
  document.body.toggleAttribute('data-deriva',valor)
  dedo=null
  soltar(e)
  if (valor && fase!=='partida') empezar()
  avisar(valor?T.ambienteOn:T.ambienteOff)
}
function mostrarControles() {
  if (!enDeriva) return
  document.body.toggleAttribute('data-mostrar',true)
  clearTimeout(ocultar)
  ocultar=setTimeout(()=>document.body.removeAttribute('data-mostrar'),2600)
}

// ——— Diario ———
function pintarDiario() {
  const fecha=ms=>new Date(ms).toLocaleDateString(document.documentElement.lang,{day:'numeric',month:'short'})
  for (const [lista,grupo,claves,nombres] of [['#d-lugares','lugares',LUGARES,T.l],['#d-sucesos','sucesos',SUCESOS,T.s]]) {
    $(lista).replaceChildren(...claves.map(k=>{
      const li=document.createElement('li'), visto=diario[grupo][k]
      if (visto) {
        const t=document.createElement('time')
        t.dateTime=new Date(visto).toISOString()
        t.textContent=fecha(visto)
        li.append(nombres[k],t)
      } else {
        li.className='oculto'
        li.textContent='· · ·'
        li.setAttribute('aria-label',T.oculto)
      }
      return li
    }))
  }
  const n=Object.keys(diario.lugares).length+Object.keys(diario.sucesos).length
  $('#cuenta').textContent=`${n}/${LUGARES.length+SUCESOS.length}`
  $('#vacio').hidden=n>0
}
function descubrir(s) {
  const nuevos=registrar(diario,s)
  if (!nuevos.length) return
  escribir(almacen,CLAVE_DIARIO,diario)
  pintarDiario()
  for (const [tipo,k] of nuevos) avisar(tipo==='l'?T.l[k]:T.s[k], T.descubierto)
}

// ——— Paneles ———
function abrir(dialogo, ev) {
  if (abierto() || (fase==='foto' && dialogo.id!=='retrato')) return
  porPuntero=Boolean(ev?.detail)
  if (fase==='partida' && !enDeriva) { dedo=null; soltar(e) }
  dialogo.showModal()
}
for (const d of $$('dialog')) {
  d.addEventListener('click',ev=>{
    if (ev.target.closest('.cerrar')) return d.close()
    if (ev.target!==d) return
    const r=d.getBoundingClientRect()
    if (ev.clientX<r.left || ev.clientX>r.right || ev.clientY<r.top || ev.clientY>r.bottom) d.close()
  })
  d.addEventListener('close',()=>{ if (porPuntero) document.activeElement?.blur() })
}
function pestana(id) {
  for (const t of $$('[role=tab]')) {
    const activa=t.id===id
    t.setAttribute('aria-selected',String(activa))
    t.tabIndex=activa?0:-1
    $('#'+t.getAttribute('aria-controls')).hidden=!activa
  }
}
for (const t of $$('[role=tab]')) {
  t.onclick=()=>pestana(t.id)
  t.onkeydown=ev=>{
    if (!['ArrowRight','ArrowLeft','Home','End'].includes(ev.key)) return
    ev.preventDefault()
    const otra=ev.key==='Home'?$('#t-ajustes'):ev.key==='End'?$('#t-diario'):$$('[role=tab]').find(x=>x!==t)
    pestana(otra.id); otra.focus()
  }
}

function sincronizarPanel() {
  for (const n of ['idioma','calidad']) $(`[name=${n}][value=${ajustes[n]}]`).checked=true
  $('[name=reducido]').checked=ajustes.reducido
  $('[name=ambiente]').checked=enDeriva
  for (const [nombre,clave] of [['musica','musica'],['ambienteVol','ambiente']]) {
    const r=$(`[name=${nombre}]`)
    r.value=ajustes[clave]
    r.nextElementSibling.value=`${Math.round(ajustes[clave]*100)}`
  }
  document.body.toggleAttribute('data-reducido',ajustes.reducido)
}
$('#panel').addEventListener('change',ev=>{
  const {name,value,checked}=ev.target
  if (name==='idioma') { ajustes.idioma=value; traducir() }
  if (name==='calidad') { ajustes.calidad=value; ajustar() }
  if (name==='reducido') ajustes.reducido=checked
  if (name==='ambiente') return deriva(checked)
  if (name==='musica' || name==='ambienteVol') ajustes[name==='musica'?'musica':'ambiente']=Number(value)
  sincronizarPanel()
  guardar()
})
$('#panel').addEventListener('input',ev=>{
  const {name,value}=ev.target
  if (name!=='musica' && name!=='ambienteVol') return
  ajustes[name==='musica'?'musica':'ambiente']=Number(value)
  ev.target.nextElementSibling.value=`${Math.round(value*100)}`
  musica.volumenes?.(ajustes.musica, ajustes.ambiente)
})

// ——— Foto ———
let solicitud=0
function formatoInicial() { return innerHeight>innerWidth ? 'v' : 'h' }
async function revelar(formato,ev) {
  const turno=++solicitud
  $('#guardar').disabled=true
  $('#compartir').hidden=true
  try {
    await prepararFoto(formato,turno)
    if(turno!==solicitud)return
    $('#guardar').disabled=false
    if(!$('#retrato').open)abrir($('#retrato'),ev)
  } catch {
    if(turno!==solicitud)return
    if($('#retrato').open)$('#retrato').close()
    else salirFoto()
    avisar(T.errorFoto)
  }
}
async function prepararFoto(formato,turno) {
  const [w,h]=formato==='v'?[1080,1920]:[1920,1080]
  const lienzo=document.createElement('canvas')
  lienzo.width=w; lienzo.height=h
  dibujar(lienzo.getContext('2d',{alpha:false}),e,reloj,{reducido:ajustes.reducido,bajo:false})
  const blob=await new Promise(ok=>lienzo.toBlob(ok,'image/png'))
  if(turno!==solicitud)return
  if(!blob)throw Error('PNG')
  if (foto?.url) URL.revokeObjectURL(foto.url)
  foto={ blob, w, h, url:URL.createObjectURL(blob), nombre:nombreFoto(new Date(),w,h) }
  $('#vista').src=foto.url
  $('#vista').alt=`Stillfall ${w}×${h}`
  $('#medida').textContent=`${w} × ${h} · PNG`
  const archivo=new File([blob],foto.nombre,{type:'image/png'})
  $('#compartir').hidden=!(navigator.canShare?.({files:[archivo]}))
  foto.archivo=archivo
}
async function retratar(ev) {
  if (abierto() || fase==='foto') return
  previa=fase
  if (fase==='partida') { dedo=null; soltar(e); musica.pausar() }
  cambiar('foto')
  const formato=formatoInicial()
  $(`[name=formato][value=${formato}]`).checked=true
  await revelar(formato,ev)
}
$('#retrato').addEventListener('change',ev=>{ if (ev.target.name==='formato') revelar(ev.target.value) })
function salirFoto(){
  if (fase!=='foto') return
  solicitud++
  if(foto)URL.revokeObjectURL(foto.url)
  foto=null
  $('#vista').removeAttribute('src')
  cambiar(previa)
  despertarAudio()
}
$('#retrato').addEventListener('close',salirFoto)
$('#guardar').onclick=()=>{
  if (!foto) return
  const a=document.createElement('a')
  a.href=foto.url; a.download=foto.nombre
  document.body.append(a); a.click(); a.remove()
  avisar(T.fotoGuardada)
}
$('#compartir').onclick=async ()=>{
  try { await navigator.share({files:[foto.archivo],title:'Stillfall'}) }
  catch (error) { if (error.name!=='AbortError') $('#compartir').hidden=true }
}

// ——— Grabación WebM ———
const soportaVideo=typeof MediaRecorder!=='undefined' && Boolean(HTMLCanvasElement.prototype.captureStream)
  && (MediaRecorder.isTypeSupported?.('video/webm') ?? true)
$('#grabar').hidden=!soportaVideo || limpio
function marcarGrabacion() {
  const b=$('#grabar')
  b.setAttribute('aria-pressed',String(Boolean(grabacion)))
  b.querySelector('span').textContent=grabacion?T.detener:T.grabar
}
async function grabarVideo(segundos=20) {
  if (!soportaVideo) return
  if (grabacion) { grabacion.abort(); return }
  grabacion=new AbortController()
  const {signal}=grabacion
  marcarGrabacion()
  if (fase==='inicio' || fase==='pausa') empezar()
  if (!limpio) avisar(`${segundos} s`,T.grabando)
  try {
    const {grabar}=await import('./grabar.mjs')
    await grabar(segundos, c=>dibujar(c,e,reloj,{reducido:ajustes.reducido,bajo:false}), {signal, origen:reel?canvas:null})
    avisar(T.grabado)
  } catch (error) {
    if (error?.name!=='AbortError') { console.warn('Stillfall:',error); avisar(T.errorGrabar) }
  } finally {
    grabacion=null
    marcarGrabacion()
  }
}
$('#grabar').onclick=()=>{ grabarVideo(20); if (grabacion) $('#panel').close() }

// ——— Botones ———
$('#comenzar').onclick=empezar
$('#deriva').onclick=()=>deriva(true)
$('#pausa').onclick=pausar
$('#sonido').onclick=sonido
$('#foto').onclick=retratar
$('#ajustes').onclick=ev=>{ sincronizarPanel(); pestana('t-ajustes'); abrir($('#panel'),ev) }
$('nav').addEventListener('click',ev=>{
  if(ev.detail>0) ev.target.closest('button')?.blur()
})
$('#pantalla').hidden=!document.fullscreenEnabled
$('#pantalla').onclick=async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch { $('#pantalla').hidden=true }
}

// ——— Entrada ———
// El audio móvil solo puede arrancar dentro de un gesto: cualquiera sirve.
window.addEventListener('pointerdown',despertarAudio,true)
window.addEventListener('pointerup',ev=>{if(ev.pointerType==='touch')despertarAudio()},true)
window.addEventListener('keydown',ev=>{ if (!ev.repeat) despertarAudio() },true)
window.addEventListener('pointermove',mostrarControles,{passive:true})

canvas.onpointerdown=ev=>{
  if (ev.button!==0 || dedo!==null || abierto()) return
  document.activeElement?.blur()
  if (fase==='inicio' || fase==='pausa') return empezar()
  if (fase!=='partida') return
  if (enDeriva) deriva(false)
  dedo=ev.pointerId
  canvas.setPointerCapture(dedo)
  pulsar(e)
}
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=ev=>{
  if (ev.pointerId===dedo) { dedo=null; soltar(e) }
}
window.addEventListener('keydown',ev=>{
  if (ev.altKey || ev.metaKey || ev.ctrlKey || ev.repeat || abierto() || fase==='foto') return
  if (ev.code==='Space') {
    if (ev.target.matches(':is(button,input):focus-visible')) return
    ev.preventDefault()
    if (fase==='partida') {
      if (enDeriva) deriva(false)
      pulsar(e)
    } else empezar()
  }
  if (ev.code==='KeyP') {
    if (fase==='partida') pausar()
    else if (fase==='pausa') empezar()
  }
  if (ev.code==='KeyM') sonido()
  if (ev.code==='KeyC') retratar()
  if (ev.code==='KeyA') deriva(!enDeriva)
  if (enDeriva) mostrarControles()
})
window.addEventListener('keyup',ev=>{ if(ev.code==='Space' && !enDeriva) soltar(e) })
window.addEventListener('blur',pausar)
document.addEventListener('visibilitychange',()=>{ if (document.hidden) pausar() })
window.addEventListener('resize',ajustar)
screen.orientation?.addEventListener?.('change',ajustar)

function frame(ahora) {
  const dt=Math.max(0,Math.min(.1,(ahora-anterior)/1000))
  anterior=ahora
  if (fase==='partida') {
    if (enDeriva) { if (pilotar(e,corrientes(e.tiempo))==='pulsar') pulsar(e) }
    else if (automatico) {
      if (!e.altura && e.tiempo%10>4.4 && e.tiempo%10<4.8) pulsar(e)
      if (e.tiempo%10>7) soltar(e)
    }
    const aterrizo=avanzar(e,dt)
    const estado=e.planeando?'planeando':e.altura?'saltando':'navegando'
    if (document.body.dataset.estado!==estado) document.body.dataset.estado=estado
    const s=escena(e.tiempo)
    musica.sonar(e,aterrizo,s)
    if (!automatico) descubrir(s)
  }
  if (fase!=='pausa' && fase!=='foto') {
    reloj+=dt
    dibujar(ctx,e,reloj,flags())
  }
  requestAnimationFrame(frame)
}

if (limpio) document.body.toggleAttribute('data-limpio',true)
if (reel) document.body.dataset.vista='reel'
sincronizarPanel()
traducir()
musica.volumenes?.(ajustes.musica, ajustes.ambiente)
ajustar()
cambiar(automatico?'partida':'inicio')
requestAnimationFrame(frame)
const auto=Number(demo.get('autorecord'))
if (auto>0) grabarVideo(Math.min(auto,180))
