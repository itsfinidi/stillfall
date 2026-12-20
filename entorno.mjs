const {sin,cos,PI}=Math

// El centro de la tabla es x=0. Distintos periodos evitan un vaivén mecánico.
export function ola(x,t) {
  return 10*sin(x*.008+t*1.72)+5.2*sin(x*.016+t*2.56+.9)+2.4*cos(x*.028-t*1.34)
}

const rgb=hex=>[0,2,4].map(i=>parseInt(hex.slice(i,i+2),16))
// Cenit → horizonte, tres planos de relieve y dos tonos del agua.
const paletas=[
  [0, .7,0, '111538 393d78 826ba0 d488a0 ffb89a ffe2b1 b57486 f9b594 81547b ce8392 403860 916181 ed97a4 171339'],
  [16,1,0, '060d29 0d1e49 203574 365294 5477a7 85bfca 355188 658db0 243563 465e93 111e42 293769 28699a 060c28'],
  [31,1,0, '100f32 24245a 374390 466995 638da7 a1d5ca 375e84 7eabba 212d63 53688d 15183c 2e4162 357f95 0c1031'],
  [45,.18,.3,'424b88 826fa4 dc90a0 ffa88e ffd598 fff4c1 c07e83 ffcb99 914f70 d78c80 522f56 995276 e8987f 382055'],
  [58,0,1, '297eb2 54aad3 88d1e4 a3dee3 f4e2bf fff1c7 6993ad d1d7bc 41789c 91babc 254567 53869b 4bbabf 0b3e60'],
  [76,0,1, '1f679e 4e97bd 77c5d6 99dbe3 c5e6da fff2ce 6494b3 d6d8bf 467897 9bb8ac 1e4a68 519198 31a7ae 0a395a'],
  [91,0,1, '515b97 aa7993 ef937c ffb96d ffd887 ffeeca d17969 f7bb7f a0515c d58a65 4e3356 995666 d88864 301944'],
  [100,.12,.32,'2a295c 665286 b8698a f78676 ffa776 ffcf88 bd6872 f4a574 7a415d c3746e 38224b 733e61 cf7379 26193d'],
]
paletas.push([108,...paletas[0].slice(1)])
const claves=paletas.map(([tiempo,estrellas,sol,hex])=>({tiempo,estrellas,sol,colores:hex.split(' ').map(rgb)}))

export function luz(t) {
  const hora=t%108
  const i=claves.findIndex(k=>k.tiempo>hora)
  const a=claves[i-1], b=claves[i]
  const f=(hora-a.tiempo)/(b.tiempo-a.tiempo)
  const mezclar=(x,y)=>x+(y-x)*f*f*(3-2*f)
  const colores=a.colores.map((s,j)=>s.map((v,k)=>Math.round(mezclar(v,b.colores[j][k]))))
  const arco=Math.min(1,Math.max(0,(hora-44)/57))
  return {
    cielo:colores.slice(0,6), roca:colores.slice(6,12), mar:colores.slice(12),
    estrellas:mezclar(a.estrellas,b.estrellas),sol:mezclar(a.sol,b.sol),
    xSol:.29+.49*arco, ySol:565-413*sin(arco*PI),
    noche:Math.max(0,(mezclar(a.estrellas,b.estrellas)-.6)/.4)
  }
}

// Tras la caída se conserva el evento para dibujar espuma y ondas.
export function banco(t) {
  const grupo=Math.floor(t/8), local=t-8*grupo
  const peces=[]
  const inicio=1.6+sin(grupo*7.9)*.95
  for(let i=0;i<2+grupo%3;i++){
    const id=grupo*5+i
    const edad=local-inicio-i*.31
    const duracion=.9+.23*cos(id*1.7)
    if(edad<0 || edad>duracion+1.15) continue
    const fase=edad/duracion
    const altura=fase>1 ? 0 : (66+23*sin(id*4.2))*4*fase*(1-fase)
    peces.push({id,fase,altura,edad,duracion,origen:.61+.11*sin(grupo*2.1)-i*.065,
      fondo:grupo%2===0 ? 75+i*17 : -34-i*12})
  }
  return peces
}
