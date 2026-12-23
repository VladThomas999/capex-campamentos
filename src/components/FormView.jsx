import { useState } from 'react'
import { DG, SHK, LS, BADV, ADMIN, P, recCode, recName } from '../lib/schema.js'
import { calc, num } from '../lib/calc.js'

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

  // GPS: sin internet el celular tarda más en ubicarse, por eso se espera hasta 90 s.
  // La precisión solo se muestra en pantalla (no se guarda ni va al Excel).
  const [gpsBusy, setGpsBusy] = useState(false)
  const [gpsMsg, setGpsMsg] = useState(null) // { t: texto, bad: true si es aviso }
  const gps = () => {
    if (gpsBusy) return
    if (!navigator.geolocation) return setGpsMsg({ t: 'GPS no disponible en este equipo. Escribe las coordenadas.', bad: true })
    setGpsBusy(true)
    setGpsMsg(null)
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setGpsBusy(false)
        set('G', p.coords.latitude.toFixed(6) + ', ' + p.coords.longitude.toFixed(6))
        const acc = Math.round(p.coords.accuracy)
        setGpsMsg(acc > 50
          ? { t: `Precisión: ±${acc} m. Precisión baja: sal a un lugar abierto y vuelve a intentar`, bad: true }
          : { t: `Precisión: ±${acc} m`, bad: false })
        toast('Ubicación registrada')
      },
      (e) => {
        setGpsBusy(false)
        const t = e.code === 1 ? 'Activa el permiso de ubicación para esta app en los ajustes del celular'
          : e.code === 3 ? 'No se encontró señal GPS. Sal a un lugar abierto y vuelve a intentar'
          : 'No se pudo leer el GPS. Revisa que la ubicación del celular esté encendida y vuelve a intentar, o escribe las coordenadas'
        setGpsMsg({ t, bad: true })
      },
      { enableHighAccuracy: true, timeout: 90000, maximumAge: 0 }
    )
  }
  // Enlace a Google Maps solo si el campo tiene coordenadas válidas ("lat, lon")
  const mapsUrl = (v) => {
    const m = String(v).match(/^\s*(-?\d{1,2}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)\s*$/)
    return m ? `https://www.google.com/maps/search/?api=1&query=${m[1]},${m[2]}` : ''
  }

  const field = ([c, l, t]) => {
    const v = r[c] ?? ''
    const fid = 'f_' + c
    // Administrador del campamento: fijo (solo lectura) si el campamento está en la lista ADMIN
    const adm = k === 'DG' && c === 'D' && ADMIN[id]
    // ID de la ficha: se genera solo (abreviatura del campamento – área – número)
    if (t === 'id') {
      return (
        <div className="f" key={c}>
          <span className="lbl">{l} <small className="mut n">· automático</small></span>
          <div className="calc idv">{recCode(r)}</div>
          <div className="gpsinfo"><span className="mut">Abreviatura del campamento – área – número. Se asigna solo.</span></div>
        </div>
      )
    }
    if (t === 'ro' || t === 'camp' || adm) {
      return <div className="f" key={c}><span className="lbl">{l}</span><div className="calc">{adm || v}</div></div>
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
    // Fotos: ya no se manejan en la app (se pegan a mano en el Excel exportado)
    if (t === 'fot') return null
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
      if (k === 'DOR' && c === 'SEP') {
        // Separación entre literas: se compara al momento con el mínimo del Art. 35
        const m = num(v)
        input = (
          <>
            {input}
            <div className="gpsinfo">
              {m != null
                ? <span className={m < P.sepLit ? 'warn' : 'okm'}>{m < P.sepLit ? `✘ No cumple: mínimo ${String(P.sepLit).replace('.', ',')} m` : `✔ Cumple (mínimo ${String(P.sepLit).replace('.', ',')} m)`}</span>
                : <span className="mut">{r.R && r.R !== '' ? `Dato anterior: ${r.R}. Escribe la medida en metros.` : 'Escribe la distancia en metros. Déjalo vacío si no hay literas.'}</span>}
            </div>
          </>
        )
      }
    } else if (t === 'd') {
      input = <input id={fid} type="date" value={v} onChange={(e) => set(c, e.target.value)} />
    } else if (t === 'ta') {
      input = <textarea id={fid} value={v} onChange={(e) => set(c, e.target.value)} />
    } else if (t === 'gps') {
      const url = mapsUrl(v)
      input = (
        <>
          <div className="inl">
            <input id={fid} value={v} placeholder="-2.123456, -79.876543" onChange={(e) => { set(c, e.target.value); setGpsMsg(null) }} />
            <button type="button" className="btn sm ghost" onClick={gps} disabled={gpsBusy}>{gpsBusy ? 'Buscando señal GPS…' : 'GPS'}</button>
          </div>
          {(gpsMsg || url) && (
            <div className="gpsinfo">
              {gpsMsg && <span className={gpsMsg.bad ? 'warn' : ''}>{gpsMsg.t}</span>}
              {url && <a href={url} target="_blank" rel="noopener noreferrer">Ver en Google Maps</a>}
            </div>
          )}
        </>
      )
    } else {
      input = <input id={fid} value={v} onChange={(e) => set(c, e.target.value)} />
    }
    return <div className="f" key={c}><label className="lbl" htmlFor={fid}>{l}</label>{input}</div>
  }

  return (
    <>
      <h2>{k === 'DG' ? 'Datos generales' : recName(r)}</h2>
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
