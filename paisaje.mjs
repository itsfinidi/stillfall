import { corrientes } from './vuelo.mjs'
import { banco, ola } from './entorno.mjs'
import { escena, camara, iluminacion } from './oceano.mjs'
import { lugares } from './lugares.mjs'
import { celestes, fauna, plancton } from './vida.mjs'
import { atmosfera, tiempo, primerPlano } from './clima.mjs'

const { sin, cos, PI, abs, min, max }=Math
const tau=2*PI, horizonte=565, nivel=714
const rgb=([r,g,b],a=1)=>`rgba(${r},${g},${b},${a})`
const ciclo=(x,n)=>((x%n)+n)%n
const azar=i=>ciclo(sin(i*19.323+3.4)*44837.31,1)
let c, ancho, escala, tam, viajero, grano, amplitud

function grad(y,fin,...colores) {
  const g=c.createLinearGradient(0,y,0,fin)
  colores.forEach((s,i)=>g.addColorStop(i/(colores.length-1),s))
  return g
}
function oval(x,y,r,h,color) {
  c.fillStyle=color
  c.beginPath(); c.ellipse(x,y,r,h,0,0,tau); c.fill()
}
function brillo(x,y,r,color) {
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,color); g.addColorStop(1,color.slice(0,7)+'00')
  c.fillStyle=g; c.fillRect(x-r,y-r,2*r,2*r)
}
function poligono(color,...p) {
  c.fillStyle=color; c.beginPath(); c.moveTo(p[0],p[1])
  for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1])
  c.fill()
}
function trazo(color,d,grosor=0) {
  const p=new Path2D(d)
  if(grosor) {c.strokeStyle=color; c.lineWidth=grosor; c.stroke(p)}
  else {c.fillStyle=color; c.fill(p)}
}
function cielo(t,l,s) {
  c.fillStyle=grad(0,horizonte,...l.cielo.map(s=>rgb(s)))
  c.fillRect(0,0,ancho,horizonte+1)
  c.globalAlpha=1-l.noche
  brillo(ancho*.48,588,360,'#fff5bf8c')
  for(let i=0;l.estrellas && i<620*min(1,ancho/1400);i++){
    const x=ancho*azar(i), y=445*azar(i+1084)
    const r=(.45+azar(2*i+6)**5*1.9)*(.84+.16*sin(t*1.4+i))
    c.globalAlpha=(1-y/490)*l.estrellas
    if(r>1.67) {
      brillo(x,y,10*r,'#ffe3bd70')
      oval(x,y,.72,r*3.9,'#fffae5');oval(x,y,r*2.7,.65,'#fffae5')
    }
    oval(x,y,r,r,'#fff9e2')
  }
  const mx=ancho*(ancho<1080?.81:ancho<1550?.85:.79)
  const my=(ancho<1080?344:253-l.noche*83)+sin(t*.12)*5
  c.globalAlpha=min(1,l.estrellas*1.6)*(1-s.eclipse)
  c.save(); c.translate(mx,my);c.scale(tam,tam)
  brillo(0,0,228,'#ffeac458'); brillo(0,0,94,'#fff4d54d')
  c.rotate(.57)
  const fase=-35*cos(s.viaje*PI/216)+22*(1-cos(s.viaje*PI/216))
  trazo('#fff6d2',`M0 -54C-70 -54 -70 54 0 54C${fase} 54 ${fase} -54 0 -54`)
  c.restore()
  const fugaz=(t%11)/1.65
  if(fugaz<1 && l.estrellas>0 && !s.reducido){
    c.globalAlpha=sin(PI*fugaz)*l.estrellas
    const x=ancho*(.75-fugaz*.41), y=68+178*fugaz
    poligono(grad(y-50,y,'#ffffff00','#fff9da'),x,y,x+ancho*.116,y-50,x+2,y+2)
    brillo(x,y,12,'#fffae5dc')
  }
  if(l.sol>0 || s.eclipse){
    const x=ancho*l.xSol
    c.globalAlpha=l.sol
    brillo(x,l.ySol,300*tam,'#fff0ae9c')
    brillo(x,l.ySol,128*tam,'#fff3aeed')
    if(s.eclipse)c.globalAlpha=1
    oval(x,l.ySol,63*tam,63*tam,'#ffffe1')
    if(s.eclipse){
      const dx=(s.escena.fase-.5)*313*tam
      c.globalAlpha=s.eclipse
      brillo(x,l.ySol,136*tam,'#fffada')
      oval(x+dx,l.ySol,64*tam,64*tam,'#161738')
    }
  }
  // Cirros largos y bancos de nubes bajos.
  c.globalAlpha=.12+.34*l.sol
  for(let i=0;i<9;i++){
    const x=ciclo(azar(i*5+13)*(ancho+720)-t*(4+azar(i)*5),ancho+720)-360
    const y=114+azar(i+81)*356
    c.save(); c.translate(x,y); c.scale(tam*(.48+azar(i)*.56),.4+azar(i)*.85)
    trazo(grad(-40,10,'#fffedc','#ffead300'),'M-308 4 Q-198 -1 -171 -9 Q-122 -20 -86 -13 Q-46 -51 5 -33 Q26 -25 44 -26 Q89 -40 143 -12 Q205 -7 284 2Z')
    c.restore()
  }
  c.globalAlpha=1
  for(let i=0;i<40;i++){
    oval(ciclo(azar(i*7)*ancho*1.6-t*5,ancho*1.6)-ancho*.3,
      315+azar(i+77)*212,(20+azar(i+28)*143)*tam,.35+azar(i+3), '#ffe9c659')
  }
}

