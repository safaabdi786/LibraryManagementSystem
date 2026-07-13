export default function ConfirmButton({ onConfirm, children, className = 'btn-danger', message = 'Are you sure?' }) {
  return <button type="button" className={className} onClick={() => window.confirm(message) && onConfirm()}>{children}</button>
}
