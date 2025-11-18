"use client"

import { useConversationsContext } from "@/context/ConversationsContext"
import {
  createOrder,
  formatCreateOrderDto,
  formatUpdateOrderDto,
  Order,
  PaymentMethod,
  PaymentMethodOptions,
  updateOrder,
} from "@/features/orders"
import { formatCurrency } from "@/lib/server"
import { memo, useCallback, useEffect, useMemo, useState } from "react"
import { LuPlus as Plus } from "react-icons/lu"
import DefaultSelectDropdown from "../../form/dropdown/DefaultSelectDropdown"
import { showToast } from "../../ToastMessage"
import CurrencyInput from "./CurrencyInput"
import PhoneInput from "./PhoneInput"
import ProductRow from "./ProductRow"
import { flattenPhoneNumberVariants } from "@/lib/shared/types/phone-number-variants.type"

interface OrderFormProps {
  onSuccess?: () => void
  editingOrder?: Order | null
  onCancelEdit?: () => void
}

interface ProductItem {
  id: string
  title: string
  subtitle: string
  quantity: number
  price: number
}

const OrderForm = memo(({ onSuccess, editingOrder, onCancelEdit }: OrderFormProps) => {
  const { selectedConversation: conversation, selectedId } = useConversationsContext()
  const isEditMode = !!editingOrder

  // Customer Info
  const [name, setName] = useState("")
  const [phone, setPhone] = useState("")
  const [email, setEmail] = useState("")

  // Shipping Address
  const [street1, setStreet1] = useState("")
  const [street2, setStreet2] = useState("")
  const [city, setCity] = useState("")
  const [state, setState] = useState("")
  const [postalCode, setPostalCode] = useState("")
  const [country, setCountry] = useState("VN")

  // Products
  const [products, setProducts] = useState<ProductItem[]>([
    { id: Date.now().toString(), title: "", subtitle: "", quantity: 1, price: 0 },
  ])

  // Payment
  const [discount, setDiscount] = useState(0)
  const [freeShipping, setFreeShipping] = useState(false)
  const [shippingFee, setShippingFee] = useState(0)
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(PaymentMethod.COD)

  // Notes
  const [notes, setNotes] = useState("")
  const [customerNote, setCustomerNote] = useState("")

  const [isSubmitting, setIsSubmitting] = useState(false)
  const conversationPhones = useMemo(
    () => flattenPhoneNumberVariants(conversation?.phoneNumbers),
    [conversation?.phoneNumbers],
  )

  // Reset form khi chọn conversation khác (selectedId thay đổi) - CHỈ khi KHÔNG edit mode
  // Không reset khi socket update conversation object để tránh mất data đang nhập
  useEffect(() => {
    if (conversation && !isEditMode) {
      setName(conversation.userName || "")
      // Lấy phone từ phoneNumbers array, fallback về PSID nếu không có
      const phoneNumber = conversationPhones[0] || conversation.psid || ""
      setPhone(phoneNumber)
      setEmail("")
      setStreet1("")
      setStreet2("")
      setCity("")
      setState("")
      setPostalCode("")
      setCountry("VN")
      setProducts([{ id: Date.now().toString(), title: "", subtitle: "", quantity: 1, price: 0 }])
      setDiscount(0)
      setFreeShipping(false)
      setShippingFee(0)
      setPaymentMethod(PaymentMethod.COD)
      setNotes("")
      setCustomerNote("")
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, conversation, conversationPhones, isEditMode]) // Chỉ reset khi selectedId thay đổi (chọn conversation khác)

  // Load data từ editingOrder khi vào edit mode
  useEffect(() => {
    if (editingOrder) {
      setName(editingOrder.customer?.name || "")
      // Ưu tiên lấy từ customerPhone (field riêng của order), sau đó từ customer.phones
      const phoneValue =
        editingOrder.customerPhone ||
        editingOrder.customer?.phones?.[0]?.formattedNumber ||
        editingOrder.customer?.phones?.[0]?.internationalNumber ||
        ""
      setPhone(phoneValue)
      setEmail(editingOrder.customer?.email || "")

      // Shipping address
      setStreet1(editingOrder.shippingAddress?.street1 || "")
      setStreet2(editingOrder.shippingAddress?.street2 || "")
      setCity(editingOrder.shippingAddress?.city || "")
      setState(editingOrder.shippingAddress?.state || "")
      setPostalCode(editingOrder.shippingAddress?.postalCode || "")
      setCountry(editingOrder.shippingAddress?.country || "VN")

      // Products
      const loadedProducts = editingOrder.items.map((item) => ({
        id: item.id.toString(),
        title: item.title,
        subtitle: item.subtitle || "",
        quantity: item.quantity,
        price: Number(item.price),
      }))
      setProducts(
        loadedProducts.length > 0
          ? loadedProducts
          : [{ id: Date.now().toString(), title: "", subtitle: "", quantity: 1, price: 0 }],
      )

      // Payment
      setDiscount(editingOrder.discount)
      setShippingFee(editingOrder.shippingFee)
      setFreeShipping(editingOrder.shippingFee === 0)
      setPaymentMethod(editingOrder.paymentMethod)

      // Notes
      setNotes(editingOrder.notes || "")
      setCustomerNote(editingOrder.customerNote || "")
    }
  }, [editingOrder])

  // Calculate totals
  const subtotal = useMemo(() => {
    return products.reduce((sum, product) => {
      return sum + Number(product.quantity) * Number(product.price)
    }, 0)
  }, [products])

  const finalShippingFee = useMemo(() => {
    return freeShipping ? 0 : shippingFee
  }, [freeShipping, shippingFee])

  const totalAmount = useMemo(() => {
    return Number(subtotal) - Number(discount) + Number(finalShippingFee)
  }, [subtotal, discount, finalShippingFee])

  // Product handlers
  const addProduct = useCallback(() => {
    setProducts((prev) => [
      ...prev,
      { id: Date.now().toString(), title: "", subtitle: "", quantity: 1, price: 0 },
    ])
  }, [])

  const removeProduct = useCallback((id: string) => {
    setProducts((prev) => prev.filter((p) => p.id !== id))
  }, [])

  const updateProduct = useCallback((id: string, field: keyof ProductItem, value: any) => {
    setProducts((prev) => prev.map((p) => (p.id === id ? { ...p, [field]: value } : p)))
  }, [])

  // Clear form - reset về giá trị từ conversation
  const handleClear = useCallback(() => {
    setName(conversation?.userName || "")
    const phoneNumber = conversationPhones[0] || conversation?.psid || ""
    setPhone(phoneNumber)
    setEmail("")
    setStreet1("")
    setStreet2("")
    setCity("")
    setState("")
    setPostalCode("")
    setCountry("VN")
    setProducts([{ id: Date.now().toString(), title: "", subtitle: "", quantity: 1, price: 0 }])
    setDiscount(0)
    setFreeShipping(false)
    setShippingFee(0)
    setPaymentMethod(PaymentMethod.COD)
    setNotes("")
    setCustomerNote("")
  }, [conversation?.userName, conversation?.psid, conversationPhones])

  // Submit - Create hoặc Update (sử dụng utils để format DTO)
  const handleSubmit = useCallback(async () => {
    // Validation
    if (!name || !phone) {
      alert("Vui lòng nhập tên và số điện thoại khách hàng")
      return
    }

    const validProducts = products.filter((p) => p.title && p.quantity > 0 && p.price >= 0)
    if (validProducts.length === 0) {
      alert("Vui lòng thêm ít nhất 1 sản phẩm")
      return
    }

    setIsSubmitting(true)

    try {
      const formData = {
        name,
        phone,
        email,
        street1,
        street2,
        city,
        state,
        postalCode,
        country,
        products,
        discount,
        shippingFee,
        freeShipping,
        paymentMethod,
        notes,
        customerNote,
      }

      if (isEditMode && editingOrder) {
        // UPDATE MODE
        const dto = formatUpdateOrderDto({
          formData,
          customerId: editingOrder.customerId,
        })

        await updateOrder(editingOrder.id, dto)

        showToast({
          type: "SUCCESS",
          status: "success",
          title: "Cập nhật đơn hàng thành công!",
          content: "Cập nhật đơn hàng thành công!",
        })
      } else {
        // CREATE MODE
        const dto = formatCreateOrderDto({
          formData,
          conversationId: conversation?.id,
          sourcePlatformId: conversation?.psid,
        })

        await createOrder(dto)
        showToast({
          type: "SUCCESS",
          status: "success",
          title: "Tạo đơn hàng thành công!",
          content: "Tạo đơn hàng thành công!",
        })
      }

      handleClear()
      onSuccess?.()
    } catch (error: any) {
      showToast({
        type: "ERROR",
        status: "failed",
        title: "Không thể lưu đơn hàng!",
        content: error.message || "Không thể lưu đơn hàng",
      })
    } finally {
      setIsSubmitting(false)
    }
  }, [
    name,
    phone,
    email,
    conversation?.id,
    conversation?.psid,
    products,
    discount,
    shippingFee,
    freeShipping,
    paymentMethod,
    street1,
    street2,
    city,
    state,
    postalCode,
    country,
    notes,
    customerNote,
    handleClear,
    onSuccess,
    isEditMode,
    editingOrder,
  ])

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
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Tên khách hàng *"
              className="input-normal"
            />
            <PhoneInput
              value={phone}
              onChange={setPhone}
              phoneNumbers={conversationPhones}
              placeholder="Số điện thoại *"
            />
          </div>
          <input
            type="text"
            value={street1}
            onChange={(e) => setStreet1(e.target.value)}
            placeholder="Địa chỉ"
            className="input-normal"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Thành phố"
              className="input-normal"
            />
            <input
              type="text"
              value={state}
              onChange={(e) => setState(e.target.value)}
              placeholder="Tỉnh/Quận"
              className="input-normal"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              value={postalCode}
              onChange={(e) => setPostalCode(e.target.value)}
              placeholder="Mã bưu điện"
              className="input-normal"
            />
            <input
              type="text"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              placeholder="Quốc gia"
              className="input-normal"
            />
          </div>
        </div>

        {/* Products */}
        <div className="p-3 space-y-3 border-b border-line">
          <div className="flex items-center justify-between">
            <h5 className="text-[0.85rem] font-semibold">Sản phẩm</h5>
            <button
              type="button"
              onClick={addProduct}
              className="flex items-center gap-1 px-2 py-1 text-xs bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
            >
              <Plus className="w-3 h-3" />
              Thêm sản phẩm
            </button>
          </div>

          <div className="space-y-2">
            {products.map((product, index) => (
              <ProductRow
                key={product.id}
                index={index}
                product={product}
                canRemove={products.length > 1}
                onUpdate={updateProduct}
                onRemove={removeProduct}
              />
            ))}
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
                value={paymentMethod}
                getValue={(opt) => opt.value}
                getLabel={(opt) => opt.label}
                onChange={(opt) => setPaymentMethod(opt.value)}
                placeholder="Chọn phương thức"
                options={PaymentMethodOptions}
              />
            </div>
          </div>

          {/* Phí vận chuyển */}
          <div className="grid grid-cols-12 gap-2 items-center">
            <label className="col-span-4 text-xs font-medium text-slate-700">Phí vận chuyển:</label>
            <div className="col-span-8">
              <div className="flex items-center gap-2">
                <label className="flex items-center gap-1.5 text-xs">
                  <input
                    type="checkbox"
                    checked={freeShipping}
                    onChange={(e) => setFreeShipping(e.target.checked)}
                    className="rounded"
                  />
                  <span className="text-slate-600">Free</span>
                </label>
                {!freeShipping && (
                  <CurrencyInput
                    value={shippingFee}
                    onChange={setShippingFee}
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
              <CurrencyInput
                value={discount}
                onChange={setDiscount}
                placeholder="0"
                className="input-sm"
              />
            </div>
          </div>
        </div>

        {/* Notes */}
        <div className="p-3 space-y-3">
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Ghi chú nội bộ"
            className="input-normal resize-none"
            rows={2}
          />
          <textarea
            value={customerNote}
            onChange={(e) => setCustomerNote(e.target.value)}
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
})

OrderForm.displayName = "OrderForm"

export default OrderForm
