// Composición compartida por la música en directo y la banda sonora del vídeo.
// Todo es determinista: el mismo instante y el mismo estado dan las mismas notas.

export const PULSO=.75            // negra a 80 por minuto
export const CORCHEA=PULSO/2
export const COMPAS=PULSO*4       // 3 s por acorde
export const TIC=.25              // rejilla de efectos ambientales
export const frecuencia=n=>440*2**((n-69)/12)

const limitar=n=>Math.min(1,Math.max(0,n))
const suave=n=>limitar(n)**2*(3-2*limitar(n))

export function azar(...valores) {
  let h=2166136261
  for(const v of valores){
    h=Math.imul(h^Math.round(v*977),16777619)
    h^=h>>>13
  }
  h=Math.imul(h,1540483477)
  h^=h>>>15
  return (h>>>0)/4294967296
}

// Re mayor. bajo en registro de guitarra, voz para arpegios, tonos para melodía.
const ACORDES={
  D:{bajo:38,voz:[50,57,62,66,69],tonos:[62,66,69],chelo:[50,57,62]},
  Bm:{bajo:47,voz:[54,59,62,64,69],tonos:[59,62,66],chelo:[47,54,59]},
  G:{bajo:43,voz:[50,55,59,62,66],tonos:[59,62,67],chelo:[43,55,59]},
  Asus:{bajo:45,voz:[52,57,62,64,69],tonos:[57,62,64],chelo:[45,52,57]},
  DFs:{bajo:42,voz:[50,57,62,64,69],tonos:[62,66,69],chelo:[42,50,57]},
  Em:{bajo:40,voz:[50,55,59,62,66],tonos:[59,64,67],chelo:[40,52,55]},
  G6:{bajo:43,voz:[52,55,59,62,64],tonos:[59,62,64],chelo:[43,50,59]},
  A:{bajo:45,voz:[52,57,61,64,69],tonos:[61,64,69],chelo:[45,52,61]},
}
export const PROGRESION=['D','Bm','G','Asus','DFs','Em','G6','A']
export const acorde=nombre=>ACORDES[nombre]

const PENTA=[2,4,6,9,11]
export function pentatonica(base,pasos) {
  const lista=[]
  for(let n=24;n<108;n++) if(PENTA.includes(n%12)) lista.push(n)
  let i=lista.findIndex(n=>n>=base)
  return lista[Math.max(0,Math.min(lista.length-1,i+pasos))]
}
// Motivos sobre la pentatónica a partir del tono del acorde. null es silencio.
export const MOTIVOS=[
  [0,null,1,2,null,1,0,null],
  [2,null,1,null,0,-1,null,0],
  [0,1,null,3,2,null,1,null],
  [null,0,2,null,1,null,-1,0],
  [3,null,2,1,null,0,null,null],
  [0,null,null,2,null,4,3,null],
]
const ARPEGIOS=[
  [0,2,3,4,1,3,4,2],
  [0,3,2,4,1,4,3,2],
  [0,2,4,3,1,2,3,4],
  [0,4,3,2,1,3,2,4],
]

const ventana=(h,a,b,borde)=>{
  const dentro=x=>suave((x-a)/borde)*suave((b-x)/borde)
  return Math.max(dentro(h),dentro(h+108),dentro(h-108))
}
// Pesos de la hora con el mismo ciclo de 108 s que la luz.
export function momento(hora) {
  hora=((hora%108)+108)%108
  const p={
    noche:ventana(hora,4,42,7),
    alba:ventana(hora,36,58,6),
    dia:ventana(hora,52,92,6),
    ocaso:ventana(hora,84,114,6),
  }
  const total=p.noche+p.alba+p.dia+p.ocaso||1
  for(const k in p) p[k]/=total
  return p
}

const VACIA={evento:'',fase:0,intensidad:0,animal:'',salto:0,presencia:0,lugar:'',
  lluvia:0,niebla:0,tormenta:0,arcoiris:0,aurora:0,calma:0,brisa:.5}

// Une el estado del vuelo y la escena opcional del océano.
export function estadoDe(e={},escena) {
  const s={...VACIA,...(escena||{})}
  for(const k of ['lluvia','niebla','tormenta','arcoiris','aurora','calma','brisa','intensidad','presencia'])
    s[k]=limitar(Number(s[k])||0)
  return {
    ...s, hora:s.hora??e.tiempo??0,
    planeando:e.planeando?1:0, altura:e.altura||0, vela:limitar(e.vela||0),
    final:!!s.final
  }
}

