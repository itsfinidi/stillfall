// Clima de la travesía: cielo lejano, tiempo sobre el agua y primer plano.
// Todo depende de s.t y de las intensidades de s.escena; sin estado entre fotogramas.
const { sin, cos, PI, min, max, abs, floor, sqrt }=Math
const tau=2*PI, horizonte=565
const ciclo=(x,n)=>((x%n)+n)%n
const azar=i=>ciclo(sin(i*19.323+3.4)*44837.31,1)
const suave=x=>{x=min(1,max(0,x));return x*x*(3-2*x)}
const rgb=([r,g,b],a=1)=>`rgba(${r},${g},${b},${a})`
const mezcla=(a,b,f)=>a.map((v,i)=>Math.round(v+(b[i]-v)*f))
const num=v=>Number.isFinite(v)?v:0

function datos(s) {
  const e=s.escena||{}, l=s.l||{}
  const w=s.w||1920, k=s.k||1
  const v=n=>min(1,max(0,num(e[n])))
  return {
    w,k,t:num(s.t),l,e,reducido:!!s.reducido,bajo:!!s.bajo,
    lluvia:v('lluvia'),niebla:v('niebla'),tormenta:v('tormenta'),arcoiris:v('arcoiris'),
    aurora:v('aurora'),calma:v('calma'),brisa:v('brisa'),
    noche:min(1,max(0,num(l.estrellas))),sol:min(1,max(0,num(l.sol))),
    oscuro:min(1,max(0,num(l.noche))),
    cielo:l.cielo||[[30,40,80],[60,70,120],[120,110,160],[200,140,160],[250,190,160],[255,230,190]],
    mar:l.mar||[[40,50,90],[10,20,40]],
    meteoros:e.evento==='estrellas'?min(1,max(0,num(e.intensidad))):0,
  }
}
function brillo(c,x,y,r,color,a=1) {
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,color);g.addColorStop(1,'rgba(0,0,0,0)')
  c.globalAlpha=a;c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
}
// Gradiente radial difuminado sin canal de color negro: mismo tono, alfa 0.
function halo(c,x,y,r,[cr,cg,cb],a,rx=1,ry=1) {
  if(a<=.003)return
  c.save();c.translate(x,y);c.scale(rx,ry)
  const g=c.createRadialGradient(0,0,0,0,0,r)
  g.addColorStop(0,`rgba(${cr},${cg},${cb},${a})`)
  g.addColorStop(.45,`rgba(${cr},${cg},${cb},${a*.45})`)
  g.addColorStop(1,`rgba(${cr},${cg},${cb},0)`)
  c.fillStyle=g;c.fillRect(-r,-r,2*r,2*r)
  c.restore()
}

