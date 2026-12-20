// Vida del mar: ballena jorobada, ballenas celestes, fauna y plancton luminoso.
// Todo depende de s (reloj, viaje, escena, luz); sin estado entre fotogramas.
const { sin, cos, PI, min, max, abs, floor, sqrt, atan2, round, hypot }=Math
const tau=2*PI, H=565, N=714
const ciclo=(x,n)=>((x%n)+n)%n
const azar=i=>ciclo(sin(i*12.9898+7.13)*43758.5453,1)
const lim=x=>min(1,max(0,x))
const suave=x=>{x=lim(x);return x*x*(3-2*x)}
const campana=(x,a,b,borde)=>suave((x-a)/borde)*suave((b-x)/borde)
const num=(v,d=0)=>Number.isFinite(v)?v:d
const mezcla=(a,b,f)=>a.map((v,i)=>v+(b[i]-v)*f)
const rgb=([r,g,b],a=1)=>`rgba(${round(r)},${round(g)},${round(b)},${max(0,min(1,a))})`
const grados=PI/180

function datos(s={}) {
  const l=s.l||{}, e=s.e||{}, escena=s.escena||{}
  const w=num(s.w,1920), k=num(s.k,1), t=num(s.t)
  const x=num(s.x,w*.26)
  const ola=typeof s.ola==='function'?s.ola:()=>N
  return {
    w,k,t,viaje:num(s.viaje,t),x,y:num(s.y,N),ola,
    e:{tiempo:num(e.tiempo,num(s.viaje,t)),altura:max(0,num(e.altura)),velocidad:num(e.velocidad),
      aterrizaje:num(e.aterrizaje,-10),despegue:num(e.despegue,NaN)},
    escena,reducido:!!s.reducido,bajo:!!s.bajo,
    cielo:l.cielo||[[30,40,90],[50,70,130],[110,110,170],[200,140,160],[250,190,160],[255,230,190]],
    mar:l.mar||[[60,80,120],[14,24,52]],
    noche:lim(num(l.estrellas)),oscuro:lim(num(l.noche)),sol:lim(num(l.sol)),
  }
}
// Superficie del agua en el plano de profundidad y0 (y0=714 es la tabla).
function agua(d,y0,x) {
  return y0+(d.ola(x)-N)*.8*(y0-H)/(N-H)
}
// Misma deriva que las bandas del reflejo: el agua lejana avanza más despacio.
function deriva(y) {
  return 20+165*lim((y-H)/511)**(1/1.52)
}
function halo(c,x,y,r,color,a) {
  if(a<=.004 || r<=0) return
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,rgb(color,a));g.addColorStop(.4,rgb(color,a*.4));g.addColorStop(1,rgb(color,0))
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
}
function oval(c,x,y,rx,ry,color,giro=0) {
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,max(.01,rx),max(.01,ry),giro,0,tau);c.fill()
}
// Contorno suave por puntos medios.
function liso(c,p,cerrar=true) {
  c.moveTo((p[0][0]+p[1][0])/2,(p[0][1]+p[1][1])/2)
  for(let i=1;i<p.length-(cerrar?0:1);i++){
    const a=p[i], b=p[(i+1)%p.length]
    c.quadraticCurveTo(a[0],a[1],(a[0]+b[0])/2,(a[1]+b[1])/2)
  }
  if(cerrar) c.closePath()
}
// Recorta al aire o al agua en el plano y0 con la ola local.
function recorte(c,d,y0,x0,x1,arriba) {
  c.beginPath()
  c.moveTo(x0,arriba?-400:1500)
  for(let x=x0;x<=x1+12;x+=12)c.lineTo(x,agua(d,y0,x))
  c.lineTo(x1+12,arriba?-400:1500)
  c.closePath();c.clip()
}
// Reflejo en franjas: cada franja se desplaza y se apaga con la distancia.
function espejar(c,d,y0,x0,x1,fuerza,pintar) {
  const franjas=d.bajo?3:7, alto=(1080-y0)/franjas
  for(let j=0;j<franjas;j++){
    const a=fuerza*(1-j/franjas)**1.25
    if(a<.01) continue
    c.save()
    c.beginPath();c.rect(x0,y0+j*alto-1,x1-x0,alto+2);c.clip()
    c.globalAlpha=a
    const dx=sin(j*1.7+d.t*2.1)*(1+j)*1.6
    c.translate(dx,2*y0);c.scale(1,-1)
    pintar()
    c.restore()
  }
}

