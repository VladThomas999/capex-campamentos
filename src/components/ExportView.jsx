import { useEffect, useRef, useState } from 'react'
import { SH } from '../lib/schema.js'
import { buildXlsx, buildPackage, importPackage } from '../lib/exporter.js'
import { countPhotos, clearPhotos, usage } from '../lib/storage.js'
import { deliver, today, fmtMB } from '../lib/files.js'
import InstallHint from './InstallHint.jsx'
import SyncPanel from './SyncPanel.jsx'

const XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

export default function ExportView({ cloud, D, setD, toast, saveOk, installEvt, setInstallEvt, setDialog }) {
  const [scope, setScope] = useState('mine')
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
  const excel = () => run('xlsx', async () => {
    const r = await deliver(base + '.xlsx', buildXlsx(D, scope), XLSX)
    if (r !== 'cancelled') toast('Excel listo')
  })
  const paquete = () => run('zip', async () => {
    const { bytes } = await buildPackage(D, scope, base)
    const r = await deliver(base + '.zip', bytes, 'application/zip')
    if (r !== 'cancelled') toast('Paquete listo: Excel + respaldo')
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
      <h2>Exportar y respaldar</h2>
      <p className="m">
        {n} fichas guardadas en este equipo{stats.mb != null ? ` (${fmtMB(stats.mb)} usados)` : ''}.
        {!saveOk && <b className="red"> Error al guardar: exporta un paquete ahora.</b>}
      </p>
      {cloud && <SyncPanel cloud={cloud} />}
      <div className="chips">
        <button className="chip" aria-pressed={scope === 'mine'} onClick={() => setScope('mine')}>Solo {D.enc}</button>
        <button className="chip" aria-pressed={scope === 'all'} onClick={() => setScope('all')}>Todos los campamentos</button>
      </div>

      <div className="card">
        <b>Paquete completo (.zip)</b>
        <p className="m">Recomendado al terminar cada visita. Incluye el Excel y un respaldo de datos para importar en otro equipo.</p>
        <button className="btn acc wide" disabled={!!busy} onClick={paquete}>{busy === 'zip' ? 'Preparando…' : 'Descargar paquete'}</button>
      </div>

      <div className="card">
        <b>Solo Excel (.xlsx)</b>
        <p className="m">Mismas hojas, columnas y filas que la plantilla CAPEX_nov_2026 (encabezados en la fila 3, datos desde la fila 4). Los campos calculados salen como valores: al pegar en la plantilla, pega solo las columnas azules. La columna de fotos sale vacía y con filas altas para que pegues las fotos desde tu PC.</p>
        <button className="btn wide" disabled={!!busy} onClick={excel}>{busy === 'xlsx' ? 'Preparando…' : 'Descargar Excel'}</button>
      </div>

      <div className="card">
        <b>Importar / unir datos</b>
        <p className="m">Carga un paquete .zip exportado por esta app (tuyo o de otro encargado). De cada ficha se conserva la versión más reciente. Si el paquete es antiguo y trae fotos, se ignoran.</p>
        <button className="btn ghost wide" disabled={!!busy} onClick={() => imp.current.click()}>{busy === 'imp' ? 'Importando…' : 'Elegir archivo .zip'}</button>
        <input ref={imp} type="file" accept=".zip,.json,application/zip,application/json" hidden onChange={(e) => onImport(e.target.files[0])} />
      </div>

      {stats.fotos > 0 && (
        <div className="card">
          <b>Fotos de la versión anterior</b>
          <p className="m">La app ya no maneja fotos, pero en este equipo quedan fotos guardadas de antes. Si ya las tienes respaldadas, bórralas para liberar espacio.</p>
          <button className="btn del wide" disabled={!!busy} onClick={borrarFotos}>{busy === 'fotos' ? 'Borrando…' : 'Liberar espacio: borrar fotos guardadas'}</button>
        </div>
      )}

      <InstallHint installEvt={installEvt} setInstallEvt={setInstallEvt} />
      <p className="note">Los datos viven solo en este equipo hasta que los exportes. No borres los datos del navegador ni desinstales la app sin descargar antes el paquete.</p>
      <p className="ver">Versión beta 0.3 · funciona sin internet</p>
    </>
  )
}
