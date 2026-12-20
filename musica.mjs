// Música y ambiente sintetizados en el propio navegador, sin muestras externas.
// El mismo motor sirve al juego (AudioContext) y al vídeo (OfflineAudioContext).
import { CORCHEA, TIC, frecuencia, azar, estadoDe, mezcla, ambiente, corchea, tic, VIDEO, estadoVideo, PROGRESION } from './partitura.mjs'

const FAMILIAS=['guitarra','piano','chelo','pad','arpa','percusion','campana']
const ENVIO={guitarra:.2,piano:.55,chelo:.32,pad:.45,arpa:.4,percusion:.1,campana:.6}
const PERCUSION={shaker:1,bombo:1,madera:1}
const GANANCIA={guitarra:1.7,piano:.9,chelo:1,pad:.8,arpa:1.2,percusion:1.3,campana:1}
const MAX_VOCES=72
const {sin,cos,exp,PI,abs,min,max,sqrt}=Math

function semillero(semilla) {
  let a=(semilla*2654435761)>>>0||1
  return ()=>{
    a=(a+0x6D2B79F5)>>>0
    let t=a
    t=Math.imul(t^t>>>15,t|1)
    t^=t+Math.imul(t^t>>>7,t|61)
    return ((t^t>>>14)>>>0)/4294967296
  }
}

// Biquad RBJ aplicado sobre un array, para dar forma a los efectos generados.
function filtrar(x,tipo,f,q,sr) {
  const w=2*PI*f/sr, c=cos(w), al=sin(w)/(2*q)
  let b0,b1,b2
  if(tipo==='paso') { b0=al; b1=0; b2=-al }
  else if(tipo==='bajo') { b0=(1-c)/2; b1=1-c; b2=(1-c)/2 }
  else { b0=(1+c)/2; b1=-(1+c); b2=(1+c)/2 }
  const a0=1+al, a1=-2*c, a2=1-al
  let x1=0,x2=0,y1=0,y2=0
  for(let i=0;i<x.length;i++){
    const y=(b0*x[i]+b1*x1+b2*x2-a1*y1-a2*y2)/a0
    x2=x1; x1=x[i]; y2=y1; y1=y; x[i]=y
  }
  return x
}
function normalizar(x,pico=.9) {
  let m=0
  for(const v of x) m=max(m,abs(v))
  if(m>0) for(let i=0;i<x.length;i++) x[i]*=pico/m
  // Bordes a cero: ningún búfer empieza ni acaba en seco.
  const fin=min(x.length,Math.round(x.length*.04)+32)
  for(let i=0;i<fin;i++) x[x.length-1-i]*=i/fin
  return x
}
const curva=t=>t*t*(3-2*t)

// Cuerda pulsada Karplus-Strong con afinación fraccional por paso todo.
function cuerda(sr,f,dur,{brillo=.5,t60=3,semilla=1,posicion=.18}={}) {
  const azar=semillero(semilla), n=Math.round(sr*dur), y=new Float32Array(n)
  const P=sr/f, L=max(2,Math.floor(P-.5-1e-3)), frac=P-.5-L, C=(1-frac)/(1+frac)
  const rho=.001**(1/(f*t60))
  const exc=new Float32Array(L)
  let lp=0, media=0
  for(let i=0;i<L;i++){ lp+=brillo*(azar()*2-1-lp); exc[i]=lp; media+=lp/L }
  const pp=max(1,Math.round(L*posicion))
  const pulso=new Float32Array(L)
  for(let i=0;i<L;i++) pulso[i]=exc[i]-media-(i>=pp?exc[i-pp]-media:0)
  let ax=0, ay=0
  for(let i=0;i<n;i++){
    const d0=i>=L?y[i-L]:0, d1=i>L?y[i-L-1]:0
    const m=.5*(d0+d1), ap=C*m+ax-C*ay
    ax=m; ay=ap
    y[i]=(i<L?pulso[i]:0)+rho*ap
  }
  const ataque=Math.round(sr*.003)
  for(let i=0;i<ataque;i++) y[i]*=i/ataque
  return normalizar(y,.85)
}

