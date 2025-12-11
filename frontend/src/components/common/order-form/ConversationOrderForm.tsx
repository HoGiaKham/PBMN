"use client"

import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import { showSuccessToast, showErrorToast } from "@/components/common/ToastMessage"
import { PaymentMethodOptions } from "@/features/orders"
import { formatCurrency } from "@/lib/server"
import { memo, useCallback } from "react"
import { LuPlus as Plus } from "react-icons/lu"
import PhoneInput from "../form/PhoneInput"
import ProductRow from "./components/ProductRow"
import { useOrderForm } from "./hooks/useOrderForm"
import type { UseOrderFormOptions } from "./types"

interface ConversationOrderFormProps {
  /** Conversation ID */
  conversationId?: string
  /** Source platform ID (PSID) */
  sourcePlatformId?: string
  /** Channel ID */
  channelId?: string
  /** Provider ID (cho customer metadata tracking) */
  providerId?: string
  /** Phone numbers từ conversation */
  phoneNumbers?: string[]
  /** Initial customer name */
  initialName?: string
  /** Order hiện tại (nếu đang edit) */
  order?: UseOrderFormOptions["order"]
  /** Available products list (bắt buộc - phải chọn từ danh sách) */
  availableProducts: Array<{
    id: string
    name: string
    price?: number
    unit?: string
    category?: { name: string }
  }>
  /** Callback khi submit thành công */
  onSuccess?: () => void
  /** Callback khi cancel edit */
  onCancelEdit?: () => void
}

/**
 * Order form cho conversation/chat
 * Format đơn giản, phù hợp với màn hình chat
 */
