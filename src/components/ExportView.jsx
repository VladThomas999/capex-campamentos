import { useEffect, useRef, useState } from 'react'
import { SH } from '../lib/schema.js'
import { buildPackage, importPackage } from '../lib/exporter.js'
import { countPhotos, clearPhotos, usage } from '../lib/storage.js'
import { deliver, today, fmtMB } from '../lib/files.js'
import InstallHint from './InstallHint.jsx'
import SyncPanel from './SyncPanel.jsx'

export default function ExportView({ cloud, D, setD, toast, saveOk, installEvt, setInstallEvt, setDialog }) {
  const scope = 'all' // siempre se exportan todos los campamentos
  const [busy, setBusy] = useState('')
  const [stats, setStats] = useState({ fotos: 0, mb: null }) // fotos: guardadas por versiones anteriores de la app
  const imp = useRef()
  const n = SH.reduce((a, s) => a + D.recs[s.k].length, 0)
  const who = scope === 'all' ? 'todos' : D.enc
  const base = `Levantamiento_CAPEX_${who}_${today()}`

  const refresh = () => Promise.all([countPhotos().catch(() => 0), usage()]).then(([nf, u]) => setStats({ fotos: nf, mb: u ? u.used : null }))
  useEffect(() => { refresh() }, [D])

  const run = async (label, fn) => {
    setBusy(label)
    try { await fn() } catch (e) { toast('Error: ' + (e && e.message ? e.message : 'no se pudo completar')) } finally { setBusy('') }
  }
  const paquete = () => run('zip', async () => {
    const { bytes } = await buildPackage(D, scope, base)
    const r = await deliver(base + '.zip', bytes, 'application/zip')
    if (r !== 'cancelled') toast('Respaldo listo')
  })
  const onImport = (f) => run('imp', async () => {
    if (!f) return
    const res = await importPackage(D, f)
    setD(res.D)
    toast(`Importado: ${res.n} ficha(s) nuevas o actualizadas`)
    imp.current.value = ''
  })
  const borrarFotos = () => setDialog({
    type: 'confirm',
    text: `¿Borrar las ${stats.fotos} foto(s) guardadas en este equipo por la versión anterior de la app? Los datos de las fichas no se borran. No se puede deshacer.`,
    yes: 'Borrar fotos',
    onYes: () => {
      setDialog(null)
      run('fotos', async () => {
        await clearPhotos()
        await refresh()
        toast('Fotos borradas: espacio liberado')
      })
    }
  })

  return (
    <>
      <h2>Importar datos</h2>
      <p className="m">
        Aquí se consolida la información: sincronización con la nube, unir archivos de otros encargados y respaldos.
        {' '}{n} fichas guardadas en este equipo{stats.mb != null ? ` (${fmtMB(stats.mb)} usados)` : ''}.
        {!saveOk && <b className="red"> Error al guardar: descarga un respaldo ahora.</b>}
      </p>
      {cloud && <SyncPanel cloud={cloud} />}

      <div className="card">
        <b>Importar / unir datos</b>
        <p className="m">Carga un archivo .json o un paquete .zip (tuyo, de otro encargado o preparado desde un Excel). De cada ficha se conserva la versión más reciente; no se borra nada de lo que ya tienes.</p>
        <button className="btn acc wide" disabled={!!busy} onClick={() => imp.current.click()}>{busy === 'imp' ? 'Importando…' : 'Elegir archivo para importar'}</button>
        <input ref={imp} type="file" accept=".zip,.json,application/zip,application/json" hidden onChange={(e) => onImport(e.target.files[0])} />
      </div>

      <div className="card">
        <b>Respaldo completo (.zip)</b>
        <p className="m">Copia de seguridad de todo lo que hay en este equipo: incluye el Excel y un respaldo de datos para importar en otro equipo. El Excel solo se descarga desde <b>Ver tabla</b>.</p>
        <button className="btn ghost wide" disabled={!!busy} onClick={paquete}>{busy === 'zip' ? 'Preparando…' : 'Descargar respaldo'}</button>
      </div>

      {stats.fotos > 0 && (
        <div className="card">
          <b>Fotos de la versión anterior</b>
          <p className="m">La app ya no maneja fotos, pero en este equipo quedan fotos guardadas de antes. Si ya las tienes respaldadas, bórralas para liberar espacio.</p>
          <button className="btn del wide" disabled={!!busy} onClick={borrarFotos}>{busy === 'fotos' ? 'Borrando…' : 'Liberar espacio: borrar fotos guardadas'}</button>
        </div>
      )}

      <InstallHint installEvt={installEvt} setInstallEvt={setInstallEvt} />
      <p className="note">Sin sesión iniciada, los datos viven solo en este equipo. No borres los datos del navegador ni desinstales la app sin descargar antes un respaldo.</p>
      <p className="ver">Versión beta 0.6 · funciona sin internet</p>
    </>
  )
}