// Piano aditivo: parciales inarmónicos, dos cuerdas por nota y doble caída.
function piano(sr,nota,dur) {
  const f=frecuencia(nota), n=Math.round(sr*dur), y=new Float32Array(n)
  const B=.00022*(f/130)**.7, t0=min(9,max(1.6,7*(130/f)**.55))
  for(let k=1;k<=24;k++){
    const fk=k*f*sqrt(1+B*k*k)
    if(fk>min(sr*.45,9500)) break
    const amp=k**-1.15*exp(-(k-1)*f/2600)*(.35+.65*abs(sin(PI*k/7.3)))
    const tk=t0/(1+.38*(k-1))
    for(const d of [-.00022,.00022]){
      const w=2*PI*fk*(1+d)/sr, cw=cos(w), sw=sin(w)
      let re=1, im=0, rapida=amp*.55, lenta=amp*.45
      const kr=exp(-6.9/(tk*.22*sr)), kl=exp(-6.9/(tk*sr))
      for(let i=0;i<n;i++){
        const nr=re*cw-im*sw; im=re*sw+im*cw; re=nr
        y[i]+=im*(rapida+lenta)
        rapida*=kr; lenta*=kl
      }
    }
  }
  const azar=semillero(nota), golpe=Math.round(sr*.025)
  let lp=0
  for(let i=0;i<golpe;i++){ lp+=.08*(azar()*2-1-lp); y[i]+=lp*.6*(1-i/golpe) }
  const ataque=Math.round(sr*.004)
  for(let i=0;i<ataque;i++) y[i]*=i/ataque
  return normalizar(y,.8)
}

function campana(sr,nota,dur) {
  const f=frecuencia(nota), n=Math.round(sr*dur), y=new Float32Array(n)
  for(const [r,a,t] of [[1,1,2.6],[2.001,.22,1.3],[3.007,.1,.7],[4.16,.05,.35],[5.43,.03,.2]]){
    if(f*r>sr*.45) continue
    const w=2*PI*f*r/sr
    for(let i=0;i<n;i++) y[i]+=a*sin(w*i)*exp(-i/(t*sr))
  }
  const ataque=Math.round(sr*.002)
  for(let i=0;i<ataque;i++) y[i]*=i/ataque
  return normalizar(y,.75)
}