// Mesetas quebradas: perfiles y vetas calculados una vez, en coordenadas locales.
function mesa(n,tipo) {
  const a=i=>azar(n*113+i)
  const perfil=new Path2D(), vetas=new Path2D(), sombra=new Path2D(), nieve=new Path2D()
  const borde=.12+a(0)*.23
  perfil.moveTo(-1,0)
  for(let i=0;i<=200;i++) {
    const x=i*.01-1, d=abs(x+.047*sin(x*11+n))
    const h=max(0,1-max(0,d-borde)*1.48)
    const filo=abs(sin(x*9+n))*.22+abs(sin(x*23+n))*.085
    const pico=(1-abs(x))**.81*(1.34-filo+a(i)*.04)
    const loma=(1-x*x)**2*(.68+sin(x*7+n)*.14+a(i)*.009)
    const aguja=(1-x*x)**3*(.38+.51*abs(sin(x*10+n))**.38+a(i)*.07)
    const alto=[h**1.8*(.92+.04*sin(x*13+n)+a(i)*.035),pico,loma,aguja][tipo]
    perfil.lineTo(x,-alto)
    nieve.lineTo(x,-alto*.62-.07-sin(x*32+n)*.04-a(i)*.08)
    if(a(i+600)>.85){
      const base=-alto+a(i+300)*.05
      const p=a(i+200)*.47
      const f=x+(.03+a(i+950)*.09)*Math.sign(x)
      const forma=i%2?vetas:sombra
      forma.moveTo(x,base);forma.lineTo(x+.005+a(i+100)*.036,base)
      forma.lineTo(f,min(0,base+p));forma.closePath()
    }
  }
  perfil.lineTo(1,0)
  nieve.lineTo(1,-2);nieve.lineTo(-1,-2)
  return {perfil,vetas,sombra,nieve}
}
const mesetas=Array.from({length:4},(_,tipo)=>Array.from({length:12},(_,i)=>mesa(i,tipo)))
function montes(t,l) {
  for(let j=0;j<3;j++){
    const base=horizonte-18+j*9
    const p=ancho*(.44-j*.033), distancia=t*p*(.031+j*.024)
    const inicio=Math.floor(distancia/p)
    for(let i=inicio-1;i<=inicio+4;i++){
      const x=i*p-distancia+ancho*(.026+j*.018)+sin(i*4+j*.83)*p*.17
      const r=p*(.45+azar(i+j*18)*.21)
      const tipo=ciclo(i+(j===2?1:0),4)
      const h=(.68+azar(13*i+j+111)*.52)*(253-j*62)*tam*(i===1?.52:1)
      if(x+r<0 || x-r>ancho) continue
      const m=mesetas[tipo][ciclo(5*i+2*j,12)]
      c.save()
      c.translate(x,base); c.scale(r,h)
      // Gradiente en las coordenadas del macizo.
      c.fillStyle=grad(-1,0,rgb(l.roca[j*2]),rgb(l.roca[j*2+1])); c.fill(m.perfil); c.clip(m.perfil)
      if(tipo===1) { c.fillStyle=rgb(l.cielo[5],.74); c.fill(m.nieve) }
      c.fillStyle=rgb(l.cielo[5],tipo===2?.06:.32); c.fill(m.vetas)
      c.fillStyle='#34164f29'; c.fill(m.sombra)
      if(l.sol>.01) {
        const nube=sin(t*.19+i*3.1)*1.5
        const penumbra=c.createLinearGradient(nube-1,-1,nube+.7,-.3)
        penumbra.addColorStop(0,'#24133400')
        penumbra.addColorStop(.5,`rgba(33,22,63,${.2*l.sol})`)
        penumbra.addColorStop(1,'#24133400')
        c.fillStyle=penumbra;c.fillRect(-1,-1.5,2,1.5)
      }
      c.restore()
    }
  }
}
function aves(t,tiempo) {
  const paso=ancho+1070*tam
  const centro=ciclo(.55*ancho+480*tam+t*16+tiempo*55,paso)-480*tam
  for(let i=0;i<16;i++){
    const x=centro+(i-7)*58*tam, y=393+sin(i*.46+t*.37)*37+azar(i+10)*37
    const k=(.54+azar(i+42)*.59)*tam
    c.save(); c.translate(x,y); c.scale(k,k)
    const ala=sin(i*2.34+t*3.8)*20
    trazo('#933953','M-33 2L-3 0C15 -1 16 -11 22 -6',1.8)
    oval(-3,0,9,2.7,'#c44557')
    poligono('#a33756',4,-1,-9,ala*.8,-23,ala,-8,2)
    poligono('#ff816a',3,-1,-9,ala*.8,-18,ala*.92,-7,0)
    c.restore()
  }
}