// Cuánto suena cada familia. El directo y el vídeo usan la misma regla.
export function mezcla(s) {
  const h=momento(s.hora)
  const ev=s.evento, k=s.intensidad
  const nocturno=['eclipse','estrellas','celestes','espejo'].includes(ev)?k:0
  const vuelo=Math.max(s.planeando,limitar(s.altura/260))
  const seco=(1-.65*s.lluvia)*(1-.75*nocturno)
  if(s.final) return {guitarra:.65,piano:.85,chelo:.55,pad:.8,arpa:0,percusion:0,campana:.8,densidad:1,vuelo,nocturno,...h}
  return {
    guitarra:limitar((h.dia+.55*h.ocaso+.25*h.alba)*seco),
    piano:limitar(Math.max(h.noche,s.lluvia,nocturno,.3*h.alba)*(1-.35*h.dia*(1-s.lluvia))),
    chelo:limitar(Math.max(h.ocaso,.75*s.arcoiris,ev==='ballena'?.6*k:0)*(1-.4*s.lluvia)),
    pad:limitar(.3+.35*h.alba+.35*vuelo+.3*s.aurora+.3*s.arcoiris+.4*nocturno+.2*h.noche),
    arpa:limitar(.9*h.alba+.85*s.arcoiris+.45*vuelo),
    percusion:limitar(h.dia*(1-s.lluvia)*(1-s.tormenta)*(1-.7*s.calma)*(1-nocturno)*(1-.5*vuelo)),
    campana:limitar((ev==='estrellas'?k:0)+(ev==='espejo'?.6*k:0)+.5*vuelo*h.noche),
    densidad:limitar(1-.45*s.calma-.3*s.niebla-(ev==='eclipse'?.5*k:0)),
    vuelo, nocturno, ...h
  }
}

export function ambiente(s) {
  const vuelo=Math.max(s.planeando,limitar(s.altura/260))
  return {
    agua:(1-limitar(s.altura/90))*(.75-.35*s.calma),
    viento:limitar(.12+.22*s.brisa+.5*vuelo+.35*s.tormenta+.12*s.niebla-.12*s.calma),
    lluvia:s.lluvia,
    vela:s.vela,
    brillo:400+900*s.brisa+1500*vuelo
  }
}

const voz=(tiempo,instrumento,nota,vol,extra={})=>({tiempo,instrumento,nota,vol,pan:0,...extra})

