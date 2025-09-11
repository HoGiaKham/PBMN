/* eslint-disable @typescript-eslint/no-unused-vars */
"use client"

import {
  AudienceNetworkPosition,
  COMBINE_POSITION_OPTIONS,
  DevicePlatform,
  FacebookPosition,
  InstagramPosition,
  MessengerPosition,
  PublisherPlatform,
} from "@/features/facebook/types"
import { useQuickAds } from "../../quick-ads.context"
import PlacementModeField, { PlacementMode } from "./FacebookPlacementModeField"
import { PlatformSection } from "./FacebookPlatformSection"
import SelectDropdown, { Option } from "@/components/common/form/SelectDropdown"
import { useState, useEffect } from "react"
import clsx from "clsx"
import { BASE_LABEL_CLASS } from "@/components/common/form"

const DEVICE_PLATFORM_OPTIONS: Option<DevicePlatform | "all">[] = [
  { value: "all", label: "Tất cả" },
  { value: DevicePlatform.MOBILE, label: "Di động" },
  { value: DevicePlatform.DESKTOP, label: "Máy tính" },
]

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

const entries = Object.entries(COMBINE_POSITION_OPTIONS) as [
  PublisherPlatform,
  readonly { value: string; label: string }[],
][]

export default function FacebookAdvertiseDestination() {
  const { form, patchAdset } = useQuickAds()
  const targeting: PlacementPayload & Record<string, any> = form?.adset?.targeting ?? {}
  const mode: PlacementMode = isManualPlacements(targeting) ? "MANUAL" : "AUTO"

  // Đồng bộ state dropdown với targeting.device_platforms
  const [selectedDestination, setSelectedDestination] = useState<DevicePlatform | "all">("all")

  useEffect(() => {
    if (!targeting.device_platforms) return
    if (
      targeting.device_platforms.includes(DevicePlatform.MOBILE) &&
      targeting.device_platforms.includes(DevicePlatform.DESKTOP)
    ) {
      setSelectedDestination("all")
    } else if (targeting.device_platforms.includes(DevicePlatform.MOBILE)) {
      setSelectedDestination(DevicePlatform.MOBILE)
    } else if (targeting.device_platforms.includes(DevicePlatform.DESKTOP)) {
      setSelectedDestination(DevicePlatform.DESKTOP)
    }
  }, [targeting.device_platforms])

  if (!form) return null

  const setMode = (next: PlacementMode) => {
    if (next === mode) return

    if (next === "AUTO") {
      patchAdset({ targeting: stripPlacements(targeting) })
    } else {
      // khi chọn MANUAL → bật full tất cả platform + position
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

      patchAdset({ targeting: fullTargeting })
    }
  }

  /** onChange cho dropdown */
  const handleDeviceChange = (val: DevicePlatform | "all") => {
    setSelectedDestination(val)

    if (val === "all") {
      patchAdset({
        targeting: {
          ...targeting,
          device_platforms: [DevicePlatform.MOBILE, DevicePlatform.DESKTOP],
        },
      })
    } else {
      patchAdset({
        targeting: {
          ...targeting,
          device_platforms: [val],
        },
      })
    }
  }

  return (
    <div className="border border-line rounded-df">
      <h5 className="text-[0.9rem] text-slate-900 font-bold py-3 px-4 leading-none border-b border-line bg-slate-50 rounded-t-df">
        Vị trí quảng cáo
      </h5>

      <div className="space-y-4">
        <div className="px-4 pt-6 pb-2">
          <PlacementModeField mode={mode} onChange={setMode} />
        </div>
        <div className="border-t border-line px-4 pt-6 pb-4 relative">
          {mode === "AUTO" && (
            <div className="absolute left-0 top-0 w-full h-full z-20 bg-white/50"></div>
          )}

          {/* Thiết bị */}
          <div>
            <div className={clsx(BASE_LABEL_CLASS, "mb-1")}>Thiết bị</div>
            <SelectDropdown<DevicePlatform | "all">
              label="Thiết bị"
              options={DEVICE_PLATFORM_OPTIONS}
              value={selectedDestination}
              onChange={handleDeviceChange}
              placeholder="Chọn loại thiết bị"
            />
          </div>

          {/* Nền tảng */}
          <div className="pt-7">
            <p className={clsx(BASE_LABEL_CLASS, "mb-1")}>Nền tảng & vị trí quảng cáo</p>
            <div className="grid grid-cols-3 gap-4">
              {entries.map(([platform, options]) => (
                <PlatformSection
                  key={platform}
                  platform={platform}
                  options={options}
                  targeting={targeting}
                  patch={patchAdset}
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