// ---------- Noche: vía láctea, constelaciones y lluvia de estrellas ----------
const polvo=Array.from({length:260},(_,i)=>{
  const u=azar(i*3+900)-.5, d=(azar(i*7+31)+azar(i*11+17)-1)*.5
  return [u,d,.35+azar(i+400)**3*1.3,azar(i+77)]
})
function viaLactea(c,d) {
  const a=d.noche*(1-d.lluvia*.8)*(1-d.niebla*.6)*(1-d.tormenta*.7)
  if(a<.02)return
  const {w,t}=d
  const largo=w*1.25+600, cx=w*.56+sin(t*.004)*40, cy=250
  c.save();c.translate(cx,cy);c.rotate(-.33+sin(t*.003)*.02)
  c.globalCompositeOperation='lighter'
  // Banda de nubes estelares con un surco oscuro irregular.
  for(let i=0;i<9;i++){
    const u=(i/8-.5)*largo, r=110+azar(i+3)*90
    halo(c,u,sin(i*1.7)*16,r,[150,160,215],.075*a,1.9,.42)
  }
  for(let i=0;i<5;i++){
    const u=(i/4-.5)*largo*.8
    halo(c,u,8+sin(i*2.3)*9,70,[255,226,200],.05*a,2.4,.22)
  }
  c.globalCompositeOperation='source-over'
  for(let i=0;i<7;i++){
    const u=(i/6-.5)*largo*.85
    halo(c,u,4+sin(i*3.1)*6,60,d.cielo[0],.22*a,2.8,.13)
  }
  c.globalCompositeOperation='lighter'
  c.fillStyle='#f4f1ff'
  const n=d.bajo?110:polvo.length
  for(let i=0;i<n;i++){
    const [u,v,r,f]=polvo[i]
    c.globalAlpha=a*(.25+.45*f)*(.8+.2*sin(t*1.3+i))
    c.fillRect(u*largo,v*190,r,r)
  }
  c.restore()
}
// Constelaciones inventadas: puntos en unidades del cielo y uniones.
const figuras=[
  {x:.14,y:120,p:[[0,0],[38,-22],[80,-14],[112,-40],[96,8],[60,30]],u:[0,1,1,2,2,3,2,4,4,5,5,1]},
  {x:.46,y:92,p:[[0,0],[30,26],[62,18],[90,44],[50,58]],u:[0,1,1,2,2,3,1,4]},
  {x:.71,y:150,p:[[0,0],[22,-30],[56,-36],[78,-6],[46,14],[20,46]],u:[0,1,1,2,2,3,3,4,4,0,4,5]},
  {x:.9,y:70,p:[[0,0],[-26,30],[8,52],[40,36]],u:[0,1,1,2,2,3,3,0]},
]
function constelaciones(c,d) {
  const a=d.noche*(1-d.lluvia)*(1-d.niebla*.7)*(1-d.tormenta)
  if(a<.03)return
  const {w,k,t}=d, deriva=t*.9
  c.save()
  c.lineWidth=.9;c.strokeStyle='#e8ecff'
  for(let f=0;f<figuras.length;f++){
    const {x,y,p,u}=figuras[f]
    if(w<900 && f%2)continue
    const ox=ciclo(x*w+deriva,w+300)-150, oy=y
    const pulso=.5+.5*sin(t*.21+f*1.9)
    c.globalAlpha=a*(.1+.1*pulso)
    c.beginPath()
    for(let i=0;i<u.length;i+=2){
      const [ax,ay]=p[u[i]],[bx,by]=p[u[i+1]]
      c.moveTo(ox+ax*k,oy+ay*k);c.lineTo(ox+bx*k,oy+by*k)
    }
    c.stroke()
    for(let i=0;i<p.length;i++){
      const r=1.5+azar(f*9+i)*1.3
      brillo(c,ox+p[i][0]*k,oy+p[i][1]*k,r*5,'rgba(255,246,222,.45)',a*.85)
      c.globalAlpha=a;c.fillStyle='#fffaf0'
      c.beginPath();c.arc(ox+p[i][0]*k,oy+p[i][1]*k,r*.8,0,tau);c.fill()
    }
  }
  c.restore()
}
function meteoros(c,d) {
  const a=d.meteoros*(1-d.lluvia*.7)
  if(a<.01)return
  const {w,k,t}=d
  const rx=w*.82, ry=-40
  const n=d.bajo?10:d.reducido?8:18
  c.save();c.globalCompositeOperation='lighter';c.lineCap='round'
  for(let i=0;i<n;i++){
    const periodo=2.2+azar(i+5)*3.4
    const vuelta=floor((t+azar(i)*periodo)/periodo)
    const f=((t+azar(i)*periodo)/periodo-vuelta)*(periodo/(d.reducido?1.6:.95))
    if(f>1)continue
    const sem=i*31+vuelta*7
    const ang=PI*.62+azar(sem)*.5, inicio=120+azar(sem+1)*260
    const largo=(160+azar(sem+2)*260)*k
    const ux=cos(ang), uy=sin(ang)
    const cabeza=inicio+largo*f*1.4
    const x=rx+ux*cabeza, y=ry+uy*cabeza
    if(y>horizonte-30)continue
    const cola=largo*min(1,f*2.2)*.62
    const vida=sin(PI*f)*a
    const g=c.createLinearGradient(x-ux*cola,y-uy*cola,x,y)
    g.addColorStop(0,'rgba(190,220,255,0)');g.addColorStop(1,'rgba(255,250,236,.95)')
    c.globalAlpha=vida;c.strokeStyle=g;c.lineWidth=1.2+azar(sem+3)*1.6
    c.beginPath();c.moveTo(x-ux*cola,y-uy*cola);c.lineTo(x,y);c.stroke()
    brillo(c,x,y,9*k,'rgba(255,250,230,.9)',vida)
  }
  c.restore()
}

