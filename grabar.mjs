// La captura manual es silenciosa y se dibuja a resolución fija aun si gira la pantalla.
export async function grabar(segundos,pintar,{signal,origen}={}) {
  signal?.throwIfAborted()
  const lienzo=origen||document.createElement('canvas')
  if(!origen){
    lienzo.width=1920
    lienzo.height=1080
  }
  const ctx=lienzo.getContext('2d',{alpha:false})
  ctx.imageSmoothingEnabled=false
  const flujo=lienzo.captureStream(60)
  let id,fin,detener
  const ocultar=()=>{if(document.hidden)detener?.()}
  try {
    const grabador=new MediaRecorder(flujo,{mimeType:'video/webm',videoBitsPerSecond:18000000})
    const partes=[]
    await new Promise((resolve,reject)=>{
      grabador.ondataavailable=ev=>{if(ev.data.size)partes.push(ev.data)}
      grabador.onerror=ev=>reject(ev.error)
      grabador.onstop=resolve
      const frame=()=>{
        try {
          pintar(ctx)
          id=requestAnimationFrame(frame)
        } catch(error) { reject(error) }
      }
      grabador.start()
      if(!origen)frame()
      detener=()=>{ if(grabador.state==='recording')grabador.stop() }
      signal?.addEventListener('abort',detener,{once:true})
      document.addEventListener('visibilitychange',ocultar)
      fin=setTimeout(detener,1000*Math.min(180,Math.max(1,Number(segundos)||20)))
    })
    if(!partes.length)throw Error('WebM vacío')
    const enlace=document.createElement('a')
    enlace.href=URL.createObjectURL(new Blob(partes,{type:'video/webm'}))
    enlace.download='Stillfall.webm'
    enlace.click()
    setTimeout(()=>URL.revokeObjectURL(enlace.href),60000)
  } finally {
    clearTimeout(fin)
    document.removeEventListener('visibilitychange',ocultar)
    if(detener)signal?.removeEventListener('abort',detener)
    cancelAnimationFrame(id)
    flujo.getTracks().forEach(pista=>pista.stop())
  }
}
