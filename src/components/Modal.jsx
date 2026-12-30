export default function Modal({ title, subtitle, onClose, children }) {
  return (
    <div className="shade" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2>{title}</h2>
        {subtitle && <p>{subtitle}</p>}
        {children}
      </div>
    </div>
  )
}
