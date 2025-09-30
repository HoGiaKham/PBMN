"use client"

import { BASE_LABEL_CLASS } from "@/components/common/form"
import SelectDropdown from "@/components/common/form/dropdown/SelectDropdown"
import {
  AudienceNetworkPosition,
  COMBINE_POSITION_OPTIONS,
  DEVICE_PLATFORM_OPTIONS,
  DevicePlatform,
  FacebookPosition,
  InstagramPosition,
  MessengerPosition,
  PlacementPayload,
  PublisherPlatform,
} from "@/features/facebook/types"
import clsx from "clsx"
import { memo, useCallback, useEffect, useMemo, useState } from "react"
import PlacementModeField, { PlacementMode } from "./FacebookPlacementModeField"
import { PlatformSection } from "./FacebookPlatformSection"

function isManualPlacements(t?: PlacementPayload): boolean {
  return Boolean(
    t?.publisher_platforms?.length ||
      t?.facebook_positions?.length ||
      t?.instagram_positions?.length ||
      t?.messenger_positions?.length ||
      t?.audience_network_positions?.length ||
      t?.device_platforms?.length,
  )
}

function stripPlacements<T extends PlacementPayload & Record<string, any>>(
  t: T,
): Omit<T, keyof PlacementPayload> {
  const keysToRemove: (keyof PlacementPayload)[] = [
    "publisher_platforms",
    "facebook_positions",
    "instagram_positions",
    "messenger_positions",
    "audience_network_positions",
    "device_platforms",
  ]

  return Object.fromEntries(
    Object.entries(t).filter(([key]) => !keysToRemove.includes(key as keyof PlacementPayload)),
  ) as Omit<T, keyof PlacementPayload>
}

const entries = Object.entries(COMBINE_POSITION_OPTIONS) as [
  PublisherPlatform,
  readonly { value: string; label: string }[],
][]

type Props = {
  value?: PlacementPayload
  onChange: (v?: PlacementPayload) => void
}

function FacebookAdvertiseDestination({ value, onChange }: Props) {
  const targeting: PlacementPayload = useMemo(() => value ?? {}, [value])
  const mode: PlacementMode = isManualPlacements(targeting) ? "MANUAL" : "AUTO"

  const [selectedDevice, setSelectedDevice] = useState<DevicePlatform | "all">("all")

  // đồng bộ selectedDevice với value.device_platforms
  useEffect(() => {
    if (!targeting.device_platforms) return
    if (
      targeting.device_platforms.includes(DevicePlatform.MOBILE) &&
      targeting.device_platforms.includes(DevicePlatform.DESKTOP)
    ) {
      setSelectedDevice("all")
    } else if (targeting.device_platforms.includes(DevicePlatform.MOBILE)) {
      setSelectedDevice(DevicePlatform.MOBILE)
    } else if (targeting.device_platforms.includes(DevicePlatform.DESKTOP)) {
      setSelectedDevice(DevicePlatform.DESKTOP)
    }
  }, [targeting.device_platforms])

  const setMode = useCallback(
    (next: PlacementMode) => {
      if (next === mode) return

      if (next === "AUTO") {
        onChange(stripPlacements(targeting))
      } else {
        const fullTargeting: PlacementPayload = {
          ...targeting,
          publisher_platforms: entries.map(([platform]) => platform),
          facebook_positions: (entries
            .find(([p]) => p === PublisherPlatform.FACEBOOK)?.[1]
            .map((o) => o.value) ?? []) as FacebookPosition[],
          instagram_positions: (entries
            .find(([p]) => p === PublisherPlatform.INSTAGRAM)?.[1]
            .map((o) => o.value) ?? []) as InstagramPosition[],
          messenger_positions: (entries
            .find(([p]) => p === PublisherPlatform.MESSENGER)?.[1]
            .map((o) => o.value) ?? []) as MessengerPosition[],
          audience_network_positions: (entries
            .find(([p]) => p === PublisherPlatform.AUDIENCE_NETWORK)?.[1]
            .map((o) => o.value) ?? []) as AudienceNetworkPosition[],
          device_platforms: [DevicePlatform.MOBILE, DevicePlatform.DESKTOP],
        }
        onChange(fullTargeting)
      }
    },
    [mode, targeting, onChange],
  )

  const handleDeviceChange = useCallback(
    (val: DevicePlatform | "all") => {
      setSelectedDevice(val)

      if (val === "all") {
        onChange({
          ...targeting,
          device_platforms: [DevicePlatform.MOBILE, DevicePlatform.DESKTOP],
        })
      } else {
        onChange({
          ...targeting,
          device_platforms: [val],
        })
      }
    },
    [onChange, targeting],
  )

  const platformEntries = useMemo(() => entries, [])

  if (!value) {
    return (
      <div className="p-4 text-sm text-zinc-500 border border-line rounded-df">
        Chưa có dữ liệu nhóm quảng cáo
      </div>
    )
  }

  return (
    <div className="border border-line rounded-df">
      <h5 className="text-[0.9rem] text-slate-900 font-bold py-3 px-4 border-b border-line bg-slate-50 rounded-t-df">
        Vị trí quảng cáo
      </h5>

      <div className="space-y-4">
        <div className="px-4 pt-6 pb-2">
          <PlacementModeField mode={mode} onChange={setMode} />
        </div>
        <div className="border-t border-line px-4 pt-6 pb-4 relative">
          {mode === "AUTO" && <div className="absolute inset-0 z-20 bg-white/50"></div>}

          <div>
            <div className={clsx(BASE_LABEL_CLASS, "mb-1")}>Thiết bị</div>
            <SelectDropdown<DevicePlatform | "all">
              label="Thiết bị"
              options={DEVICE_PLATFORM_OPTIONS}
              value={selectedDevice}
              onChange={handleDeviceChange}
              placeholder="Chọn loại thiết bị"
            />
          </div>

          <div className="pt-7">
            <p className={clsx(BASE_LABEL_CLASS, "mb-1")}>Nền tảng & vị trí quảng cáo</p>
            <div className="grid grid-cols-3 gap-4">
              {platformEntries.map(([platform, options]) => (
                <PlatformSection
                  key={platform}
                  platform={platform}
                  options={options}
                  targeting={targeting}
                  patch={(partial) => onChange({ ...targeting, ...partial })}
                  colSpan={platform === PublisherPlatform.AUDIENCE_NETWORK ? "col-span-2" : ""}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default memo(FacebookAdvertiseDestination)