// ---------- Aurora: cortinas de rayos verticales que se pliegan ----------
const cortinas=[
  {y:300,h:190,x0:-.1,x1:.62,f:.0042,v:.11,tono:0},
  {y:262,h:240,x0:.28,x1:1.12,f:.0031,v:-.08,tono:1},
  {y:340,h:130,x0:.05,x1:.95,f:.0056,v:.15,tono:2},
]
const tonos=[
  [[110,255,180],[60,220,200],[150,90,230]],
  [[90,255,160],[80,190,255],[220,90,200]],
  [[170,255,150],[70,230,190],[120,110,240]],
]
// Búfer reutilizable a un cuarto de resolución: la aurora es difusa y así el
// relleno aditivo cuesta dieciséis veces menos. Se borra entero en cada uso.
const lienzos={}
function bufer(c,ancho,alto) {
  const clave=ancho+'x'+alto
  if(!lienzos[clave]){
    const doc=c.canvas?.ownerDocument
    const b=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(ancho,alto):doc?.createElement('canvas')
    if(!b)return null
    b.width=ancho;b.height=alto
    const claves=Object.keys(lienzos)
    if(claves.length>=3)delete lienzos[claves[0]]
    lienzos[clave]=b.getContext('2d')
  }
  const g=lienzos[clave]
  g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over'
  g.clearRect(0,0,ancho,alto)
  return g
}
const reduccion=4, altoAurora=horizonte
function aurora(c,d) {
  const a=d.aurora*(.3+.7*d.noche)*(1-d.lluvia*.6)*(1-d.niebla*.5)
  if(a<.01)return
  const {w,k}=d, t=d.reducido?d.t*.4:d.t
  const g=bufer(c,Math.ceil(w/reduccion),Math.ceil(altoAurora/reduccion))
  if(!g)return
  g.scale(1/reduccion,1/reduccion)
  g.globalCompositeOperation='lighter'
  // Resplandor difuso de base.
  halo(g,w*.5,330,w*.55,[70,230,170],.16*a,1,.32)
  const m=g.getTransform()
  const paso=(d.bajo?14:8)*max(1,w/1920)
  for(let n=0;n<cortinas.length;n++){
    const cu=cortinas[n], [base,medio,alto]=tonos[n]
    if(d.bajo && n===2)continue
    // Un gradiente vertical por cortina en coordenadas locales 0 → -1.
    const gr=g.createLinearGradient(0,0,0,-1)
    gr.addColorStop(0,rgb(base,0))
    gr.addColorStop(.06,rgb(base,.95))
    gr.addColorStop(.22,rgb(medio,.55))
    gr.addColorStop(.6,rgb(alto,.22))
    gr.addColorStop(1,rgb(alto,0))
    g.fillStyle=gr
    const x0=cu.x0*w, x1=cu.x1*w
    for(let x=x0;x<x1;x+=paso){
      const u=(x-x0)/(x1-x0)
      const borde=sin(u*PI)**.7
      // Pliegues: varias ondas que viajan a velocidades distintas.
      const pl=sin(x*cu.f+t*cu.v*3)*38+sin(x*cu.f*2.7-t*cu.v*5+n)*16+sin(x*.0009+t*.05)*30
      const y=cu.y+pl*k
      const pliegue=abs(cos(x*cu.f+t*cu.v*3))
      const rayos=.55+.45*sin(x*.09+t*.7+n*2)*sin(x*.023-t*.4)
      const h=cu.h*k*(.7+.5*rayos)*(.85+.3*pliegue)
      const alfa=a*borde*(.28+.5*rayos+.3*(1-pliegue))
      if(alfa<.01)continue
      g.globalAlpha=min(1,alfa)
      g.setTransform(m.a,m.b,m.c,m.d,m.e+m.a*x,m.f+m.d*y)
      g.transform(1,0,-pl*.0015*h,h,0,0)
      g.fillRect(0,-1,paso,1)
    }
    g.setTransform(m)
  }
  c.save()
  c.globalCompositeOperation='lighter'
  c.imageSmoothingEnabled=true
  c.drawImage(g.canvas,0,0,g.canvas.width*reduccion,g.canvas.height*reduccion)
  c.restore()
}