// Efectos ambientales y percusión, con variantes deterministas.
const EFECTOS={
  shaker(sr,v) {
    const azar=semillero(40+v), n=Math.round(sr*.14), y=new Float32Array(n)
    for(let i=0;i<n;i++){ const t=i/sr; y[i]=(azar()*2-1)*min(1,t/.009)*exp(-t/.035) }
    return normalizar(filtrar(filtrar(y,'paso',6500,1.2,sr),'alto',3000,.7,sr),.7)
  },
  bombo(sr) {
    const n=Math.round(sr*.5), y=new Float32Array(n)
    let fase=0
    for(let i=0;i<n;i++){ const t=i/sr; fase+=2*PI*(50+38*exp(-t/.05))/sr; y[i]=sin(fase)*min(1,t/.004)*exp(-t/.13) }
    return normalizar(y,.9)
  },
  madera(sr,v) {
    const n=Math.round(sr*.12), y=new Float32Array(n), f=[1050,1250,880,1400][v%4]
    for(let i=0;i<n;i++){ const t=i/sr; y[i]=(sin(2*PI*f*t)*exp(-t/.022)+.5*sin(2*PI*f*2.37*t)*exp(-t/.01))*min(1,t/.0008) }
    return normalizar(y,.7)
  },
  gota(sr,v,o) {
    const n=Math.round(sr*.1), y=new Float32Array(n), f0=850+1500*(o.nota??(v/4))
    let fase=0
    for(let i=0;i<n;i++){ const t=i/sr; fase+=2*PI*f0*(1+t*14)/sr; y[i]=sin(fase)*min(1,t/.0006)*exp(-t/.016) }
    return normalizar(y,.6)
  },
  ballena(sr,v,o) {
    const largo=o.celeste?4.2:3.4, n=Math.round(sr*largo), y=new Float32Array(n)
    const base=o.celeste?310:150
    const perfiles=[[1,1.55,1.3,.85],[.9,1.2,1.65,1.1],[1.2,.95,1.4,.8],[1,1.4,1.1,1.5]]
    const p=perfiles[v%4]
    let fases=[0,0,0,0]
    for(let i=0;i<n;i++){
      const t=i/n, seg=t*(p.length-1), k=min(p.length-2,Math.floor(seg))
      const r=p[k]+(p[k+1]-p[k])*curva(seg-k)
      const f=base*r*(1+.012*sin(2*PI*4.2*i/sr))
      const env=sin(PI*t)**1.6
      let s=0
      for(const [j,[h,a]] of [[1,1],[2,.45],[3,.18],[.5,o.celeste?0:.35]].entries()){
        fases[j]+=2*PI*f*h/sr; s+=a*sin(fases[j])
      }
      y[i]=s*env
    }
    if(o.celeste) filtrar(y,'bajo',2400,.6,sr)
    else filtrar(y,'bajo',1100,.7,sr)
    return normalizar(y,.75)
  },
  delfin(sr,v) {
    const n=Math.round(sr*.55), y=new Float32Array(n)
    let fase=0
    for(let i=0;i<n;i++){
      const t=i/n, f=2600+2200*sin(PI*t*(v%2?1:.7))+400*sin(2*PI*t*3)
      fase+=2*PI*f/sr
      y[i]=sin(fase)*sin(PI*t)**2*(t<.45||t>.55?1:.3)
    }
    return normalizar(y,.55)
  },
  pajaro(sr,v) {
    const azar=semillero(70+v), notas=3+v%3, n=Math.round(sr*(notas*.14+.1)), y=new Float32Array(n)
    for(let k=0;k<notas;k++){
      const ini=Math.round(sr*k*.14), largo=Math.round(sr*(.06+.04*azar()))
      const f0=3000+1600*azar(), caida=.25+.25*azar()
      let fase=0
      for(let i=0;i<largo && ini+i<n;i++){
        const t=i/largo
        fase+=2*PI*f0*(1+caida*(1-t)*(v%2?1:-1)*.6)/sr
        y[ini+i]+=sin(fase)*sin(PI*t)**2+.15*sin(2*fase)*sin(PI*t)
      }
    }
    return normalizar(y,.5)
  },
  gaviota(sr,v) {
    const n=Math.round(sr*.9), y=new Float32Array(n)
    let fase=0
    for(let i=0;i<n;i++){
      const t=i/sr, k=Math.floor(t/.3), l=(t-k*.3)/.26
      if(l>1||k>=2+v%2) continue
      fase+=2*PI*(1350-520*l*l)/sr
      y[i]=(sin(fase)+.45*sin(2*fase)+.2*sin(3*fase))*sin(PI*l)**1.5
    }
    return normalizar(filtrar(y,'bajo',3000,.7,sr),.45)
  },
  trueno(sr,v) {
    const azar=semillero(90+v), n=Math.round(sr*5.5), y=new Float32Array(n)
    const golpes=[[.05,.9],[.6+.4*azar(),.7],[1.5+.8*azar(),.5],[2.6+azar(),.3]]
    let marron=0
    for(let i=0;i<n;i++){
      const t=i/sr
      marron=marron*.997+(azar()*2-1)*.06
      let env=0
      for(const [c,a] of golpes) env+=a*exp(-(((t-c-.35)/(.35+c*.25))**2))
      y[i]=marron*env*min(1,t/.2)
    }
    filtrar(y,'bajo',260,.6,sr); filtrar(y,'alto',28,.7,sr)
    return normalizar(y,.9)
  },
  salpicadura(sr,v) {
    const azar=semillero(120+v), n=Math.round(sr*.9), y=new Float32Array(n)
    for(let i=0;i<n;i++){ const t=i/sr; y[i]=(azar()*2-1)*min(1,t/.012)*exp(-t/.16) }
    filtrar(y,'paso',2200,.6,sr)
    for(let k=0;k<6;k++){
      const ini=Math.round(sr*(.08+azar()*.5)), f0=900+1400*azar()
      let fase=0
      for(let i=0;i<sr*.06 && ini+i<n;i++){ const t=i/sr; fase+=2*PI*f0*(1+t*12)/sr; y[ini+i]+=.25*sin(fase)*exp(-t/.014) }
    }
    return normalizar(y,.7)
  },
  crujido(sr,v) {
    const azar=semillero(150+v), n=Math.round(sr*.6), y=new Float32Array(n)
    let t=.02
    while(t<.56){
      const i=Math.round(t*sr), env=sin(PI*t/.6)
      if(i<n) y[i]+=env*(.6+.4*azar())
      t+=1/(55+45*sin(PI*t/.6)+20*azar())
    }
    const a=filtrar(Float32Array.from(y),'paso',480+80*(v%3),14,sr)
    filtrar(y,'paso',1150,10,sr)
    for(let i=0;i<n;i++) y[i]=y[i]*.6+a[i]
    return normalizar(y,.6)
  },
  rafaga(sr,v) {
    const azar=semillero(170+v), n=Math.round(sr*2.2), y=new Float32Array(n)
    for(let i=0;i<n;i++) y[i]=azar()*2-1
    // Banda móvil por bloques cortos, enlazados sin saltos.
    const z=new Float32Array(n), bloque=1024
    let x1=0,x2=0,y1=0,y2=0
    for(let b=0;b<n;b+=bloque){
      const t=b/n, f=400+900*sin(PI*t), w=2*PI*f/sr, al=sin(w)/1.6, c=cos(w), a0=1+al
      for(let i=b;i<min(n,b+bloque);i++){
        const o=(al*y[i]-al*x2+2*c*y1-(1-al)*y2)/a0
        x2=x1; x1=y[i]; y2=y1; y1=o; z[i]=o*sin(PI*i/n)**2
      }
    }
    return normalizar(z,.7)
  },
  campanario(sr) {
    const n=Math.round(sr*4.5), y=new Float32Array(n), f=392
    for(const [r,a,t] of [[.5,.5,3.5],[1,1,2.6],[1.19,.5,1.8],[1.5,.35,1.4],[2,.3,1],[2.52,.12,.6]]){
      const w=2*PI*f*r/sr
      for(let i=0;i<n;i++) y[i]+=a*sin(w*i)*exp(-i/(t*sr))*min(1,i/(sr*.004))
    }
    return normalizar(filtrar(y,'bajo',1800,.7,sr),.6)
  },
}

