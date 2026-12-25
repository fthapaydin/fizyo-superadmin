export const formatDate = (v, options = { day: 'numeric', month: 'short', year: 'numeric' }) => (v ? new Date(v).toLocaleDateString('tr-TR', options) : '');
export const formatDateTime = (v) => (v ? new Date(v).toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '');
export const formatNumber = (v) => Number(v || 0).toLocaleString('tr-TR');

/** "bugün", "3 gün önce" */
export function daysAgo(v) {
  if (!v) return '';
  const day = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((day(new Date()) - day(new Date(v))) / 86400000);
  if (days <= 0) return 'bugün';
  return days === 1 ? 'dün' : `${days} gün önce`;
}