function faro(t,l) {
  const x=ancho*(.83-t*.029+Math.floor((t*.029+.49)/1.64)*1.64)
  c.save();c.translate(x,horizonte);c.scale(tam,tam)
  const piedra=rgb(l.roca[4])
  trazo(piedra,'M-137 0L-83 -7L-65 -17L-41 -21L-36 -29L6 -34L31 -20L45 -22L90 -5L137 0Z')
  poligono(rgb(l.cielo[5]),-13,-32,-7,-96,6,-96,13,-30)
  poligono(piedra,0,-31,1,-96,6,-96,13,-30)
  poligono(piedra,-10,-95,-10,-110,0,-118,10,-110,10,-95)
  c.fillStyle='#ffdd98';c.fillRect(-7,-109,14,9)
  c.fillStyle=piedra;c.fillRect(-14,-100,28,5)
  c.fillRect(-5,-66,3,7);c.fillRect(-5,-83,3,7)
  const lum=l.estrellas*(.45+.55*cos(t*1.45)**8)
  c.globalAlpha*=lum
  brillo(0,-104,55,'#ffec9fd9')
  const haz=c.createLinearGradient(-245,-104,0,-104)
  haz.addColorStop(0,'#ffe0a000');haz.addColorStop(1,'#ffee9d8a')
  poligono(haz,-245,-141,-245,-76,0,-105)
  c.restore()
}
const espejos=new WeakMap()
function reflejo(t,tiempo,l,s) {
  // Tomar una sola copia por cuadro. Leer y escribir el mismo lienzo por
  // franja obliga a algunos navegadores a copiarlo entero en cada pasada.
  const linea=Math.round(horizonte*escala), alto=c.canvas.height-linea
  const w=c.canvas.width
  let copia=espejos.get(c)
  if(!copia){
    copia=document.createElement('canvas')
    espejos.set(c,copia)
  }
  if(copia.width!==w || copia.height!==linea){
    copia.width=w; copia.height=linea
  }
  copia.getContext('2d',{alpha:false}).drawImage(c.canvas,0,0)
  c.save();c.resetTransform();c.translate(0,linea);c.scale(1,-1)
  c.imageSmoothingEnabled=true
  const banda=s.bajo?9:4
  for(let j=0;j<alto;j+=banda){
    const z=j/alto
    const d=(sin(j*.37+t*2)+sin(j*.11-t*2.4)+2*sin(z*31-t*2))*z*4*amplitud
    const ondulacion=sin(z*46-t*2.4)*z*4*escala*amplitud
    const margen=16*amplitud
    c.drawImage(copia,0,linea-j-banda+ondulacion,w,banda,d-margen,-j-banda,w+2*margen,banda)
  }
  c.restore()
  c.fillStyle=grad(horizonte,1080,rgb(l.cielo[5],.15),rgb(l.mar[0],.33),rgb(l.mar[1],.42),rgb(l.mar[1],.85))
  c.globalAlpha=1-.93*s.espejo
  c.fillRect(0,horizonte,ancho,1080-horizonte)
  for(let i=0;i<(s.bajo?140:400);i++){
    const d=azar(3*i+4)
    const x=ciclo(azar(i+511)*(ancho+180)-tiempo*(20+d*165),ancho+180)-90
    const y=horizonte+511*d**1.52
    const l=azar(i+211)*54+3
    c.globalAlpha=(.16+.13*sin(i+t*2))*amplitud
    oval(x,y,l*tam,.46+azar(2*i+47)*.76,'#fff2db')
  }
  for(let i=0;i<115 && l.sol>0;i++){
    const d=azar(i+69)
    const x=l.xSol*ancho+(azar(i+4)-.5)*(70+380*d)*tam
    c.globalAlpha=l.sol*(.3+.3*sin(t*3+i))
    oval(x,horizonte+d*480,(4+22*d)*tam,1.3,'#fffee0')
  }
  c.globalAlpha=1
}

