'use client'

import { useEffect, useState } from 'react'

type Props = {
  value: number
  decimals?: number
  suffix?: string
  className?: string
  duration?: number
}

export default function CountUp({
  value,
  decimals = 0,
  suffix = '',
  className = '',
  duration = 620,
}: Props) {
  const [display, setDisplay] = useState(() => format(0, decimals) + suffix)

  useEffect(() => {
    const reduceMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (reduceMotion || Number.isNaN(value)) {
      setDisplay(format(value, decimals) + suffix)
      return
    }

    const start = performance.now()

    function fmt(v: number) {
      return (decimals ? v.toFixed(decimals) : String(Math.round(v))) + suffix
    }

    function step(ts: number) {
      const p = Math.min((ts - start) / duration, 1)
      const eased = 1 - Math.pow(1 - p, 3)
      setDisplay(fmt(value * eased))
      if (p < 1) requestAnimationFrame(step)
      else setDisplay(fmt(value))
    }

    requestAnimationFrame(step)
  }, [value, decimals, suffix, duration])

  return <span className={className}>{display}</span>
}

function format(v: number, decimals: number) {
  return decimals ? v.toFixed(decimals) : String(Math.round(v))
}
