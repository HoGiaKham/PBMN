"use client"

import { memo } from "react"
import type { Order, OrderShipment } from "@/features/orders"
import { useLocationData } from "@/components/common/order-telesale/hooks/useLocationData"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"

interface CustomerInfoSectionProps {
  order: Order | null
  shipment: OrderShipment | null | undefined
}

/**
 * Component hiển thị thông tin người nhận hàng từ shipment (read-only)
 * Nếu shipment không có thì hiển thị từ order
 */
const CustomerInfoSection = memo(({ order, shipment }: CustomerInfoSectionProps) => {
  // Ưu tiên lấy từ shipment, fallback về order
  const customerName =
    shipment?.customer?.name ||
    order?.customer?.name ||
    order?.shippingAddressLine?.split(",")[0] ||
    ""

  const customerPhone =
    shipment?.customer?.phone ||
    order?.customerPhone ||
    order?.customer?.phones?.[0]?.national ||
    ""

  const customerAddress = shipment?.customer?.address || order?.shippingAddressLine || ""

  const provinceId = shipment?.customer?.provinceId || order?.shippingProvinceId
  const districtId = shipment?.customer?.districtId || order?.shippingDistrictId
  const wardId = shipment?.customer?.wardId || order?.shippingWardId

  // Load location data để hiển thị tên
  const { provinces, districts, wards } = useLocationData({
    enabled: true,
    provinceId: provinceId || undefined,
    districtId: districtId || undefined,
  })

  return (
    <section className="p-4 border-b border-line">
      <h6 className="mb-2 text-sm font-semibold text-slate-900">Thông tin người nhận hàng</h6>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-600">Tên khách hàng</label>
          <input
            type="text"
            value={customerName}
            className="input-normal bg-slate-100 cursor-not-allowed"
            disabled
            readOnly
          />
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-600">Số điện thoại</label>
          <input
            type="text"
            value={customerPhone}
            className="input-normal bg-slate-100 cursor-not-allowed"
            disabled
            readOnly
          />
        </div>
      </div>

      {/* Address Detail */}
      <div className="space-y-1.5 mt-4">
        <label className="text-xs font-semibold text-slate-600">Địa chỉ chi tiết</label>
        <input
          type="text"
          value={customerAddress}
          className="input-normal bg-slate-100 cursor-not-allowed"
          disabled
          readOnly
        />
      </div>

      {/* Province / District / Ward */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-600">Tỉnh/Thành phố</label>
          <DefaultSelectDropdown
            options={provinces}
            value={provinceId || null}
            onChange={() => {}}
            getLabel={(opt) => opt.name}
            getValue={(opt) => opt.id}
            placeholder="Chưa có"
            buttonClassName="input-normal bg-slate-100 cursor-not-allowed"
            disabled
          />
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-600">Quận/Huyện</label>
          <DefaultSelectDropdown
            options={districts}
            value={districtId || null}
            onChange={() => {}}
            getLabel={(opt) => opt.name}
            getValue={(opt) => opt.id}
            placeholder="Chưa có"
            buttonClassName="input-normal bg-slate-100 cursor-not-allowed"
            disabled
          />
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-600">Phường/Xã</label>
          <DefaultSelectDropdown
            options={wards}
            value={wardId || null}
            onChange={() => {}}
            getLabel={(opt) => opt.name}
            getValue={(opt) => opt.id}
            placeholder="Chưa có"
            buttonClassName="input-normal bg-slate-100 cursor-not-allowed"
            disabled
          />
        </div>
      </div>
    </section>
  )
})

CustomerInfoSection.displayName = "CustomerInfoSection"

export default CustomerInfoSection
