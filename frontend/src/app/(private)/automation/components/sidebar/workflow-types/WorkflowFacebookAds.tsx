"use client"

import { FacebookGenderRadios } from "@/components/common/facebook-components/facebook-gender/FacebookGenderRadios"
import FacebookGeoLocationComponent from "@/components/common/facebook-components/facebook-geo-location"
import { BASE_LABEL_CLASS, CurrencyInputVi, QuantityInputVi } from "@/components/common/form"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import SelectDropdown from "@/components/common/form/dropdown/SelectDropdown"
import TimePicker from "@/components/common/form/TimePicker"
import { DEVICE_PLATFORM_OPTIONS } from "@/features/facebook/types"
import { FacebookAdsConfig, Workflow } from "@/features/workflow/types"
import { geoToLocations, locationsToGeo } from "@/lib/server/mapFacebookGeoLocation"
import clsx from "clsx"
import { useEffect, useState } from "react"

type WorkflowFacebookAdsProps = {
  workflow: Workflow
  setWorkflow: React.Dispatch<React.SetStateAction<Workflow | null>>
}

export default function WorkflowFacebookAds({ workflow, setWorkflow }: WorkflowFacebookAdsProps) {
  const config: FacebookAdsConfig = workflow.metadata?.facebookAdsConfig ?? {
    selectedDevice: undefined,
    timeStart: "00:00",
    genders: undefined,
    ageMinFrom: undefined,
    ageMinTo: undefined,
    ageMaxFrom: undefined,
    ageMaxTo: undefined,
    budgetFrom: undefined,
    budgetTo: undefined,
    includedLocations: undefined,
    excludedLocations: undefined,
  }

  const [localConfig, setLocalConfig] = useState<FacebookAdsConfig>(config)

  // Sync local → workflow.metadata
  useEffect(() => {
    setWorkflow((prev) => {
      if (!prev) return prev
      return {
        ...prev,
        metadata: {
          ...(prev.metadata ?? {}),
          facebookAdsConfig: localConfig,
        },
      } as Workflow
    })
  }, [localConfig, setWorkflow])

  return (
    <div className="space-y-4 mt-4">
      <div>
        <div className={clsx(BASE_LABEL_CLASS, "mb-1")}>Thiết bị</div>
        <DefaultSelectDropdown
          label="Thiết bị"
          options={DEVICE_PLATFORM_OPTIONS}
          getLabel={(opt) => String(opt.label)}
          getValue={(opt) => opt.value}
          value={localConfig.selectedDevice}
          onChange={(value) =>
            setLocalConfig((prev) => ({
              ...prev,
              selectedDevice: value?.value === "all" ? undefined : value?.value,
            }))
          }
          placeholder="Chọn loại thiết bị"
          allowClear={true}
        />
      </div>

      <TimePicker
        label="Thời gian chạy"
        value={localConfig.timeStart}
        onChange={(value) => setLocalConfig((prev) => ({ ...prev, timeStart: value ?? undefined }))}
      />

      <FacebookGenderRadios
        value={{ genders: localConfig.genders }}
        onChange={(value) => setLocalConfig((prev) => ({ ...prev, genders: value.genders }))}
      />

      {/* Giới hạn độ tuổi */}
      <div className="grid grid-cols-2 gap-3">
        <QuantityInputVi
          label="Độ tuổi nhỏ nhất từ"
          min={13}
          max={65}
          value={localConfig.ageMinFrom ?? null}
          onChange={(val) => setLocalConfig((prev) => ({ ...prev, ageMinFrom: Number(val) }))}
        />
        <QuantityInputVi
          label="Độ tuổi nhỏ nhất đến"
          min={13}
          max={65}
          value={localConfig.ageMinTo ?? null}
          onChange={(val) => setLocalConfig((prev) => ({ ...prev, ageMinTo: Number(val) }))}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <QuantityInputVi
          label="Độ tuổi lớn nhất từ"
          min={13}
          max={65}
          value={localConfig.ageMaxFrom ?? null}
          onChange={(val) => setLocalConfig((prev) => ({ ...prev, ageMaxFrom: Number(val) }))}
        />
        <QuantityInputVi
          label="Độ tuổi lớn nhất đến"
          min={13}
          max={65}
          value={localConfig.ageMaxTo ?? null}
          onChange={(val) => setLocalConfig((prev) => ({ ...prev, ageMaxTo: Number(val) }))}
        />
      </div>

      {/* Random Budget */}
      <div className="grid grid-cols-2 gap-3">
        <CurrencyInputVi
          label="Ngân sách thấp nhất"
          value={localConfig.budgetFrom ?? 0}
          onChange={(val) => setLocalConfig((prev) => ({ ...prev, budgetFrom: Number(val) }))}
        />
        <CurrencyInputVi
          label="Ngân sách cao nhất"
          value={localConfig.budgetTo ?? 0}
          onChange={(val) => setLocalConfig((prev) => ({ ...prev, budgetTo: Number(val) }))}
        />
      </div>

      {/* Vị trí quảng cáo */}
      <FacebookGeoLocationComponent
        includedLocations={geoToLocations(config?.includedLocations)}
        excludedLocations={geoToLocations(config?.excludedLocations)}
        onChangeLocations={({ include, exclude }) =>
          setLocalConfig((prev) => ({
            ...prev,
            adsetGeo: {
              included: locationsToGeo(include),
              excluded: locationsToGeo(exclude),
            },
          }))
        }
      />
    </div>
  )
}
