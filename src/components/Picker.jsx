import { useState } from 'react'
import { SHK, recName } from '../lib/schema.js'
import { recLabel, status } from '../lib/calc.js'

// Selector de plantilla: ficha en blanco o copiar los datos de una ficha ya registrada
export default function Picker({ D, k, camp, excl, withBlank, onPick, onClose }) {
  const [q, setQ] = useState('')
  const S = SHK[k]
  const list = D.recs[k]
    .filter((r) => r._id !== excl)
    .sort((a, b) => (b.B === camp) - (a.B === camp) || (b._u || 0) - (a._u || 0))
  const ql = q.trim().toLowerCase()
  const shown = list.filter((r) => {
    if (!ql) return true
    const l = recLabel(k, r)
    return [recName(r), r.B, l.t, l.m].join(' ').toLowerCase().includes(ql)
  })
  return (
    <div className="modal" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="card pick">
        <b className="pt">{withBlank ? `Nueva ficha de ${S.n}` : 'Copiar datos a esta ficha'}</b>
        <p className="m">
          {withBlank
            ? 'Empieza en blanco o usa como plantilla una ficha que ya registraste. Se copian todos los datos excepto el código y el campamento.'
            : 'Se reemplazarán los datos de esta ficha (excepto código y campamento).'}
        </p>
        {list.length >= 6 && <input placeholder="Buscar por campamento, código o nombre" value={q} onChange={(e) => setQ(e.target.value)} />}
        {withBlank && <button className="pi blank" onClick={() => onPick(null)}>+ Ficha en blanco</button>}
        {shown.map((r) => {
          const l = recLabel(k, r)
          const [cl, tx] = status(k, r, D.camps)
          return (
            <button key={r._id} className="pi" onClick={() => onPick(r)}>
              <b>{recName(r)}</b> {l.t} {tx && <span className={'tag ' + cl}>{tx}</span>}
              <small>{r.B}{l.m ? ' · ' + l.m : ''}</small>
            </button>
          )
        })}
        {!shown.length && <p className="m">Sin coincidencias.</p>}
        <button className="btn ghost wide" onClick={onClose}>Cancelar</button>
      </div>
    </div>
  )
}
