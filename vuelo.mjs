export function crear() {
  return { tiempo:0, altura:0, velocidad:0, pulsacion:null, planeando:false, vela:0, aterrizaje:-10, despegue:-10 }
}

// Segundos hasta el centro de cada térmica. El dibujo y el vuelo usan el mismo reloj.
export function corrientes(tiempo) {
  const tramo = Math.floor(tiempo / 10)
  return [tramo-1, tramo, tramo+1, tramo+2]
    .map(i => 6 + 10*i + Math.sin(i*2.7)*1.3 - tiempo)
    .filter(t => t > -4)
}

export function pulsar(e) {
  if (e.pulsacion !== null) return
  e.pulsacion = e.tiempo
  if (e.altura === 0 && e.velocidad === 0) {
    e.despegue=e.tiempo
    e.velocidad=360
  }
}

export function soltar(e) {
  e.pulsacion = null
  e.planeando = false
}

export function avanzar(e, segundos) {
  let aterrizo = false
  // Subpasos cortos para conservar la trayectoria en pantallas lentas.
  while (segundos > 0) {
    const dt = Math.min(segundos, 1/120)
    segundos -= dt
    e.tiempo += dt
    e.planeando = e.altura > 0 && e.pulsacion !== null && e.tiempo-e.pulsacion > .13
    e.vela += (Number(e.planeando)-e.vela)*(1-Math.exp(-9*dt))
    if (!e.altura && !e.velocidad) continue
    if (e.planeando) {
      const distancia = Math.min(...corrientes(e.tiempo).map(Math.abs))
      const viento = Math.max(0, 1-distancia**2/1.44)
      // La columna de aire se dispersa con la altura. La inercia redondea el arco.
      const empuje = viento*320 / (1 + (e.altura/238)**4)
      const descenso = 42 + .0003*e.altura**2
      e.velocidad += (empuje - descenso - e.velocidad) * (1-Math.exp(-3.3*dt))
    } else {
      e.velocidad = Math.max(-255, e.velocidad-780*dt)
    }
    e.altura += e.velocidad*dt
    if (e.altura <= 0) {
      e.altura = e.velocidad = 0
      e.aterrizaje = e.tiempo
      aterrizo = true
      soltar(e)
    }
  }
  return aterrizo
}
