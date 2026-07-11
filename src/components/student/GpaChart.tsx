'use client'

type Point = { label: string; value: number }

type Props = {
  points: Point[]
  height?: number
}

export default function GpaChart({ points, height = 90 }: Props) {
  if (points.length === 0) {
    return (
      <div
        className="flex flex-1 items-center justify-center rounded-[10px] bg-[#f4f6f9] text-[10px] text-[#93a0ad]"
        style={{ height }}
      >
        GPAデータなし
      </div>
    )
  }

  const min = 2.8
  const max = 4.0
  const width = 100
  const pad = 8

  const coords = points.map((p, i) => {
    const x = pad + (i / Math.max(points.length - 1, 1)) * (width - pad * 2)
    const y = height - pad - ((p.value - min) / (max - min)) * (height - pad * 2)
    return { x, y, ...p }
  })

  const line = coords.map((c) => `${c.x},${c.y}`).join(' ')
  const area = `${coords[0]?.x ?? pad},${height - pad} ${line} ${coords[coords.length - 1]?.x ?? width - pad},${height - pad}`

  return (
    <div className="relative flex-1" style={{ height }}>
      <svg viewBox={`0 0 ${width} ${height}`} className="h-full w-full" preserveAspectRatio="none">
        <polygon points={area} fill="rgba(230,57,80,0.08)" />
        <polyline
          points={line}
          fill="none"
          stroke="#e63950"
          strokeWidth="2.5"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        {coords.map((c) => (
          <circle key={c.label} cx={c.x} cy={c.y} r="2.5" fill="#e63950" />
        ))}
      </svg>
    </div>
  )
}
