
function StatusBadge({ status }) {

  const className = 'badge badge-' + String(status).toLowerCase().replace(/ /g, '-')
  return <span className={className}>{status}</span>
}

export default StatusBadge