// ---------- Arcoíris ----------
function arcoiris(c,d) {
  const a=d.arcoiris*(1-d.oscuro*.85)*(1-d.niebla*.5)
  if(a<.01)return
  const {w,k,l}=d
  const xs=num(l.xSol)||.4
  const cx=w*(1.05-xs*.8), r=min(w*.42,560*k)+40, cy=horizonte+r*.32
  const g=c.createRadialGradient(cx,cy,r*.86,cx,cy,r)
  const bandas=[[150,90,220,0],[120,110,255,.5],[80,170,255,.6],[90,230,150,.6],[255,240,110,.6],[255,170,90,.6],[255,90,90,.5],[255,90,90,0]]
  bandas.forEach(([R,G,B,A],i)=>g.addColorStop(i/(bandas.length-1),`rgba(${R},${G},${B},${A})`))
  c.save()
  c.globalCompositeOperation='screen'
  c.globalAlpha=a*.7
  // Se apaga hacia los extremos con un recorte vertical suave.
  c.beginPath();c.rect(cx-r-2,0,2*r+4,horizonte+2);c.clip()
  c.fillStyle=g
  c.beginPath();c.arc(cx,cy,r,PI,tau);c.arc(cx,cy,r*.86,tau,PI,true);c.fill()
  // Arco secundario tenue.
  c.globalAlpha=a*.14
  const r2=r*1.18
  const g2=c.createRadialGradient(cx,cy,r2*.9,cx,cy,r2)
  ;[...bandas].reverse().forEach(([R,G,B,A],i)=>g2.addColorStop(i/(bandas.length-1),`rgba(${R},${G},${B},${A})`))
  c.fillStyle=g2
  c.beginPath();c.arc(cx,cy,r2,PI,tau);c.arc(cx,cy,r2*.9,tau,PI,true);c.fill()
  // Cielo algo más claro dentro del arco.
  c.globalCompositeOperation='lighter'
  halo(c,cx,cy,r*.85,[255,250,235],.07*a,1,.9)
  c.restore()
}

// ---------- Rayos de luz ----------
function rayosSol(c,d) {
  const a=d.sol*(1-d.lluvia*.8)*(1-d.tormenta*.8)*(1-d.niebla*.3)
  if(a<.02)return
  const {w,k,t,l}=d
  const x=w*(num(l.xSol)||.5), y=num(l.ySol)||300
  c.save();c.globalCompositeOperation='screen'
  // Haces anchos y tenues que nacen fuera del disco solar.
  const n=d.bajo?4:6
  for(let i=0;i<n;i++){
    const ang=PI*.5+(azar(i+4)-.5)*1.9+sin(t*.04+i)*.05
    const largo=(620+azar(i+9)*420)*k, r0=70*k
    const ancho=.07+azar(i+20)*.08
    const vida=.35+.65*sin(t*.13+i*2.1)**2
    const g=c.createRadialGradient(x,y,r0,x,y,largo)
    g.addColorStop(0,'rgba(255,236,196,0)');g.addColorStop(.12,'rgba(255,236,196,.09)');g.addColorStop(.45,'rgba(255,236,196,.04)');g.addColorStop(1,'rgba(255,236,196,0)')
    c.fillStyle=g
    for(const [f,al] of [[1,.5],[.6,.55],[.3,.6]]){
      c.globalAlpha=a*vida*al
      c.beginPath();c.arc(x,y,largo,ang-ancho*f,ang+ancho*f);c.arc(x,y,r0,ang+ancho*f,ang-ancho*f,true);c.closePath();c.fill()
    }
  }
  c.restore()
}

