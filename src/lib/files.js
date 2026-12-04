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

export const today = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
export const fmtD = (s) => {
  const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s || '')
  return m ? `${m[3]}/${m[2]}/${m[1]}` : s
}
export const fmtMB = (b) => (b / 1048576).toFixed(b > 10485760 ? 0 : 1) + ' MB'
