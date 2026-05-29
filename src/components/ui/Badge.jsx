export default function Badge({ type = 'status', value }) {
  if (!value) return null;
  const key = type === 'status' ? value.toLowerCase() : value.toLowerCase();
  const cls = type === 'status' ? `badge badge-${key}` : `badge badge-${key}`;
  return <span className={cls}>{value}</span>;
}