// ---------- Tormenta lejana ----------
function tormentaLejana(c,d) {
  const a=d.tormenta
  if(a<.01)return
  const {w,k,t}=d
  const cx=w*.74, base=horizonte-40
  const gris=mezcla(d.cielo[1],[36,34,60],.65)
  const claro=mezcla(d.cielo[4],[150,140,170],.5)
  c.save()
  // Velo general del cielo, también para la lluvia.
  // Cortinas de lluvia: trazos inclinados que se desvanecen hacia el horizonte.
  const lluviaG=c.createLinearGradient(0,base-60*k,0,horizonte)
  lluviaG.addColorStop(0,rgb(gris,0));lluviaG.addColorStop(.25,rgb(gris,.5));lluviaG.addColorStop(1,rgb(gris,.08))
  c.strokeStyle=lluviaG;c.lineCap='round'
  c.globalAlpha=a*.35
  for(let i=0;i<18;i++){
    const x=cx+(azar(i+70)-.5)*440*k+sin(t*.25+i)*6
    c.lineWidth=(12+azar(i+90)*18)*k
    c.beginPath();c.moveTo(x,base-50*k);c.lineTo(x-(20+azar(i)*30)*k,horizonte);c.stroke()
  }
  // Cúmulo en yunque: halos superpuestos, base oscura y cima iluminada.
  const nube=[[-210,-30,150,.38],[-100,-60,150,.5],[20,-95,170,.55],[140,-62,150,.5],[250,-30,130,.38],
    [60,-165,260,.16],[-70,-150,170,.2],[190,-150,150,.18],[0,-35,320,.18]]
  for(const [ox,oy,r,ry] of nube) halo(c,cx+ox*k,base+oy*k,r*k,gris,.95*a,1,ry/.5*.55)
  for(const [ox,oy,r,ry] of nube.slice(1,4)) halo(c,cx+(ox-20)*k,base+(oy-30)*k,r*.6*k,claro,.35*a,1,ry)
  // Relámpagos internos: pulsos suaves y lentos, sin destellos de pantalla.
  c.globalCompositeOperation='lighter'
  for(let i=0;!d.reducido && i<3;i++){
    const periodo=4.3+i*1.9, f=ciclo(t+i*1.7,periodo)
    const pulso=f<.9?sin(PI*f/.9)**2:0
    const p=pulso*a
    if(p<.02)continue
    const vuelta=floor((t+i*1.7)/periodo)
    const x=cx+(azar(vuelta*3+i)-.5)*360*k, y=base-60*k-azar(vuelta+i*9)*60*k
    halo(c,x,y,150*k,[255,236,250],.35*p,1.4,.8)
    // Rayo fino y tenue que cae hasta el horizonte.
    if(i===0 && f>.12 && f<.5 && !d.reducido){
      c.globalAlpha=.55*p
      c.strokeStyle='#fff5ff';c.lineWidth=1.4
      c.beginPath();let px=x, py=y+20*k
      c.moveTo(px,py)
      for(let j=1;j<=7;j++){
        px+=(azar(vuelta*17+j)-.5)*28*k;py=y+20*k+(horizonte-y-20*k)*j/7
        c.lineTo(px,py)
      }
      c.stroke()
    }
  }
  c.restore()
}
function veloNublado(c,d) {
  const a=max(d.lluvia*.55,d.tormenta*.45)
  if(a<.01)return
  const gris=mezcla(d.cielo[2],[70,72,98],.6)
  const g=c.createLinearGradient(0,0,0,horizonte)
  g.addColorStop(0,rgb(gris,.75*a));g.addColorStop(.7,rgb(gris,.35*a));g.addColorStop(1,rgb(gris,.1*a))
  c.save();c.fillStyle=g;c.fillRect(0,0,d.w,horizonte+1);c.restore()
}

