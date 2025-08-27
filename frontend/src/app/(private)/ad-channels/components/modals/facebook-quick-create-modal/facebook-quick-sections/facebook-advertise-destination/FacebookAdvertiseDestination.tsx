import {
  AudienceNetworkPosition,
  COMBINE_POSITION_OPTIONS,
  DevicePlatform,
  FacebookPosition,
  InstagramPosition,
  MessengerPosition,
  PublisherPlatform,
} from '@/features/facebook/types'
import { useQuickAds } from '../../quick-ads.context'
import PlacementModeField, { PlacementMode } from './FacebookPlacementModeField'
import { PlatformSection } from './FacebookPlatformSection'

export const DEVICE_PLATFORMS = [DevicePlatform.MOBILE, DevicePlatform.DESKTOP] as const

export type PlacementPayload = {
  publisher_platforms?: PublisherPlatform[]
  facebook_positions?: FacebookPosition[]
  instagram_positions?: InstagramPosition[]
  messenger_positions?: MessengerPosition[]
  audience_network_positions?: AudienceNetworkPosition[]
  device_platforms?: DevicePlatform[]
}

export function isManualPlacements(t?: PlacementPayload): boolean {
  return Boolean(
    t?.publisher_platforms?.length ||
    t?.facebook_positions?.length ||
    t?.instagram_positions?.length ||
    t?.messenger_positions?.length ||
    t?.audience_network_positions?.length ||
    t?.device_platforms?.length,
  )
}

export function stripPlacements<T extends PlacementPayload & Record<string, any>>(
  t: T,
): Omit<T, keyof PlacementPayload> {
  const {
    publisher_platforms,
    facebook_positions,
    instagram_positions,
    messenger_positions,
    audience_network_positions,
    device_platforms,
    ...rest
  } = t
  return rest
}

// mapping platform → field
export type PositionFieldName = {
  [P in PublisherPlatform]: P extends PublisherPlatform.FACEBOOK
  ? 'facebook_positions'
  : P extends PublisherPlatform.INSTAGRAM
  ? 'instagram_positions'
  : P extends PublisherPlatform.MESSENGER
  ? 'messenger_positions'
  : 'audience_network_positions'
}

const entries = Object.entries(COMBINE_POSITION_OPTIONS) as [
  PublisherPlatform,
  readonly { value: string; label: string }[],
][]

export default function FacebookAdvertiseDestination() {
  const { form, patch } = useQuickAds()
  if (!form) return null

  const targeting: PlacementPayload & Record<string, any> = form.targeting ?? {}
  const mode: PlacementMode = isManualPlacements(targeting) ? 'MANUAL' : 'AUTO'

  const setMode = (next: PlacementMode) => {
    if (next === mode) return
    if (next === 'AUTO') {
      patch({ targeting: stripPlacements(targeting) })
    } else {
      patch({
        targeting: {
          ...targeting,
          publisher_platforms: targeting.publisher_platforms ?? [],
          device_platforms: targeting.device_platforms ?? [...DEVICE_PLATFORMS],
        },
      })
    }
  }

  const toggleDevice = (d: (typeof DEVICE_PLATFORMS)[number]) => {
    const set = new Set(targeting.device_platforms ?? DEVICE_PLATFORMS)
    if (set.has(d)) set.delete(d)
    else set.add(d)
    patch({ targeting: { ...targeting, device_platforms: Array.from(set) } })
  }

  return (
    <div className="border border-line rounded-df">
      <h5 className="text-[0.9rem] text-slate-900 font-bold py-3 px-4 leading-none border-b border-line bg-slate-50 rounded-t-df">
        Vị trí quảng cáo
      </h5>

      <div className="p-4 space-y-4">
        <PlacementModeField mode={mode} onChange={setMode} />

        {mode === 'MANUAL' && (
          <div className="space-y-6">
            {/* Thiết bị */}
            <div>
              <div className="text-sm font-medium mb-2">Thiết bị</div>
              <div className="flex gap-5">
                {DEVICE_PLATFORMS.map((d) => (
                  <label key={d} className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={(targeting.device_platforms ?? DEVICE_PLATFORMS).includes(d)}
                      onChange={() => toggleDevice(d)}
                    />
                    <span>{d === DevicePlatform.MOBILE ? 'Di động' : 'Máy tính'}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Nền tảng */}
            <div className="grid grid-cols-2 gap-2">
              {entries.map(([platform, options]) => (
                <PlatformSection
                  key={platform}
                  platform={platform}
                  options={options}
                  targeting={targeting}
                  patch={patch}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
