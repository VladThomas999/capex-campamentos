import { useState } from 'react'
import { SH, costCol, recName, recOrder } from '../lib/schema.js'
import { calc, resumen, status, recLabel, reasons, N0 } from '../lib/calc.js'
import { planosDe } from '../lib/planos.js'
import { CampTabs } from './PlanosView.jsx'

function Kpi({ t, v, bad }) {
  return (
    <div className={'kpi ' + (bad === true ? 'bad' : bad === false ? 'ok' : '')}>
      {t}<b>{v === '' || v == null ? '—' : v}</b>
    </div>
  )
}

export default function Camp({ D, camp, go, addRecord }) {
  const [open, setOpen] = useState({}) // fichas con el motivo desplegado
  // Hojas desplegadas (se recuerda en el equipo; por defecto todas cerradas para llegar rápido a cada hoja)
  const [abiertas, setAbiertas] = useState(() => { try { return JSON.parse(localStorage.getItem('capex_hojas_abiertas') || '{}') } catch { return {} } })
  const toggleHoja = (k) => setAbiertas((a) => {
    const n = { ...a, [k]: !a[k] }
    try { localStorage.setItem('capex_hojas_abiertas', JSON.stringify(n)) } catch { /* sin almacenamiento */ }
    return n
  })
  const dg = D.camps[camp]
  if (!dg) return <p className="m">Campamento no encontrado.</p>
  const o = resumen(camp, D)
  const cd = calc('DG', dg, D.camps)
  const nPl = planosDe(camp).length
  return (
    <>
      <h2>{camp}</h2>
      <CampTabs camp={camp} tab="resumen" go={go} n={nPl} />
      <p className="m">Encargado: {dg.B}{dg.D ? ' · Adm.: ' + dg.D : ''}</p>
      <div className="card">
        <div className="sec">
          <div>
            <b>Datos generales</b>
            <small className="mut">{dg.C ? `Pernocta: ${dg.C} · ${N0(cd.Q)} personas (${N0(cd.O)} H / ${N0(cd.P)} M)` : 'Empieza aquí: población y comensales'}</small>
          </div>
          <div className="dg-acts">
            {nPl > 0 && <button className="btn sm ghost" onClick={() => go({ v: 'planos', camp })}>Ver planos ({nPl})</button>}
            <button className="btn sm" onClick={() => go({ v: 'datos', camp })}>{dg.C ? 'Editar' : 'Llenar'}</button>
          </div>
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
        const rs = D.recs[s.k].filter((r) => r.B === camp).sort(recOrder)
        const ab = !!abiertas[s.k]
        const malos = rs.filter((r) => status(s.k, r, D.camps)[0] === 't-r').length
        return (
          <div className={'card hoja' + (ab ? ' abierta' : '')} key={s.k}>
            <div className="sec">
              <button className="sec-t" aria-expanded={ab} onClick={() => toggleHoja(s.k)} disabled={!rs.length}>
                <span className="flecha" aria-hidden="true">{rs.length ? '▸' : '·'}</span>
                <b>{s.n} <span className="mut n">({rs.length})</span></b>
                {malos > 0 && <span className="tag t-r mini">{malos} {s.k === 'DOR' ? (malos > 1 ? 'no cumplen' : 'no cumple') : (malos > 1 ? 'con alerta' : 'con alerta')}</span>}
              </button>
              <button className="btn sm acc" onClick={() => { if (!ab) toggleHoja(s.k); addRecord(s.k, camp) }}>+ Agregar</button>
            </div>
            {ab && rs.map((r) => {
              const [cl, tx] = status(s.k, r, D.camps)
              const l = recLabel(s.k, r)
              const cost = N0(r[costCol(s.k)])
              const why = cl && cl !== 't-g' ? reasons(s.k, r, D.camps) : []
              return (
                <div className="rec-w" key={r._id}>
                  <div className="rec" onClick={() => go({ v: 'ficha', camp, k: s.k, id: r._id })}>
                    <div>
                      <b>{recName(r)}</b> {l.t}
                      <small>{[l.m, cost ? 'USD ' + cost.toLocaleString('es-EC') : ''].filter(Boolean).join(' · ')}</small>
                    </div>
                    {tx && (why.length && cl !== 't-g'
                      ? <button className="tagbtn" aria-expanded={!!open[r._id]} aria-label={`${tx}: ver por qué`}
                          onClick={(e) => { e.stopPropagation(); setOpen((o) => ({ ...o, [r._id]: !o[r._id] })) }}>
                          <span className={'tag ' + cl}>{tx} {open[r._id] ? '▴' : '▾'}</span>
                        </button>
                      : <span className={'tag ' + cl}>{tx}</span>)}
                  </div>
                  {open[r._id] && why.length > 0 && cl !== 't-g' && (
                    <ul className={'why ' + cl}>{why.map((w, i) => <li key={i}>{w}</li>)}</ul>
                  )}
                </div>
              )
            })}
          </div>
        )
      })}
    </>
  )
}
