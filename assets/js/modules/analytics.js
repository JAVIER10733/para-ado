/**
 * ============================================================
 *  ANALYTICS — trackeo de clicks con timestamps
 *  Storage: localStorage['link-clicks'] = { [id]: { count, last, history: [ts,...] } }
 * ============================================================
 */
const KEY = 'link-clicks';

function read() {
  const raw = JSON.parse(localStorage.getItem(KEY) || '{}');
  const out = {};
  for (const [id, val] of Object.entries(raw)) {
    // Migración: formato viejo (número) → nuevo (objeto)
    if (typeof val === 'number') {
      out[id] = { count: val, last: Date.now(), history: Array(val).fill(Date.now()) };
    } else {
      out[id] = { count: val.count || 0, last: val.last || 0, history: val.history || [] };
    }
  }
  return out;
}

function write(data) {
  localStorage.setItem(KEY, JSON.stringify(data));
}

export function trackClick(linkId) {
  if (!linkId) return;
  const data = read();
  const now = Date.now();
  if (!data[linkId]) data[linkId] = { count: 0, last: 0, history: [] };
  data[linkId].count += 1;
  data[linkId].last = now;
  data[linkId].history.push(now);
  // Limitar historial a 1000 por link (evita llenar storage)
  if (data[linkId].history.length > 1000) {
    data[linkId].history = data[linkId].history.slice(-1000);
  }
  write(data);
  console.log(`📊 [Analytics] ${linkId} → total: ${data[linkId].count}`);
}

/* ============================================================
   HELPERS PARA EL PANEL DE STATS
   ============================================================ */
export function getStats() {
  const data = read();
  const ids = Object.keys(data);
  const total = ids.reduce((s, id) => s + data[id].count, 0);
  const top = [...ids].sort((a, b) => data[b].count - data[a].count)[0] || '—';

  // Heatmap últimos 7 días
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - (6 - i));
    const start = d.getTime();
    const end = start + 86400000;
    let count = 0;
    ids.forEach((id) => {
      data[id].history.forEach((ts) => {
        if (ts >= start && ts < end) count++;
      });
    });
    return { date: d, count };
  });

  return { data, total, top, days, links: ids.length };
}

export function resetStats() {
  localStorage.removeItem(KEY);
}

// Debug global
window.getLinkStats = () => {
  const s = getStats();
  console.table(s.data);
  return s;
};