"use client"

import { memo, useCallback, useEffect, useMemo, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { TelesalesTask } from "@/features/telesales/types"
import {
  createOrder,
  updateOrder,
  formatCreateOrderDto,
  formatUpdateOrderDto,
  PaymentMethod,
  PaymentMethodOptions,
  OrderType,
} from "@/features/orders"
import { Order } from "@/features/orders/types/order.types"
import { showToast } from "@/components/common/ToastMessage"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import PhoneInput from "@/components/common/chat/conversation-order/PhoneInput"
import CurrencyInput from "@/components/common/chat/conversation-order/CurrencyInput"
import { LuPlus as Plus, LuTrash2 as Trash } from "react-icons/lu"
import { formatCurrency } from "@/lib/server"
import { flattenPhoneNumberVariants } from "@/lib/shared/types/phone-number-variants.type"
import { PaginatedResult } from "@/lib/shared/types"
import { getAllProducts } from "@/features/products/services/product-service"
import { Product } from "@/features/products/types/product.types"

interface TaskOrderFormProps {
  task: TelesalesTask
  order?: Order
  onSuccess?: () => void
  onCancel: () => void
}

interface ProductItem {
  id: string
  productId?: string
  title: string
  subtitle: string
  quantity: number
  price: number
}

const createEmptyProduct = (): ProductItem => ({
  id:
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : Date.now().toString(),
  productId: undefined,
  title: "",
  subtitle: "",
  quantity: 1,
  price: 0,
})

const TelesalesTaskOrderForm = memo(({ task, order, onSuccess, onCancel }: TaskOrderFormProps) => {
  const [name, setName] = useState("")
  const [phone, setPhone] = useState("")
  const [email, setEmail] = useState("")
  const [street1, setStreet1] = useState("")
  const [street2, setStreet2] = useState("")
  const [city, setCity] = useState("")
  const [state, setState] = useState("")
  const [postalCode, setPostalCode] = useState("")
  const [country, setCountry] = useState("VN")
  const [products, setProducts] = useState<ProductItem[]>([createEmptyProduct()])
  const [discount, setDiscount] = useState(0)
  const [freeShipping, setFreeShipping] = useState(false)
  const [shippingFee, setShippingFee] = useState(0)
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(PaymentMethod.COD)
  const [notes, setNotes] = useState("")
  const [customerNote, setCustomerNote] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)

  const {
    data: productResponse,
    isLoading: loadingProducts,
    refetch: refetchProducts,
  } = useQuery<PaginatedResult<Product>>({
    queryKey: ["products", "telesales-order"],
    queryFn: () => getAllProducts({ page: 1, limit: 200 }),
  })

  const availableProductList = productResponse?.data ?? []
  const productMap = useMemo(() => {
    const map = new Map<string, Product>()
    availableProductList.forEach((product) => map.set(product.id, product))
    return map
  }, [availableProductList])
  const taskPhoneVariants = useMemo(
    () => flattenPhoneNumberVariants(task.phones),
    [task.phones],
  )

  const availablePhones = useMemo(() => {
    const numbers = new Set<string>()
    if (task.phone) numbers.add(task.phone)
    taskPhoneVariants.forEach((p) => numbers.add(p))
    task.customer?.phones?.forEach((p) => {
      if (p.formattedNumber) numbers.add(p.formattedNumber)
      else if (p.internationalNumber) numbers.add(p.internationalNumber)
    })
    return Array.from(numbers).filter(Boolean)
  }, [task, taskPhoneVariants])

  useEffect(() => {
    // Nếu có order, populate từ order, nếu không thì populate từ task metadata
    if (order) {
      // Populate từ order
      setName(order.customer?.name || task.customerName || "")
      const customerPhone =
        order.customerPhone ||
        order.customer?.phones?.[0]?.formattedNumber ||
        order.customer?.phones?.[0]?.internationalNumber ||
        task.phone ||
        taskPhoneVariants[0] ||
        ""
      setPhone(customerPhone)
      setEmail(order.customer?.email || task.customer?.email || "")

      const shippingAddress = order.shippingAddress
      setStreet1(shippingAddress?.street1 || "")
      setStreet2(shippingAddress?.street2 || "")
      setCity(shippingAddress?.city || "")
      setState(shippingAddress?.state || "")
      setPostalCode(shippingAddress?.postalCode || "")
      setCountry(shippingAddress?.country || "VN")

      // Populate products từ order items
      const orderProducts =
        order.items && order.items.length > 0
          ? order.items.map((item, index) => {
            const fallbackId =
              typeof crypto !== "undefined" && crypto.randomUUID
                ? crypto.randomUUID()
                : `${Date.now()}-${index}`
            const productFromCatalog =
              (item?.productId && productMap.get(item.productId)) || undefined
            return {
              id: item.id || fallbackId,
              productId: item?.productId ?? productFromCatalog?.id,
              title: item?.title ?? productFromCatalog?.name ?? "",
              subtitle: item?.subtitle ?? productFromCatalog?.category?.name ?? "",
              quantity: Number(item?.quantity) > 0 ? Number(item.quantity) : 1,
              price: Number(item?.price) >= 0 ? Number(item.price) : Number(productFromCatalog?.price) ?? 0,
            } as ProductItem
          })
          : [createEmptyProduct()]

      setProducts(orderProducts)
      setDiscount(Number(order.discount) || 0)
      setShippingFee(Number(order.shippingFee) || 0)
      setFreeShipping(Number(order.shippingFee) === 0)
      setPaymentMethod(order.paymentMethod || PaymentMethod.COD)
      setNotes(order.notes || "")
      setCustomerNote(order.customerNote || "")
    } else {
      // Populate từ task metadata (logic cũ)
      const metadata = task.metadata ?? {}
      const defaultProducts =
        Array.isArray(metadata?.products) && metadata.products.length > 0
          ? metadata.products.map((item: any, index: number) => {
            const fallbackId =
              typeof crypto !== "undefined" && crypto.randomUUID
                ? crypto.randomUUID()
                : `${Date.now()}-${index}`
            const productFromCatalog =
              (item?.productId && productMap.get(item.productId)) || undefined
            return {
              id: fallbackId,
              productId: item?.productId ?? productFromCatalog?.id,
              title: item?.title ?? productFromCatalog?.name ?? "",
              subtitle: item?.subtitle ?? productFromCatalog?.category?.name ?? "",
              quantity: Number(item?.quantity) > 0 ? Number(item.quantity) : 1,
              price:
                Number(item?.price) >= 0
                  ? Number(item.price)
                  : Number(productFromCatalog?.price) ?? 0,
            } as ProductItem
          })
          : [createEmptyProduct()]

      setName(task.customerName || task.customer?.name || "")
      const customerPhone =
        task.customer?.phones?.[0]?.formattedNumber ||
        task.customer?.phones?.[0]?.internationalNumber ||
        ""
      setPhone(task.phone || taskPhoneVariants[0] || customerPhone || "")
      setEmail(task.customer?.email || "")
      setStreet1(metadata?.street1 || "")
      setStreet2(metadata?.street2 || "")
      setCity(metadata?.city || "")
      setState(metadata?.state || "")
      setPostalCode(metadata?.postalCode || "")
      setCountry(metadata?.country || "VN")
      setProducts(defaultProducts)
      setDiscount(Number(metadata?.discount) || 0)
      setShippingFee(Number(metadata?.shippingFee) || 0)
      setFreeShipping(Boolean(metadata?.freeShipping))
      setPaymentMethod(metadata?.paymentMethod || PaymentMethod.COD)
      setNotes(metadata?.notes || "")
      setCustomerNote(
        metadata?.customerMessage || metadata?.customerNote || task.metadata?.text || "",
      )
    }
  }, [task, order, taskPhoneVariants, productMap])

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

  const addProduct = useCallback(() => {
    setProducts((prev) => [...prev, createEmptyProduct()])
  }, [])

  const removeProduct = useCallback((id: string) => {
    setProducts((prev) => (prev.length <= 1 ? prev : prev.filter((p) => p.id !== id)))
  }, [])

  const updateProduct = useCallback((id: string, field: keyof ProductItem, value: any) => {
    setProducts((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p
        if (field === "quantity") {
          const parsed = Number(value)
          return { ...p, quantity: parsed > 0 ? parsed : 1 }
        }
        if (field === "price") {
          const parsed = Number(value)
          return { ...p, price: parsed >= 0 ? parsed : 0 }
        }
        return { ...p, [field]: value }
      }),
    )
  }, [])

  const handleSelectProduct = useCallback(
    (rowId: string, selectedProduct: Product | null) => {
      setProducts((prev) =>
        prev.map((item) => {
          if (item.id !== rowId) return item
          if (!selectedProduct) {
            return {
              ...item,
              productId: undefined,
              title: "",
              subtitle: "",
              price: 0,
            }
          }
          return {
            ...item,
            productId: selectedProduct.id,
            title: selectedProduct.name,
            subtitle: selectedProduct.category?.name ?? "",
            price: selectedProduct.price ?? item.price,
          }
        }),
      )
    },
    [],
  )

  const handleSubmit = useCallback(async () => {
    if (!task) return
    if (!name.trim() || !phone.trim()) {
      showToast({
        type: "WARNING",
        status: "default",
        title: "Thiếu thông tin",
        content: "Vui lòng nhập tên và số điện thoại khách hàng.",
      })
      return
    }

    const validProducts = products.filter((p) => p.title && p.quantity > 0 && p.price >= 0)
    if (validProducts.length === 0) {
      showToast({
        type: "WARNING",
        status: "default",
        title: "Thiếu sản phẩm",
        content: "Vui lòng thêm ít nhất 1 sản phẩm hợp lệ.",
      })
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

      if (order?.id) {
        // Cập nhật order hiện có
        const updateDto = formatUpdateOrderDto({
          formData,
          customerId: task.customerId ?? undefined,
        })
        await updateOrder(order.id, updateDto)
        showToast({
          type: "SUCCESS",
          status: "success",
          title: "Cập nhật đơn hàng thành công",
          content: `Đã cập nhật đơn hàng #${order.orderNumber} cho ${task.customerName || task.phone}`,
        })
      } else {
        // Tạo order mới
        const dto = formatCreateOrderDto({
          formData,
          customerId: task.customerId ?? undefined,
          orderType: OrderType.PHONE,
        })
        await createOrder(dto)
        showToast({
          type: "SUCCESS",
          status: "success",
          title: "Tạo đơn hàng thành công",
          content: `Đã tạo đơn hàng cho ${task.customerName || task.phone}`,
        })
      }
      onSuccess?.()
    } catch (error: any) {
      showToast({
        type: "ERROR",
        status: "failed",
        title: "Không thể tạo đơn hàng",
        content: error?.message || "Đã xảy ra lỗi khi tạo đơn hàng",
      })
    } finally {
      setIsSubmitting(false)
    }
  }, [
    customerNote,
    discount,
    email,
    freeShipping,
    name,
    notes,
    onSuccess,
    order,
    paymentMethod,
    phone,
    products,
    shippingFee,
    state,
    street1,
    street2,
    city,
    postalCode,
    country,
    task,
  ])

  return (
    <div className="w-[85vw] h-[85vh] bg-white">
      <div className="flex-1 overflow-y-auto custom-scrollbar">
        <div className="p-5">
          <div className="grid grid-cols-[1fr_1fr] gap-5">
            {/* Left Column: Customer info, Payment, Notes */}
            <div className="space-y-5">
              {/* Customer info */}
              <section className="rounded-xl border border-line shadow-sm bg-white">
                <header className="flex items-center justify-between border-b border-line px-4 py-3">
                  <div>
                    <p className="text-xs uppercase tracking-wide text-primary font-semibold">
                      Khách hàng
                    </p>
                    <h5 className="text-base font-semibold text-slate-900">
                      Thông tin liên hệ & địa chỉ
                    </h5>
                  </div>
                </header>
                <div className="p-4 space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-600">Tên khách hàng *</label>
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Nhập tên khách hàng"
                        className="input-normal"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-600">Số điện thoại *</label>
                      <PhoneInput
                        value={phone}
                        onChange={setPhone}
                        phoneNumbers={availablePhones}
                        placeholder="Số điện thoại"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-600">Email</label>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="Email"
                        className="input-normal"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-600">Quốc gia</label>
                      <input
                        type="text"
                        value={country}
                        onChange={(e) => setCountry(e.target.value)}
                        placeholder="VN"
                        className="input-normal"
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-600">Địa chỉ</label>
                    <input
                      type="text"
                      value={street1}
                      onChange={(e) => setStreet1(e.target.value)}
                      placeholder="Địa chỉ giao hàng"
                      className="input-normal"
                    />
                    <input
                      type="text"
                      value={street2}
                      onChange={(e) => setStreet2(e.target.value)}
                      placeholder="Địa chỉ bổ sung (không bắt buộc)"
                      className="input-normal"
                    />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-600">Thành phố</label>
                      <input
                        type="text"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="Thành phố"
                        className="input-normal"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-600">Quận / Huyện</label>
                      <input
                        type="text"
                        value={state}
                        onChange={(e) => setState(e.target.value)}
                        placeholder="Quận / Huyện"
                        className="input-normal"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-600">Mã bưu điện</label>
                      <input
                        type="text"
                        value={postalCode}
                        onChange={(e) => setPostalCode(e.target.value)}
                        placeholder="700000"
                        className="input-normal"
                      />
                    </div>
                  </div>
                </div>
              </section>

              {/* Payment */}
              <section className="rounded-xl border border-line shadow-sm bg-white">
                <header className="border-b border-line px-4 py-3">
                  <p className="text-xs uppercase tracking-wide text-primary font-semibold">
                    Thanh toán & vận chuyển
                  </p>
                  <h5 className="text-base font-semibold text-slate-900">Điều chỉnh chi phí</h5>
                </header>
                <div className="p-4 space-y-4">
                  <div className="grid grid-cols-1 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-600">Phương thức</label>
                      <DefaultSelectDropdown
                        value={
                          PaymentMethodOptions.find((option) => option.value === paymentMethod) || null
                        }
                        getLabel={(opt) => opt.label}
                        getValue={(opt) => opt.value}
                        options={PaymentMethodOptions}
                        placeholder="Chọn phương thức thanh toán"
                        allowClear
                        onChange={(option) => {
                          if (option) setPaymentMethod(option.value)
                          else setPaymentMethod(PaymentMethod.COD)
                        }}
                        buttonClassName="!py-2 !text-sm"
                        dropdownClassName="!min-w-[280px]"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-600">Giảm giá</label>
                      <CurrencyInput value={discount} onChange={setDiscount} placeholder="0" />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-600">Phí vận chuyển</label>
                      <CurrencyInput
                        value={shippingFee}
                        onChange={setShippingFee}
                        placeholder="0"
                        disabled={freeShipping}
                      />
                    </div>
                    <div className="space-y-1.5 flex items-end">
                      <label className="inline-flex items-center gap-2 text-xs text-slate-600">
                        <input
                          type="checkbox"
                          checked={freeShipping}
                          onChange={(e) => setFreeShipping(e.target.checked)}
                          className="rounded border-slate-300 text-primary focus:ring-primary"
                        />
                        Miễn phí vận chuyển
                      </label>
                    </div>
                  </div>
                </div>
              </section>

              {/* Notes */}
              <section className="rounded-xl border border-line shadow-sm bg-white">
                <header className="border-b border-line px-4 py-3">
                  <p className="text-xs uppercase tracking-wide text-primary font-semibold">Ghi chú</p>
                  <h5 className="text-base font-semibold text-slate-900">
                    Thông tin nội bộ & ghi chú cho khách
                  </h5>
                </header>
                <div className="p-4 space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-600">Ghi chú nội bộ</label>
                    <textarea
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Nhập ghi chú nội bộ..."
                      className="w-full input-normal min-h-[100px]"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-600">Ghi chú cho khách</label>
                    <textarea
                      value={customerNote}
                      onChange={(e) => setCustomerNote(e.target.value)}
                      placeholder="Thông tin gửi khách hàng..."
                      className="w-full input-normal min-h-[100px]"
                    />
                  </div>
                </div>
              </section>
            </div>

            {/* Right Column: Products, Summary, Actions */}
            <div className="space-y-5 flex flex-col">
              {/* Products */}
              <section className="rounded-xl border border-line shadow-sm bg-white flex-1 flex flex-col">
                <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
                  <div>
                    <p className="text-xs uppercase tracking-wide text-primary font-semibold">
                      Sản phẩm
                    </p>
                    <h5 className="text-base font-semibold text-slate-900">
                      Danh sách sản phẩm trong đơn
                    </h5>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => refetchProducts()}
                      className="px-3 py-1.5 text-xs border border-line rounded-md text-slate-600 hover:bg-slate-50 transition"
                    >
                      Làm mới
                    </button>
                    <button
                      type="button"
                      onClick={addProduct}
                      className="flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-md bg-blue-600 text-white hover:bg-blue-700 transition"
                    >
                      <Plus className="w-4 h-4" />
                      Thêm dòng
                    </button>
                  </div>
                </header>
                <div className="p-4">
                  <div className="overflow-x-auto custom-scrollbar">
                    <table className="w-full text-xs border border-line rounded-lg overflow-hidden">
                      <thead className="bg-slate-50 text-slate-600">
                        <tr>
                          <th className="px-3 py-2 w-10 text-left font-semibold">#</th>
                          <th className="px-3 py-2 text-left font-semibold min-w-[220px]">Sản phẩm</th>
                          <th className="px-3 py-2 text-left font-semibold min-w-[140px]">Ghi chú</th>
                          <th className="px-3 py-2 text-left font-semibold w-32">Đơn giá</th>
                          <th className="px-3 py-2 text-left font-semibold w-28">Số lượng</th>
                          <th className="px-3 py-2 text-right font-semibold w-32">Thành tiền</th>
                          <th className="px-3 py-2 text-center font-semibold w-16">Xoá</th>
                        </tr>
                      </thead>
                      <tbody>
                        {products.map((product, index) => (
                          <tr
                            key={product.id}
                            className="border-t border-line even:bg-slate-50/40 text-slate-800"
                          >
                            <td className="px-3 py-2 align-top">
                              <span className="rounded-full bg-slate-100 text-slate-600 px-2 py-1 text-[0.7rem] font-semibold">
                                {index + 1}
                              </span>
                            </td>
                            <td className="px-3 py-2 align-top">
                              <DefaultSelectDropdown<Product>
                                options={availableProductList}
                                value={product.productId ?? null}
                                allowClear
                                onChange={(opt) => handleSelectProduct(product.id, opt)}
                                getLabel={(opt) =>
                                  `${opt.name}${opt.unit ? ` · ${opt.unit}` : ""}`
                                }
                                getValue={(opt) => opt.id}
                                placeholder="Chọn sản phẩm"
                                buttonClassName="!py-2 !text-xs !rounded-md"
                                dropdownClassName="!min-w-[280px]"
                                optionTextClassName="text-xs"
                              />
                            </td>
                            <td className="px-3 py-2 align-top">
                              <input
                                type="text"
                                value={product.subtitle}
                                onChange={(e) => updateProduct(product.id, "subtitle", e.target.value)}
                                placeholder="Ghi chú thêm..."
                                className="input-normal !py-2 !text-xs"
                              />
                            </td>
                            <td className="px-3 py-2 align-top">
                              <CurrencyInput
                                value={product.price}
                                onChange={(value) => updateProduct(product.id, "price", value)}
                                placeholder="0"
                              />
                            </td>
                            <td className="px-3 py-2 align-top">
                              <input
                                type="number"
                                min={1}
                                value={product.quantity}
                                onChange={(e) => updateProduct(product.id, "quantity", e.target.value)}
                                className="input-normal !py-2 !text-xs"
                              />
                            </td>
                            <td className="px-3 py-2 text-right align-top font-semibold text-slate-900">
                              {formatCurrency(product.quantity * product.price)}
                            </td>
                            <td className="px-3 py-2 align-top text-center">
                              <button
                                type="button"
                                onClick={() => removeProduct(product.id)}
                                disabled={products.length === 1}
                                className="inline-flex items-center justify-center w-8 h-8 rounded-md border border-line text-slate-500 hover:text-red-600 hover:border-red-200 disabled:opacity-40 disabled:cursor-not-allowed transition"
                              >
                                <Trash size={16} />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {loadingProducts && (
                      <p className="text-xs text-slate-500 mt-2">Đang tải danh sách sản phẩm...</p>
                    )}
                  </div>
                </div>
              </section>

              {/* Summary & Actions */}
              <section className="rounded-xl border border-line shadow-sm bg-white">
                <header className="border-b border-line px-4 py-3">
                  <p className="text-xs uppercase tracking-wide text-primary font-semibold">
                    Tổng tiền
                  </p>
                  <h5 className="text-base font-semibold text-slate-900">Chi tiết thanh toán</h5>
                </header>
                <div className="p-4 space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-600">Tạm tính</span>
                    <span className="font-semibold text-slate-900">{formatCurrency(subtotal)}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-600">Giảm giá</span>
                    <span className="font-semibold text-rose-600">- {formatCurrency(discount)}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-600">Phí vận chuyển</span>
                    <span className="font-semibold text-slate-900">{formatCurrency(finalShippingFee)}</span>
                  </div>
                  <div className="border-t border-line pt-3 flex items-center justify-between">
                    <span className="text-sm uppercase text-primary font-semibold">Tổng cộng</span>
                    <span className="text-2xl font-bold text-primary">{formatCurrency(totalAmount)}</span>
                  </div>
                  <div className="flex items-center gap-2 pt-2">
                    <button
                      type="button"
                      onClick={onCancel}
                      className="flex-1 px-4 py-2 rounded-md border border-line text-sm font-medium text-slate-600 hover:bg-slate-50 transition"
                      disabled={isSubmitting}
                    >
                      Hủy
                    </button>
                    <button
                      type="button"
                      onClick={handleSubmit}
                      disabled={isSubmitting}
                      className="flex-1 px-4 py-2 rounded-md bg-primary text-white text-sm font-semibold hover:bg-primary-dark disabled:opacity-50 disabled:cursor-not-allowed transition"
                    >
                      {isSubmitting ? "Đang lưu..." : order?.id ? "Cập nhật đơn" : "Tạo đơn hàng"}
                    </button>
                  </div>
                </div>
              </section>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
})

TelesalesTaskOrderForm.displayName = "TelesalesTaskOrderForm"

export default TelesalesTaskOrderForm