// ── Cuerpo de ballena (jorobada) ──────────────────────────────────────────────
// u=0 rostro, u=1 escotadura de la cola. Grosor en fracción de la longitud.
const dorso=[[0,.012],[.04,.04],[.11,.066],[.22,.092],[.34,.108],[.48,.106],[.6,.09],[.72,.062],[.84,.032],[.93,.016],[1,.011]]
const panza=[[0,.02],[.04,.055],[.11,.092],[.22,.124],[.33,.134],[.45,.118],[.57,.088],[.7,.052],[.83,.026],[.93,.015],[1,.011]]
function perfil(tabla,u) {
  for(let i=1;i<tabla.length;i++){
    const [u1,v1]=tabla[i]
    if(u<=u1){
      const [u0,v0]=tabla[i-1], f=(u-u0)/(u1-u0)
      return v0+(v1-v0)*(1-cos(PI*f))/2
    }
  }
  return tabla[tabla.length-1][1]
}
function espina(p,n=34) {
  const {x,y,a,L}=p, curva=num(p.curva), cola=num(p.cola), ancla=num(p.ancla,.42)
  const ang=u=>a+curva*(u-ancla)+cola*max(0,u-.55)**2*4.9
  const i0=round(ancla*n), du=1/n
  const pts=new Array(n+1)
  const nodo=(i,px,py)=>{const g=ang(i*du);pts[i]={x:px,y:py,a:g,dx:cos(g),dy:sin(g),nx:-sin(g),ny:cos(g),u:i*du}}
  nodo(i0,x,y)
  for(let i=i0+1;i<=n;i++){const q=pts[i-1],g=ang((i-.5)*du);nodo(i,q.x-cos(g)*L*du,q.y-sin(g)*L*du)}
  for(let i=i0-1;i>=0;i--){const q=pts[i+1],g=ang((i+.5)*du);nodo(i,q.x+cos(g)*L*du,q.y+sin(g)*L*du)}
  return pts
}
function aleta(c,S,p,cerca,pal) {
  const L=p.L, i=round(.27*(S.length-1)), P=S[i]
  const hv=perfil(panza,P.u)*L
  const bx=P.x+P.nx*hv*(cerca?.5:.15), by=P.y+P.ny*hv*(cerca?.5:.15)
  const phi=P.a+PI-(cerca?p.pec:p.pec2)
  const fx=cos(phi), fy=sin(phi)
  let px=-fy, py=fx
  if(px*P.dx+py*P.dy<0){px=-px;py=-py}
  const largo=L*(cerca?.34:.26), ancho=L*(cerca?.058:.045)
  const borde=[], fuga=[]
  for(let j=0;j<=14;j++){
    const v=j/14, arco=sin(PI*v)*largo*.05
    const cx=bx+fx*v*largo+px*arco, cy=by+fy*v*largo+py*arco
    const nudos=v>.12?ancho*.13*max(0,sin(v*PI*10)):0
    const wl=ancho*(.55+.45*sin(PI*min(1,v*2.2)))*sqrt(1-v*v*.96)+nudos
    const wt=ancho*.62*(1-v)**.85
    borde.push([cx+px*wl,cy+py*wl]);fuga.push([cx-px*wt,cy-py*wt])
  }
  const forma=[...borde,...fuga.reverse()]
  c.beginPath();liso(c,forma)
  c.fillStyle=cerca?rgb(pal.vientre):rgb(pal.flanco);c.fill()
  if(cerca){
    // Mancha dorsal cerca de la base y borde de ataque iluminado.
    c.save();c.clip()
    c.beginPath()
    for(let j=0;j<=8;j++){const v=j/8;c.lineTo(bx+fx*v*largo*.55-px*ancho*(.1+.3*v),by+fy*v*largo*.55-py*ancho*(.1+.3*v))}
    for(let j=8;j>=0;j--){const v=j/8;c.lineTo(bx+fx*v*largo*.55-px*ancho*1.2,by+fy*v*largo*.55-py*ancho*1.2)}
    c.fillStyle=rgb(pal.lomo,.55);c.fill()
    c.restore()
    c.beginPath();liso(c,borde,false)
    c.strokeStyle=rgb(pal.brillo,.55);c.lineWidth=L*.004;c.stroke()
  }
}
function aletaCaudal(c,S,p,pal) {
  const T=S[S.length-1], L=p.L, r=num(p.giro,.4)
  c.save();c.translate(T.x,T.y);c.rotate(T.a+PI)
  const envergadura=L*.19
  for(const lado of [-1,1]){
    const tip=[L*.11,lado*(envergadura*r+L*.012)]
    const forma=[[0,lado*L*.006],[L*.03,lado*(envergadura*r*.45+L*.008)],tip]
    for(let j=1;j<=6;j++){
      const f=j/6, x=tip[0]+(L*.052-tip[0])*f, y=tip[1]*(1-f)
      forma.push([x+(j%2?L*.006:0),y])
    }
    c.beginPath();c.moveTo(0,0)
    for(const [x,y] of forma)c.lineTo(x,y)
    c.closePath()
    c.fillStyle=rgb(pal.lomo);c.fill()
    if(r>.35){
      c.save();c.clip()
      c.globalAlpha*=lim((r-.35)*2)
      c.beginPath();c.ellipse(L*.058,lado*envergadura*r*.5,L*.04,envergadura*r*.36,0,0,tau)
      c.fillStyle=rgb(pal.vientre);c.fill()
      c.restore()
    }
  }
  c.restore()
}
function ballena(c,p,pal) {
  const S=espina(p), L=p.L, n=S.length-1
  const D=S.map(q=>{const h=perfil(dorso,q.u)*L;return[q.x-q.nx*h,q.y-q.ny*h]})
  const V=S.map(q=>{const h=perfil(panza,q.u)*L;return[q.x+q.nx*h,q.y+q.ny*h]})
  const P0=S[0]
  if(pal.halo) for(const i of [8,18,28]) halo(c,S[i].x,S[i].y,L*.32,pal.halo,pal.haloA)
  aleta(c,S,p,false,pal)
  aletaCaudal(c,S,p,pal)
  // Silueta: rostro redondeado, lomo, pedúnculo y vientre.
  const silueta=[[P0.x+P0.dx*L*.012,P0.y+P0.dy*L*.012],...D,[S[n].x-S[n].dx*L*.012,S[n].y-S[n].dy*L*.012],...V.slice().reverse()]
  const C=S[round(n*.4)]
  const g=c.createLinearGradient(C.x-C.nx*L*.1,C.y-C.ny*L*.1,C.x+C.nx*L*.1,C.y+C.ny*L*.1)
  g.addColorStop(0,rgb(pal.lomo));g.addColorStop(.5,rgb(pal.lomo));g.addColorStop(1,rgb(pal.flanco))
  c.beginPath();liso(c,silueta);c.fillStyle=g;c.fill()
  c.save();c.clip()
  // Garganta estriada desde la barbilla hasta el ombligo.
  const fin=round(n*.55)
  const surco=(i,f)=>{const q=S[i],h=perfil(panza,q.u)*L,b=.9*(1-(q.u/.55)**3);return[q.x+q.nx*h*(1-b*f),q.y+q.ny*h*(1-b*f)]}
  c.beginPath()
  for(let i=0;i<=fin;i++)c.lineTo(V[i][0]+S[i].nx*L*.02,V[i][1]+S[i].ny*L*.02)
  for(let i=fin;i>=0;i--)c.lineTo(...surco(i,1))
  c.fillStyle=rgb(pal.vientre);c.fill()
  c.strokeStyle=rgb(pal.pliegue,.9);c.lineWidth=max(.7,L*.0036)
  for(let j=1;j<=7;j++){
    c.beginPath()
    for(let i=1;i<=fin-floor(j/2);i++)c.lineTo(...surco(i,j/7.6))
    c.stroke()
  }
  // Luz de borde en el lomo.
  c.beginPath();liso(c,D.slice(1,n-2),false)
  c.strokeStyle=rgb(pal.brillo,.5);c.lineWidth=L*.012;c.stroke()
  c.restore()
  // Aleta dorsal pequeña sobre la joroba.
  const a1=S[round(n*.6)], a2=S[round(n*.7)]
  const h1=perfil(dorso,a1.u)*L*.85, h2=perfil(dorso,a2.u)*L*.85
  c.beginPath()
  c.moveTo(a1.x-a1.nx*h1,a1.y-a1.ny*h1)
  c.quadraticCurveTo(a2.x-a2.nx*(h2+L*.03),a2.y-a2.ny*(h2+L*.03),a2.x-a2.nx*(h2+L*.045)-a2.dx*L*.025,a2.y-a2.ny*(h2+L*.045)-a2.dy*L*.025)
  c.lineTo(a2.x-a2.nx*h2-a2.dx*L*.03,a2.y-a2.ny*h2-a2.dy*L*.03)
  c.fillStyle=rgb(pal.lomo);c.fill()
  // Boca, ojo y tubérculos del rostro.
  c.beginPath()
  const ib=round(n*.21)
  for(let i=0;i<=ib;i++){
    const q=S[i], o=L*(.016-.03*(i/ib)**1.6)
    c.lineTo(q.x+q.nx*o,q.y+q.ny*o)
  }
  c.strokeStyle=rgb(pal.lomo,.9);c.lineWidth=max(.8,L*.0045);c.stroke()
  const ojo=S[round(n*.235)]
  oval(c,ojo.x+ojo.nx*L*.004,ojo.y+ojo.ny*L*.004,L*.007,L*.0055,rgb(pal.lomo))
  oval(c,ojo.x+ojo.nx*L*.002-ojo.dx*L*.002,ojo.y+ojo.ny*L*.002-ojo.dy*L*.002,L*.0022,L*.0022,rgb(pal.brillo,.8))
  for(let j=0;j<8;j++){
    const q=S[1+floor(j*.75)], h=perfil(dorso,q.u)*L*(.72+.12*(j%2))
    oval(c,q.x-q.nx*h,q.y-q.ny*h,L*.0045,L*.0045,rgb(pal.brillo,.28))
  }
  // Percebes claros en la barbilla.
  for(let j=0;j<5;j++){
    const q=S[2+j], h=perfil(panza,q.u)*L*.9
    oval(c,q.x+q.nx*h,q.y+q.ny*h,L*.004,L*.003,rgb(pal.brillo,.7))
  }
  aleta(c,S,p,true,pal)
  if(pal.estrellas) constelacion(c,S,p,pal)
  return S
}
function paletaBallena(d) {
  const lomo=mezcla(mezcla([24,28,50],d.mar[1],.35),[8,10,24],d.oscuro*.25)
  const flanco=mezcla(lomo,d.cielo[2],.28)
  const vientre=mezcla(mezcla([242,236,224],d.cielo[5],.3),[150,170,200],d.oscuro*.28)
  return {lomo,flanco,vientre,pliegue:mezcla(vientre,lomo,.38),brillo:mezcla(d.cielo[5],[255,255,255],.35)}
}

