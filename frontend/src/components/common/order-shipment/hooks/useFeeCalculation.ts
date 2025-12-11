"use client"

import { useState } from "react"
import { IntegrationProvider } from "@/lib/shared/enums/integration.enums"
import { ShippingProvider } from "@/lib/shared/enums/order.enums"
import type { Order, IntegrationConfig } from "../types"
import type { ShipmentItemFormData } from "../schemas/order-shipment.schema"
import { calculateShippingFee } from "@/features/orders"
import type { CalculateShippingFeeResponse } from "@/features/orders"

/**
 * Hook để tính phí vận chuyển
 */
export function useFeeCalculation() {
  const [calculatingFee, setCalculatingFee] = useState(false)
  const [feeResult, setFeeResult] = useState<CalculateShippingFeeResponse | null>(null)

  const calculateFee = async (
    order: Order,
    config: IntegrationConfig,
    items: ShipmentItemFormData[],
    toProvinceId: string,
    toDistrictId: string,
    toWardId: string,
  ) => {
    setCalculatingFee(true)
    setFeeResult(null)

    try {
      // Map provider enum
      const providerMap: Partial<Record<IntegrationProvider, ShippingProvider>> = {
        [IntegrationProvider.GHN]: ShippingProvider.GHN,
        [IntegrationProvider.GHTK]: ShippingProvider.GHTK,
        [IntegrationProvider.VIETTEL_POST]: ShippingProvider.VIETTEL_POST,
      }

      const provider = providerMap[config.provider] || ShippingProvider.GHN

      // Tính tổng weight từ items
      const totalWeight = items.reduce((sum, item) => sum + item.weight * item.quantity, 0)

      // Tính kích thước tổng
      const totalLength = Math.max(...items.map((item) => item.length))
      const totalWidth = Math.max(...items.map((item) => item.width))
      const totalHeight = items.reduce((sum, item) => sum + item.height, 0)

      const result = await calculateShippingFee(order.id, {
        provider,
        configId: config.id,
        toProvinceId,
        toDistrictId,
        toWardId,
        weight: totalWeight,
        length: totalLength,
        width: totalWidth,
        height: totalHeight,
        items: items.map((item) => ({
          name: item.title,
          quantity: item.quantity,
          weight: item.weight,
          length: item.length,
          width: item.width,
          height: item.height,
        })),
      })

      setFeeResult(result)
      return { success: true, result }
    } catch (error: any) {
      console.error("Error calculating fee:", error)
      return {
        success: false,
        error: error.message || "Không thể tính phí vận chuyển",
      }
    } finally {
      setCalculatingFee(false)
    }
  }

  return {
    calculatingFee,
    feeResult,
    calculateFee,
    resetFeeResult: () => setFeeResult(null),
  }
}
