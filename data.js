import dayjs from 'dayjs'

// Normalize different key spellings and compute hour bucket
export function normalizeEvents(arr) {
  const out = []
  for (let i = 0; i < arr.length; i++) {
    const r = arr[i] || {}
    const id = (r.id ?? `e${i}`).toString()
    const ts = toEpochMs(r.ts ?? r.time ?? r.timestamp)
    const lat = num(r.lat ?? r.latitude)
    const lon = num(r.lon ?? r.longitude)
    if (!isFinite(ts) || !isFinite(lat) || !isFinite(lon)) continue

    const type = String(r.type ?? r.eventType ?? 'unknown').trim().toLowerCase()
    let severity = Math.round(num(r.severity ?? r.score ?? 3))
    if (!isFinite(severity)) severity = 3
    severity = Math.max(1, Math.min(5, severity))

    // new fields
    const deviceId = r.deviceId ?? r.device ?? undefined
    const deviceType = r.deviceType ? String(r.deviceType) : undefined
    const region = r.region ? String(r.region) : undefined
    const status = r.status ? String(r.status) : undefined
    const tags = toTagArray(r.tags)

    out.push({
      id, ts, type, severity, lat, lon,
      deviceId, deviceType, region, status, tags,
      hasMedia: typeof r.hasMedia === 'boolean' ? r.hasMedia : undefined,
      hour: dayjs(ts).startOf('hour').toISOString()
    })
  }
  return out
}

function toTagArray(v) {
  if (!v) return []
  if (Array.isArray(v)) return v.map(String).map(s => s.trim()).filter(Boolean)
  // accept comma-separated string too
  return String(v).split(',').map(s => s.trim()).filter(Boolean)
}

function toEpochMs(v) {
  if (typeof v === 'number') return v
  if (typeof v === 'string') { const t = Date.parse(v); return isFinite(t) ? t : NaN }
  return NaN
}
function num(v) { return Number(v) }

// Haversine distance in meters (no external libs)
function haversineMeters(a, b) {
  const toRad = d => (d * Math.PI) / 180
  const R = 6371000
  const dLat = toRad(b.lat - a.lat)
  const dLon = toRad(b.lon - a.lon)
  const s1 = Math.sin(dLat/2) ** 2
  const s2 = Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon/2) ** 2
  return 2 * R * Math.asin(Math.sqrt(s1 + s2))
}

// Spatial-temporal de-dup: same type within M meters & T minutes
export function dedupEvents(events, { meters = 30, minutes = 5 } = {}) {
  const sorted = [...events].sort((a, b) => a.ts - b.ts)
  const out = []
  let startIdx = 0
  const windowMs = minutes * 60 * 1000

  for (let i = 0; i < sorted.length; i++) {
    const e = sorted[i]
    while (startIdx < i && sorted[startIdx].ts < e.ts - windowMs) startIdx++
    let dup = false
    for (let j = i - 1; j >= startIdx; j--) {
      const o = sorted[j]
      if (o.type !== e.type) continue
      if (haversineMeters({ lat: o.lat, lon: o.lon }, { lat: e.lat, lon: e.lon }) <= meters) { dup = true; break }
    }
    if (!dup) out.push(e)
  }
  return out
}

// Group → hourly counts
export function hourlySeries(events) {
  const map = new Map()
  for (const e of events) {
    const h = e.hour || dayjs(e.ts).startOf('hour').toISOString()
    map.set(h, (map.get(h) ?? 0) + 1)
  }
  return [...map.entries()].sort((a, b) => a[0] < b[0] ? -1 : 1).map(([hour, count]) => ({ hour, count }))
}

// Z-score anomalies
export function zScoreSeries(series, thresh = 2.5) {
  const counts = series.map(s => s.count)
  const mean = counts.reduce((a, b) => a + b, 0) / Math.max(1, counts.length)
  const variance = counts.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(1, counts.length)
  const std = Math.sqrt(variance) || 1
  return series.map(s => {
    const z = (s.count - mean) / std
    return { ...s, z, isAnomaly: z >= thresh }
  })
}