const ConversationOrderForm = memo(
  ({
    conversationId,
    sourcePlatformId,
    channelId,
    providerId,
    phoneNumbers = [],
    initialName = "",
    order,
    availableProducts,
    onSuccess,
    onCancelEdit,
  }: ConversationOrderFormProps) => {
    const {
      form,
      values,
      errors,
      isSubmitting,
      isEditMode,
      provinces,
      districts,
      wards,
      isProvincesLoading,
      isDistrictsLoading,
      isWardsLoading,
      totalAmount,
      itemFields,
      updateField,
      addOrderItem,
      removeOrderItem,
      updateOrderItem,
      handleProvinceChange,
      handleDistrictChange,
      handleWardChange,
      handleSubmit,
      resetForm,
      selectProduct,
    } = useOrderForm({
      order,
      initialData: {
        name: initialName,
        phone: phoneNumbers[0] || "",
      },
      conversationId,
      sourcePlatformId,
      channelId,
      providerId,
      useStructuredAddress: true, // Sử dụng structured address (province/district/ward dropdowns)
      onSuccess: () => {
        showSuccessToast({
          title: isEditMode ? "Cập nhật đơn hàng thành công!" : "Tạo đơn hàng thành công!",
          content: isEditMode ? "Cập nhật đơn hàng thành công!" : "Tạo đơn hàng thành công!",
        })
        resetForm()
        onSuccess?.()
      },
      onError: (error) => {
        showErrorToast({
          title: "Không thể lưu đơn hàng!",
          content: error.message || "Không thể lưu đơn hàng",
        })
      },
    })

    const handleClear = useCallback(() => {
      resetForm({
        name: initialName,
        phone: phoneNumbers[0] || "",
      })
    }, [initialName, phoneNumbers, resetForm])

    return (
      <div className="w-full h-full flex flex-col">
        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto custom-scrollbar">
          {/* Customer Information */}
          <div className="p-3 space-y-3 border-b border-line">
            <h5 className="text-[0.85rem] font-semibold">Thông tin khách hàng</h5>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={values.name}
                onChange={(e) => updateField("name", e.target.value)}
                placeholder="Tên khách hàng *"
                className="input-normal"
              />
              <PhoneInput
                value={values.phone}
                onChange={(value) => updateField("phone", value)}
                phoneNumbers={phoneNumbers}
                placeholder="Số điện thoại *"
              />
            </div>
            <input
              type="text"
              {...form.register("addressLine")}
              placeholder="Địa chỉ chi tiết *"
              className="input-normal"
            />
            {errors.addressLine && (
              <p className="text-xs text-red-600">{errors.addressLine.message}</p>
            )}
            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1">
                <DefaultSelectDropdown
                  options={provinces}
                  value={values.provinceId || null}
                  onChange={(opt) => handleProvinceChange(opt?.id || "")}
                  getLabel={(opt) => opt.name}
                  getValue={(opt) => opt.id}
                  placeholder={isProvincesLoading ? "Đang tải..." : "Tỉnh/TP *"}
                  buttonClassName="input-normal bg-white text-sm"
                  disabled={isProvincesLoading}
                  allowClear
                />
                {errors.provinceId && (
                  <p className="text-xs text-red-600">{errors.provinceId.message}</p>
                )}
              </div>
              <div className="space-y-1">
                <DefaultSelectDropdown
                  options={districts}
                  value={values.districtId || null}
                  onChange={(opt) => handleDistrictChange(opt?.id || "")}
                  getLabel={(opt) => opt.name}
                  getValue={(opt) => opt.id}
                  placeholder={
                    !values.provinceId
                      ? "Chọn tỉnh trước"
                      : isDistrictsLoading
                        ? "Đang tải..."
                        : "Quận/Huyện *"
                  }
                  buttonClassName="input-normal bg-white text-sm"
                  disabled={!values.provinceId || isDistrictsLoading}
                  allowClear
                />
                {errors.districtId && (
                  <p className="text-xs text-red-600">{errors.districtId.message}</p>
                )}
              </div>
              <div className="space-y-1">
                <DefaultSelectDropdown
                  options={wards}
                  value={values.wardId || null}
                  onChange={(opt) => handleWardChange(opt?.id || "")}
                  getLabel={(opt) => opt.name}
                  getValue={(opt) => opt.id}
                  placeholder={
                    !values.districtId
                      ? "Chọn quận trước"
                      : isWardsLoading
                        ? "Đang tải..."
                        : "Phường/Xã *"
                  }
                  buttonClassName="input-normal bg-white text-sm"
                  disabled={!values.districtId || isWardsLoading}
                  allowClear
                />
                {errors.wardId && <p className="text-xs text-red-600">{errors.wardId.message}</p>}
              </div>
            </div>
            <input
              type="text"
              value={values.country}
              onChange={(e) => updateField("country", e.target.value)}
              placeholder="Quốc gia (mặc định: VN)"
              className="input-normal"
            />
          </div>

          {/* Products */}
          <div className="p-3 space-y-3 border-b border-line">
            <div className="flex items-center justify-between">
              <h5 className="text-[0.85rem] font-semibold">Sản phẩm</h5>
              <button
                type="button"
                onClick={addOrderItem}
                className="flex items-center gap-1 px-2 py-1 text-xs bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
              >
                <Plus className="w-3 h-3" />
                Thêm sản phẩm
              </button>
            </div>

            <div className="space-y-2">
              {itemFields.map((field, index) => {
                const item = values.items[index]
                return (
                  <ProductRow
                    key={field.id}
                    index={index}
                    product={item}
                    canRemove={itemFields.length > 1}
                    onUpdate={updateOrderItem}
                    onRemove={removeOrderItem}
                    availableProducts={availableProducts}
                    onSelectProduct={selectProduct}
                  />
                )
              })}
            </div>
          </div>

          {/* Payment Options */}
          <div className="p-3 space-y-3 border-b border-line">
            <h5 className="text-[0.85rem] font-semibold">Thanh toán</h5>

            {/* Phương thức thanh toán */}
            <div className="grid grid-cols-12 gap-2 items-center">
              <label className="col-span-4 text-xs font-medium text-slate-700">Phương thức:</label>
              <div className="col-span-8">
                <DefaultSelectDropdown
                  value={
                    PaymentMethodOptions.find((opt) => opt.value === values.paymentMethod) || null
                  }
                  getValue={(opt) => opt.value}
                  getLabel={(opt) => opt.label}
                  onChange={(opt) => opt && updateField("paymentMethod", opt.value)}
                  placeholder="Chọn phương thức"
                  options={PaymentMethodOptions}
                />
              </div>
            </div>

            {/* Phí vận chuyển */}
            <div className="grid grid-cols-12 gap-2 items-center">
              <label className="col-span-4 text-xs font-medium text-slate-700">
                Phí vận chuyển:
              </label>
              <div className="col-span-8">
                <div className="flex items-center gap-2">
                  <label className="flex items-center gap-1.5 text-xs">
                    <input
                      type="checkbox"
                      checked={values.freeShipping}
                      onChange={(e) => updateField("freeShipping", e.target.checked)}
                      className="rounded"
                    />
                    <span className="text-slate-600">Free</span>
                  </label>
                  {!values.freeShipping && (
                    <input
                      type="number"
                      value={values.shippingFee}
                      onChange={(e) => updateField("shippingFee", Number(e.target.value))}
                      placeholder="0"
                      className="input-sm flex-1"
                    />
                  )}
                </div>
              </div>
            </div>

            {/* Giảm giá */}
            <div className="grid grid-cols-12 gap-2 items-center">
              <label className="col-span-4 text-xs font-medium text-slate-700">Giảm giá:</label>
              <div className="col-span-8">
                <input
                  type="number"
                  value={values.discount}
                  onChange={(e) => updateField("discount", Number(e.target.value))}
                  placeholder="0"
                  className="input-sm"
                />
              </div>
            </div>
          </div>

          {/* Notes */}
          <div className="p-3 space-y-3">
            <textarea
              value={values.notes}
              onChange={(e) => updateField("notes", e.target.value)}
              placeholder="Ghi chú nội bộ"
              className="input-normal resize-none"
              rows={2}
            />
            <textarea
              value={values.customerNote}
              onChange={(e) => updateField("customerNote", e.target.value)}
              placeholder="Ghi chú từ khách hàng"
              className="input-normal resize-none"
              rows={2}
            />
          </div>
        </div>

        {/* Fixed Footer - Total & Action Buttons */}
        <div className="border-t border-line bg-white">
          {/* Total Summary */}
          <div className="p-3">
            <div className="flex justify-between items-center">
              <span className="font-bold text-[0.8rem] text-slate-700">Tổng cộng:</span>
              <span className="font-extrabold text-xl text-green-700">
                {formatCurrency(totalAmount)}
              </span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-2 p-3 border-t border-line">
            {isEditMode ? (
              <>
                <button
                  onClick={onCancelEdit}
                  disabled={isSubmitting}
                  className="px-4 py-2.5 bg-slate-200 text-slate-700 text-[0.85rem] font-semibold rounded hover:bg-slate-300 disabled:opacity-50 transition-colors"
                >
                  Hủy
                </button>
                <button
                  onClick={handleSubmit}
                  disabled={isSubmitting}
                  className="flex-1 px-4 py-2.5 bg-orange-600 text-white text-[0.85rem] font-semibold rounded hover:bg-orange-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {isSubmitting ? "Đang cập nhật..." : "Cập nhật đơn hàng"}
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={handleClear}
                  disabled={isSubmitting}
                  className="px-4 py-2.5 bg-slate-200 text-slate-700 text-[0.85rem] font-semibold rounded hover:bg-slate-300 disabled:opacity-50 transition-colors"
                >
                  Xóa
                </button>
                <button
                  onClick={handleSubmit}
                  disabled={isSubmitting}
                  className="flex-1 px-4 py-2.5 bg-blue-800 text-white text-[0.85rem] font-semibold rounded hover:bg-blue-900 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {isSubmitting ? "Đang tạo..." : "Tạo đơn hàng"}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    )
  },
)

ConversationOrderForm.displayName = "ConversationOrderForm"

export default ConversationOrderForm
