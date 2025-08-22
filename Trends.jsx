import React from 'react'
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts'

export default function Trends({ data }) {
  if (!data || data.length === 0) return <div style={{ padding: 12 }}>No data</div>

  const [yMin, yMax] = React.useMemo(() => {
    let min = Math.min(...data.map(s => s.count))
    let max = Math.max(...data.map(s => s.count))
    if (!isFinite(min) || !isFinite(max)) { min = 0; max = 1 }
    if (min === max) { min = 0; max = max + 1 }
    return [min, max]
  }, [data])

  return (
    <div style={{ width: '100%', height: '100%' }}>
      <ResponsiveContainer>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="hour" tickFormatter={t => t.slice(11, 16)} />
          <YAxis domain={[yMin, yMax]} allowDecimals={false} />
          <Tooltip />
          <Line type="monotone" dataKey="count" strokeWidth={2} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