// ── Evento ballena: soplo, salto, chapuzón y cola ────────────────────────────
const T1=1.75, T2=1.15
// Salto en arco: sale empinada, culmina casi horizontal con el lomo arqueado y cae de costado.
function poseSalto(tau_,X0,Yw,L,avance) {
  const g=tau_<0?1/(T1*T1):.6/(T2*T2)
  const q=lim((tau_+T1)/(T1+T2))**.9
  const arco=sin(PI*min(1,q*1.05))
  return {
    x:X0+avance*L*suave(q), y:Yw-.56*L+g*L*tau_*tau_, a:-74*grados+104*grados*suave(q), L,
    curva:.35*(1-q)-1.05*arco, cola:.16*sin(tau_*2.3+.4)-.12*arco, ancla:.45,
    giro:.55+.38*q, pec:1.02+.26*sin(tau_*1.9+.6), pec2:.72+.2*sin(tau_*1.9+1)
  }
}
// Antes del salto: solo asoman el lomo y la aleta dorsal.
function poseLomo(tau_,X0,Yw,L) {
  const q=lim((tau_+3.85)/1.9)
  return {x:X0-L*(.7-.34*q),y:Yw+L*(.19-.15*sin(PI*q)),a:-.3+.6*q,L,curva:-1.25,cola:.04,ancla:.42,giro:.12,pec:.45,pec2:.35}
}
// Inmersión final con la cola en alto (solo en eventos largos).
function poseCola(tau_,X0,Yw,L) {
  const q=lim((tau_-3.3)/3.2)
  return {x:X0+L*(.42+.06*q),y:Yw+L*(.6-.42*sin(PI*min(1,q*1.12))),a:(64+36*q)*grados,L,curva:-1.15,cola:-.12,ancla:.3,giro:.96,pec:.4,pec2:.3}
}
function soplo(c,x,y,L,f,d) {
  if(f<=0 || f>=1) return
  const subida=suave(f/.2), alto=L*.46*subida
  const niebla=mezcla([255,255,255],d.cielo[5],.25)
  for(let m=0;m<14;m++){
    const v=m/13, r=L*(.016+.075*v**1.15)*(1+f*.8)
    const viento=f*L*.14*v*v
    c.globalAlpha=(1-f)**1.2*(.85-.45*v)
    halo(c,x+viento+sin(m*2.3)*r*.25,y-alto*v-f*L*.06*v,r,niebla,.95)
  }
  for(let i=0;i<18;i++){
    const tt=f*1.8-azar(i+300)*.3
    if(tt<0) continue
    const vx=(azar(i+301)-.5)*L*.25, vy=-L*(.55+.35*azar(i+302))
    const px=x+vx*tt, py=y+vy*tt+L*.9*tt*tt
    if(py>y) continue
    c.globalAlpha=(1-f)*.8
    oval(c,px,py,1.2,1.8,rgb(niebla))
  }
  c.globalAlpha=1
}
function salpicadura(c,d,Xs,Yw,L,f,brillo,columnas=13) {
  // Columnas de espuma que suben y se desploman, y gotas balísticas.
  if(f<0 || f>=1) return
  const blanco=mezcla([255,255,255],d.cielo[5],.22)
  const apaga=(1-f)**1.15
  for(let j=0;j<columnas;j++){
    const desde=(azar(j+40)-.5)*L*1.1
    const alto=L*(.26+.5*azar(j+3))*(1-abs(desde)/L*.75)
    const sube=sin(PI*min(1,f*1.55))**.8*(1-f*.35)
    const x=Xs+desde+f*L*.08*(desde>0?1:-1)
    const ancho=L*(.032+.045*azar(j+9))*(1+f*2)
    for(let m=0;m<9;m++){
      const v=m/8, h=alto*sube*v
      c.globalAlpha=apaga*(.62-.34*v)
      halo(c,x+sin(j+v*3+f*2)*ancho*.45,Yw-h,ancho*(1.15-.45*v),blanco,1)
    }
  }
  c.globalAlpha=1
  const n=d.bajo?50:120, g=L*3.1
  for(let i=0;i<n;i++){
    const tiempo=f*2.9-azar(i+7)*.3
    if(tiempo<0) continue
    const vx=(azar(i+1)-.5)*L*1.5, vy=-L*(.75+1.4*azar(i+2))
    const x=Xs+(azar(i+5)-.5)*L*.95+vx*tiempo, y=Yw+vy*tiempo+g*tiempo*tiempo/2
    if(y>agua(d,Yw,x)) continue
    const r=L*(.0022+.0036*azar(i+3))
    c.globalAlpha=.9*min(1,(1-f)*2.5)
    oval(c,x,y,r,r*2.4,rgb(blanco),atan2(vy+g*tiempo,vx)+PI/2)
    if(brillo>.02 && i%3===0){c.globalAlpha=brillo*.45*(1-f);halo(c,x,y,r*6,[90,255,220],.5)}
  }
  c.globalAlpha=1
}
function espuma(c,d,X,Yw,L,f,brillo,intensidad=1) {
  if(f<0 || f>=1) return
  const rx=L*(.35+.75*suave(f*1.3)), ry=rx*.09
  const blanco=mezcla([255,255,255],d.cielo[5],.2)
  const apaga=(1-f)**.9*intensidad
  c.globalAlpha=apaga*.6
  halo(c,X,Yw,rx,blanco,.5)
  for(let i=0;i<(d.bajo?40:90);i++){
    const ang=azar(i+60)*tau, r=sqrt(azar(i+61))
    const x=X+cos(ang)*rx*r, y=Yw+sin(ang)*ry*r*1.4
    c.globalAlpha=apaga*.85*(.4+.6*azar(i))
    oval(c,x,y,L*(.008+.02*azar(i+62)),L*.0028,rgb(blanco))
    if(brillo>.02 && i%4===0){c.globalAlpha=apaga*brillo*.6*(.5+.5*sin(d.t*5+i));halo(c,x,y,L*.028,[80,255,215],.5)}
  }
  for(let j=0;j<3;j++){
    const r=lim(f*1.2-j*.18)
    if(r<=0) continue
    c.globalAlpha=(1-r)*.7*intensidad*min(1,(1-f)*3)
    c.beginPath();c.ellipse(X,Yw,L*(.4+1.1*r),L*(.4+1.1*r)*.085,0,0,tau)
    c.strokeStyle=rgb(blanco);c.lineWidth=1.6;c.stroke()
  }
  c.globalAlpha=1
}
// Calendario en segundos alrededor del punto más alto (fase .5).
// Todo termina antes del final del evento para que la espuma no se corte.
function calendario(D) {
  const fin=D/2-.08
  const chapuzon=min(3,fin-(T2-.15))
  return {fin,chapuzon,cola:D>=12}
}
function eventoBallena(c,d) {
  const E=d.escena, D=max(6,num(E.duracion,8)), tau_=(lim(num(E.fase))-.5)*D
  const cal=calendario(D)
  const movil=d.w<900
  const L=min(500*d.k,d.w*(movil?.66:.6))
  const Yw=655, avance=movil?.32:.62
  const semilla=floor(d.viaje/60)
  const X0=d.w*(movil?.47:.55+.03*sin(semilla*2.7))-tau_*10*d.k
  const pal=paletaBallena(d)
  const bajoAgua={lomo:mezcla(pal.lomo,d.mar[1],.45),flanco:mezcla(pal.flanco,d.mar[1],.55),vientre:mezcla(pal.vientre,d.mar[0],.55),pliegue:mezcla(pal.pliegue,d.mar[1],.5),brillo:mezcla(pal.brillo,d.mar[0],.6)}
  const brillo=d.oscuro*(d.reducido?.4:.85)
  const x0=X0-L*1.7, x1=X0+L*2
  const salto=t=>poseSalto(t,X0,Yw,L,avance)
  const poses=[]
  if(tau_>-3.85 && tau_<-1.95) poses.push(poseLomo(tau_,X0,Yw,L))
  if(tau_>-2.3 && tau_<2.6) poses.push(salto(tau_))
  if(cal.cola && tau_>3.3 && tau_<6.5) poses.push(poseCola(tau_,X0,Yw,L))
  const Xs=salto(T2).x
  const fSoplo=(tau_+3.55)/1.75, sx=X0-L*.5, sy=agua(d,Yw,X0-L*.5)-L*.015
  const fLejos=D>=12?(tau_+6.9)/1.75:-1
  const fEmerge=(tau_+1.95)/2.1
  const fSalpica=(tau_-T2+.15)/cal.chapuzon
  // Cuerpo sumergido, apagado por el agua.
  c.save()
  recorte(c,d,Yw,x0,x1,false)
  c.globalAlpha=.42
  for(const p of poses) ballena(c,p,bajoAgua)
  c.restore()
  // Gotas que caen del cuerpo al emerger.
  const goteo=()=>{
    if(tau_<-T1 || tau_>T2+1.2) return
    const n=d.bajo?30:64, blanco=mezcla([255,255,255],d.cielo[5],.25)
    for(let i=0;i<n;i++){
      const te=-T1+(i/n)*(T1+T2)
      const edad=tau_-te
      if(edad<0 || edad>1.3) continue
      const p=salto(te), S=espina(p,12)
      const q=S[2+floor(azar(i+90)*9)], lado=azar(i+91)>.5?1:-1
      const h=(lado>0?perfil(panza,q.u):perfil(dorso,q.u))*L
      const sx_=q.x+q.nx*h*lado, sy_=q.y+q.ny*h*lado
      if(sy_>agua(d,Yw,sx_)) continue
      const vx=(azar(i+92)-.5)*L*.3, g=L*2.6
      const x=sx_+vx*edad, y=sy_+g*edad*edad/2-L*.1*edad
      if(y>agua(d,Yw,x)) continue
      c.globalAlpha=.8*(1-edad/1.3)
      oval(c,x,y,L*.003,L*(.006+.012*edad),rgb(blanco))
      if(brillo>.02 && i%2===0){c.globalAlpha=brillo*.6*(1-edad/1.3);halo(c,x,y,L*.016,[90,255,220],.5)}
    }
    c.globalAlpha=1
  }
  const aire=()=>{
    soplo(c,sx+fSoplo*L*.05,sy,L,fSoplo,d)
    soplo(c,X0+L*1.1,agua(d,Yw,X0+L*1.1)-L*.01,L*.7,fLejos,d)
    c.save();recorte(c,d,Yw,x0,x1,true)
    for(const p of poses) ballena(c,p,pal)
    c.restore()
    salpicadura(c,d,X0+L*.06,Yw,L*.5,fEmerge,brillo,8)
    salpicadura(c,d,Xs,Yw,L,fSalpica,brillo)
    goteo()
  }
  espejar(c,d,Yw,x0-L,x1+L,.42,aire)
  // Espuma al romper la superficie y al caer.
  espuma(c,d,X0+L*.05,Yw,L*.55,fEmerge,brillo)
  espuma(c,d,Xs,Yw,L*1.1,fSalpica,brillo)
  if(cal.cola) espuma(c,d,X0+L*.48,Yw,L*.5,(tau_-3.5)/min(3.4,cal.fin-3.5),brillo,.7)
  espuma(c,d,X0-L*.4,Yw,L*.42,(tau_+3.8)/2,brillo,.6)
  // Collar de espuma donde el cuerpo atraviesa el agua.
  for(const p of poses){
    const S=espina(p,24)
    for(let i=1;i<S.length;i++){
      const a=S[i-1], b=S[i], wa=a.y-agua(d,Yw,a.x), wb=b.y-agua(d,Yw,b.x)
      if(wa*wb>0) continue
      const f=wa/(wa-wb), x=a.x+(b.x-a.x)*f, y=agua(d,Yw,x)
      const ancho=min(L*.5,(perfil(dorso,a.u)+perfil(panza,a.u))*L*1.3/max(.35,abs(a.dy)))
      const blanco=mezcla([255,255,255],d.cielo[5],.2)
      c.globalAlpha=.85
      halo(c,x,y-L*.01,ancho*.75,blanco,.7)
      for(let j=0;j<14;j++){
        oval(c,x+(azar(j+i*31)-.5)*ancho,y-azar(j+7)*L*.035*abs(sin(d.t*6+j)),L*.012,L*.004,rgb(blanco))
      }
      c.globalAlpha=1
    }
  }
  aire()
}

