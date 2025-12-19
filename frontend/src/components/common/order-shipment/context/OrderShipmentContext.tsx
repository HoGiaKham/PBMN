"use client"

import { createContext, useContext, type ReactNode } from "react"
import type { MappedAddressCache } from "@/features/address"
import type { Order, IntegrationConfig } from "../types"

/**
 * Context value interface
 */
export interface OrderShipmentContextValue {
  // Order data
  order: Order | null
  orderItems: Order["items"]

  // Config & Provider
  configs: IntegrationConfig[]
  loadingConfigs: boolean
  selectedConfig: IntegrationConfig | null

  // Order Address (readonly)
  orderProvinceId: string | null
  orderDistrictId: string | null
  orderWardId: string | null

  // Mapped Addresses
  mappedProvinces: MappedAddressCache[]
  mappedDistricts: MappedAddressCache[]
  mappedWards: MappedAddressCache[]
  loadingMappings: boolean
  loadDistrictsForProvince: (internalProvinceId: string) => Promise<void>
  loadWardsForDistrict: (internalDistrictId: string) => Promise<void>

  // Fee Calculation
  calculatingFee: boolean
  feeResult: any | null
  onCalculateFee: () => Promise<void>

  // Submit
  submitting: boolean
  sending: boolean
  hasChanges: boolean
  onSubmit: () => Promise<void>
  onSendToProvider: () => Promise<void>
  onResetToDefault: () => void
  onCancel: () => void

  // Cancel Shipment
  onCancelShipment: () => Promise<void>
  cancelling: boolean

  // Mode
  isCreateMode: boolean
  isUpdateMode: boolean

  // Permissions
  canCreateShipment: boolean
  canUpdateShipment: boolean
  canUpdate: boolean
  canCancelShipment: boolean
}

const OrderShipmentContext = createContext<OrderShipmentContextValue | null>(null)

/**
 * Hook để sử dụng context
 */
export function useOrderShipmentContext() {
  const context = useContext(OrderShipmentContext)
  if (!context) {
    throw new Error("useOrderShipmentContext must be used within OrderShipmentProvider")
  }
  return context
}

/**
 * Provider component
 */
export function OrderShipmentProvider({
  children,
  value,
}: {
  children: ReactNode
  value: OrderShipmentContextValue
}) {
  return <OrderShipmentContext.Provider value={value}>{children}</OrderShipmentContext.Provider>
}
