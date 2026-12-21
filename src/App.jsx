import { useCallback, useEffect, useRef, useState } from 'react'
import { CAMPS, EXCLUIDOS, withAdmin, SH, SHK, fotCol, recName, refreshCodes } from './lib/schema.js'
import { loadState, saveState, askPersist, delPhotosOf } from './lib/storage.js'
import Home from './components/Home.jsx'
import Camp from './components/Camp.jsx'
import FormView from './components/FormView.jsx'
import ExportView from './components/ExportView.jsx'
import TableView from './components/TableView.jsx'
import PlanosView from './components/PlanosView.jsx'
import Picker from './components/Picker.jsx'
import { Confirm, Ask } from './components/Dialogs.jsx'
import Login from './components/Login.jsx'
import { syncLabel } from './components/SyncPanel.jsx'
import { loadSession, saveSession, readAuthHash, signOut, fetchPerfil, freshSession, syncOnce, merge, pendientes, emptySync } from './lib/cloud.js'

// Se lee una sola vez al abrir: enlaces de invitación o de recuperación de contraseña
const AUTH_HASH = typeof window !== 'undefined' ? readAuthHash() : null

function initial() {
  const D = { v: 1, enc: 'Daniel', all: false, camps: {}, recs: {}, seq: {}, order: CAMPS.map((c) => c[0]) }
  CAMPS.forEach(([n, e]) => { D.camps[n] = withAdmin(n, { A: n, B: e }) })
  SH.forEach((s) => { D.recs[s.k] = [] })
  return D
}
function normalize(D) {
  const base = initial()
  const N = { ...base, ...D, camps: { ...base.camps, ...(D.camps || {}) }, recs: { ...base.recs, ...(D.recs || {}) }, seq: D.seq || {} }
  N.order = [...new Set([...(D.order || []), ...base.order, ...Object.keys(N.camps)])]
  // Campamentos quitados: se ocultan de la lista solo si no tienen fichas (sus datos se conservan)
  const conFichas = new Set(Object.values(N.recs).flat().map((r) => r && r.B))
  N.order = N.order.filter((c) => !EXCLUIDOS.includes(c) || conFichas.has(c))
  // Administrador del campamento: siempre el de la lista ADMIN (reemplaza lo guardado antes)
  Object.keys(N.camps).forEach((n) => { N.camps[n] = withAdmin(n, N.camps[n]) })
  delete N.adm
  N.sync = { ...emptySync(), ...(D.sync || {}) }
  return N
}
const isEmptyRec = (r) => Object.keys(r).every((c) => ['_id', '_u', 'B'].includes(c) || r[c] === '' || r[c] == null)

