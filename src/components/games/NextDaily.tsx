import { useEffect, useState } from 'react'

const day = (t: number) => new Date(t).toDateString()

/** Countdown to the next daily puzzle (local midnight); once it is out, a button loads it. */
export default function NextDaily() {
  const [start] = useState(Date.now)
  const [now, setNow] = useState(start)
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])

  if (day(now) !== day(start))
    return (
      <button
        type="button"
        onClick={() => location.reload()}
        className="px-4 py-2 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 transition-colors"
      >
        ✨ New puzzle is out!
      </button>
    )
  const s = Math.max(
    0,
    Math.ceil((new Date(start).setHours(24, 0, 0, 0) - now) / 1000)
  )
  const hms = [s / 3600, (s / 60) % 60, s % 60]
    .map((x) => String(Math.floor(x)).padStart(2, '0'))
    .join(':')
  return (
    <span className="inline-flex items-center whitespace-nowrap rounded-lg bg-gray-100 px-3 py-2 text-sm text-gray-600">
      ⏳ Next puzzle in&nbsp;
      <b className="tabular-nums text-gray-900">{hms}</b>
    </span>
  )
}