const superficie=(x,t)=>nivel+amplitud*ola(x-viajero,t)
function oleaje(t,l) {
  // Las crestas del primer plano siguen el contorno que inclina la tabla.
  c.save()
  c.globalAlpha=amplitud
  for(let i=0;i<11;i++){
    const z=i/10, y=i===4?nivel:588+z**1.4*498
    const nr=i===4?1:.32+z*1.33
    const onda=x=>y+amplitud*nr*ola((x-viajero)/nr,t+(i-4)*2.87)
    c.beginPath()
    c.moveTo(-2,onda(-2))
    for(let x=0;x<ancho+11;x+=10)c.lineTo(x,onda(x))
    c.lineTo(ancho+11,1110); c.lineTo(-2,1110); c.closePath()
    c.fillStyle=grad(y-12,y+76,rgb(l.mar[0],.19),rgb(l.mar[1],0))
    c.fill()
    for(let j=0;j<7;j++){
      const inicio=ciclo(azar(i*17+j)*(ancho+460)-t*(49+z*118),ancho+460)-230
      const largo=(42+168*azar(i*27+j))*tam
      const espuma=c.createLinearGradient(inicio,0,inicio+largo,0)
      espuma.addColorStop(0,'#fffada00')
      const sol=l.sol*max(0,1-abs(inicio+largo*.58-ancho*l.xSol)/(290*tam))
      espuma.addColorStop(.58,`rgba(255,252,226,${.52+.22*sin(t*2+i+j)+.25*sol})`)
      espuma.addColorStop(1,'#fffee400')
      c.lineWidth=.8+z*1.7
      c.strokeStyle=espuma
      c.beginPath()
      c.moveTo(inicio,onda(inicio))
      for(let x=inicio+5;x<inicio+largo;x+=5)c.lineTo(x,onda(x))
      c.stroke()
    }
  }
  c.restore()
}

