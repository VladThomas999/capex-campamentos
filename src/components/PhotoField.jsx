import { useEffect, useRef, useState } from 'react'
import { putPhoto, photosOf, delPhoto } from '../lib/storage.js'
import { compressImage } from '../lib/files.js'

// Fotos de la ficha: se toman con la cámara (o se eligen de la galería), se reducen de tamaño
// y se guardan en la app con su nombre definitivo: <ID>_<CAMPAMENTO>_<n>
export default function PhotoField({ r, col, set, toast, setDialog }) {
  const [photos, setPhotos] = useState([])
  const [busy, setBusy] = useState(false)
  const [view, setView] = useState(null)
  const cam = useRef()
  const gal = useRef()
  const urls = useRef({})

  const codes = String(r[col] || '').split(/[,;]\s*/).filter(Boolean)
  const campSafe = String(r.B || '').replace(/[^A-Z0-9]+/gi, '')

  const reload = async () => {
    try {
      const ps = (await photosOf(r._id)).sort((a, b) => a.ts - b.ts)
      ps.forEach((p) => { if (!urls.current[p.name]) urls.current[p.name] = URL.createObjectURL(p.blob) })
      setPhotos(ps)
    } catch { setPhotos([]) }
  }
  useEffect(() => {
    reload()
    const u = urls.current
    return () => Object.values(u).forEach((x) => URL.revokeObjectURL(x))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [r._id])

  const nextN = () => {
    const ns = [...codes, ...photos.map((p) => p.name)].map((n) => Number(String(n).split('_').pop())).filter((x) => !isNaN(x))
    return (ns.length ? Math.max(...ns) : 0) + 1
  }

  const onFiles = async (fl) => {
    if (!fl || !fl.length) return
    setBusy(true)
    const added = []
    let n = nextN()
    try {
      for (const f of fl) {
        const blob = await compressImage(f)
        const name = `${r._id}_${campSafe}_${n++}`
        await putPhoto({ name, rec: r._id, camp: r.B, blob, ts: Date.now() })
        added.push(name)
      }
      set(col, [...codes, ...added].join(', '))
      await reload()
      toast(added.length === 1 ? `Foto guardada: ${added[0]}.jpg` : `${added.length} fotos guardadas`)
    } catch {
      toast('No se pudo guardar la foto. Puede faltar espacio en el teléfono.')
    } finally {
      setBusy(false)
      if (cam.current) cam.current.value = ''
      if (gal.current) gal.current.value = ''
    }
  }

  const remove = (name) => setDialog({ type: 'confirm', text: `¿Eliminar la foto ${name}?`, yes: 'Eliminar', onYes: async () => {
    setDialog(null)
    setView(null)
    await delPhoto(name)
    if (urls.current[name]) { URL.revokeObjectURL(urls.current[name]); delete urls.current[name] }
    set(col, codes.filter((c) => c !== name).join(', '))
    await reload()
  } })

  const missing = codes.filter((c) => !photos.some((p) => p.name === c))

  return (
    <div className="photos">
      <div className="inl">
        <button type="button" className="btn sm acc" disabled={busy} onClick={() => cam.current.click()}>{busy ? 'Guardando…' : 'Tomar foto'}</button>
        <button type="button" className="btn sm ghost" disabled={busy} onClick={() => gal.current.click()}>Desde galería</button>
      </div>
      <input ref={cam} type="file" accept="image/*" capture="environment" hidden onChange={(e) => onFiles(e.target.files)} />
      <input ref={gal} type="file" accept="image/*" multiple hidden onChange={(e) => onFiles(e.target.files)} />
      {photos.length > 0 && (
        <div className="thumbs">
          {photos.map((p) => (
            <button type="button" key={p.name} className="th" onClick={() => setView(p.name)}>
              <img src={urls.current[p.name]} alt={p.name} />
              <span>{p.name.split('_').pop()}</span>
            </button>
          ))}
        </div>
      )}
      {missing.length > 0 && <p className="note">Códigos sin foto en este equipo: {missing.join(', ')}</p>}
      {view && (
        <div className="modal" onClick={(e) => e.target === e.currentTarget && setView(null)}>
          <div className="card viewer">
            <img src={urls.current[view]} alt={view} />
            <p className="m"><b>{view}.jpg</b></p>
            <div className="inl">
              <button className="btn ghost" onClick={() => setView(null)}>Cerrar</button>
              <button className="btn del" onClick={() => remove(view)}>Eliminar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
