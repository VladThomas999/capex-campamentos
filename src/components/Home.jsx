import { ENC } from '../lib/schema.js'
import { calc, resumen, N0 } from '../lib/calc.js'
import { fmtD } from '../lib/files.js'
import InstallHint from './InstallHint.jsx'

export default function Home({ D, mutate, go, onAddCamp, installEvt, setInstallEvt }) {
  const cs = D.order.filter((c) => D.camps[c] && (D.all || D.camps[c].B === D.enc))
  return (
    <>
      <div className="hero">
        <img src="/logo-full.png" alt="Recolección de datos" />
        <p>Levantamiento de infraestructura de campamentos · Plan CAPEX</p>
      </div>
      <h2>Campamentos a levantar</h2>
      <p className="m">Los datos y las fotos se guardan en este equipo y funcionan sin internet. Exporta al terminar cada visita.</p>
      <InstallHint installEvt={installEvt} setInstallEvt={setInstallEvt} compact />
      <div className="chips">
        {ENC.map((e) => (
          <button key={e} className="chip" aria-pressed={!D.all && D.enc === e} onClick={() => mutate((n) => { n.enc = e; n.all = false })}>{e}</button>
        ))}
        <button className="chip" aria-pressed={D.all} onClick={() => mutate((n) => { n.all = !n.all })}>Todos</button>
      </div>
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
