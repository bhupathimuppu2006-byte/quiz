import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer,
  Tooltip, XAxis, YAxis,
} from 'recharts'

type WeeklyPoint = { date: string; percentage: number }
type CategoryPoint = { category: string; average: number }

const tooltipStyle = {
  background: '#17182a',
  border: '1px solid #34354e',
  borderRadius: 12,
  color: '#fff',
}

export function WeeklyPerformanceChart({ data }: { data: WeeklyPoint[] }) {
  return <ResponsiveContainer width="100%" height={220}>
    <AreaChart data={data}>
      <defs>
        <linearGradient id="scoreFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#9b7aff" stopOpacity={.38} />
          <stop offset="95%" stopColor="#9b7aff" stopOpacity={0} />
        </linearGradient>
      </defs>
      <CartesianGrid stroke="#272842" vertical={false} />
      <XAxis dataKey="date" tickFormatter={(value: string) => new Date(value).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} stroke="#777a98" tickLine={false} axisLine={false} />
      <YAxis domain={[0, 100]} stroke="#777a98" tickLine={false} axisLine={false} />
      <Tooltip contentStyle={tooltipStyle} />
      <Area type="monotone" dataKey="percentage" stroke="#ad8cff" strokeWidth={3} fill="url(#scoreFill)" />
    </AreaChart>
  </ResponsiveContainer>
}

export function CategoryPerformanceChart({ data }: { data: CategoryPoint[] }) {
  return <ResponsiveContainer width="100%" height={176}>
    <BarChart data={data} layout="vertical" margin={{ left: 3, right: 12, top: 2, bottom: 2 }}>
      <CartesianGrid stroke="#272842" horizontal={false} />
      <XAxis type="number" domain={[0, 100]} stroke="#777a98" tickLine={false} axisLine={false} tick={{ fontSize: 9 }} />
      <YAxis type="category" dataKey="category" width={104} stroke="#a5a2b8" tickLine={false} axisLine={false} tick={{ fontSize: 8 }} />
      <Tooltip contentStyle={tooltipStyle} />
      <Bar dataKey="average" name="Average score" fill="#9c7aff" radius={[0, 5, 5, 0]} barSize={9} />
    </BarChart>
  </ResponsiveContainer>
}