export default function App() {
  const [D, setD] = useState(null)
  const [view, setView] = useState({ v: 'inicio' })
  const [toastMsg, setToastMsg] = useState('')
  const [dialog, setDialog] = useState(null)
  const [askLogin, setAskLogin] = useState(false) // pantalla de inicio de sesión abierta desde el modo sin cuenta
  const [installEvt, setInstallEvt] = useState(null)
  const [saveOk, setSaveOk] = useState(true)
  const tRef = useRef()
  const viewRef = useRef(view)
  viewRef.current = view
  const DRef = useRef(D)
  DRef.current = D

  // ----- Nube: sesión y sincronización -----
  const [session, setSession] = useState(() => (AUTH_HASH && AUTH_HASH.session && /invite|recovery/.test(AUTH_HASH.type) ? null : (AUTH_HASH && AUTH_HASH.session) || loadSession()))
  const [pwSession, setPwSession] = useState(() => (AUTH_HASH && AUTH_HASH.session && /invite|recovery/.test(AUTH_HASH.type) ? AUTH_HASH.session : null))
  const [cs, setCs] = useState({ status: 'idle', error: '', online: typeof navigator === 'undefined' ? true : navigator.onLine })
  const sessRef = useRef(session)
  sessRef.current = session
  const running = useRef(false)
  const canEdit = !session || !session.perfil || session.perfil.rol !== 'jefatura'
  const canEditRef = useRef(canEdit)
  canEditRef.current = canEdit

  const toast = useCallback((m) => {
    setToastMsg(m)
    clearTimeout(tRef.current)
    tRef.current = setTimeout(() => setToastMsg(''), 2800)
  }, [])

  // Si llegó un enlace con error (p. ej. invitación vencida), se avisa
  useEffect(() => {
    if (AUTH_HASH && AUTH_HASH.error) setTimeout(() => setToastMsg('El enlace no es válido o ya venció. Pide otro o usa "Olvidé mi contraseña".'), 300)
    if (AUTH_HASH && AUTH_HASH.session && !/invite|recovery/.test(AUTH_HASH.type)) saveSession(AUTH_HASH.session)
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

  const syncNow = useCallback(async () => {
    const s = sessRef.current
    const cur = DRef.current
    if (!s || !cur || running.current) return
    if (typeof navigator !== 'undefined' && navigator.onLine === false) { setCs((c) => ({ ...c, online: false })); return }
    running.current = true
    setCs((c) => ({ ...c, status: 'sync', online: true }))
    try {
      const res = await syncOnce(s, cur, canEditRef.current)
      if (res.session !== s) { saveSession(res.session); setSession(res.session) }
      setD((p) => merge(p, res).D)
      setCs({ status: 'idle', error: '', online: true })
    } catch (e) {
      const st = e && e.status
      if (st === 401 || st === 400 && /refresh/i.test(String(e.message))) setCs({ status: 'auth', error: e.message, online: true })
      else setCs({ status: 'error', error: (e && e.message) || 'Error', online: navigator.onLine })
    } finally {
      running.current = false
    }
  }, [])

  // Sincroniza al abrir, cada 20 s, al recuperar internet y al volver a la app
  useEffect(() => {
    if (!session || !D) return
    syncNow()
    const t = setInterval(syncNow, 20000)
    const on = () => { setCs((c) => ({ ...c, online: true })); syncNow() }
    const off = () => setCs((c) => ({ ...c, online: false }))
    const vis = () => { if (document.visibilityState === 'visible') syncNow() }
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    document.addEventListener('visibilitychange', vis)
    return () => { clearInterval(t); window.removeEventListener('online', on); window.removeEventListener('offline', off); document.removeEventListener('visibilitychange', vis) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session && session.user && session.user.id, !!D, syncNow])

  // Después de editar, sube los cambios a los pocos segundos
  const pend = D ? pendientes(D).total : 0
  const editT = useRef()
  useEffect(() => {
    if (!session || !pend) return
    clearTimeout(editT.current)
    editT.current = setTimeout(syncNow, 4000)
  }, [D, pend, session, syncNow])

  const onLogin = (s) => {
    setPwSession(null)
    setAskLogin(false)
    setSession(s)
    mutate((n) => {
      n.localOnly = false
      if (s.perfil && s.perfil.encargado) { n.enc = s.perfil.encargado; n.all = false }
    })
    setCs({ status: 'idle', error: '', online: true })
    toast('Sesión iniciada. Sincronizando…')
  }
  // Actualiza el perfil (rol/encargado) cuando hay internet
  useEffect(() => {
    if (!session || session.perfil) return
    freshSession(session).then((s) => fetchPerfil(s).then((perfil) => {
      if (!perfil) return
      const n = { ...s, perfil }
      saveSession(n); setSession(n)
      if (perfil.encargado) mutate((d) => { d.enc = perfil.encargado })
    })).catch(() => {})
  }, [session, mutate])

  const logout = () => {
    const doIt = async () => {
      setDialog(null)
      await signOut(sessRef.current)
      setSession(null)
      setCs({ status: 'idle', error: '', online: navigator.onLine })
      toast('Sesión cerrada')
    }
    const p = DRef.current ? pendientes(DRef.current).total : 0
    if (p) setDialog({ type: 'confirm', text: `Hay ${p} cambio(s) sin subir a la nube. Si cierras sesión no se subirán hasta que vuelvas a entrar. ¿Cerrar sesión igual?`, yes: 'Cerrar sesión', onYes: doIt })
    else doIt()
  }
  const soloLectura = () => { toast('Tu cuenta es de solo lectura'); return true }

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
    const skip = new Set(['_id', '_u', '_o', 'A', 'B', fotCol(k)])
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
    const r = { _id: id, B: c, _u: Date.now(), _o: Date.now() } // el ID visible se genera solo (recCode)
    if (src) copyInto(k, src, r)
    n.recs[k].push(r)
    setD(n)
    go({ v: 'ficha', camp: c, k, id }, replace)
    if (src) toast(`Datos copiados de ${recName(src)}. Revisa lo que cambie.`)
  }
  const addRecord = (k, c) => {
    if (!canEdit) return soloLectura()
    if (!D.recs[k].length) return openNew(k, c, null)
    setDialog({ type: 'pick', k, camp: c, withBlank: true, onPick: (src) => { setDialog(null); openNew(k, c, src) } })
  }
  const updateRec = (k, id, c, v) => !canEdit ? soloLectura() : mutate((n) => {
    if (k === 'DG') { n.camps[id][c] = v; n.camps[id]._u = Date.now(); return }
    const r = n.recs[k].find((x) => x._id === id)
    if (r) { r[c] = v; r._u = Date.now() }
  })
  const copyFrom = (k, id) => {
    if (!canEdit) return soloLectura()
    const r = D.recs[k].find((x) => x._id === id)
    setDialog({ type: 'pick', k, camp: r.B, excl: id, withBlank: false, onPick: (src) => {
      setDialog(null)
      if (!src) return
      mutate((n) => { const t = n.recs[k].find((x) => x._id === id); copyInto(k, src, t) })
      toast(`Datos copiados de ${recName(src)}`)
    } })
  }
  const duplicate = (k, id) => {
    if (!canEdit) return soloLectura()
    const src = D.recs[k].find((x) => x._id === id)
    openNew(k, src.B, src, true)
  }
  const delRecord = (k, id) => !canEdit ? soloLectura() : setDialog({ type: 'confirm', text: `¿Eliminar la ficha ${recName(D.recs[k].find((x) => x._id === id) || { _id: id })}? No se puede deshacer.`, yes: 'Eliminar', onYes: async () => {
    setDialog(null)
    await delPhotosOf(id)
    mutate((n) => {
      const r = n.recs[k].find((x) => x._id === id)
      n.recs[k] = n.recs[k].filter((x) => x._id !== id)
      // Se registra la eliminación para avisar a la nube (solo si la ficha ya se había subido)
      n.sync = { ...emptySync(), ...(n.sync || {}) }
      if (r && n.sync.pushed['f:' + id] != null) n.sync.tomb.push({ k, id, B: r.B, u: Date.now() })
    })
    history.back()
  } })

  if (!D) return <div className="loading">Cargando…</div>
  refreshCodes(D) // IDs automáticos de las fichas (BF-DOR-01…)

  // Crear contraseña (desde el enlace de invitación o recuperación)
  if (pwSession) {
    return <main><Login mode="password" pending={pwSession} onDone={onLogin} /></main>
  }
  // Iniciar sesión (o seguir solo en este equipo)
  if (!session && (!D.localOnly || askLogin)) {
    return <main><Login onDone={onLogin} canSkip fromLocal={D.localOnly}
      onSkip={() => { setAskLogin(false); mutate((n) => { n.localOnly = true }) }} /></main>
  }
  const cloud = {
    session, status: cs.status, error: cs.error, online: cs.online, pending: pend,
    lastAt: D.sync && D.sync.at, syncNow, logout,
    login: () => setAskLogin(true)
  }
  const sl = syncLabel(cloud)

  const v = view
  let body
  let sub = 'Campamentos · Naturisa SSO'
  if (v.v === 'inicio') {
    sub = 'Campamentos'
    body = <Home D={D} mutate={mutate} go={go} toast={toast} installEvt={installEvt} setInstallEvt={setInstallEvt}
      onAddCamp={() => setDialog({ type: 'ask', text: 'Nombre del nuevo campamento', yes: 'Agregar', onYes: (name) => {
        setDialog(null)
        const nm = name.trim().toUpperCase()
        if (!nm) return
        if (D.camps[nm]) return toast('Ese campamento ya existe')
        if (!canEdit) return soloLectura()
        mutate((n) => { n.camps[nm] = withAdmin(nm, { A: nm, B: n.enc }); n.order.push(nm) })
      } })} />
  } else if (v.v === 'campamento') {
    sub = v.camp
    body = <Camp D={D} camp={v.camp} go={go} addRecord={addRecord} />
  } else if (v.v === 'planos') {
    sub = v.camp + ' · Planos'
    body = <PlanosView D={D} camp={v.camp} go={go} />
  } else if (v.v === 'datos') {
    sub = v.camp + ' · Datos generales'
    body = <FormView key={'DG-' + v.camp} D={D} k="DG" r={D.camps[v.camp]} id={v.camp} update={updateRec} toast={toast} onDone={back} setDialog={setDialog} />
  } else if (v.v === 'ficha') {
    const r = D.recs[v.k].find((x) => x._id === v.id)
    sub = v.camp + ' · ' + SHK[v.k].n
    body = r
      ? <FormView D={D} k={v.k} r={r} id={r._id} update={updateRec} toast={toast} onDone={back} setDialog={setDialog}
          onCopy={() => copyFrom(v.k, r._id)} onDup={() => duplicate(v.k, r._id)} onDelete={() => delRecord(v.k, r._id)} />
      : <p className="m">Esta ficha ya no existe.</p>
  } else if (v.v === 'tabla') {
    sub = 'Ver tabla · solo lectura'
    body = <TableView D={D} toast={toast} />
  } else if (v.v === 'exportar' || v.v === 'importar') {
    sub = 'Importar datos'
    body = <ExportView cloud={cloud} D={D} setD={setD} toast={toast} saveOk={saveOk} installEvt={installEvt} setInstallEvt={setInstallEvt} setDialog={setDialog} />
  }

  return (
    <>
      <header>
        {v.v !== 'inicio' ? <button className="hb" aria-label="Volver" onClick={back}>←</button> : <span className="brand"><img src="/logo-mark.png" alt="Logo Recolección de datos" /></span>}
        <h1>Levantamiento CAPEX<small>{!session && v.v === 'inicio' ? 'Sin cuenta: no se sube a la nube' : sub}</small></h1>
        {v.v !== 'tabla' && <button className="hb" aria-label="Ver tabla" title="Ver tabla" onClick={() => { cleanup(); go({ v: 'tabla' }) }}><span className="l">Ver tabla</span><span className="s">Tabla</span></button>}
        {v.v !== 'importar' && v.v !== 'exportar' && (
          <button className="hb ic" aria-label={'Importar datos' + (session ? ' · ' + sl.txt : '')} title={'Importar datos' + (session ? ' · ' + sl.txt : '')} onClick={() => { cleanup(); go({ v: 'importar' }) }}>
            <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><path d="M7.5 13h7" /><path d="m11.5 10 3 3-3 3" />
            </svg>
            {session && (sl.cls === 'warn' || sl.cls === 'bad') && <i className={'dot ' + sl.cls} aria-hidden="true">{cloud.pending || ''}</i>}
          </button>
        )}
        {!session && <button className="hb in" aria-label="Iniciar sesión" title="Iniciar sesión" onClick={() => setAskLogin(true)}><span className="l">Iniciar sesión</span><span className="s">Entrar</span></button>}
        {session && <button className="hb out" aria-label="Cerrar sesión" title="Cerrar sesión" onClick={logout}><span className="l">Cerrar sesión</span><span className="s">Salir</span></button>}
      </header>
      <main className={v.v === 'tabla' ? 'wide' : v.v === 'planos' ? 'mid' : ''}>{body}</main>
      {toastMsg && <div className="toast" role="status">{toastMsg}</div>}
      {dialog && dialog.type === 'pick' && <Picker D={D} {...dialog} onClose={() => setDialog(null)} />}
      {dialog && dialog.type === 'confirm' && <Confirm {...dialog} onClose={() => setDialog(null)} />}
      {dialog && dialog.type === 'ask' && <Ask {...dialog} onClose={() => setDialog(null)} />}
    </>
  )
}
