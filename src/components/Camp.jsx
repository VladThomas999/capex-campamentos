import { SH, costCol, fotCol } from '../lib/schema.js'
import { calc, resumen, status, recLabel, N0 } from '../lib/calc.js'

function Kpi({ t, v, bad }) {
  return (
    <div className={'kpi ' + (bad === true ? 'bad' : bad === false ? 'ok' : '')}>
      {t}<b>{v === '' || v == null ? '—' : v}</b>
    </div>
  )
}

export default function Camp({ D, camp, go, addRecord }) {
  const dg = D.camps[camp]
  if (!dg) return <p className="m">Campamento no encontrado.</p>
  const o = resumen(camp, D)
  const cd = calc('DG', dg, D.camps)
  return (
    <>
      <h2>{camp}</h2>
      <p className="m">Encargado: {dg.B}{dg.D ? ' · Adm.: ' + dg.D : ''}</p>
      <div className="card">
        <div className="sec">
          <div>
            <b>Datos generales</b>
            <small className="mut">{dg.C ? `Pernocta: ${dg.C} · ${N0(cd.Q)} personas (${N0(cd.O)} H / ${N0(cd.P)} M)` : 'Empieza aquí: población y comensales'}</small>
          </div>
          <button className="btn sm" onClick={() => go({ v: 'datos', camp })}>{dg.C ? 'Editar' : 'Llenar'}</button>
        </div>
        {dg.C === 'No' && <p className="note">Marcado sin campamento con pernocta: no hace falta levantar el resto.</p>}
        <div className="gap">
          <Kpi t="Déficit de plazas" v={o.def} bad={o.def > 0 ? true : o.hasDor ? false : null} />
          <Kpi t="Artefactos sanitarios faltantes" v={o.ssh} bad={o.ssh > 0 ? true : o.hasSsh ? false : null} />
          <Kpi t="Puestos de comedor faltantes" v={o.com} bad={o.com > 0 ? true : o.com === 0 ? false : null} />
          <Kpi t="Autonomía de agua (días)" v={o.aut} bad={o.aut !== '' && o.aut < 2 ? true : null} />
          <Kpi t="Baterías mixtas" v={o.mix} bad={o.mix > 0 ? true : null} />
          <Kpi t="CAPEX estimado (USD)" v={o.capex ? o.capex.toLocaleString('es-EC') : ''} />
        </div>
      </div>
      {SH.map((s) => {
        const rs = D.recs[s.k].filter((r) => r.B === camp)
        return (
          <div className="card" key={s.k}>
            <div className="sec">
              <b>{s.n} <span className="mut n">({rs.length})</span></b>
              <button className="btn sm acc" onClick={() => addRecord(s.k, camp)}>+ Agregar</button>
            </div>
            {rs.map((r) => {
              const [cl, tx] = status(s.k, r, D.camps)
              const l = recLabel(s.k, r)
              const nf = String(r[fotCol(s.k)] || '').split(/[,;]\s*/).filter(Boolean).length
              const cost = N0(r[costCol(s.k)])
              return (
                <div className="rec" key={r._id} onClick={() => go({ v: 'ficha', camp, k: s.k, id: r._id })}>
                  <div>
                    <b>{r._id}</b> {l.t}
                    <small>{[l.m, nf ? `${nf} foto(s)` : '', cost ? 'USD ' + cost.toLocaleString('es-EC') : ''].filter(Boolean).join(' · ')}</small>
                  </div>
                  {tx && <span className={'tag ' + cl}>{tx}</span>}
                </div>
              )
            })}
          </div>
        )
      })}
    </>
  )
}
