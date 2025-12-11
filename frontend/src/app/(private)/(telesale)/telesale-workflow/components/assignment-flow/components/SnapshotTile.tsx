"use client"

type SnapshotTileProps = {
  label: string
  value: number
}

export default function SnapshotTile({ label, value }: SnapshotTileProps) {
  return (
    <div className="rounded border border-line bg-slate-50 px-3 py-2">
      <p className="text-[0.7rem] uppercase tracking-wide text-slate-500 font-semibold">
        {label}
      </p>
      <p className="text-xl font-bold text-slate-800">{value}</p>
    </div>
  )
}