function salpicar(x,y,edad,k) {
  if(edad<0 || edad>=1.15) return
  c.save()
  c.translate(x,y); c.scale(k,k)
  c.globalAlpha=1-edad/1.15
  for(let i=0;i<2;i++){
    const radio=edad*(88-i*23)+1
    c.beginPath();c.ellipse(0,0,radio,radio*.16,0,0,tau)
    c.lineWidth=1.6; c.strokeStyle='#fff9dccc';c.stroke()
  }
  for(let i=0;i<21;i++){
    const h=(81+azar(i+12)*152)*edad-385*edad*edad
    if(h>0) oval(sin(i*22)*edad*115,-h,1.6,2.4,'#fffde4')
  }
  c.restore()
}
function peces(t,l) {
  for(const pez of banco(t)){
    const {fase,edad,duracion,id,fondo,origen,altura}=pez
    const k=tam*(.72+azar(id+50)*.5)
    const recorrido=min(194*k,ancho*.22)
    const inicio=origen*ancho-edad*recorrido*.33
    const x=inicio+recorrido*min(1,fase)
    const y=superficie(x,t)+fondo
    if(l.estrellas>.05 && fase<1){
      c.save()
      for(let j=1;j<=14;j++){
        const p=fase-j*.012
        if(p<0)break
        const fx=x-j*.012*recorrido*.67
        c.globalAlpha=l.estrellas*(1-j/15)*.85
        oval(fx,superficie(fx,t)+fondo-altura*tam*p*(1-p)/max(.001,fase*(1-fase)),2*k,1.5*k,'#7cfff4')
      }
      c.restore()
    }
    salpicar(inicio,superficie(inicio,t)+fondo,edad,k*.64)
    salpicar(x,y,edad-duracion,k)
    if(fase>1)continue
    for(const signo of [-1,1]){
      c.save()
      c.translate(x,y-signo*altura*tam)
      c.scale(k,k*signo)
      c.rotate(Math.atan((fase-.5)*3.9))
      c.globalAlpha=min(1,fase*12,(1-fase)*12)*(signo===1?1:.31)
      const dorso=id%2?'#153053':'#115766'
      trazo(dorso,'M-15 0 Q1 -15 17 -1 Q8 11 -15 0L-25 7L-22 -1L-25 -9Z')
      trazo('#ffda90','M-15 0 Q2 5 16 -1 Q8 10 -15 0')
      poligono(dorso,-6,-5,-9,-11,3,-7)
      oval(10,-2,1.4,1.4,'#fffdde')
      if(l.noche>.1) brillo(2,1,26,'#7fffd46b')
      c.restore()
    }
  }
}
function cristales(x,y,k,n) {
  c.save(); c.translate(x,y);c.scale(k,k)
  for(let j=0;j<32;j++){
    const a=azar(j+n)*380-190, b=azar(j+n*3)*25
    const h=12+azar(j*41+n)*(1-abs(a)/200)*140
    const d=a+a*.15+sin(j*3+n)*18
    poligono('#2b244a',a-34,b,d-12,b-h,d+15,b-h-8,a+32,b)
    poligono('#644c79',a-34,b,d-12,b-h,d+2,b-h*.88,a-12,b)
    poligono('#ffb08c',d-12,b-h,d+15,b-h-8,d+2,b-h*.88)
  }
  c.restore()
}
function orillas(t) {
  for(const [y,v,k] of [[636,46,.23],[1110,184,1.35]]){
    const margen=290*k*tam, paso=ancho+2*margen
    for (const inicio of y===636?[.91]:[.02,.93]){
      const x=inicio*ancho-v*t+margen
      cristales(ciclo(x,paso)-margen,y,k*tam,5-4*Math.floor(x/paso)+Math.round(inicio))
    }
  }
}
function vela(e,t,s) {
  const v=e.vela
  const edad=e.tiempo-e.aterrizaje
  const doblar=6*sin(PI*min(1,edad/.55))**2
  const viento=.5*s.escena.brisa+.5*v
  const tocar=max(0,cos(t*.42+2.3))**8*(1-min(1,e.altura/80))
  const mirar=max(0,sin(PI*min(1,t%11/1.65)))*s.l.estrellas
  const espalda=-6-6*v-5*tocar
  const f=min(1,e.altura/68)
  c.rotate((-e.velocidad*.00042+.018*sin(t*3))*f*f*(3-2*f))
  c.save(); c.translate(9,-3); c.rotate(-v*.69+.024*sin(t*2));c.translate(-9,3)
  trazo('#28203d','M10 -3L-17 -101',2.4)
  const curva=29+viento*17+2*sin(t*4)
  const tela=`M-15 -96Q${curva} -65 42 -22L10 -17`
  trazo(grad(-98,-19,'#fffcef','#fff9de','#ffb15e'),tela+'Z')
  trazo('#fffada',`M-14 -91Q${-8+9*viento} -42 41 -22L9 -19Z`)
  trazo('#c4683e',tela,1.4)
  trazo('#ffffffba',`M-5 -62Q17 -58 ${27+viento*7} -44`,1)
  trazo('#eb5035',`M-16 -99Q-29 ${-93+sin(t*8)*5} -49 -96Q-36 ${-88+cos(t*6)*4} -15 -92Z`)
  c.restore()
  const bajar=doblar+7*tocar
  trazo('#221d37',`M-17 -4L-6 ${-19+bajar}L${6+doblar} ${-14+bajar/2}L3 -3`,4.5)
  c.save();c.translate(espalda,-28+bajar)
  trazo('#211932',`M0 0L${-6-espalda} 11`,7)
  trazo('#211932',`M0 0L6 5L${4-v*16-espalda} ${-1-bajar}`,3.5)
  trazo('#211932',`M-2 2L${-7-tocar*3} ${6+tocar*6}L${-8-tocar*6} ${9+tocar*12}`,3)
  oval(0,-8,7,7,'#201934')
  const cola=-37-8*viento, alto=5-11*viento+5*sin(6*t-1)
  const pliegue=8+4*sin(6*t+.6)
  trazo('#f67c17',`M3 -6Q-4 -12 -9 -1Q-16 ${pliegue} ${cola} ${alto}Q-18 ${alto+10} 1 12Z`)
  trazo('#ffd54a',`M3 -5Q-7 -11 -9 -3Q-16 ${pliegue-3} ${cola-2} ${alto-2}Q-16 ${pliegue+7} -2 0Z`)
  oval(-8,2,4,4,'#b63c32');oval(-9,1,3,3,'#fff5c3')
  oval(4,-8-3*mirar,1,1,'#ffefba')
  c.restore()
  trazo('#452033','M31 -8L31 -20L26 -20',1.6)
  trazo('#852a22','M23 -11L23 -17L26 -20L29 -17L29 -11Z')
  c.save()
  c.globalAlpha*=s.l.estrellas*(.9+.08*sin(t*6))
  brillo(26,-14,31,'#ff9625c9')
  oval(26,-14,2.4,3.2,'#fff8a0')
  c.restore()
  trazo('#9d2938','M-44 -6Q0 -1 44 -11Q29 4 -33 -1Z')
  trazo('#ff9d22','M-44 -6Q0 -1 44 -11',2.5)
}
function viento(e,t,rapidez) {
  for(const d of corrientes(e.tiempo)){
    const x=viajero+d*rapidez
    if (x>ancho+90 || x< -90) continue
    const agua=superficie(x,t)
    for(let j=0;j<65;j++){
      const edad=ciclo(azar(j)*2+t*.46,1)
      const y=agua-edad*315
      const a=sin(edad*14+j*.19)*45*tam
      c.globalAlpha=sin(edad*PI)*.83
      oval(x+a,y,1.7,2.8,'#fffade')
    }
    c.globalAlpha=1
    for(let i=0;i<3;i++){
      const f=ciclo(t*.77+i/3,1)
      c.beginPath();c.ellipse(x,agua,110*f*tam,12*f,0,0,tau)
      c.lineWidth=2;c.strokeStyle=`rgba(255,255,225,${1-f})`;c.stroke()
    }
  }
}
function navegar(e,t,s) {
  const agua=superficie(viajero,t)
  const rapidez=min(222,ancho*.19), y=agua-e.altura
  const edad=e.tiempo-e.aterrizaje
  viento(e,t,rapidez)
  if(edad<2.6){
    const x=viajero-edad*rapidez
    salpicar(x,superficie(x,t),edad,1.7*tam)
    c.save()
    c.globalAlpha=(1-edad/2.6)*.64
    for(let j=0;j<68;j++) {
      const px=x+(azar(j)-.5)*(64+edad*160)*tam
      oval(px,superficie(px,t)+(azar(j+40)-.5)*37,2+9*azar(j+7),1.2,'#fffce7')
    }
    c.restore()
  }
  if (!e.altura){
    for(let i=0;i<135;i++){
      const f=ciclo(azar(i)+t*(.68+azar(i+56)*.47),1)
      const x=viajero-(32+f*240)*tam
      c.globalAlpha=1-f
      const h=superficie(x,t)
      oval(x,h+sin(i*8)*f*17,20*tam,.9,'#fff8df')
      oval(x,h-abs(sin(f*PI))*azar(i+30)*26,1.9,1.8,'#fffce7')
    }
    c.globalAlpha=1
  }
  const pendiente=Math.atan(amplitud*(ola(22,t)-ola(-22,t))/44)
  // El eje del espejo es la tangente local a la ola. Solo el giro de vuelo
  // se invierte con la escala vertical; al tocar el agua ambos ejes coinciden.
  for(const signo of [-1,1]){
    c.save(); c.translate(viajero,signo===1?y:2*agua-y)
    c.rotate(pendiente*Math.exp(-((e.altura/48)**2)))
    c.scale(tam*1.4,signo*tam*1.4)
    if(signo<0) {c.globalAlpha=.52;c.transform(1,0,.033*sin(t*3),1,0,0)}
    vela(e,t,s)
    c.restore()
  }
}
function papel() {
  if(!grano){
    const tile=document.createElement('canvas')
    tile.width=tile.height=220
    const d=tile.getContext('2d'), img=d.createImageData(220,220)
    for(let j=0;j<img.data.length;j+=4){
      img.data[j]=img.data[j+1]=img.data[j+2]=azar(j)>.5?255:0
      img.data[j+3]=azar(j+1)*14
    }
    d.putImageData(img,0,0)
    grano=c.createPattern(tile,'repeat')
  }
  c.save();c.resetTransform();c.fillStyle=grano;c.fillRect(0,0,c.canvas.width,c.canvas.height);c.restore()
}
export function dibujar(ctx,e,t,{reducido=false,bajo=false}={}) {
  c=ctx
  escala=c.canvas.height/1080
  ancho=c.canvas.width/escala
  tam=min(1.13,max(.69,ancho/1600))
  viajero=ancho*(ancho<900?.29:.26)
  const ruta=escena(e.tiempo)
  const zoom=camara(e,ruta,reducido)
  c.setTransform(escala*zoom,0,0,escala*zoom,viajero*(1-zoom)*escala,horizonte*(1-zoom)*escala)
  amplitud=(1-ruta.calma)*(reducido?.33:1)
  const l=iluminacion(e.tiempo,ruta)
  const eclipse=ruta.evento==='eclipse'?ruta.intensidad:0
  const espejo=ruta.evento==='espejo'?ruta.intensidad:0
  const s={w:ancho,k:tam,t,viaje:e.tiempo,x:viajero,y:superficie(viajero,t),
    ola:x=>superficie(x,t),l,e,reducido,bajo,escena:ruta,eclipse,espejo}
  const capa=pintar=>{c.save();pintar(c,s);c.restore()}
  cielo(t,l,s)
  capa(atmosfera)
  capa(celestes)
  if(espejo<1){
    c.save()
    c.globalAlpha=1-espejo
    montes(e.tiempo,l)
    faro(e.tiempo,l)
    capa(lugares)
    aves(t,e.tiempo)
    c.restore()
  }
  reflejo(t,e.tiempo,l,s)
  if(amplitud)oleaje(t,l)
  capa(tiempo)
  if(espejo<1){
    c.save();c.globalAlpha=1-espejo;orillas(e.tiempo);c.restore()
  }
  capa(fauna)
  peces(t,l)
  capa(plancton)
  navegar(e,t,s)
  capa(primerPlano)
  if(!bajo)papel()
}
