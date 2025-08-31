import { PUBLISHER_PLATFORMS_LABELS, PublisherPlatform } from "@/features/facebook/types"
import { useEffect, useRef } from "react"
import { PlacementPayload } from "./FacebookAdvertiseDestination"
import clsx from "clsx"

interface PlatformSectionProps {
  platform: PublisherPlatform
  options: readonly { value: string; label: string }[]
  targeting: PlacementPayload
  patch: (v: { targeting: PlacementPayload }) => void
  colSpan?: string
}

function getFieldName<P extends PublisherPlatform>(platform: P): string {
  switch (platform) {
    case PublisherPlatform.FACEBOOK:
      return "facebook_positions" as string
    case PublisherPlatform.INSTAGRAM:
      return "instagram_positions" as string
    case PublisherPlatform.MESSENGER:
      return "messenger_positions" as string
    case PublisherPlatform.AUDIENCE_NETWORK:
      return "audience_network_positions" as string
    case PublisherPlatform.THREADS:
      return "threads" as string
  }
}

export function PlatformSection({
  platform,
  options,
  targeting,
  patch,
  colSpan,
}: PlatformSectionProps) {
  const field: any = getFieldName(platform)
  const selected = ((targeting as any)[field] ?? []) as string[]
  const allValues = options.map((o) => o.value)

  const allChecked = allValues.every((v) => selected.includes(v))
  const noneChecked = selected.length === 0
  const mixed = !allChecked && !noneChecked

  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = mixed
  }, [mixed])

  const togglePlatform = () => {
    const currentPlatforms = new Set(targeting.publisher_platforms ?? [])
    if (allChecked) {
      // bỏ hết
      currentPlatforms.delete(platform)
      patch({
        targeting: { ...targeting, publisher_platforms: Array.from(currentPlatforms), [field]: [] },
      })
    } else {
      // chọn hết
      currentPlatforms.add(platform)
      patch({
        targeting: {
          ...targeting,
          publisher_platforms: Array.from(currentPlatforms),
          [field]: allValues,
        },
      })
    }
  }

  const togglePosition = (pos: string) => {
    const curPositions = new Set(selected)
    const curPlatforms = new Set(targeting.publisher_platforms ?? [])

    if (curPositions.has(pos)) {
      curPositions.delete(pos)
    } else {
      curPositions.add(pos)
    }

    if (curPositions.size > 0) curPlatforms.add(platform)
    else curPlatforms.delete(platform)

    patch({
      targeting: {
        ...targeting,
        publisher_platforms: Array.from(curPlatforms),
        [field]: Array.from(curPositions),
      },
    })
  }

  return (
    <section className={clsx("border border-line rounded-md", colSpan)}>
      {/* Checkbox nền tảng */}
      <label className="p-3 flex items-center gap-2.5 text-[0.85rem] font-bold border-b border-line cursor-pointer">
        <input
          ref={ref}
          id={platform}
          type="checkbox"
          name={platform}
          checked={allChecked && !noneChecked}
          onChange={togglePlatform}
        />
        <span className="leading-none">{PUBLISHER_PLATFORMS_LABELS[platform]}</span>
        <span className="ml-auto text-xs text-zinc-500">
          {selected.length}/{allValues.length}
        </span>
      </label>

      {/* Danh sách vị trí */}
      <ul className="py-1.5 px-1 space-y-0.5">
        {options.map((o) => {
          const checked = selected.includes(o.value)
          return (
            <li key={o.value}>
              <label className="flex items-center gap-2.5 text-[0.8rem] cursor-pointer py-2 px-2 hover:bg-slate-100 rounded-df">
                <input
                  type="checkbox"
                  checked={checked}
                  id={o.value}
                  name={o.value}
                  onChange={() => togglePosition(o.value)}
                />
                <span>{o.label}</span>
                <span className="leading-none ml-auto text-[11px] text-zinc-500">{o.value}</span>
              </label>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