// Notas de una corchea. k es el índice global de corchea.
export function corchea(k,s,progresion=PROGRESION) {
  const m=mezcla(s), notas=[], t=k*CORCHEA
  const compas=Math.floor(k/8), pos=k%8, ciclo=Math.floor(compas/progresion.length)
  const nombre=progresion[((compas%progresion.length)+progresion.length)%progresion.length]
  const ac=ACORDES[nombre]
  const sorteo=salt=>azar(k,salt,ciclo)
  const motivo=MOTIVOS[Math.floor(azar(compas,ciclo,7)*MOTIVOS.length)]
  const ancla=ac.tonos[Math.floor(azar(compas,3)*ac.tonos.length)]
  const paso=motivo[pos]
  if(s.final) return pos===0?resolucion(t):notas
  if(pos===0 && m.pad>.01)
    for(const n of ac.voz.slice(-3)) notas.push(voz(t,'pad',n,.16,{dur:COMPAS+1.2,pan:(n-62)/18}))
  if(m.guitarra>.01 && sorteo(1)<.55+.45*m.densidad){
    const patron=ARPEGIOS[Math.floor(azar(compas,ciclo,11)*ARPEGIOS.length)]
    const i=patron[pos]
    const n=i===0?ac.bajo:i===1?ac.bajo+(ac.bajo<44?12:7):ac.voz[i]
    notas.push(voz(t+.012*sorteo(2),'guitarra',n,(i<2?.5:.36)*(pos%2?.82:1),{pan:(n-55)/40}))
  }
  if(m.guitarra>.3 && paso!==null && compas%2===1 && sorteo(3)<.75*m.densidad)
    notas.push(voz(t,'guitarra',pentatonica(ancla+12*(s.planeando?1:0),paso),.3,{pan:.18}))
  if(m.piano>.01){
    if(pos===0) notas.push(voz(t,'piano',ac.bajo<44?ac.bajo+12:ac.bajo,.42,{pan:-.2}))
    if(pos===3 && sorteo(4)<.6) for(const n of ac.voz.slice(2,4)) notas.push(voz(t,'piano',n,.2,{pan:.1}))
    if(paso!==null && sorteo(5)<.25+.5*m.densidad*m.piano)
      notas.push(voz(t,'piano',pentatonica(ancla+(s.planeando?12:0),paso),.34,{pan:.25}))
  }
  if(m.chelo>.01 && (pos===0 || pos===4)){
    const i=Math.floor(azar(compas,pos,13)*3)
    notas.push(voz(t,'chelo',ac.chelo[pos?i:0]+(pos?12*(i===0):0),.3,{dur:pos?PULSO*2.2:PULSO*2.6,pan:-.3}))
  }
  if(m.arpa>.05 && pos%2===0 && sorteo(6)<.5+.5*m.densidad){
    const n=ac.voz[1+pos/2]+12
    notas.push(voz(t,'arpa',n,.22,{pan:(pos-3)/6}))
  }
  if(s.arcoiris>.3 && pos===0)
    for(let i=0;i<7;i++) notas.push(voz(t+i*.09,'arpa',pentatonica(ac.tonos[0],i),.16+.02*i,{pan:-.6+i*.2}))
  if(m.percusion>.01){
    if(pos%2) notas.push(voz(t,'shaker',0,pos===3||pos===7?.22:.14,{pan:.35}))
    if(pos===0 || (pos===5 && sorteo(7)<.5)) notas.push(voz(t,'bombo',0,pos?.25:.4))
    if(pos===4 && sorteo(8)<.6) notas.push(voz(t,'madera',0,.18,{pan:-.4}))
  }
  if(m.campana>.05 && paso!==null && sorteo(9)<.4)
    notas.push(voz(t+CORCHEA/2,'campana',pentatonica(ancla+24,paso),.16,{pan:sorteo(10)*1.4-.7}))
  return notas
}

export function resolucion(t) {
  const notas=[voz(t,'piano',38,.5),voz(t,'piano',50,.32),voz(t+.06,'piano',57,.28),
    voz(t+.12,'piano',64,.26),voz(t+.2,'piano',66,.3),voz(t+.5,'campana',81,.2,{pan:.3}),voz(t+.9,'campana',86,.12,{pan:-.3})]
  for(const n of [50,57,62,64,66]) notas.push(voz(t,'pad',n,.17,{dur:2.4,pan:(n-60)/14}))
  for(const [i,n] of [38,45,50,57,62,66].entries()) notas.push(voz(t+.03*i,'guitarra',n,.3,{pan:(n-55)/40}))
  notas.push(voz(t,'chelo',38,.32,{dur:1.6}))
  return notas
}

// Efectos ambientales en una rejilla de 0,25 s.
export function tic(j,s) {
  const efectos=[], t=j*TIC, m=mezcla(s), sorteo=salt=>azar(j,salt,91)
  const fx=(tipo,vol,extra={})=>efectos.push({tiempo:t+TIC*sorteo(extra.semilla??50),tipo,vol,pan:0,variante:Math.floor(sorteo(60)*4),...extra})
  if(s.final) return efectos
  const gotas=Math.floor(s.lluvia*3.4*sorteo(1)+s.lluvia*.6)
  for(let i=0;i<gotas;i++) fx('gota',.1+.12*sorteo(20+i),{semilla:30+i,pan:sorteo(40+i)*1.8-.9,nota:sorteo(70+i)})
  const ave=m.dia*(1-s.lluvia)*(1-m.nocturno)*.045+(s.animal==='gaviotas'?.2*s.presencia:0)
  if(sorteo(2)<ave) fx(s.animal==='gaviotas'&&sorteo(3)<.6?'gaviota':'pajaro',.16,{pan:sorteo(4)>.5?-.85:.85})
  // Ballenas y truenos se sortean por bloques para no amontonarse.
  const bloque=Math.floor(t/4), inicio=Math.floor(azar(bloque,5)*12)
  if(j===bloque*16+inicio){
    if(s.tormenta>.25 && azar(bloque,6)<.4+.5*s.tormenta) fx('trueno',.35+.4*s.tormenta,{pan:azar(bloque,7)*1.2-.6})
    if((s.evento==='ballena'||s.evento==='celestes') && s.intensidad>.2)
      fx('ballena',.3*s.intensidad+.12,{celeste:s.evento==='celestes',pan:azar(bloque,8)*1.2-.6})
  }
  if(s.animal==='delfines' && s.presencia>.2 && sorteo(9)<.3*s.presencia) fx('delfin',.12,{pan:sorteo(10)*1.6-.8})
  if(s.altura===0 && sorteo(11)<.035) fx('madera',.1,{pan:-.1})
  if(s.evento==='estrellas' && sorteo(12)<.35*s.intensidad) fx('destello',.08,{pan:sorteo(13)*1.8-.9,nota:pentatonica(86,Math.floor(sorteo(14)*6))})
  if(s.lugar==='pueblo' && j%48===20) fx('campanario',.12,{pan:-.5})
  return efectos
}