export function atmosfera(c,s) {
  const d=datos(s)
  c.save()
  viaLactea(c,d)
  constelaciones(c,d)
  meteoros(c,d)
  rayosSol(c,d)
  aurora(c,d)
  veloNublado(c,d)
  arcoiris(c,d)
  tormentaLejana(c,d)
  c.restore()
}

// ---------- Sobre el agua ----------
function niebla(c,d,cerca=false) {
  const a=d.niebla*(cerca?.5:1)
  if(a<.01)return
  const {w,k,t}=d
  const color=mezcla(d.cielo[5],d.cielo[4],.3)
  c.save()
  if(!cerca){
    // Banda que borra el horizonte y las montañas lejanas.
    const g=c.createLinearGradient(0,330,0,820)
    g.addColorStop(0,rgb(color,0));g.addColorStop(.38,rgb(color,.62*a))
    g.addColorStop(.55,rgb(color,.55*a));g.addColorStop(1,rgb(color,0))
    c.fillStyle=g;c.fillRect(0,330,w,490)
  }
  // Jirones a la deriva.
  const n=cerca?3:d.bajo?4:6
  for(let i=0;i<n;i++){
    const sem=i+(cerca?50:0)
    const v=(cerca?28:9)+azar(sem)*10
    const span=w+900*k
    const x=ciclo(azar(sem+3)*span+t*v,span)-450*k
    const y=cerca?860+azar(sem+5)*160:470+azar(sem+5)*230
    const r=(cerca?330:220+azar(sem+7)*180)*k
    halo(c,x,y,r,color,(cerca?.32:.38)*a*(.75+.25*sin(t*.2+i)),1.6,.32)
  }
  c.restore()
}
function lluviaFina(c,d) {
  const a=max(d.lluvia,d.tormenta*.6)
  if(a<.01)return
  const {w,k,t}=d
  const viento=.16+d.brisa*.2
  c.save();c.lineCap='round'
  // Dos planos de gotas: finas lejanas y más largas cerca.
  const planos=[[d.bajo?120:260,.55,15,900,'#dfe8ff'],[d.bajo?40:90,.9,34,1400,'#eef3ff']]
  for(const [cuantas,grosor,largo,vel,color] of planos){
    const n=floor(cuantas*a*min(1.4,w/1600))
    c.strokeStyle=color;c.lineWidth=grosor
    c.globalAlpha=.4*suave(a*1.6)*(largo>20?.8:1)
    c.beginPath()
    for(let i=0;i<n;i++){
      const caida=1080+120
      const f=ciclo(azar(i*3+largo)*caida+t*vel*(d.reducido?.3:1)*(.85+azar(i)*.3),caida)-60
      const x=ciclo(azar(i*5+7+largo)*(w+200)-f*viento,w+200)-100
      const l=largo*k*(.7+azar(i+11)*.6)*suave((n-i)/12)
      c.moveTo(x,f);c.lineTo(x-viento*l,f+l)
    }
    c.stroke()
  }
  // Anillos en el agua con perspectiva.
  const n=floor((d.bajo?40:90)*a*min(1.4,w/1600))
  c.strokeStyle='#f4f6ff'
  for(let i=0;i<n;i++){
    const periodo=.9+azar(i+300)*.7
    const fase=t/periodo+azar(i+200)
    const vuelta=floor(fase), f=fase-vuelta
    const sem=i*13+vuelta*7
    const p=azar(sem+1)**1.5
    const y=horizonte+14+p*500
    const x=azar(sem+2)*w
    const r=(4+30*p)*k*(.3+f)
    c.globalAlpha=suave(f*9)*(1-f)*(.2+.4*p)*a*suave((n-i)/6)
    c.lineWidth=.6+p*.9
    c.beginPath();c.ellipse(x,y,r,r*(.12+.1*p),0,0,tau);c.stroke()
    if(f<.5 && p>.5){
      c.beginPath();c.ellipse(x,y,r*.5,r*.5*(.12+.1*p),0,0,tau);c.stroke()
    }
  }
  c.restore()
}
function brisa(c,d) {
  const a=d.brisa*(1-d.calma*.8)
  if(a<.01)return
  const {w,k,t}=d
  const claro=d.oscuro>.5?'#cfe9ff':'#fff7e2'
  c.save();c.lineCap='round'
  // Ráfagas: trazos largos y curvos casi transparentes.
  const n=d.bajo?4:8
  c.strokeStyle=claro;c.lineWidth=1.2
  for(let i=0;i<n;i++){
    const periodo=5+azar(i)*4, f=ciclo(t/periodo+azar(i+9),1)
    const vuelta=floor(t/periodo+azar(i+9))
    const y=180+azar(i*7+vuelta)*620
    const x=-300+f*(w+600)
    const largo=(160+azar(i+3)*220)*k
    c.globalAlpha=a*.3*sin(PI*f)
    c.beginPath();c.moveTo(x-largo,y)
    c.bezierCurveTo(x-largo*.6,y-14*k,x-largo*.3,y+10*k,x,y-4*k)
    c.stroke()
  }
  // Motas y espuma llevadas por el aire.
  const m=floor((d.bajo?40:90)*min(1.4,w/1600))
  c.fillStyle=claro
  for(let i=0;i<m;i++){
    const vel=(60+azar(i+40)*120)*(d.reducido?.35:1)
    const x=ciclo(azar(i+1)*(w+100)+t*vel,w+100)-50
    const y=300+azar(i+3)*720+sin(t*1.3+i)*18
    c.globalAlpha=a*(.25+.45*azar(i+5))*(.6+.4*sin(t*2+i))
    const r=(.8+azar(i+6)*1.8)*k
    c.fillRect(x,y,r*2.4,r)
  }
  c.restore()
}
export function tiempo(c,s) {
  const d=datos(s)
  c.save()
  niebla(c,d)
  brisa(c,d)
  lluviaFina(c,d)
  c.restore()
}