function impulso(ctx,segundos,semilla) {
  const sr=ctx.sampleRate, n=Math.round(sr*segundos), b=ctx.createBuffer(2,n,sr)
  for(let c=0;c<2;c++){
    const azar=semillero(semilla+c), d=b.getChannelData(c)
    let lp=0
    for(let i=0;i<n;i++){
      const t=i/n
      lp+=(.75-.6*t)*(azar()*2-1-lp)
      d[i]=i<sr*.012?0:lp*exp(-6.2*t)
    }
  }
  return b
}

class Motor {
  constructor(ctx) {
    this.ctx=ctx
    this.sr=ctx.sampleRate
    this.cache=new Map()
    this.ondas=new Map()
    this.voces=0
    this.limite=MAX_VOCES
    this.pendientes=[]
    const g=(v=1)=>{ const n=ctx.createGain(); n.gain.value=v; return n }
    this.g=g
    const limitador=ctx.createDynamicsCompressor()
    limitador.threshold.value=-8
    limitador.knee.value=6
    limitador.ratio.value=10
    limitador.attack.value=.004
    limitador.release.value=.3
    this.maestro=g(0)
    this.maestro.connect(limitador)
    limitador.connect(ctx.destination)
    this.musica=g(.8); this.musica.connect(this.maestro)
    this.ambiente=g(.8); this.ambiente.connect(this.maestro)
    this.revM=ctx.createConvolver(); this.revM.buffer=impulso(ctx,3.6,11); this.revM.connect(this.musica)
    this.revA=ctx.createConvolver(); this.revA.buffer=impulso(ctx,2.6,23); this.revA.connect(this.ambiente)
    this.familias={}
    for(const f of FAMILIAS){
      const n=g(0), envio=g(ENVIO[f])
      n.connect(this.musica); n.connect(envio); envio.connect(this.revM)
      this.familias[f]=n
    }
    // Cuerdas de nailon: algo de cuerpo y menos agudos.
    const cuerpo=ctx.createBiquadFilter()
    cuerpo.type='peaking'; cuerpo.frequency.value=190; cuerpo.gain.value=3; cuerpo.Q.value=.9
    this.guitarra=cuerpo; cuerpo.connect(this.familias.guitarra)
    this.efectos=g(1); this.efectos.connect(this.ambiente)
    const envio=g(.3); this.efectos.connect(envio); envio.connect(this.revA)
    this.cielo=g(1); this.cielo.connect(this.ambiente)
    const lejos=g(.85); this.cielo.connect(lejos); lejos.connect(this.revM)
    this.capas()
  }
  ruido(segundos,semilla) {
    const b=this.ctx.createBuffer(2,Math.round(this.sr*segundos),this.sr)
    for(let c=0;c<2;c++){ const azar=semillero(semilla+c), d=b.getChannelData(c); for(let i=0;i<d.length;i++) d[i]=azar()*2-1 }
    return b
  }
  capas() {
    const ctx=this.ctx, b=this.ruido(6,5)
    const fuente=(desfase)=>{ const s=ctx.createBufferSource(); s.buffer=b; s.loop=true; s.start(0,desfase); return s }
    const filtro=(tipo,f,q=.7)=>{ const n=ctx.createBiquadFilter(); n.type=tipo; n.frequency.value=f; n.Q.value=q; return n }
    const lfo=(f,prof,destino)=>{ const o=ctx.createOscillator(), p=this.g(prof); o.frequency.value=f; o.connect(p).connect(destino); o.start(0) }
    this.capa={}
    const salida=(nombre,...nodos)=>{
      const nivel=this.g(0)
      let n=nodos[0]
      for(const s of nodos.slice(1)) n=n.connect(s)
      n.connect(nivel); nivel.connect(this.ambiente)
      if(nombre!=='lluvia'){ const e=this.g(.12); nivel.connect(e); e.connect(this.revA) }
      this.capa[nombre]=nivel
    }
    const oleaje=this.g(.62); lfo(.19,.3,oleaje.gain); lfo(.067,.12,oleaje.gain)
    salida('agua',fuente(0),filtro('lowpass',620),filtro('lowpass',900),oleaje)
    const viento=filtro('bandpass',700,.8); lfo(.083,260,viento.frequency)
    this.viento=viento
    salida('viento',fuente(2),viento)
    salida('lluvia',fuente(3.7),filtro('highpass',1300),filtro('lowpass',7500))
    const aleteo=this.g(.55); lfo(7.3,.4,aleteo.gain)
    salida('vela',fuente(4.6),filtro('bandpass',360,1.4),aleteo)
  }
  ajustar(s,t,tau) {
    const m=mezcla(s), a=ambiente(s)
    for(const f of FAMILIAS) this.familias[f].gain.setTargetAtTime(m[f]*GANANCIA[f],t,tau)
    this.capa.agua.gain.setTargetAtTime(.5*a.agua,t,tau)
    this.capa.viento.gain.setTargetAtTime(.38*a.viento,t,tau)
    this.capa.lluvia.gain.setTargetAtTime(.16*a.lluvia,t,tau)
    this.capa.vela.gain.setTargetAtTime(.5*a.vela,t,tau*.5)
    this.viento.frequency.setTargetAtTime(a.brillo,t,tau*2)
  }
  buffer(clave,crear) {
    let b=this.cache.get(clave)
    if(!b){
      const datos=crear(this.sr)
      b=this.ctx.createBuffer(1,datos.length,this.sr)
      b.copyToChannel(datos,0)
      this.cache.set(clave,b)
    }
    return b
  }
  muestra(instrumento,nota) {
    const f=frecuencia(nota)
    if(instrumento==='guitarra') return this.buffer(`g${nota}`,sr=>cuerda(sr,f,2.8,{brillo:.42,t60:2.2+40/f,semilla:nota,posicion:.17}))
    if(instrumento==='arpa') return this.buffer(`a${nota}`,sr=>cuerda(sr,f,3.2,{brillo:.65,t60:3.2,semilla:nota+300,posicion:.31}))
    if(instrumento==='piano') return this.buffer(`p${nota}`,sr=>piano(sr,nota,4.2))
    if(instrumento==='campana') return this.buffer(`c${nota}`,sr=>campana(sr,nota,3))
  }
  efecto(tipo,variante=0,o={}) {
    const fabrica=EFECTOS[tipo]
    const clave=`${tipo}${variante}${o.celeste?'c':''}${o.nota!==undefined?Math.round(o.nota*8):''}`
    return this.buffer(clave,sr=>fabrica(sr,variante,o))
  }
  // Reproduce un búfer y libera los nodos al acabar.
  reproducir(b,t,vol,pan,destino,{dur,barrido}={}) {
    const ctx=this.ctx, src=ctx.createBufferSource(), g=this.g(vol), p=ctx.createStereoPanner()
    src.buffer=b
    p.pan.value=max(-1,min(1,pan))
    if(barrido!==undefined){ p.pan.setValueAtTime(p.pan.value,t); p.pan.linearRampToValueAtTime(max(-1,min(1,barrido)),t+b.duration) }
    src.connect(g).connect(p).connect(destino)
    src.start(t)
    let fin=t+b.duration
    if(dur && dur<b.duration){ g.gain.setValueAtTime(vol,t+dur); g.gain.setTargetAtTime(0,t+dur,.09); fin=t+dur+.7 }
    src.stop(fin)
    this.voces++
    src.onended=()=>{ src.disconnect(); g.disconnect(); p.disconnect(); this.voces-- }
  }
  onda(clave,armonicos) {
    let w=this.ondas.get(clave)
    if(!w){
      const real=new Float32Array(armonicos.length+1), imag=new Float32Array(armonicos.length+1)
      armonicos.forEach((a,i)=>imag[i+1]=a)
      w=this.ctx.createPeriodicWave(real,imag)
      this.ondas.set(clave,w)
    }
    return w
  }
  // Voz sostenida: chelo con vibrato o colchón de dos osciladores.
  sostenida(instrumento,nota,t,vol,dur,pan) {
    const ctx=this.ctx, f=frecuencia(nota), env=this.g(0), p=ctx.createStereoPanner(), lp=ctx.createBiquadFilter()
    const fin=t+dur, oscs=[]
    lp.type='lowpass'
    p.pan.value=max(-1,min(1,pan))
    if(instrumento==='chelo'){
      const arm=[]
      for(let k=1;k<=min(36,Math.floor(7000/f));k++){
        const F=k*f
        arm.push((1/k)*(.25+exp(-(((F-300)/170)**2))+.75*exp(-(((F-700)/320)**2))+.35*exp(-(((F-1600)/600)**2))))
      }
      const o=ctx.createOscillator()
      o.setPeriodicWave(this.onda(`chelo${nota}`,arm))
      o.frequency.value=f
      const vib=ctx.createOscillator(), prof=this.g(0)
      vib.frequency.value=4.9+azar(nota,t)*.6
      prof.gain.setValueAtTime(0,t); prof.gain.linearRampToValueAtTime(0,t+.35); prof.gain.linearRampToValueAtTime(11,t+1.1)
      vib.connect(prof).connect(o.detune)
      oscs.push(o,vib)
      o.connect(lp)
      lp.frequency.value=2200
      env.gain.setValueAtTime(0,t); env.gain.setTargetAtTime(vol,t,.16)
    } else {
      for(const d of [-6,6]){
        const o=ctx.createOscillator()
        o.setPeriodicWave(this.onda('pad',[1,.3,.11,.05,.02]))
        o.frequency.value=f; o.detune.value=d
        o.connect(lp); oscs.push(o)
      }
      lp.frequency.value=1500
      env.gain.setValueAtTime(0,t); env.gain.setTargetAtTime(vol*.5,t,.55)
    }
    env.gain.setTargetAtTime(0,fin,instrumento==='chelo'?.28:.5)
    lp.connect(env).connect(p).connect(this.familias[instrumento])
    for(const o of oscs){ o.start(t); o.stop(fin+4) }
    this.voces++
    oscs[0].onended=()=>{ for(const n of [...oscs,lp,env,p]) n.disconnect(); this.voces-- }
  }
  nota(n) {
    if(this.voces>this.limite && n.instrumento!=='pad') return
    const {instrumento,nota,tiempo,vol,pan=0,dur}=n
    if(instrumento==='chelo'||instrumento==='pad') return this.sostenida(instrumento,nota,tiempo,vol,dur,pan)
    if(PERCUSION[instrumento]) return this.reproducir(this.efecto(instrumento,Math.floor(azar(tiempo,3)*4)),tiempo,vol,pan,this.familias.percusion)
    const destino=instrumento==='guitarra'?this.guitarra:this.familias[instrumento]
    this.reproducir(this.muestra(instrumento,nota),tiempo,vol,pan,destino,{dur})
  }
  ambiental(f) {
    if(this.voces>this.limite) return
    const {tipo,tiempo,vol,pan=0,variante=0}=f
    if(tipo==='destello') return this.reproducir(this.muestra('campana',f.nota),tiempo,vol,pan,this.efectos)
    if(tipo==='madera') return this.reproducir(this.efecto('crujido',variante),tiempo,vol,pan,this.efectos)
    const panoramico=tipo==='pajaro'||tipo==='gaviota'||tipo==='delfin'
    const destino=tipo==='ballena'?this.cielo:this.efectos
    this.reproducir(this.efecto(tipo,variante,f),tiempo,vol,pan,destino,panoramico?{barrido:pan*-.5}:{})
  }
  aterrizaje(t) {
    this.ambiental({tipo:'salpicadura',tiempo:t,vol:.32,pan:0,variante:Math.floor(t*7)%4})
    this.ambiental({tipo:'madera',tiempo:t+.02,vol:.14,pan:-.1,variante:Math.floor(t*3)%4})
    this.reproducir(this.muestra('campana',[78,81,83,86][Math.floor(t*5)%4]),t+.05,.07,.2,this.efectos)
  }
  // Prepara poco a poco los búferes que la partitura va a pedir.
  calentar(ms) {
    const fin=performance.now()+ms
    while(this.pendientes.length && performance.now()<fin){
      const [i,n]=this.pendientes.pop()
      if(PERCUSION[i]) this.efecto(i,n)
      else this.muestra(i,n)
    }
  }
}

