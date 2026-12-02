import { useEffect, useRef, useState } from 'react'

export function Confirm({ text, yes = 'Aceptar', onYes, onClose }) {
  return (
    <div className="modal" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="card">
        <p>{text}</p>
        <div className="inl">
          <button className="btn ghost" onClick={onClose}>Cancelar</button>
          <button className="btn del" onClick={onYes}>{yes}</button>
        </div>
      </div>
    </div>
  )
}

export function Ask({ text, yes = 'Aceptar', onYes, onClose }) {
  const [v, setV] = useState('')
  const ref = useRef()
  useEffect(() => { ref.current && ref.current.focus() }, [])
  return (
    <div className="modal" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <form className="card" onSubmit={(e) => { e.preventDefault(); onYes(v) }}>
        <label className="lbl" htmlFor="askI">{text}</label>
        <input id="askI" ref={ref} value={v} onChange={(e) => setV(e.target.value)} />
        <div className="inl" style={{ marginTop: 12 }}>
          <button type="button" className="btn ghost" onClick={onClose}>Cancelar</button>
          <button type="submit" className="btn">{yes}</button>
        </div>
      </form>
    </div>
  )
}
