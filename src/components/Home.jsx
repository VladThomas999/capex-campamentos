import { useState } from 'react'
import { calc, resumen, N0 } from '../lib/calc.js'
import { fmtD } from '../lib/files.js'
import InstallHint from './InstallHint.jsx'

// Quita tildes y pasa a minúsculas para buscar sin importar cómo se escriba (ej. "peñafiel" = "PENAFIEL")
const norm = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()

export default function Home({ D, go, onAddCamp, installEvt, setInstallEvt }) {
  const [q, setQ] = useState('')
  // Todos los campamentos, en orden alfabético (ya no se filtra por encargado)
  const all = D.order.filter((c) => D.camps[c]).sort((a, b) => a.localeCompare(b, 'es', { numeric: true }))
  const cs = q.trim() ? all.filter((c) => norm(c).includes(norm(q))) : all
  return (
    <>
      <div className="hero">
        <img src="/logo-full.png" alt="Recolección de datos" />
      </div>
      <h2>Campamentos a levantar</h2>
      <p className="m">Los datos se guardan en este equipo y funcionan sin internet. Exporta al terminar cada visita.</p>
      <InstallHint installEvt={installEvt} setInstallEvt={setInstallEvt} compact />
      <input type="search" className="buscar" placeholder="Buscar campamento…" aria-label="Buscar campamento" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" />
      {q.trim() && !cs.length && <p className="m">Ningún campamento coincide con «{q.trim()}».</p>}
      {cs.map((c) => {
        const dg = D.camps[c]
        const o = resumen(c, D)
        const no = dg.C === 'No'
        const p = no ? 100 : Math.round((o.av / 7) * 100)
        return (
          <button key={c} className="card camp" onClick={() => go({ v: 'campamento', camp: c })}>
            <div className="ring" style={{ '--p': p }}><i>{no ? 'N/A' : `${o.av}/7`}</i></div>
            <div>
              <b>{c}</b>
              <span>{no ? 'Sin campamento con pernocta' : dg.C === 'Sí' ? `${N0(calc('DG', dg, D.camps).Q)} personas · ${dg.E ? fmtD(dg.E) : 'sin fecha'}` : 'Pendiente: confirmar si tiene campamento'}</span>
              <div>
                {o.crit > 0 && <span className="tag t-r">{o.crit} crítico(s)</span>}
                {o.dorNo > 0 && <span className="tag t-r">{o.dorNo} dorm. no cumple</span>}
                {o.capex > 0 && <span className="tag">USD {o.capex.toLocaleString('es-EC')}</span>}
              </div>
            </div>
          </button>
        )
      })}
      <button className="btn ghost wide" onClick={onAddCamp}>+ Agregar campamento</button>
    </>
  )
}