// Guion de 20 s para el vídeo: seis escenas de 3 s y el logo.
export const VIDEO={
  duracion:20,
  progresion:['Bm','G','D','Em','G','Bm','D'],
  escenas:[
    {desde:0,hora:22,evento:'ballena',intensidad:1,aurora:1,calma:.4,brisa:.2},
    {desde:3,hora:47,animal:'delfines',presencia:1,brisa:.4,lugar:''},
    {desde:6,hora:66,planeando:1,altura:220,vela:1,brisa:.7,lugar:'pueblo'},
    {desde:9,hora:70,lluvia:1,tormenta:.55,niebla:.3,lugar:'puente',brisa:.5},
    {desde:12,hora:74,arcoiris:1,brisa:.4},
    {desde:15,hora:22,evento:'celestes',intensidad:1,aurora:.4,calma:.5,brisa:.2},
    {desde:18,hora:50,final:true,calma:1,brisa:.1},
  ],
  // Momentos escritos a mano encima de la regla general.
  efectos:[
    {tiempo:.12,tipo:'ballena',vol:.55,pan:-.25,variante:0},
    {tiempo:1.7,tipo:'ballena',vol:.35,pan:.4,variante:2},
    {tiempo:3.15,tipo:'salpicadura',vol:.3,pan:.2},
    {tiempo:3.4,tipo:'delfin',vol:.16,pan:.5,variante:0},
    {tiempo:4.1,tipo:'delfin',vol:.14,pan:-.4,variante:1},
    {tiempo:4.9,tipo:'pajaro',vol:.13,pan:.8,variante:2},
    {tiempo:6.05,tipo:'rafaga',vol:.4,pan:0},
    {tiempo:7.2,tipo:'campanario',vol:.12,pan:-.6},
    {tiempo:7.8,tipo:'pajaro',vol:.12,pan:-.85,variante:1},
    {tiempo:9.15,tipo:'madera',vol:.18,pan:-.2,variante:1},
    {tiempo:10.4,tipo:'trueno',vol:.55,pan:.35,variante:0},
    {tiempo:11.3,tipo:'madera',vol:.12,pan:.15,variante:2},
    {tiempo:15.1,tipo:'ballena',vol:.38,pan:-.35,variante:1,celeste:true},
    {tiempo:16.6,tipo:'ballena',vol:.3,pan:.45,variante:3,celeste:true},
    {tiempo:18,tipo:'destello',vol:.1,pan:.4,nota:90},
  ]
}

export function estadoVideo(t) {
  const lista=VIDEO.escenas
  let i=lista.findLastIndex(e=>t>=e.desde)
  i=Math.max(0,i)
  const a=lista[i], b=lista[i+1]
  const base={...VACIA,planeando:0,altura:0,vela:0,final:false}
  const s={...base,...a}
  // Transición de 0,6 s hacia la escena siguiente en los valores continuos.
  if(b && !b.final){
    const f=suave((t-(b.desde-.6))/.6)
    if(f>0) for(const k of ['lluvia','tormenta','arcoiris','aurora','calma','brisa','niebla','vela','altura']){
      s[k]=(a[k]??base[k])*(1-f)+(b[k]??base[k])*f
    }
  }
  return s
}