// ── Ballenas celestes ─────────────────────────────────────────────────────────
function constelacion(c,S,p,pal) {
  const L=p.L, puntos=[]
  for(let j=0;j<9;j++){
    const q=S[min(S.length-1,2+floor(j*3.6))]
    const h=(azar(j+p.semilla)-.5)*L*.1
    puntos.push([q.x+q.nx*h,q.y+q.ny*h])
  }
  c.save();c.globalCompositeOperation='lighter'
  c.beginPath();for(const [x,y] of puntos)c.lineTo(x,y)
  c.strokeStyle=rgb([200,240,255],.22*pal.estrellas);c.lineWidth=.8;c.stroke()
  puntos.forEach(([x,y],j)=>{
    const a=pal.estrellas*(.55+.45*sin(pal.t*2+j*1.9))
    halo(c,x,y,L*.035,[220,245,255],.8*a)
    oval(c,x,y,1.3,1.3,rgb([255,255,245],a))
  })
  c.restore()
}
export function celestes(c,s) {
  const d=datos(s), E=d.escena
  if(E.evento!=='celestes') return
  const fuerza=lim(num(E.intensidad,1)), fase=lim(num(E.fase))
  if(fuerza<=.005) return
  const noche=max(d.noche,.25)
  const cuerpo=mezcla(d.cielo[1],[210,225,255],.45)
  const pal=a=>({
    lomo:mezcla(cuerpo,d.cielo[0],.35), flanco:mezcla(cuerpo,[235,240,255],.35),
    vientre:mezcla([250,248,255],d.cielo[5],.25), pliegue:mezcla(cuerpo,[255,255,255],.25),
    brillo:[255,255,250], halo:[150,200,255], haloA:.16*noche*a, estrellas:noche*a, t:d.t
  })
  // En panorámica crecen el observatorio y la cascada. Dejar libre su silueta.
  const subida=suave((d.k-.69)/.44)
  const grupo=[
    {L:380,y:250-124*subida,retraso:0,alfa:.9,semilla:3},
    {L:165,y:318-124*subida,retraso:.035,alfa:.9,semilla:11,cria:true},
    {L:130,y:120-65*subida,retraso:.12,alfa:.45,semilla:17},
    {L:105,y:165-78*subida,retraso:.16,alfa:.38,semilla:23},
  ]
  c.save()
  for(const b of grupo.slice().reverse()){
    if(d.w<900 && b.L<140 && !b.cria) continue
    const L=b.L*d.k*(d.w<900?.8:1)
    const f=fase-b.retraso
    const x=-L*.8+(d.w+L*1.9)*f
    if(x<-L*1.2 || x>d.w+L*1.2) continue
    const ritmo=b.cria?2.1:1.25
    const y=b.y+sin(f*tau*1.4+b.semilla)*18+sin(d.t*.5+b.semilla)*6
    const a=cos(f*tau*1.4+b.semilla)*.07+sin(d.t*.5+b.semilla)*.012
    const p={x,y,a,L,curva:.12*sin(d.t*ritmo*.5+b.semilla),cola:.24*sin(d.t*ritmo+b.semilla),ancla:.42,
      giro:.32+.12*sin(d.t*ritmo+1),pec:.85+.3*sin(d.t*ritmo*.7+b.semilla),pec2:.7+.25*sin(d.t*ritmo*.7+b.semilla+.4),semilla:b.semilla}
    // Estela de polvo luminoso tras la cola.
    const S=espina(p,12), T=S[12]
    c.save();c.globalCompositeOperation='lighter'
    for(let i=0;i<(d.bajo?14:30);i++){
      const v=i/30, edad=ciclo(d.t*.6+azar(i+b.semilla),1)
      const px=T.x-(v*.7+edad*.6)*L, py=T.y+sin(i*1.7+d.t)*L*.05*(v+edad)
      const r=(1.1+azar(i)*1.6)
      c.globalAlpha=fuerza*b.alfa*(1-edad)*(1-v*.6)*.8
      halo(c,px,py,r*5,[200,230,255],.5)
      oval(c,px,py,r*.6,r*.6,'#fffdf2')
    }
    c.restore()
    c.globalAlpha=fuerza*b.alfa*(.72+.2*noche)
    ballena(c,p,pal(b.alfa))
  }
  c.restore()
}

