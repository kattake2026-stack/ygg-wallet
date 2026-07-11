'use client'

type Props = {
  curriculum: number[]
  stretch?: number[]
  showStretch?: boolean
  size?: number
}

const LABELS = [
  '専門知識の深化',
  '研究遂行能力',
  '論理的思考・発信力',
  '社会との接続',
  '倫理観・自律性',
]

export default function RadarChart({
  curriculum,
  stretch,
  showStretch = true,
  size = 220,
}: Props) {
  const min = 40
  const max = 100
  const center = size / 2
  const radius = size * 0.36

  function point(value: number, index: number, total: number) {
    const angle = (Math.PI * 2 * index) / total - Math.PI / 2
    const r = ((value - min) / (max - min)) * radius
    return {
      x: center + r * Math.cos(angle),
      y: center + r * Math.sin(angle),
    }
  }

  function polygon(values: number[]) {
    return values
      .map((v, i) => {
        const p = point(v, i, values.length)
        return `${p.x},${p.y}`
      })
      .join(' ')
  }

  const gridLevels = [40, 60, 80, 100]

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      className="h-[220px] w-full max-w-[280px]"
      aria-hidden="true"
    >
      {gridLevels.map((level) => (
        <polygon
          key={level}
          points={polygon(Array(LABELS.length).fill(level))}
          fill="none"
          stroke="rgba(20,40,70,0.08)"
          strokeWidth="1"
        />
      ))}

      {LABELS.map((_, i) => {
        const p = point(max, i, LABELS.length)
        return (
          <line
            key={i}
            x1={center}
            y1={center}
            x2={p.x}
            y2={p.y}
            stroke="rgba(20,40,70,0.08)"
            strokeWidth="1"
          />
        )
      })}

      <polygon
        points={polygon(curriculum)}
        fill="rgba(24,95,165,0.1)"
        stroke="#185FA5"
        strokeWidth="2"
      />
      {curriculum.map((v, i) => {
        const p = point(v, i, curriculum.length)
        return <circle key={`c-${i}`} cx={p.x} cy={p.y} r="3" fill="#185FA5" />
      })}

      {showStretch && stretch && (
        <>
          <polygon
            points={polygon(stretch)}
            fill="rgba(42,157,111,0.12)"
            stroke="#2a9d6f"
            strokeWidth="2"
            strokeDasharray="4 3"
          />
          {stretch.map((v, i) => {
            const p = point(v, i, stretch.length)
            return <circle key={`s-${i}`} cx={p.x} cy={p.y} r="3" fill="#2a9d6f" />
          })}
        </>
      )}

      {LABELS.map((label, i) => {
        const p = point(max + 8, i, LABELS.length)
        return (
          <text
            key={label}
            x={p.x}
            y={p.y}
            textAnchor="middle"
            dominantBaseline="middle"
            className="fill-[#566270] text-[9px]"
          >
            {label.length > 7 ? label.slice(0, 7) : label}
          </text>
        )
      })}
    </svg>
  )
}