function precalentar(motor) {
  const vistos=new Set()
  const estados=[{hora:65},{hora:20},{hora:47},{hora:96},{hora:65,planeando:1},{hora:20,lluvia:1},{hora:70,arcoiris:1}]
  for(const s of estados){
    const e=estadoDe({},s)
    for(let k=0;k<PROGRESION.length*8*2;k++)
      for(const n of corchea(k,e)) if(n.instrumento!=='chelo' && n.instrumento!=='pad'){
        const clave=PERCUSION[n.instrumento]?[n.instrumento,Math.floor(azar(n.tiempo,3)*4)]:[n.instrumento,n.nota]
        if(!vistos.has(clave.join())){ vistos.add(clave.join()); motor.pendientes.push(clave) }
      }
  }
  motor.pendientes.reverse()
}

// ——— Directo ———
let audio, motor, mudo=false, inicio=0, k=0, j=0, ajuste=-1, espera=0
let niveles={musica:.8,ambiente:.8}

function aplicarNiveles(tau=.05) {
  if(!motor) return
  motor.musica.gain.setTargetAtTime(niveles.musica,audio.currentTime,tau)
  motor.ambiente.gain.setTargetAtTime(niveles.ambiente,audio.currentTime,tau)
}

export function activar() {
  const Contexto=globalThis.AudioContext||globalThis.webkitAudioContext
  if(!Contexto) return
  if(!audio){
    audio=new Contexto({latencyHint:'playback'})
    motor=new Motor(audio)
    motor.musica.gain.value=niveles.musica
    motor.ambiente.gain.value=niveles.ambiente
    motor.ajustar(estadoDe({}),audio.currentTime,.01)
    precalentar(motor)
    inicio=audio.currentTime+.08
    k=0; j=0
  }
  espera++
  if(audio.state!=='running') audio.resume()
  motor.maestro.gain.cancelScheduledValues(audio.currentTime)
  motor.maestro.gain.setTargetAtTime(mudo?0:1,audio.currentTime,.06)
}

