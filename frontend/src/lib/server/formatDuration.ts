export const formatDuration = (sec?: number): string => {
  if (typeof sec !== 'number' || !isFinite(sec) || sec < 0) return 'video'

  const s = Math.floor(sec)
  if (s < 60) return `${s}s`

  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const ss = s % 60

  const pad = (n: number) => String(n).padStart(2, '0')

  // Tròn phút và chưa tới 1 giờ → “Xm”
  if (h === 0 && ss === 0) return `${m}m`

  return h > 0 ? `${h}:${pad(m)}:${pad(ss)}` : `${m}:${pad(ss)}`
}
