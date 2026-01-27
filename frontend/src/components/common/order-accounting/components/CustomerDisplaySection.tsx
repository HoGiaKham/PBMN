"use client"

import { memo } from "react"
import type { Order } from "@/features/orders"
import { useLocationData } from "@/components/common/order-telesale/hooks/useLocationData"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"

interface CustomerDisplaySectionProps {
  order: Order | null
}

/**
 * Component hiển thị thông tin khách hàng và địa chỉ từ Order (read-only)
 * Không sử dụng context, chỉ nhận data trực tiếp
 */
const CustomerDisplaySection = memo(({ order }: CustomerDisplaySectionProps) => {
  // Lấy thông tin khách hàng từ order
  const customerName = order?.customer?.name || ""
  const customerPhone = order?.customerPhone || order?.customer?.phones?.[0]?.national || ""
  const customerTaxCode = order?.customerTaxCode || ""

  // Lấy địa chỉ từ order
  const customerAddress = order?.shippingAddressLine || ""
  const provinceId = order?.shippingProvinceId
  const districtId = order?.shippingDistrictId
  const wardId = order?.shippingWardId

  // Load location data để hiển thị tên
  const { provinces, districts, wards } = useLocationData({
    enabled: true,
    provinceId: provinceId || undefined,
    districtId: districtId || undefined,
  })

  return (
    <section className="p-4 border-b border-line">
      <h6 className="mb-3 text-sm font-semibold text-slate-900">
        Thông tin khách hàng & Địa chỉ{" "}
        <span className="text-xs font-normal text-slate-500">(Đơn hàng)</span>
      </h6>
      <div className="space-y-3">
        {/* Customer Info */}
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
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-600">Mã số thuế khách hàng</label>
          <input
            type="text"
            value={customerTaxCode}
            className="input-normal bg-slate-100 cursor-not-allowed"
            disabled
            readOnly
          />
        </div>

        <div className="space-y-1.5">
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
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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
      </div>
    </section>
  )
})

CustomerDisplaySection.displayName = "CustomerDisplaySection"

export default CustomerDisplaySection
