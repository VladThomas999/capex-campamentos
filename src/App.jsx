import { useCallback, useEffect, useRef, useState } from 'react'
import { CAMPS, ADMIN, SH, SHK, fotCol } from './lib/schema.js'
import { loadState, saveState, askPersist, delPhotosOf } from './lib/storage.js'
import Home from './components/Home.jsx'
import Camp from './components/Camp.jsx'
import FormView from './components/FormView.jsx'
import ExportView from './components/ExportView.jsx'
import Picker from './components/Picker.jsx'
import { Confirm, Ask } from './components/Dialogs.jsx'

// Administrador del campamento (columna D) según la lista ADMIN; solo si está vacío.
// No cambia _u, para que un nombre escrito a mano gane al unir paquetes.
const withAdmin = (n, c) => (ADMIN[n] && !String(c.D ?? '').trim() ? { ...c, D: ADMIN[n] } : c)

function initial() {
  // adm: 1 indica que el llenado automático del administrador ya se hizo en este dispositivo
  const D = { v: 1, adm: 1, enc: 'Daniel', all: false, camps: {}, recs: {}, seq: {}, order: CAMPS.map((c) => c[0]) }
  CAMPS.forEach(([n, e]) => { D.camps[n] = withAdmin(n, { A: n, B: e }) })
  SH.forEach((s) => { D.recs[s.k] = [] })
  return D
}
function normalize(D) {
  const base = initial()
  const N = { ...base, ...D, camps: { ...base.camps, ...(D.camps || {}) }, recs: { ...base.recs, ...(D.recs || {}) }, seq: D.seq || {} }
  N.order = [...new Set([...(D.order || []), ...base.order, ...Object.keys(N.camps)])]
  // Datos guardados antes de esta versión: llenar una sola vez los administradores vacíos
  if (!D.adm) {
    Object.keys(N.camps).forEach((n) => { N.camps[n] = withAdmin(n, N.camps[n]) })
    N.adm = 1
  }
  return N
}
const isEmptyRec = (r) => Object.keys(r).every((c) => ['_id', '_u', 'A', 'B'].includes(c) || r[c] === '' || r[c] == null)

