import { PUBLISHER_PLATFORMS_LABELS, PublisherPlatform } from '@/features/facebook/types'
import { useEffect, useRef } from 'react'
import { PlacementPayload, PositionFieldName } from './FacebookAdvertiseDestination'

interface PlatformSectionProps {
  platform: PublisherPlatform
  options: readonly { value: string; label: string }[]
  targeting: PlacementPayload
  patch: (v: { targeting: PlacementPayload }) => void
}

function getFieldName<P extends PublisherPlatform>(platform: P): PositionFieldName[P] {
  switch (platform) {
    case PublisherPlatform.FACEBOOK:
      return 'facebook_positions' as PositionFieldName[P]
    case PublisherPlatform.INSTAGRAM:
      return 'instagram_positions' as PositionFieldName[P]
    case PublisherPlatform.MESSENGER:
      return 'messenger_positions' as PositionFieldName[P]
    case PublisherPlatform.AUDIENCE_NETWORK:
      return 'audience_network_positions' as PositionFieldName[P]
    case PublisherPlatform.THREADS:
      return 'threads' as PositionFieldName[P]
  }
}

export function PlatformSection({ platform, options, targeting, patch }: PlatformSectionProps) {
  const field = getFieldName(platform)
  const selected = (targeting[field] ?? []) as string[]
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
    <section className="border border-line rounded-md p-3">
      {/* Checkbox nền tảng */}
      <label className="flex items-center gap-2 mb-2 font-medium">
        <input
          ref={ref}
          type="checkbox"
          checked={allChecked && !noneChecked}
          onChange={togglePlatform}
        />
        {PUBLISHER_PLATFORMS_LABELS[platform]}
        <span className="ml-auto text-xs text-zinc-500">
          {selected.length}/{allValues.length}
        </span>
      </label>

      {/* Danh sách vị trí */}
      <ul className="space-y-1">
        {options.map((o) => {
          const checked = selected.includes(o.value)
          return (
            <li key={o.value}>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={checked} onChange={() => togglePosition(o.value)} />
                <span>{o.label}</span>
                <span className="ml-auto text-[11px] text-zinc-500">{o.value}</span>
              </label>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
