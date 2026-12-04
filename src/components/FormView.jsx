import { DG, SHK, LS, BADV, ADMIN } from '../lib/schema.js'
import { calc } from '../lib/calc.js'
import PhotoField from './PhotoField.jsx'

const RED = ['No', 'No cumple', 'Crítico']
const GREEN = ['Sí', 'Cumple', 'Sin observaciones']

function Seg({ c, opts, value, onChange, label }) {
  return (
    <div className="seg" role="radiogroup" aria-label={label}>
      {opts.map((o) => (
        <button key={o} type="button" data-v={o} aria-pressed={value === o} onClick={() => onChange(c, value === o ? '' : o)}>{o}</button>
      ))}
    </div>
  )
}

export default function FormView({ D, k, r, id, update, toast, onDone, onCopy, onDup, onDelete, setDialog }) {
  const S = k === 'DG' ? DG : SHK[k]
  const o = calc(k, r, D.camps)
  const set = (c, v) => update(k, id, c, v)
  const sections = []
  let cur = null
  S.cols.forEach((col) => {
    if (col[0] === '#') { cur = { title: col[1], cols: [] }; sections.push(cur) } else cur.cols.push(col)
  })

  const gps = () => {
    if (!navigator.geolocation) return toast('GPS no disponible en este equipo')
    toast('Buscando ubicación…')
    navigator.geolocation.getCurrentPosition(
      (p) => { set('G', p.coords.latitude.toFixed(6) + ', ' + p.coords.longitude.toFixed(6)); toast('Ubicación registrada') },
      () => toast('No se pudo leer el GPS. Revisa el permiso de ubicación o escribe las coordenadas.'),
      { enableHighAccuracy: true, timeout: 20000 }
    )
  }

  const field = ([c, l, t]) => {
    const v = r[c] ?? ''
    const fid = 'f_' + c
    // Administrador del campamento: fijo (solo lectura) si el campamento está en la lista ADMIN
    const adm = k === 'DG' && c === 'D' && ADMIN[id]
    if (t === 'id' || t === 'ro' || t === 'camp' || adm) {
      return <div className="f" key={c}><span className="lbl">{l}</span><div className="calc">{t === 'id' ? r._id : adm || v}</div></div>
    }
    if (t === 'c') {
      const cv = o[c]
      return (
        <div className="f" key={c}>
          <span className="lbl">{l} <small className="mut n">· calculado</small></span>
          <div id={fid} className={'calc' + (RED.includes(cv) ? ' no' : GREEN.includes(cv) ? ' si' : '')}>{cv === '' || cv == null ? '—' : String(cv)}</div>
        </div>
      )
    }
    if (t === 'fot') {
      return <div className="f" key={c}><span className="lbl">{l}</span><PhotoField k={k} r={r} col={c} set={set} toast={toast} setDialog={setDialog} /></div>
    }
    let input
    if (t.startsWith('Lst')) {
      input = BADV[t]
        ? <Seg c={c} opts={LS[t]} value={v} onChange={set} label={l} />
        : (
          <select id={fid} value={v} onChange={(e) => set(c, e.target.value)}>
            <option value=""></option>
            {LS[t].map((x) => <option key={x}>{x}</option>)}
          </select>
        )
    } else if (t === 'n') {
      input = <input id={fid} type="text" inputMode="decimal" autoComplete="off" value={v} onChange={(e) => set(c, e.target.value.replace(/[^0-9.,-]/g, ''))} />
    } else if (t === 'd') {
      input = <input id={fid} type="date" value={v} onChange={(e) => set(c, e.target.value)} />
    } else if (t === 'ta') {
      input = <textarea id={fid} value={v} onChange={(e) => set(c, e.target.value)} />
    } else if (t === 'gps') {
      input = (
        <div className="inl">
          <input id={fid} value={v} placeholder="-2.123456, -79.876543" onChange={(e) => set(c, e.target.value)} />
          <button type="button" className="btn sm ghost" onClick={gps}>GPS</button>
        </div>
      )
    } else {
      input = <input id={fid} value={v} onChange={(e) => set(c, e.target.value)} />
    }
    return <div className="f" key={c}><label className="lbl" htmlFor={fid}>{l}</label>{input}</div>
  }

  return (
    <>
      <h2>{k === 'DG' ? 'Datos generales' : r._id}</h2>
      <p className="m">{S.d}</p>
      {k !== 'DG' && (
        <div className="tools">
          {D.recs[k].length > 1 && <button className="btn sm ghost" onClick={onCopy}>Copiar datos de otra ficha</button>}
          <button className="btn sm ghost" onClick={onDup}>Duplicar esta ficha</button>
        </div>
      )}
      {sections.map((s) => (
        <section key={s.title}>
          <h3>{s.title}</h3>
          <div className="card">{s.cols.map(field)}</div>
        </section>
      ))}
      {k !== 'DG' && <button className="btn del wide" onClick={onDelete}>Eliminar esta ficha</button>}
      <div className="bar"><button className="btn" onClick={onDone}>Listo · guardado</button></div>
    </>
  )
}
