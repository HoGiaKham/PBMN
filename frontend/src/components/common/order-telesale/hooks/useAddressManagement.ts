"use client"

import { useCallback } from "react"
import { useFormContext, useWatch } from "react-hook-form"
import type { OrderFormSchema } from "../schemas/order-form.schema"
import { useLocationData } from "./useLocationData"

interface UseAddressManagementOptions {
  enabled?: boolean
}

export function useAddressManagement({ enabled = true }: UseAddressManagementOptions = {}) {
  const { control, setValue, resetField } = useFormContext<OrderFormSchema>()

  // ✅ chỉ subscribe đúng field cần cho fetch
  const provinceId = useWatch({ control, name: "provinceId" })
  const districtId = useWatch({ control, name: "districtId" })

  // Fetch data – purely data concern
  const {
    provinces,
    districts,
    wards,
    isProvincesLoading,
    isDistrictsLoading,
    isWardsLoading,
  } = useLocationData({
    enabled,
    provinceId,
    districtId,
  })

  // ✅ Cascade logic tập trung 1 nơi
  const handleProvinceChange = useCallback(
    (provinceId: string) => {
      setValue("provinceId", provinceId, { shouldDirty: true })
      resetField("districtId")
      resetField("wardId")
    },
    [setValue, resetField],
  )

  const handleDistrictChange = useCallback(
    (districtId: string) => {
      setValue("districtId", districtId, { shouldDirty: true })
      resetField("wardId")
    },
    [setValue, resetField],
  )

  const handleWardChange = useCallback(
    (wardId: string) => {
      setValue("wardId", wardId, { shouldDirty: true })
    },
    [setValue],
  )

  return {
    provinces,
    districts,
    wards,
    isProvincesLoading,
    isDistrictsLoading,
    isWardsLoading,
    handleProvinceChange,
    handleDistrictChange,
    handleWardChange,
  }
}
