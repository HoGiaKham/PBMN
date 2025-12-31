"use client"

import { memo, useMemo, useState, useCallback } from "react"
import { LuPlus as Plus, LuSearch as Search } from "react-icons/lu"
import clsx from "clsx"
import { useWatch } from "react-hook-form"
import PhoneInput from "@/components/common/form/PhoneInput"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import type { Control, FieldErrors } from "react-hook-form"
import type { OrderFormSchema } from "../schemas/order-form.schema"
import { CustomerAddressSection } from "./CustomerAddressSection"
import { useAuthStore } from "@/features/auth/stores/useAuthStore"
import { createInternalNote } from "@/features/orders/services/order.service"
import { showToast } from "@/components/common/ToastMessage"
import { useQueryClient } from "@tanstack/react-query"
import { format } from "date-fns"

interface CustomerInfoSectionProps {
  control: Control<OrderFormSchema>
  errors: FieldErrors<OrderFormSchema>
  availablePhones: string[]
  isLookingUpCustomer: boolean
  lookupCustomers: Array<{ id: string; name?: string; phones?: any[] }>
  showCustomerSelector: boolean
  selectedCustomerId: string | null
  onSelectCustomer: (customer: { id: string; name?: string; phones?: any[] } | null) => void
  onManualLookup?: () => void
  onFieldChange: <K extends keyof OrderFormSchema>(field: K, value: OrderFormSchema[K]) => void
  disabled?: boolean
  provinces: Array<{ id: string; name: string }>
  districts: Array<{ id: string; name: string }>
  wards: Array<{ id: string; name: string }>
  isProvincesLoading: boolean
  isDistrictsLoading: boolean
  isWardsLoading: boolean
  onProvinceChange: (provinceId: string) => void
  onDistrictChange: (districtId: string) => void
  onWardChange: (wardId: string) => void
  orderId?: string | null // ID của order (nếu có)
  orderInternalNotes?: Array<{
    content: string
    createdAt: string
    createdBy: string
    fullName?: string
    username?: string
  }> | null // Internal notes từ order (nếu đã có order)
}

/**
 * Component hiển thị thông tin khách hàng và địa chỉ
 */
