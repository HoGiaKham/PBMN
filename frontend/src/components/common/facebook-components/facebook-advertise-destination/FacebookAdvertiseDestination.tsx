"use client"

import { BASE_LABEL_CLASS } from "@/components/common/form"
import {
  COMBINE_POSITION_OPTIONS,
  DevicePlatform,
  PublisherPlatform,
  type AudienceNetworkPosition,
  type FacebookPosition,
  type InstagramPosition,
  type MessengerPosition,
  type PlacementPayload,
} from "@/features/facebook/types"
import clsx from "clsx"
import { memo, useCallback, useEffect, useMemo, useState } from "react"
import DefaultSelectDropdown from "../../form/dropdown/DefaultSelectDropdown"
import PlacementModeField, { type PlacementMode } from "./FacebookPlacementModeField"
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
  disabled?: boolean // ✅ Thêm prop disabled
}

function FacebookAdvertiseDestination({ value, onChange, disabled = false }: Props) {
  const targeting: PlacementPayload = useMemo(() => value ?? {}, [value])
  const mode: PlacementMode = isManualPlacements(targeting) ? "MANUAL" : "AUTO"

  const [selectedDevice, setSelectedDevice] = useState<DevicePlatform | null>(null)

  // đồng bộ selectedDevice với value.device_platforms
  useEffect(() => {
    if (!targeting.device_platforms) return
    if (
      targeting.device_platforms.includes(DevicePlatform.MOBILE) &&
      targeting.device_platforms.includes(DevicePlatform.DESKTOP)
    ) {
      setSelectedDevice(null)
    } else if (targeting.device_platforms.includes(DevicePlatform.MOBILE)) {
      setSelectedDevice(DevicePlatform.MOBILE)
    } else if (targeting.device_platforms.includes(DevicePlatform.DESKTOP)) {
      setSelectedDevice(DevicePlatform.DESKTOP)
    }
  }, [targeting.device_platforms])

  const setMode = useCallback(
    (next: PlacementMode) => {
      if (disabled) return // ✅ Không làm gì khi disabled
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
    [mode, targeting, onChange, disabled],
  )

  const handleDeviceChange = useCallback(
    (val: DevicePlatform | null) => {
      if (disabled) return // ✅ Không cho thay đổi khi disable

      setSelectedDevice(val)
      if (val === null) {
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
    [onChange, targeting, disabled],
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
    <div className={clsx("border border-line rounded-df relative")}>
      {/* overlay cho disabled */}
      {disabled && <div className="absolute inset-0 z-10 bg-white/40 rounded-df"></div>}

      <h5 className="text-[0.9rem] text-slate-900 font-bold py-2 px-4 border-b border-line bg-slate-50 rounded-t-df">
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
            <DefaultSelectDropdown
              label="Thiết bị"
              options={[
                { value: DevicePlatform.MOBILE, label: "Di động" },
                { value: DevicePlatform.DESKTOP, label: "Máy tính" },
              ]}
              value={selectedDevice}
              getLabel={(opt) => opt.label}
              getValue={(opt) => opt.value}
              onChange={(opt) => {
                handleDeviceChange(opt?.value ?? null)
              }}
              clearLabel="Tất cả"
              placeholder="Tất cả"
              allowClear={true}
              disabled={disabled}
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