export default function App() {
  const [D, setD] = useState(null)
  const [view, setView] = useState({ v: 'inicio' })
  const [toastMsg, setToastMsg] = useState('')
  const [dialog, setDialog] = useState(null)
  const [installEvt, setInstallEvt] = useState(null)
  const [saveOk, setSaveOk] = useState(true)
  const tRef = useRef()
  const viewRef = useRef(view)
  viewRef.current = view

  const toast = useCallback((m) => {
    setToastMsg(m)
    clearTimeout(tRef.current)
    tRef.current = setTimeout(() => setToastMsg(''), 2800)
  }, [])

  // Carga inicial
  useEffect(() => {
    loadState().then((s) => setD(s ? normalize(s) : initial()))
    askPersist()
    const h = (e) => { e.preventDefault(); setInstallEvt(e) }
    window.addEventListener('beforeinstallprompt', h)
    return () => window.removeEventListener('beforeinstallprompt', h)
  }, [])

  // Guardado automático (con pequeña espera para no escribir en cada tecla)
  const saveT = useRef()
  useEffect(() => {
    if (!D) return
    clearTimeout(saveT.current)
    saveT.current = setTimeout(() => saveState(D).then((ok) => { setSaveOk(ok); if (!ok) toast('No se pudo guardar. Exporta un respaldo ya.') }), 300)
  }, [D, toast])
  useEffect(() => {
    const flush = () => { if (D) saveState(D) }
    window.addEventListener('pagehide', flush)
    document.addEventListener('visibilitychange', flush)
    return () => { window.removeEventListener('pagehide', flush); document.removeEventListener('visibilitychange', flush) }
  }, [D])

  // Cambios al estado: se trabaja sobre una copia
  const mutate = useCallback((fn) => setD((p) => { const n = structuredClone(p); fn(n); return n }), [])

  // Quita fichas que se crearon pero quedaron vacías
  const cleanup = useCallback(() => {
    const v = viewRef.current
    if (v.v !== 'ficha') return
    mutate((n) => {
      const a = n.recs[v.k]
      const i = a.findIndex((x) => x._id === v.id)
      if (i >= 0 && isEmptyRec(a[i])) a.splice(i, 1)
    })
  }, [mutate])

  // Navegación con soporte del botón "atrás" del teléfono
  const go = useCallback((v, replace) => {
    if (replace) history.replaceState({ v }, '')
    else history.pushState({ v }, '')
    setView(v)
    window.scrollTo(0, 0)
  }, [])
  useEffect(() => {
    history.replaceState({ v: { v: 'inicio' } }, '')
    const h = (e) => { cleanup(); setDialog(null); setView((e.state && e.state.v) || { v: 'inicio' }) }
    window.addEventListener('popstate', h)
    return () => window.removeEventListener('popstate', h)
  }, [cleanup])
  const back = () => { cleanup(); history.back() }

  // ----- Fichas -----
  const newId = (n, k, c) => {
    const ini = ((n.camps[c] && n.camps[c].B) || n.enc || 'X')[0].toUpperCase()
    const sk = k + ini
    n.seq[sk] = (n.seq[sk] || 0) + 1
    return `${k}-${ini}${String(n.seq[sk]).padStart(3, '0')}`
  }
  const copyInto = (k, src, dst) => {
    const skip = new Set(['_id', '_u', 'A', 'B', fotCol(k)])
    Object.keys(dst).forEach((c) => { if (!skip.has(c)) delete dst[c] })
    Object.entries(src).forEach(([c, v]) => { if (!skip.has(c)) dst[c] = v })
    dst._u = Date.now()
  }
  const openNew = (k, c, src, replace) => {
    // Se calcula el nuevo estado de una vez para conocer el código asignado
    const n = structuredClone(D)
    if (replace) {
      const a = n.recs[viewRef.current.k] || []
      const i = a.findIndex((x) => x._id === viewRef.current.id)
      if (i >= 0 && isEmptyRec(a[i])) a.splice(i, 1)
    }
    const id = newId(n, k, c)
    const r = { _id: id, B: c, _u: Date.now() }
    if (src) copyInto(k, src, r)
    n.recs[k].push(r)
    setD(n)
    go({ v: 'ficha', camp: c, k, id }, replace)
    if (src) toast(`Datos copiados de ${src._id}. Revisa lo que cambie.`)
  }
  const addRecord = (k, c) => {
    if (!D.recs[k].length) return openNew(k, c, null)
    setDialog({ type: 'pick', k, camp: c, withBlank: true, onPick: (src) => { setDialog(null); openNew(k, c, src) } })
  }
  const updateRec = (k, id, c, v) => mutate((n) => {
    if (k === 'DG') { n.camps[id][c] = v; n.camps[id]._u = Date.now(); return }
    const r = n.recs[k].find((x) => x._id === id)
    if (r) { r[c] = v; r._u = Date.now() }
  })
  const copyFrom = (k, id) => {
    const r = D.recs[k].find((x) => x._id === id)
    setDialog({ type: 'pick', k, camp: r.B, excl: id, withBlank: false, onPick: (src) => {
      setDialog(null)
      if (!src) return
      mutate((n) => { const t = n.recs[k].find((x) => x._id === id); copyInto(k, src, t) })
      toast(`Datos copiados de ${src._id}`)
    } })
  }
  const duplicate = (k, id) => {
    const src = D.recs[k].find((x) => x._id === id)
    openNew(k, src.B, src, true)
  }
  const delRecord = (k, id) => setDialog({ type: 'confirm', text: `¿Eliminar la ficha ${id} y sus fotos? No se puede deshacer.`, yes: 'Eliminar', onYes: async () => {
    setDialog(null)
    await delPhotosOf(id)
    mutate((n) => { n.recs[k] = n.recs[k].filter((x) => x._id !== id) })
    history.back()
  } })

  if (!D) return <div className="loading">Cargando…</div>

  const v = view
  let body
  let sub = 'Campamentos · Naturisa SSO'
  if (v.v === 'inicio') {
    sub = 'Campamentos · ' + (D.all ? 'todos' : D.enc)
    body = <Home D={D} mutate={mutate} go={go} toast={toast} installEvt={installEvt} setInstallEvt={setInstallEvt}
      onAddCamp={() => setDialog({ type: 'ask', text: 'Nombre del nuevo campamento', yes: 'Agregar', onYes: (name) => {
        setDialog(null)
        const nm = name.trim().toUpperCase()
        if (!nm) return
        if (D.camps[nm]) return toast('Ese campamento ya existe')
        mutate((n) => { n.camps[nm] = withAdmin(nm, { A: nm, B: n.enc }); n.order.push(nm) })
      } })} />
  } else if (v.v === 'campamento') {
    sub = v.camp
    body = <Camp D={D} camp={v.camp} go={go} addRecord={addRecord} />
  } else if (v.v === 'datos') {
    sub = v.camp + ' · Datos generales'
    body = <FormView D={D} k="DG" r={D.camps[v.camp]} id={v.camp} update={updateRec} toast={toast} onDone={back} setDialog={setDialog} />
  } else if (v.v === 'ficha') {
    const r = D.recs[v.k].find((x) => x._id === v.id)
    sub = v.camp + ' · ' + SHK[v.k].n
    body = r
      ? <FormView D={D} k={v.k} r={r} id={r._id} update={updateRec} toast={toast} onDone={back} setDialog={setDialog}
          onCopy={() => copyFrom(v.k, r._id)} onDup={() => duplicate(v.k, r._id)} onDelete={() => delRecord(v.k, r._id)} />
      : <p className="m">Esta ficha ya no existe.</p>
  } else if (v.v === 'exportar') {
    sub = 'Exportar y respaldar'
    body = <ExportView D={D} setD={setD} toast={toast} saveOk={saveOk} installEvt={installEvt} setInstallEvt={setInstallEvt} />
  }

  return (
    <>
      <header>
        {v.v !== 'inicio' ? <button className="hb" aria-label="Volver" onClick={back}>←</button> : <span className="brand"><img src="/logo-mark.png" alt="Logo Recolección de datos" /></span>}
        <h1>Levantamiento CAPEX<small>{sub}</small></h1>
        {v.v !== 'exportar' && <button className="hb" onClick={() => { cleanup(); go({ v: 'exportar' }) }}>Exportar</button>}
      </header>
      <main>{body}</main>
      {toastMsg && <div className="toast" role="status">{toastMsg}</div>}
      {dialog && dialog.type === 'pick' && <Picker D={D} {...dialog} onClose={() => setDialog(null)} />}
      {dialog && dialog.type === 'confirm' && <Confirm {...dialog} onClose={() => setDialog(null)} />}
      {dialog && dialog.type === 'ask' && <Ask {...dialog} onClose={() => setDialog(null)} />}
    </>
  )
}