export const CustomerInfoSection = memo(
  ({
    control,
    errors,
    availablePhones,
    isLookingUpCustomer,
    lookupCustomers,
    showCustomerSelector,
    selectedCustomerId,
    onSelectCustomer,
    onManualLookup,
    onFieldChange,
    disabled = false,
    provinces,
    districts,
    wards,
    isProvincesLoading,
    isDistrictsLoading,
    isWardsLoading,
    onProvinceChange,
    onDistrictChange,
    onWardChange,
    orderId,
    orderInternalNotes,
  }: CustomerInfoSectionProps) => {
    const { currentUser } = useAuthStore()
    const queryClient = useQueryClient()
    const [newNoteContent, setNewNoteContent] = useState("")
    const [isSubmittingNote, setIsSubmittingNote] = useState(false)

    // Chỉ watch các field cần thiết cho component này - không watch toàn form
    const name = useWatch({ control, name: "name" })
    const phone = useWatch({ control, name: "phone" })
    const notes = useWatch({ control, name: "notes" })
    const customerNote = useWatch({ control, name: "customerNote" })
    const internalNotes = useWatch({ control, name: "internalNotes" })
    const addressLine = useWatch({ control, name: "addressLine" })
    const provinceId = useWatch({ control, name: "provinceId" })
    const districtId = useWatch({ control, name: "districtId" })
    const wardId = useWatch({ control, name: "wardId" })

    // Khi có orderId, có thể thêm note qua API
    const handleAddInternalNote = useCallback(async () => {
      if (!orderId || !newNoteContent.trim() || !currentUser) return

      setIsSubmittingNote(true)
      try {
        await createInternalNote(orderId, newNoteContent.trim())
        setNewNoteContent("")
        showToast({
          status: "success",
          title: "Thành công",
          content: "Đã thêm ghi chú nội bộ",
        })
        // Invalidate order query để refetch
        await queryClient.invalidateQueries({
          queryKey: ["orders", orderId, "detail"],
        })
      } catch (error: any) {
        showToast({
          status: "failed",
          title: "Lỗi",
          content: error?.message || "Không thể thêm ghi chú",
        })
      } finally {
        setIsSubmittingNote(false)
      }
    }, [orderId, newNoteContent, currentUser, queryClient])

    // Khi chưa có orderId (tạo mới), thêm note vào form state
    const handleAddNewNoteToForm = useCallback(() => {
      if (!newNoteContent.trim() || !currentUser) return

      const newNote = {
        content: newNoteContent.trim(),
        createdAt: new Date().toISOString(),
        createdBy: currentUser.id,
        fullName: currentUser.fullName || undefined,
        username: currentUser.username || undefined,
      }

      const currentNotes = internalNotes || []
      onFieldChange("internalNotes", [...currentNotes, newNote])
      setNewNoteContent("")
    }, [newNoteContent, currentUser, internalNotes, onFieldChange])

    // Hiển thị internal notes từ order (nếu có) hoặc từ form (nếu đang tạo mới)
    // Ưu tiên orderInternalNotes nếu có, nếu không thì dùng internalNotes từ form
    const displayInternalNotes = orderId 
      ? (orderInternalNotes && orderInternalNotes.length > 0 ? orderInternalNotes : internalNotes)
      : internalNotes

    // Build values object chỉ với các field đã watch
    const values = {
      name,
      phone,
      notes,
      customerNote,
      addressLine,
      provinceId,
      districtId,
      wardId,
    } as Partial<OrderFormSchema>

    const customerOptions = useMemo(
      () => [...lookupCustomers, { id: "__new__", name: "Tạo khách hàng mới" }],
      [lookupCustomers],
    )

    const getCustomerLabel = (opt: any) => {
      if (opt.id === "__new__") {
        return "Tạo khách hàng mới"
      }
      const customer = opt as typeof lookupCustomers[0]
      const name = customer.name || "Không có tên"
      const phones =
        customer.phones && customer.phones.length > 0
          ? customer.phones.map((p: any) => p.national || p.international).join(", ")
          : ""
      return phones ? `${name} - ${phones}` : name
    }

    return (
      <section className="flex flex-col">
        <header className="flex items-center justify-between border-b border-line px-4 py-3">
          <div>
            <p className="text-[0.775rem] uppercase tracking-wide text-primary font-semibold">
              Khách hàng
            </p>
            <h5 className="text-[0.8rem] font-semibold text-slate-900">
              Thông tin liên hệ & địa chỉ
            </h5>
          </div>
        </header>
        <div className="p-4 space-y-4">
          {/* Customer Selector */}
          {isLookingUpCustomer && (
            <div className="space-y-2">
              <div className="h-4 w-40 bg-slate-200 rounded animate-pulse" />
              <div className="space-y-2">
                <div className="h-16 bg-slate-200 rounded-df animate-pulse" />
                <div className="h-10 bg-slate-200 rounded-df animate-pulse" />
              </div>
            </div>
          )}
          {!isLookingUpCustomer && showCustomerSelector && (
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-600">
                {lookupCustomers.length > 0
                  ? `Khách hàng tìm thấy (${lookupCustomers.length})`
                  : "Chọn khách hàng"}
              </label>
              <DefaultSelectDropdown
                options={customerOptions}
                value={selectedCustomerId === null ? "__new__" : selectedCustomerId || null}
                onChange={(option) => {
                  if (!option || option.id === "__new__") {
                    onSelectCustomer(null)
                  } else {
                    onSelectCustomer(option)
                  }
                }}
                getLabel={getCustomerLabel}
                getValue={(opt) => opt.id}
                placeholder="Chọn khách hàng"
                buttonClassName="input-normal"
                dropdownClassName="!min-w-[280px]"
                optionTextClassName="text-xs"
                usePortal={true}
                disabled={disabled}
              />
            </div>
          )}

          {/* Customer Fields */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-600">Tên khách hàng *</label>
              <input
                type="text"
                value={values.name}
                onChange={(e) => onFieldChange("name", e.target.value)}
                placeholder="Nhập tên khách hàng"
                className="input-normal"
                disabled={disabled}
              />
              {errors.name && <p className="text-xs text-red-600">{errors.name.message}</p>}
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-600">Số điện thoại *</label>
              <div className="flex gap-2">
                <div className="flex-1">
                  <PhoneInput
                    value={values.phone || ""}
                    onChange={(value) => onFieldChange("phone", value)}
                    phoneNumbers={availablePhones}
                    placeholder="Số điện thoại"
                    disabled={disabled}
                  />
                </div>
                {onManualLookup && !disabled && (
                  <button
                    type="button"
                    onClick={onManualLookup}
                    disabled={
                      isLookingUpCustomer ||
                      !values.phone?.trim() ||
                      values.phone.trim().length < 10
                    }
                    className={clsx(
                      "px-3 py-2 rounded-df border border-line text-xs font-medium transition-colors flex items-center gap-1.5",
                      isLookingUpCustomer ||
                        !values.phone?.trim() ||
                        values.phone.trim().length < 10
                        ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                        : "bg-white text-slate-700 hover:bg-slate-50 hover:border-primary",
                    )}
                    title="Tìm kiếm khách hàng theo số điện thoại"
                  >
                    <Search size={14} className={clsx(isLookingUpCustomer && "animate-spin")} />
                  </button>
                )}
              </div>
              {errors.phone && <p className="text-xs text-red-600">{errors.phone.message}</p>}
            </div>
          </div>

          {/* Address Section */}
          <CustomerAddressSection
            control={control}
            errors={errors}
            provinces={provinces}
            districts={districts}
            wards={wards}
            isProvincesLoading={isProvincesLoading}
            isDistrictsLoading={isDistrictsLoading}
            isWardsLoading={isWardsLoading}
            onProvinceChange={onProvinceChange}
            onDistrictChange={onDistrictChange}
            onWardChange={onWardChange}
            onFieldChange={onFieldChange}
            disabled={disabled}
          />

          {/* Notes */}
          <div className="border-t border-line pt-4 space-y-4">
            {/* Notes cũ (chỉ hiển thị, không cho edit) */}
            {notes && (
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-600">Ghi chú nội bộ (cũ)</label>
                <div className="w-full p-2 bg-slate-50 rounded border border-slate-200 text-sm text-slate-700 min-h-[60px]">
                  {notes}
                </div>
              </div>
            )}

            {/* Internal Notes */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-600">
                Ghi chú nội bộ
              </label>
              
              {/* Danh sách internal notes */}
              {displayInternalNotes && displayInternalNotes.length > 0 ? (
                <div className="space-y-2 max-h-[200px] overflow-y-auto custom-scrollbar">
                  {displayInternalNotes.map((note, index) => (
                    <div
                      key={index}
                      className="p-2 bg-slate-50 rounded border border-slate-200 text-[0.75rem]"
                    >
                      <p className="text-slate-900 mb-1">{note.content}</p>
                      <div className="flex items-center gap-2 text-slate-500 text-[0.7rem]">
                        <span>
                          {note.fullName || note.username || "Người dùng"}
                        </span>
                        <span>•</span>
                        <span>
                          {format(new Date(note.createdAt), "dd/MM/yyyy HH:mm")}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[0.75rem] text-slate-500 italic">Chưa có ghi chú nào</p>
              )}

              {/* Form thêm note mới */}
              <div className="space-y-1.5">
                <textarea
                  value={newNoteContent}
                  onChange={(e) => setNewNoteContent(e.target.value)}
                  placeholder="Nhập ghi chú nội bộ..."
                  className="w-full input-normal min-h-[80px] resize-y text-[0.75rem]"
                  rows={3}
                  disabled={disabled || isSubmittingNote}
                />
                {orderId ? (
                  // Có orderId: thêm qua API
                  <button
                    type="button"
                    onClick={handleAddInternalNote}
                    disabled={!newNoteContent.trim() || isSubmittingNote || disabled}
                    className="px-3 py-1.5 rounded bg-primary text-white text-[0.75rem] font-semibold hover:bg-primary-dark disabled:opacity-50 disabled:cursor-not-allowed transition"
                  >
                    {isSubmittingNote ? "Đang thêm..." : "Thêm ghi chú"}
                  </button>
                ) : (
                  // Chưa có orderId: thêm vào form state (sẽ lưu khi create)
                  <button
                    type="button"
                    onClick={handleAddNewNoteToForm}
                    disabled={!newNoteContent.trim() || disabled}
                    className="px-3 py-1.5 rounded bg-primary text-white text-[0.75rem] font-semibold hover:bg-primary-dark disabled:opacity-50 disabled:cursor-not-allowed transition"
                  >
                    Thêm ghi chú
                  </button>
                )}
              </div>
            </div>

            {/* Customer Note */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-600">Ghi chú cho khách</label>
              <textarea
                value={values.customerNote}
                onChange={(e) => onFieldChange("customerNote", e.target.value)}
                placeholder="Thông tin gửi khách hàng..."
                className="w-full input-normal min-h-[100px]"
                disabled={disabled}
              />
            </div>
          </div>
        </div>
      </section>
    )
  },
)

CustomerInfoSection.displayName = "CustomerInfoSection"