export function silenciar(valor) {
  mudo=!!valor
  if(motor) motor.maestro.gain.setTargetAtTime(mudo?0:1,audio.currentTime,.018)
}

// Baja el maestro antes de suspender para no cortar la onda en seco.
export function pausar() {
  if(!audio) return
  const turno=++espera
  motor.maestro.gain.setTargetAtTime(0,audio.currentTime,.012)
  setTimeout(()=>{ if(turno===espera && audio.state==='running') audio.suspend() },80)
}

export function volumenes(musica=niveles.musica,ambienteNivel=niveles.ambiente) {
  const v=x=>Math.min(1,Math.max(0,Number(x)||0))
  niveles={musica:v(musica),ambiente:v(ambienteNivel)}
  aplicarNiveles()
}

export function sonar(e,aterrizo,escena) {
  if(!audio || audio.state!=='running') return
  const s=estadoDe(e,escena), ahora=audio.currentTime
  if(ahora-ajuste>.08 || aterrizo){ motor.ajustar(s,ahora,.3); ajuste=ahora }
  // Tras un salto de reloj no se recuperan las notas perdidas.
  const desde=ahora-inicio+.01, hasta=ahora-inicio+.3
  k=Math.max(k,Math.ceil(desde/CORCHEA)); j=Math.max(j,Math.ceil(desde/TIC))
  for(;k*CORCHEA<hasta;k++) for(const n of corchea(k,s)) motor.nota({...n,tiempo:n.tiempo+inicio})
  for(;j*TIC<hasta;j++) for(const f of tic(j,s)) motor.ambiental({...f,tiempo:f.tiempo+inicio})
  if(aterrizo) motor.aterrizaje(ahora+.01)
  motor.calentar(3)
}

