// "Ver tabla": vista de solo lectura de las hojas del Excel CAPEX_DE_CAMPAMENTOS,
// con los mismos encabezados y letras de columna. Nada se edita aquí: los datos
// salen del levantamiento. Arriba, el botón para descargar el Excel.
import { useMemo, useState } from 'react'
import { DG, SH, EXCLUIDOS, withAdmin, recCode, recOrder } from '../lib/schema.js'
import { calc } from '../lib/calc.js'
import { buildXlsx } from '../lib/exporter.js'
import { deliver, today } from '../lib/files.js'

const XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
const HOJAS = [{ k: 'DG', n: 'Datos generales', S: DG }, ...SH.map((s) => ({ k: s.k, n: s.n, S: s }))]
const MALO = ['No', 'No cumple', 'Crítico', 'Malo', 'Con observaciones']
const BUENO = ['Cumple', 'Sin observaciones']

function show(t, v) {
  if (v === '' || v == null) return ''
  if (t === 'd') {
    const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(String(v))
    return m ? `${m[3]}/${m[2]}/${m[1]}` : String(v)
  }
  if (typeof v === 'number') return String(Math.round(v * 100) / 100).replace('.', ',')
  return String(v)
}

export default function TableView({ D, toast }) {
  const [hoja, setHoja] = useState('DG')
  const [camp, setCamp] = useState('')
  const [busy, setBusy] = useState(false)
  const H = HOJAS.find((h) => h.k === hoja)
  const cols = H.S.cols.filter((c) => c[0] !== '#')
  const ord = (c) => D.order.indexOf(c)
  const camps = D.order.filter((c) => D.camps[c] && !EXCLUIDOS.includes(c))

  const rows = useMemo(() => {
    if (hoja === 'DG') return camps.filter((c) => !camp || c === camp).map((c) => withAdmin(c, D.camps[c]))
    return D.recs[hoja].filter((r) => (!camp || r.B === camp))
      .sort((a, b) => ord(a.B) - ord(b.B) || recOrder(a, b))
  }, [D, hoja, camp])

  const excel = async () => {
    setBusy(true)
    try {
      const r = await deliver(`Levantamiento_CAPEX_todos_${today()}.xlsx`, await buildXlsx(D, 'all'), XLSX)
      if (r !== 'cancelled') toast('Excel listo')
    } catch (e) {
      toast('Error: ' + (e && e.message ? e.message : 'no se pudo crear el Excel'))
    } finally { setBusy(false) }
  }

  return (
    <div className="tv">
      <div className="tv-top">
        <div>
          <h2>Ver tabla</h2>
          <p className="m">Solo lectura: se actualiza sola con el levantamiento. Para cambiar un dato, edita la ficha.</p>
        </div>
        <button className="btn acc dl" disabled={busy} onClick={excel} aria-label="Descargar Excel de todos los campamentos" title="Descargar Excel">
          <span aria-hidden="true">⬇</span> {busy ? 'Preparando…' : 'Excel'}
        </button>
      </div>

      <div className="tv-tabs" role="tablist" aria-label="Hojas del Excel">
        {HOJAS.map((h) => {
          const n = h.k === 'DG' ? camps.length : D.recs[h.k].length
          return (
            <button key={h.k} role="tab" className="chip" aria-pressed={hoja === h.k} aria-selected={hoja === h.k} onClick={() => setHoja(h.k)}>
              {h.n} <span className="tv-n">{n}</span>
            </button>
          )
        })}
      </div>

      <label className="tv-filter">
        <span>Campamento</span>
        <select value={camp} onChange={(e) => setCamp(e.target.value)}>
          <option value="">Todos</option>
          {camps.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </label>
      <p className="m tv-count">{rows.length} fila(s) · desliza la tabla hacia los lados para ver todas las columnas</p>

      <div className="tv-wrap" tabIndex={0} aria-label={'Tabla ' + H.n}>
        <table className="xl">
          <thead>
            <tr>
              {cols.map(([c, l, t, L]) => (
                <th key={c} className={t === 'c' ? 'calc' : ''}><i>{L}</i>{l}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr><td className="empty" colSpan={cols.length}>Todavía no hay datos en esta hoja.</td></tr>
            )}
            {rows.map((r, i) => {
              const o = calc(hoja, r, D.camps)
              return (
                <tr key={r._id || r.A || i}>
                  {cols.map(([c, , t]) => {
                    const raw = t === 'id' ? recCode(r) : t === 'c' ? o[c] : c === 'SEP' && (r.SEP === '' || r.SEP == null) ? r.R : r[c]
                    const txt = show(t, raw)
                    const cl = [t === 'c' ? 'calc' : '', MALO.includes(txt) ? 'bad' : BUENO.includes(txt) ? 'good' : '', t === 'n' || typeof raw === 'number' ? 'num' : ''].filter(Boolean).join(' ')
                    return <td key={c} className={cl}>{txt}</td>
                  })}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <p className="note">Las columnas grises se calculan solas, como en el Excel. La hoja Resumen sale en el Excel descargado.</p>
    </div>
  )
}