// ── Fauna ─────────────────────────────────────────────────────────────────────
function delfin(c,L,lomo,vientre,brillo) {
  const g=c.createLinearGradient(0,-L*.12,0,L*.09)
  g.addColorStop(0,lomo);g.addColorStop(.5,lomo);g.addColorStop(.62,vientre);g.addColorStop(1,vientre)
  c.beginPath()
  c.moveTo(L*.5,L*.012)
  c.quadraticCurveTo(L*.43,-L*.012,L*.36,-L*.036)
  c.quadraticCurveTo(L*.28,-L*.105,L*.1,-L*.108)
  c.lineTo(L*.03,-L*.11)
  c.quadraticCurveTo(-L*.02,-L*.19,-L*.1,-L*.22)
  c.quadraticCurveTo(-L*.06,-L*.15,-L*.08,-L*.095)
  c.quadraticCurveTo(-L*.26,-L*.07,-L*.41,-L*.018)
  c.lineTo(-L*.53,-L*.075)
  c.quadraticCurveTo(-L*.5,0,-L*.535,L*.065)
  c.lineTo(-L*.41,L*.014)
  c.quadraticCurveTo(-L*.24,L*.065,-L*.04,L*.085)
  c.quadraticCurveTo(L*.22,L*.08,L*.34,L*.036)
  c.quadraticCurveTo(L*.42,L*.022,L*.5,L*.012)
  c.closePath()
  c.fillStyle=g;c.fill()
  c.strokeStyle=brillo;c.lineWidth=L*.012
  c.beginPath();c.moveTo(L*.34,-L*.04);c.quadraticCurveTo(L*.2,-L*.1,L*.05,-L*.105);c.stroke()
  c.fillStyle=lomo
  c.beginPath();c.moveTo(L*.17,L*.05);c.quadraticCurveTo(L*.1,L*.13,L*.02,L*.16);c.quadraticCurveTo(L*.07,L*.09,L*.08,L*.06);c.fill()
  oval(c,L*.33,-L*.018,L*.011,L*.009,lomo)
}
function delfines(c,d,P) {
  const movil=d.w<900, n=movil?3:4, L=movil?d.w*.25:150*d.k
  const lomo=rgb(mezcla(mezcla([70,88,118],d.mar[1],.35),[20,26,48],d.oscuro*.4))
  const vientre=rgb(mezcla([228,230,232],d.cielo[5],.3))
  const brillo=rgb(mezcla(d.cielo[5],[255,255,255],.3),.55)
  const noche=d.oscuro*(d.reducido?.5:1)
  const tiempo=P.salto*7
  for(let i=0;i<n;i++){
    const y0=(movil?[706,742,684]:[702,736,684,722])[i]
    const periodo=1.45+.05*i, desfase=[0,.08,.5,.62][i]*periodo
    const ciclos=(tiempo+desfase)/periodo, fase=ciclos-floor(ciclos)
    const base=d.x+(movil?[.06,.27,.46][i]*d.w:[220,420,600,800][i]*d.k)
    const avance=(P.salto-.5)*(movil?.18*d.w:240*d.k)
    const xc=base+avance+i*6*sin(tiempo*.7)
    const aire=.56, vuelo=fase<aire?fase/aire:-1
    const arco=L*(.85+.25*azar(i+floor(ciclos)))
    const salta=P.presencia>.3
    const x=xc+(vuelo>=0?(vuelo-.5)*L*1.6:(fase-aire)/(1-aire)*-L*1.4+L*.8)
    const wl=agua(d,y0,x)
    const k=(y0/714)**2
    c.save()
    if(vuelo>=0 && salta){
      const y=wl+L*.12-arco*4*vuelo*(1-vuelo)
      const ang=atan2(-arco*4*(1-2*vuelo)*.6,L*1.6)
      const pintar=()=>{c.save();c.translate(x,y);c.rotate(ang);c.scale(k,k);delfin(c,L,lomo,vientre,brillo);c.restore()}
      c.save();c.globalAlpha=P.presencia
      espejar(c,d,wl,x-L*2,x+L*2,.38,()=>{c.save();recorte(c,d,y0,x-L*2,x+L*2,true);pintar();c.restore()})
      c.save();recorte(c,d,y0,x-L*2,x+L*2,false);c.globalAlpha=P.presencia*.35;pintar();c.restore()
      c.save();recorte(c,d,y0,x-L*2,x+L*2,true);pintar();c.restore()
      c.restore()
      for(const [px,e] of [[xc-L*.8,vuelo],[xc+L*.8,vuelo-.88]]){
        if(e<0 || e>.5) continue
        const r=e/.5
        c.globalAlpha=(1-r)*.8*P.presencia
        c.beginPath();c.ellipse(px,agua(d,y0,px),L*(.1+.5*r),L*(.1+.5*r)*.16,0,0,tau)
        c.strokeStyle=brillo;c.lineWidth=1.4;c.stroke()
        for(let j=0;j<10;j++){
          const h=L*(.5+azar(j+i)*.6)*r-L*1.2*r*r
          if(h>0)oval(c,px+(azar(j+30)-.5)*L*.5*r,agua(d,y0,px)-h,1.3,1.8,vientre)
          if(noche>.05 && h>0){c.globalAlpha=(1-r)*noche*P.presencia;halo(c,px+(azar(j+30)-.5)*L*.5*r,agua(d,y0,px)-h,9,[90,255,215],.6);c.globalAlpha=(1-r)*.8*P.presencia}
        }
      }
    } else {
      // Bajo el agua: silueta apagada y, de noche, estela luminosa.
      const y=wl+L*.22
      c.globalAlpha=P.presencia*.28
      c.translate(x,y);c.rotate(.04*sin(tiempo*3+i));c.scale(k,k)
      delfin(c,L,lomo,rgb(d.mar[0]),'rgba(0,0,0,0)')
      if(noche>.05){
        c.globalCompositeOperation='lighter'
        for(let j=0;j<14;j++){
          c.globalAlpha=P.presencia*noche*(1-j/14)*.6
          halo(c,-L*(.5+j*.22),sin(j+tiempo*4)*L*.05,L*.12,[70,240,210],.5)
        }
      }
    }
    c.restore()
  }
}
function medusa(c,b,h,fase,t,i,col,noche,a) {
  // Campana pulsante, gónadas, brazos orales y tentáculos.
  const con=fase<.28?sin(fase/.28*PI/2):1-suave((fase-.28)/.72)
  const ancho=b*(1-.2*con), alto=h*(1+.14*con)
  c.save()
  if(noche>.02){
    c.globalCompositeOperation='lighter'
    halo(c,0,-alto*.4,b*3.2,col,.32*noche*a)
    c.globalCompositeOperation='source-over'
  }
  c.strokeStyle=rgb(col,(.35+.45*noche)*a);c.lineWidth=.8
  for(let j=0;j<9;j++){
    const x0=(j/8-.5)*ancho*1.8
    c.beginPath();c.moveTo(x0,0)
    for(let v=1;v<=10;v++){
      const y=v*h*.3, x=x0+sin(v*.7-t*2.2+j+i)*b*.18*v/10+(1-con)*v*.6
      c.lineTo(x,y)
    }
    c.stroke()
  }
  c.fillStyle=rgb(mezcla(col,[255,255,255],.4),(.3+.3*noche)*a)
  for(let j=0;j<4;j++){
    c.beginPath()
    const x0=(j-1.5)*b*.22
    c.moveTo(x0-b*.07,0)
    for(let v=0;v<=8;v++)c.lineTo(x0-b*.07*(1-v/8)+sin(v*.9-t*1.8+j)*b*.12,v*h*.24)
    for(let v=8;v>=0;v--)c.lineTo(x0+b*.07*(1-v/8)+sin(v*.9-t*1.8+j+.4)*b*.12,v*h*.24)
    c.fill()
  }
  const g=c.createRadialGradient(0,-alto*.55,0,0,-alto*.4,ancho*1.1)
  g.addColorStop(0,rgb(mezcla(col,[255,255,255],.65),(.55+.35*noche)*a))
  g.addColorStop(.7,rgb(col,(.3+.25*noche)*a))
  g.addColorStop(1,rgb(col,.08*a))
  c.beginPath();c.moveTo(-ancho,0)
  c.bezierCurveTo(-ancho,-alto*1.25,ancho,-alto*1.25,ancho,0)
  for(let j=8;j>=0;j--){const x=(j/8*2-1)*ancho;c.quadraticCurveTo(x+ancho/8,alto*.12,x,0)}
  c.fillStyle=g;c.fill()
  c.strokeStyle=rgb(mezcla(col,[255,255,255],.5),(.5+.4*noche)*a);c.lineWidth=1.1;c.stroke()
  c.strokeStyle=rgb([255,255,255],(.35+.3*noche)*a);c.lineWidth=1
  for(let j=0;j<4;j++){
    const ang=j/4*tau+.5
    c.beginPath();c.ellipse(cos(ang)*ancho*.28,-alto*.42+sin(ang)*alto*.12,ancho*.12,alto*.1,ang,0,tau);c.stroke()
  }
  c.restore()
}
function medusas(c,d,P) {
  const n=d.bajo?6:(d.w<900?7:12)
  const tonos=[[110,240,230],[255,130,220],[180,150,255],[130,200,255]]
  const noche=max(d.oscuro,.15)*(d.reducido?.6:1)
  c.save()
  for(let i=0;i<n;i++){
    const y0=750+azar(i+3)**.8*270
    const k=d.k*(.45+.75*(y0-720)/300)
    const x=ciclo(azar(i+11)*(d.w+300)-(P.salto-.5)*7*deriva(y0)*.55+d.t*4,d.w+300)-150
    const periodo=1.9+azar(i+5)*.9, fase=ciclo(d.t/periodo+azar(i+6),1)
    const ciclos=floor(d.t/periodo+azar(i+6))
    const sube=(ciclos+suave(min(1,fase/.45)))*6*k
    const y=y0-ciclo(sube,140*k)+50*k
    c.save();c.translate(x,y)
    medusa(c,30*k,27*k,fase,d.t,i,tonos[i%4],noche,P.presencia*(.6+.4*azar(i+8)))
    c.restore()
  }
  c.restore()
}
function tortuga(c,sz,remo,piel,concha,escudo,plastron) {
  // Vista lateral: concha en cúpula, cabeza, aletas delanteras largas.
  c.save();c.scale(sz,sz)
  const ang=.35+.75*sin(remo)
  c.save();c.translate(.22,.08);c.rotate(ang*.8+.25)
  c.beginPath();c.moveTo(0,-.05);c.quadraticCurveTo(.25,.05,.78,.22);c.quadraticCurveTo(.3,.16,0,.07);c.closePath()
  c.fillStyle=rgb(mezcla(piel,[0,0,0],.2));c.fill();c.restore()
  c.beginPath();c.moveTo(-.42,.05);c.quadraticCurveTo(-.65,.12+.05*sin(remo+1),-.72,.2);c.quadraticCurveTo(-.55,.13,-.36,.1);c.fill()
  c.beginPath();c.ellipse(.6,-.02,.17,.1,-.12,0,tau);c.fillStyle=rgb(piel);c.fill()
  c.beginPath();c.moveTo(.74,-.02);c.lineTo(.8,.02);c.lineTo(.72,.04);c.fillStyle=rgb(mezcla(piel,[0,0,0],.35));c.fill()
  oval(c,.66,-.05,.022,.02,'#1b1a16')
  c.beginPath();c.moveTo(-.52,.02);c.quadraticCurveTo(-.46,-.4,0,-.42);c.quadraticCurveTo(.44,-.4,.52,-.01);c.quadraticCurveTo(0,.1,-.52,.02);c.closePath()
  const g=c.createLinearGradient(0,-.42,0,.05)
  g.addColorStop(0,rgb(mezcla(concha,[255,230,170],.25)));g.addColorStop(1,rgb(concha))
  c.fillStyle=g;c.fill()
  c.save();c.clip()
  c.strokeStyle=rgb(escudo,.9);c.lineWidth=.022
  for(const x of [-.32,-.11,.11,.32]){c.beginPath();c.moveTo(x,.06);c.quadraticCurveTo(x*1.1,-.2,x*.85,-.45);c.stroke()}
  c.beginPath();c.moveTo(-.5,-.15);c.quadraticCurveTo(0,-.27,.5,-.15);c.stroke()
  for(let j=0;j<10;j++){const x=-.48+j*.106;c.beginPath();c.arc(x,.04,.05,PI,tau);c.stroke()}
  c.restore()
  c.beginPath();c.moveTo(-.46,.03);c.quadraticCurveTo(0,.13,.48,.02);c.quadraticCurveTo(0,.07,-.46,.03);c.fillStyle=rgb(plastron);c.fill()
  c.save();c.translate(.18,.06);c.rotate(-ang+.6)
  c.beginPath();c.moveTo(0,-.04);c.quadraticCurveTo(.3,.04,.82,.26);c.quadraticCurveTo(.32,.17,0,.06);c.closePath()
  c.fillStyle=rgb(piel);c.fill()
  c.fillStyle=rgb(mezcla(piel,[255,255,255],.35))
  for(let j=0;j<4;j++)oval(c,.18+j*.14,.04+j*.04,.03,.018,c.fillStyle)
  c.restore()
  c.restore()
}
function tortugas(c,d,P) {
  const piel=mezcla([120,128,96],d.mar[0],.3), concha=mezcla([98,84,52],d.mar[1],.25)
  const escudo=mezcla([58,48,32],d.mar[1],.2), plastron=mezcla([222,206,160],d.mar[0],.3)
  const deposito=[[790,1,0],[860,.6,.9]]
  for(const [y0,tam,retraso] of deposito){
    if(d.w<900 && tam<1) continue
    const sz=150*d.k*tam*(d.w<900?.8:1)
    const s=P.salto-retraso*.08
    const x=d.w*(d.w<900?.95:.86)+retraso*d.w*.13-s*7*deriva(y0)*.45+sin(s*9)*6
    const respiro=campana(s,.33,.68,.12)*(tam<1?.6:1)
    const wl=agua(d,y0,x)
    const y=wl+sz*(.42-.38*respiro)
    const remo=d.t*2.2+retraso*2
    const pintar=()=>{c.save();c.translate(x,y);c.rotate(-.08*respiro+.03*sin(remo));tortuga(c,sz,remo,piel,concha,escudo,plastron);c.restore()}
    c.save()
    c.save();recorte(c,d,y0,x-sz,x+sz,false)
    c.globalAlpha=P.presencia*.48;pintar()
    c.restore()
    if(respiro>.05){
      espejar(c,d,wl,x-sz,x+sz,.35*P.presencia,()=>{c.save();recorte(c,d,y0,x-sz,x+sz,true);pintar();c.restore()})
      c.save();recorte(c,d,y0,x-sz,x+sz,true);c.globalAlpha=P.presencia;pintar();c.restore()
      for(let j=0;j<3;j++){
        const r=ciclo(d.t*.6+j/3,1)
        c.globalAlpha=respiro*(1-r)*.7*P.presencia
        c.beginPath();c.ellipse(x+sz*.5,wl,sz*(.15+.6*r),sz*(.15+.6*r)*.14,0,0,tau)
        c.strokeStyle=rgb(mezcla(d.cielo[5],[255,255,255],.4));c.lineWidth=1.3;c.stroke()
      }
    }
    // Luz ondulada del fondo sobre la concha.
    c.globalCompositeOperation='lighter'
    for(let j=0;j<5;j++){
      c.globalAlpha=P.presencia*.12*(1-respiro)
      c.beginPath()
      for(let v=0;v<=10;v++)c.lineTo(x-sz*.5+v*sz*.1,y-sz*.3+j*sz*.07+sin(v*1.3+d.t*2+j)*sz*.03)
      c.strokeStyle=rgb(d.cielo[5]);c.lineWidth=1.5;c.stroke()
    }
    c.restore()
  }
}
function manta(c,S,aleteo,cara,lomo,vientre,manchas) {
  // Vista desde arriba; `cara` comprime el eje de envergadura y, si es negativa, enseña el vientre.
  const v=cara<0
  c.save();c.scale(1,max(.06,abs(cara)))
  c.beginPath()
  c.moveTo(-S*.24,0)
  c.quadraticCurveTo(-S*.12,S*.26-aleteo*S*.4,-S*.02,S*.5-aleteo*S*.9)
  c.quadraticCurveTo(S*.12,S*.34,S*.2,S*.1)
  c.lineTo(S*.28,S*.085);c.lineTo(S*.24,S*.05);c.lineTo(S*.22,0);c.lineTo(S*.24,-S*.05);c.lineTo(S*.28,-S*.085)
  c.lineTo(S*.2,-S*.1)
  c.quadraticCurveTo(S*.12,-S*.34,-S*.02,-S*.5+aleteo*S*.9)
  c.quadraticCurveTo(-S*.12,-S*.26+aleteo*S*.4,-S*.24,0)
  c.closePath()
  c.fillStyle=v?vientre:lomo;c.fill()
  if(!v){
    c.fillStyle=manchas
    for(const l of [-1,1]){c.beginPath();c.moveTo(S*.14,l*S*.06);c.quadraticCurveTo(S*.04,l*S*.22,-S*.02,l*S*.2);c.quadraticCurveTo(S*.06,l*S*.12,S*.08,l*S*.05);c.fill()}
  } else {
    c.fillStyle=lomo
    for(const l of [-1,1]){c.beginPath();c.moveTo(-S*.04,l*S*.43);c.quadraticCurveTo(-S*.1,l*S*.3,-S*.16,l*S*.12);c.lineTo(-S*.04,l*S*.3);c.fill()}
  }
  c.restore()
  c.strokeStyle=lomo;c.lineWidth=max(1,S*.012)
  c.beginPath();c.moveTo(-S*.24,0);c.quadraticCurveTo(-S*.5,S*.02*sin(aleteo*4),-S*.72,0);c.stroke()
}
function mantas(c,d,P) {
  const lomo=rgb(mezcla([28,32,52],d.mar[1],.4)), vientre=rgb(mezcla([238,236,228],d.cielo[5],.3))
  const manchas=rgb(mezcla([200,205,215],d.mar[0],.4),.8)
  const n=d.w<900?2:3
  for(let i=0;i<n;i++){
    const y0=[770,850,720][i], S=[220,300,170][i]*d.k*(d.w<900?.8:1)
    const x=d.w*(.92-.12*i)-(P.salto)*7*deriva(y0)*.4
    const aleteo=.22*sin(d.t*1.3+i*2)
    const salta=i===2 && d.w>=900 ? lim((P.salto-.42)/.24) : 0
    c.save()
    if(salta>0 && salta<1){
      // Salto de manta: gira en el aire y cae de vientre.
      const wl=agua(d,y0,x), y=wl-S*1.3*4*salta*(1-salta)
      const giro=cos(salta*PI*1.4)
      const pintar=()=>{c.save();c.translate(x+salta*S*.6,y);c.rotate(-.5+salta*1.1);manta(c,S,aleteo*2,giro*.9,lomo,vientre,manchas);c.restore()}
      c.globalAlpha=P.presencia
      espejar(c,d,wl,x-S*2,x+S*2,.35,()=>{c.save();recorte(c,d,y0,x-S*2,x+S*2,true);pintar();c.restore()})
      c.save();recorte(c,d,y0,x-S*2,x+S*2,true);pintar();c.restore()
      for(const e of [salta,salta-.95]){
        if(e<0 || e>.4) continue
        espuma(c,d,x+(e===salta?0:S*.6),wl,S*.9,e/.4,d.oscuro*.6,P.presencia)
      }
    } else {
      const y=agua(d,y0,x)+S*(.2+.08*sin(d.t*.7+i))
      c.globalAlpha=P.presencia*.5
      c.translate(x,y);c.rotate(.04*sin(d.t*.5+i))
      manta(c,S,aleteo,.3,lomo,vientre,manchas)
    }
    c.restore()
  }
}
function cardumen(c,d,P) {
  const n=d.bajo?50:(d.w<900?70:120)
  const y0=N, cx0=d.x+70*d.k-(P.salto-.55)*7*deriva(y0)*.6
  const R=95*d.k, estallido=suave((P.salto-.5)/.14), reagrupa=suave((P.salto-.8)/.2)
  const plata=mezcla([215,228,240],d.cielo[5],.35), lomo=mezcla([40,60,90],d.mar[1],.4)
  const destello=d.reducido?.35:1
  c.save()
  for(let i=0;i<n;i++){
    const capa=i%3, giro=(capa===1?-1:1)*(.9+.3*azar(i+2))
    const ang=azar(i+5)*tau+d.t*giro
    const r=R*(.2+.8*sqrt(azar(i+6)))
    const huida=estallido*(1-reagrupa*.6)*R*(2.5+3*azar(i+7))
    const dir=azar(i+8)*tau
    const x=cx0+cos(ang)*r+cos(dir)*huida
    const y=agua(d,y0,cx0)+R*.85+sin(ang)*r*.5+sin(dir)*huida*.35+sin(d.t*.8)*6
    const rumbo=estallido>.05 && reagrupa<.9?dir:ang+giro*PI/2
    const vy=sin(rumbo)*.5, vx=cos(rumbo)
    const a=atan2(vy,vx)
    const L=(6+3*azar(i+9))*d.k
    c.save();c.translate(x,y);c.rotate(a)
    c.globalAlpha=P.presencia*(.55+.25*azar(i))
    c.beginPath();c.moveTo(L,0);c.quadraticCurveTo(0,-L*.32,-L*.75,0);c.lineTo(-L*1.15,-L*.3);c.lineTo(-L*1.05,0);c.lineTo(-L*1.15,L*.3);c.lineTo(-L*.75,0);c.quadraticCurveTo(0,L*.32,L,0)
    c.fillStyle=rgb(lomo);c.fill()
    oval(c,L*.05,L*.05,L*.7,L*.12,rgb(plata))
    const chispa=max(0,sin(d.t*5+i*2.3))**12+estallido*(1-reagrupa)*max(0,sin(d.t*9+i))**4
    if(chispa>.05){
      c.globalAlpha=P.presencia*chispa*destello*.9
      halo(c,0,0,L*1.6,mezcla(plata,[255,255,255],.5),.8)
    }
    c.restore()
  }
  c.restore()
}
function gaviotaPosada(c,k,picoteo) {
  c.save();c.scale(k,k)
  c.strokeStyle='#e7a08a';c.lineWidth=1.2
  c.beginPath();c.moveTo(-2,-4);c.lineTo(-2,0);c.moveTo(2,-4);c.lineTo(2,0);c.stroke()
  oval(c,0,-9,10,6,'#fbf7ee')
  c.beginPath();c.moveTo(-12,-11);c.lineTo(5,-14);c.lineTo(4,-8);c.lineTo(-14,-6);c.fillStyle='#8f98ab';c.fill()
  c.beginPath();c.moveTo(-13,-10);c.lineTo(-20,-9);c.lineTo(-13,-6);c.fillStyle='#22202a';c.fill()
  c.save();c.translate(7,-15);c.rotate(picoteo)
  oval(c,0,0,4.6,4.2,'#fffdf6')
  c.beginPath();c.moveTo(3.5,-.5);c.lineTo(9.5,.6);c.lineTo(3.5,1.6);c.fillStyle='#f2bd48';c.fill()
  oval(c,1.6,-1.2,.8,.8,'#1c1a20')
  c.restore()
  c.restore()
}
function gaviotaVuelo(c,k,aleteo) {
  c.save();c.scale(k,k)
  const alto=-sin(aleteo)*15, codo=-sin(aleteo+.6)*8
  c.beginPath();c.moveTo(-3,-1);c.lineTo(-1,codo);c.lineTo(6,alto-1);c.lineTo(3,codo+2);c.lineTo(3,0);c.fillStyle='#7d8598';c.fill()
  oval(c,0,0,11,3.6,'#fbf7ee')
  oval(c,10,-1.8,3.6,3.2,'#fffdf6')
  c.beginPath();c.moveTo(13,-2);c.lineTo(17,-1.2);c.lineTo(13,-.6);c.fillStyle='#f2bd48';c.fill()
  c.beginPath();c.moveTo(-10,-1);c.lineTo(-15,-.3);c.lineTo(-10,1.5);c.fillStyle='#e6e1d8';c.fill()
  c.beginPath();c.moveTo(-4,0);c.lineTo(-3,codo*1.2);c.lineTo(-10,alto*1.25);c.lineTo(-1,codo*1.2+2);c.lineTo(3,0);c.fillStyle='#98a1b3';c.fill()
  c.beginPath();c.moveTo(-6.6,alto*.85);c.lineTo(-10,alto*1.25);c.lineTo(-5,alto*.85+2);c.fillStyle='#22202a';c.fill()
  c.restore()
}
function gaviotas(c,d,P) {
  const y0=672, k=d.k*(d.w<900?.85:1)
  const x=d.w*(d.w<900?.86:.78)-P.salto*7*deriva(y0)*.32*min(1,d.w/1400)
  const wl=agua(d,672,x)
  const roca=mezcla(d.mar[1],[43,36,74],.4), luz=mezcla(d.cielo[4],[255,176,140],.4)
  const aves=d.w<900?5:7
  const pintar=()=>{
    c.save();c.translate(x,wl+4)
    c.beginPath();c.moveTo(-70*k,0);c.lineTo(-52*k,-14*k);c.lineTo(-30*k,-22*k);c.lineTo(-8*k,-30*k);c.lineTo(18*k,-26*k);c.lineTo(36*k,-16*k);c.lineTo(58*k,-8*k);c.lineTo(74*k,0);c.closePath()
    c.fillStyle=rgb(roca);c.fill()
    c.beginPath();c.moveTo(-30*k,-22*k);c.lineTo(-8*k,-30*k);c.lineTo(-4*k,-18*k);c.closePath();c.fillStyle=rgb(luz,.85);c.fill()
    c.beginPath();c.moveTo(18*k,-26*k);c.lineTo(36*k,-16*k);c.lineTo(22*k,-14*k);c.closePath();c.fillStyle=rgb(luz,.6);c.fill()
    c.beginPath();c.moveTo(-52*k,-14*k);c.lineTo(-30*k,-22*k);c.lineTo(-38*k,-8*k);c.closePath();c.fillStyle=rgb(luz,.45);c.fill()
    c.restore()
    for(let i=0;i<aves;i++){
      const px=x+(-48+i*(96/(aves-1)))*k, base=wl+4-[14,22,28,29,25,18,10][i]*k
      const salida=.4+i*.045+azar(i+3)*.04
      const vuelo=(P.salto-salida)*7
      c.save()
      if(vuelo<0){
        c.translate(px,base)
        if(i%2)c.scale(-1,1)
        gaviotaPosada(c,k,max(0,sin(d.t*1.3+i*2))**20*.5)
      } else {
        const lado=i%3===0?-1:1
        const fx=px+lado*vuelo*(70+30*azar(i))*k+vuelo*vuelo*12*k*lado
        const fy=base-vuelo*(52+24*azar(i+1))*k-vuelo*vuelo*6*k+sin(vuelo*2+i)*4
        c.translate(fx,fy)
        if(lado<0)c.scale(-1,1)
        c.rotate(-.25*min(1,vuelo))
        gaviotaVuelo(c,k*(1+vuelo*.05),d.t*(vuelo<1.2?11:7)+i*1.3)
      }
      c.restore()
    }
  }
  c.save()
  c.globalAlpha=P.presencia
  espejar(c,d,wl,-100,d.w+100,.36,()=>{c.save();recorte(c,d,y0,-100,d.w+100,true);pintar();c.restore()})
  pintar()
  c.restore()
}
const animales={delfines,medusas,tortuga:tortugas,mantas,cardumen,gaviotas}
export function fauna(c,s) {
  const d=datos(s), E=d.escena
  c.save()
  if(E.animal && animales[E.animal] && num(E.presencia)>.003){
    animales[E.animal](c,d,{salto:lim(num(E.salto)),presencia:lim(num(E.presencia))})
  }
  if(E.evento==='ballena') eventoBallena(c,d)
  c.restore()
}