export function diagnostico() {
  return {estado:audio?.state??'sin crear',voces:motor?.voces??0,buferes:motor?.cache.size??0,
    pendientes:motor?.pendientes.length??0,niveles:{...niveles},mudo}
}

// ——— Vídeo ———
// 20 s exactos, estéreo, 48 kHz. Devuelve el AudioBuffer renderizado.
export async function bandaSonora({musica=1,ambiente=1}={}) {
  const sr=48000, ctx=new OfflineAudioContext({numberOfChannels:2,length:VIDEO.duracion*sr,sampleRate:sr})
  const m=new Motor(ctx)
  // Offline se programa todo a la vez: el límite de voces es solo para el directo.
  m.limite=Infinity
  m.musica.gain.value=.8*musica
  m.ambiente.gain.value=.8*ambiente
  m.maestro.gain.setValueAtTime(0,0)
  m.maestro.gain.linearRampToValueAtTime(1,.04)
  m.ajustar(estadoVideo(0),0,.01)
  for(let t=.05;t<VIDEO.duracion;t+=.05) m.ajustar(estadoVideo(t),t,.22)
  for(let k=0;k*CORCHEA<VIDEO.duracion-.5;k++)
    for(const n of corchea(k,estadoVideo(k*CORCHEA),VIDEO.progresion)) m.nota(n)
  for(let j=0;j*TIC<VIDEO.duracion-1;j++)
    for(const f of tic(j,estadoVideo(j*TIC))) if(f.tipo!=='ballena' && f.tipo!=='trueno') m.ambiental(f)
  for(const f of VIDEO.efectos) m.ambiental(f)
  // Caída final con forma de coseno: el acorde resuelto se apaga sin corte.
  const pasos=256, final=new Float32Array(pasos)
  for(let i=0;i<pasos;i++) final[i]=cos(PI/2*i/(pasos-1))**2
  m.maestro.gain.setValueCurveAtTime(final,18.75,1.2)
  return ctx.startRendering()
}