// ---------- Primer plano ----------
// Ventanas raras: unos 7 s de cada 47, solo en el borde derecho y nunca sobre
// el viajero ni los textos. Desenfoque falso con halos, sin filtros.
export function primerPlano(c,s) {
  const d=datos(s)
  const {w,k,t}=d
  const ventana=ciclo(t-20,47)
  const env=suave(ventana/2)*suave((7-ventana)/2)
  if(env<=0 || w<900)return
  const borde=max(w*.8,num(s.x)+420*k)
  if(borde>w-60)return
  const vuelta=floor((t-20)/47)
  c.save()
  // Gotas grandes desenfocadas si llueve.
  const lluvia=max(d.lluvia,d.tormenta*.6)*env
  if(lluvia>.02){
    for(let i=0;i<5;i++){
      const sem=vuelta*11+i
      const x=borde+(w-borde)*(.2+.9*azar(sem))
      const caida=ciclo(azar(sem+4)*1300+t*(d.reducido?40:110),1300)-120
      halo(c,x,caida,(26+azar(sem+2)*30)*k,[230,240,255],.2*lluvia,.55,1.4)
    }
  }
  // Vilanos o chispas cerca de la lente con la brisa.
  const aire=d.brisa*(1-d.calma)*env
  if(aire>.02){
    const color=d.oscuro>.5?[150,255,215]:[255,240,205]
    for(let i=0;i<4;i++){
      const sem=vuelta*7+i+30
      const x=borde+(w-borde)*azar(sem)+sin(t*.6+i)*30
      const y=230+azar(sem+1)*620+sin(t*.4+i*2)*40
      const r=(34+azar(sem+3)*46)*k
      halo(c,x,y,r,color,.22*aire)
      halo(c,x,y,r*.35,[255,255,255],.12*aire)
    }
  }
  // Niebla cercana en la esquina inferior.
  if(d.niebla>.02){
    const color=mezcla(d.cielo[5],[255,255,255],.2)
    halo(c,w+60*k,1040,520*k,color,.4*d.niebla*env,1.1,.5)
  }
  c.restore()
}