// ── Plancton luminoso: estela y estallido al aterrizar ───────────────────────
export function plancton(c,s) {
  const d=datos(s), e=d.e
  const noche=suave((d.noche-.3)/.5)
  if(noche<.01) return
  const k=d.k, rapidez=min(222,d.w*.19), te=e.tiempo
  const suaviza=d.reducido?.5:1
  const turquesa=[70,255,214], menta=[190,255,240]
  c.save()
  c.globalCompositeOperation='lighter'
  // Momento de despegue: dato de vuelo o estimación por trayectoria balística.
  let despegue=Infinity
  if(e.altura>0) despegue=Number.isFinite(e.despegue)?e.despegue:te-lim((360-e.velocidad)/780)*1.2
  const vida=2.6, ritmo=d.bajo?16:30
  const ultimo=floor(te*ritmo)
  const borde=[]
  for(let i=0;i<vida*ritmo;i++){
    const id=ultimo-i, nace=id/ritmo, edad=te-nace
    if(edad<0 || nace<e.aterrizaje || nace>despegue) continue
    const v=edad/vida
    const x=d.x-14*k-edad*rapidez*(.92+.16*azar(id))
    const y=d.ola(x)+2+(azar(id+3)-.4)*(4+edad*16)*k
    const a=noche*(1-v)**1.5*(.45+.55*max(0,sin(d.t*(4+3*azar(id+5))*suaviza+id))**2)
    if(azar(id+7)<.6) borde.push([x,y,a])
    halo(c,x,y,(7+5*azar(id+1))*k,turquesa,.28*a)
    c.fillStyle=rgb(menta,.9*a)
    c.fillRect(x-.8,y-.8,1.6,1.6)
    if(azar(id+9)>.55){
      const x2=x+(azar(id+11)-.5)*24*k, y2=y+(azar(id+12)-.3)*8*k
      c.fillStyle=rgb(turquesa,.7*a)
      c.fillRect(x2-.6,y2-.6,1.2,1.2)
    }
  }
  // Cinta tenue que une la estela con la tabla.
  if(e.altura===0 && te-e.aterrizaje>.2){
    const largo=min(1,(te-e.aterrizaje)/vida)*vida*rapidez*.8
    const g=c.createLinearGradient(d.x,0,d.x-largo,0)
    g.addColorStop(0,rgb(turquesa,.38*noche));g.addColorStop(1,rgb(turquesa,0))
    c.strokeStyle=g;c.lineWidth=3.2*k
    c.beginPath()
    for(let x=d.x-8*k;x>d.x-largo;x-=8)c.lineTo(x,d.ola(x)+2+sin(x*.05+d.t*3)*1.5)
    c.stroke()
    c.globalAlpha=1
    halo(c,d.x,d.y+2,34*k,turquesa,.3*noche*(.8+.2*sin(d.t*5)))
  }
  // Estallido al aterrizar: anillo de chispas y gotas que saltan con su reflejo.
  const edad=te-e.aterrizaje
  if(edad>=0 && edad<2.4){
    const x0=d.x-edad*rapidez, y0=d.ola(x0)
    const f=edad/2.4
    c.globalAlpha=1
    halo(c,x0,y0,110*k,turquesa,noche*.55*suaviza*max(0,1-edad/.55))
    const rx=(26+190*(1-(1-min(1,edad/1.7))**3))*k
    for(let i=0;i<(d.bajo?30:56);i++){
      const ang=i/56*tau+azar(i)*.2, r=rx*(.85+.25*azar(i+4))
      const x=x0+cos(ang)*r, y=y0+sin(ang)*r*.17
      const a=noche*(1-f)**1.4*(.5+.5*sin(d.t*8+i*1.7))
      halo(c,x,y,8*k,turquesa,.4*a)
      c.fillStyle=rgb(menta,a);c.fillRect(x-1,y-1,2,2)
    }
    for(let i=0;i<(d.bajo?14:28);i++){
      const vx=(azar(i+20)-.5)*320*k, vy=-(160+300*azar(i+21))*k, g=900*k
      const tt=edad-azar(i+22)*.08
      if(tt<0)continue
      const x=x0+vx*tt, h=-(vy*tt+g*tt*tt/2)
      if(h<0)continue
      const a=noche*(1-f)
      for(const lado of [1,-1]){
        const y=y0-h*lado
        const fuerza=lado>0?1:.35
        halo(c,x,y,9*k,turquesa,.45*a*fuerza)
        c.fillStyle=rgb(menta,a*fuerza);c.fillRect(x-1.1,y-1.1,2.2,2.2)
      }
    }
  }
  c.restore()
}
