import {luz} from './entorno.mjs'

// El calendario vuelve a coincidir con la ruta de islas tras varias travesías.
const lugares='pueblo puente pesca molino bosque observatorio cascada tren ruinas globos arbol'.split(' ')
const sucesos=[
  [12,20,'ballena'],[67,81,'eclipse'],[116,134,'estrellas'],
  [198,213,'ballena'],[230,249,'celestes'],[328,348,'espejo'],[400,408,'ballena']
]
const fauna=[
  [1,'medusas'],[22,'mantas'],[33,'cardumen'],[47,'delfines'],[58,'tortuga'],
  [82,'gaviotas'],[94,'delfines'],[109,'medusas'],[136,'cardumen'],[147,'gaviotas'],
  [157,'mantas'],[182,'tortuga'],[190,'delfines']
]
const limitar=n=>Math.min(1,Math.max(0,n))
const suave=n=>limitar(n)**2*(3-2*limitar(n))
function pulso(t,desde,hasta,borde) {
  return suave((t-desde)/borde)*suave((hasta-t)/borde)
}

export function escena(viaje) {
  const indice=Math.floor(viaje/14)
  const t=viaje%432, f=viaje%216
  const [a,b,evento]=sucesos.find(([x,y])=>t>=x && t<y) || [0,1,'']
  const [inicio,animal]=fauna.find(([x])=>f>=x && f<x+7) || [0,'']
  const ventana=(x,y,n)=>pulso(f,x,y,n)
  return {
    indice, lugar:lugares[indice%lugares.length], paso:viaje/14-indice,
    evento, duracion:evento?b-a:0, fase:evento?(t-a)/(b-a):0, intensidad:evento?pulso(t,a,b,2.4):0,
    animal,salto:animal?(f-inicio)/7:0,presencia:animal?ventana(inicio,inicio+7,1.3):0,
    lluvia:ventana(25,43,5)+ventana(162,179,5),
    tormenta:ventana(27,39,4)+ventana(164,175,4)*.69,
    arcoiris:ventana(44,59,5)*.8+ventana(176,193,5),
    niebla:ventana(32,49,6)*.68+ventana(97,117,6)*.76+ventana(149,158,4)*.5,
    aurora:ventana(6,27,6)+ventana(120,142,7)*.67,
    calma:Math.max(pulso(t,324,352,5),ventana(87,101,4)*.79),
    brisa:.5+.5*Math.sin(viaje*.27)
  }
}

export function iluminacion(t,ruta=escena(t)){
  const l=luz(t)
  if(ruta.evento==='eclipse'){
    const noche=luz(16), oscuridad=ruta.intensidad**2*Math.sin(Math.PI*ruta.fase)**4
    for(const clave of ['cielo','roca','mar']) {
      l[clave]=l[clave].map((color,j)=>color.map((v,k)=>v+(noche[clave][j][k]-v)*oscuridad))
    }
    l.estrellas=oscuridad
    l.noche=oscuridad
    l.sol*=1-oscuridad
  }
  return l
}

export function camara(e,s,reducido) {
  if(reducido) return 1
  const despeje=suave(e.altura/315)
  const aterrizaje=Math.max(0,e.tiempo-e.aterrizaje)
  const rebote=.009*Math.sin(aterrizaje*7)*Math.exp(-aterrizaje*4)
  return 1+.106*(1-suave(e.tiempo/5))+.062*(1-despeje)*(1-s.intensidad)+rebote
}
