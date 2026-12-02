// Entregar archivos al usuario: en el celular se usa "Compartir" (guardar en Archivos,
// enviar por WhatsApp o correo); en la computadora, descarga normal.
export async function deliver(name, bytes, type) {
  const blob = bytes instanceof Blob ? bytes : new Blob([bytes], { type })
  const file = new File([blob], name, { type })
  const mobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)
  if (mobile && navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: name })
      return 'shared'
    } catch (e) {
      if (e && e.name === 'AbortError') return 'cancelled'
    }
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  document.body.appendChild(a)
  a.click()
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove() }, 4000)
  return 'downloaded'
}

// Reduce la foto (máx. 1600 px por lado, JPEG 80 %) para que ocupe poco espacio en el teléfono.
export async function compressImage(file, max = 1600, q = 0.8) {
  let bmp
  try {
    bmp = await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    bmp = await new Promise((res, rej) => {
      const img = new Image()
      img.onload = () => res(img)
      img.onerror = rej
      img.src = URL.createObjectURL(file)
    })
  }
  const w = bmp.width, h = bmp.height
  const s = Math.min(1, max / Math.max(w, h))
  const cv = document.createElement('canvas')
  cv.width = Math.round(w * s)
  cv.height = Math.round(h * s)
  cv.getContext('2d').drawImage(bmp, 0, 0, cv.width, cv.height)
  return await new Promise((res) => cv.toBlob((b) => res(b || file), 'image/jpeg', q))
}

export const today = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
export const fmtD = (s) => {
  const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s || '')
  return m ? `${m[3]}/${m[2]}/${m[1]}` : s
}
export const fmtMB = (b) => (b / 1048576).toFixed(b > 10485760 ? 0 : 1) + ' MB'
