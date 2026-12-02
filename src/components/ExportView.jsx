import { useEffect, useRef, useState } from 'react'
import { SH } from '../lib/schema.js'
import { buildXlsx, buildPackage, importPackage } from '../lib/exporter.js'
import { allPhotos, usage } from '../lib/storage.js'
import { deliver, today, fmtMB } from '../lib/files.js'
import InstallHint from './InstallHint.jsx'

const XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

export default function ExportView({ D, setD, toast, saveOk, installEvt, setInstallEvt }) {
  const [scope, setScope] = useState('mine')
  const [busy, setBusy] = useState('')
  const [stats, setStats] = useState({ fotos: 0, mb: null })
  const imp = useRef()
  const n = SH.reduce((a, s) => a + D.recs[s.k].length, 0)
  const who = scope === 'all' ? 'todos' : D.enc
  const base = `Levantamiento_CAPEX_${who}_${today()}`

  useEffect(() => {
    Promise.all([allPhotos().catch(() => []), usage()]).then(([ps, u]) => setStats({ fotos: ps.length, mb: u ? u.used : null }))
  }, [D])

  const run = async (label, fn) => {
    setBusy(label)
    try { await fn() } catch (e) { toast('Error: ' + (e && e.message ? e.message : 'no se pudo completar')) } finally { setBusy('') }
  }
  const excel = () => run('xlsx', async () => {
    const r = await deliver(base + '.xlsx', buildXlsx(D, scope), XLSX)
    if (r !== 'cancelled') toast('Excel listo')
  })
  const paquete = () => run('zip', async () => {
    const { bytes, nFotos } = await buildPackage(D, scope, base)
    const r = await deliver(base + '.zip', bytes, 'application/zip')
    if (r !== 'cancelled') toast(`Paquete listo: Excel + ${nFotos} foto(s) + respaldo`)
  })
  const onImport = (f) => run('imp', async () => {
    if (!f) return
    const res = await importPackage(D, f)
    setD(res.D)
    toast(`Importado: ${res.n} ficha(s) nuevas o actualizadas y ${res.nFotos} foto(s)`)
    imp.current.value = ''
  })

  return (
    <>
      <h2>Exportar y respaldar</h2>
      <p className="m">
        {n} fichas y {stats.fotos} fotos guardadas en este equipo{stats.mb != null ? ` (${fmtMB(stats.mb)} usados)` : ''}.
        {!saveOk && <b className="red"> Error al guardar: exporta un paquete ahora.</b>}
      </p>
      <div className="chips">
        <button className="chip" aria-pressed={scope === 'mine'} onClick={() => setScope('mine')}>Solo {D.enc}</button>
        <button className="chip" aria-pressed={scope === 'all'} onClick={() => setScope('all')}>Todos los campamentos</button>
      </div>

      <div className="card">
        <b>Paquete completo (.zip)</b>
        <p className="m">Recomendado al terminar cada visita. Incluye el Excel, la carpeta <b>Fotos</b> con una subcarpeta por campamento (fotos ya nombradas) y un respaldo de datos para importar en otro equipo.</p>
        <button className="btn acc wide" disabled={!!busy} onClick={paquete}>{busy === 'zip' ? 'Preparando…' : 'Descargar paquete'}</button>
      </div>

      <div className="card">
        <b>Solo Excel (.xlsx)</b>
        <p className="m">Mismas hojas, columnas y filas que la plantilla CAPEX_nov_2026 (encabezados en la fila 3, datos desde la fila 4). Los campos calculados salen como valores: al pegar en la plantilla, pega solo las columnas azules.</p>
        <button className="btn wide" disabled={!!busy} onClick={excel}>{busy === 'xlsx' ? 'Preparando…' : 'Descargar Excel'}</button>
      </div>

      <div className="card">
        <b>Importar / unir datos</b>
        <p className="m">Carga un paquete .zip exportado por esta app (tuyo o de otro encargado). De cada ficha se conserva la versión más reciente y se agregan sus fotos.</p>
        <button className="btn ghost wide" disabled={!!busy} onClick={() => imp.current.click()}>{busy === 'imp' ? 'Importando…' : 'Elegir archivo .zip'}</button>
        <input ref={imp} type="file" accept=".zip,.json,application/zip,application/json" hidden onChange={(e) => onImport(e.target.files[0])} />
      </div>

      <InstallHint installEvt={installEvt} setInstallEvt={setInstallEvt} />
      <p className="note">Los datos viven solo en este equipo hasta que los exportes. No borres los datos del navegador ni desinstales la app sin descargar antes el paquete.</p>
      <p className="ver">Versión beta 0.3 · funciona sin internet</p>
    </>
  )
}
