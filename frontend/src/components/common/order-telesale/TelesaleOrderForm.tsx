"use client"

import { useTelesalesTasks } from "@/app/(private)/(telesale)/telesale/contexts/TelesalesTasksContext"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import { showErrorToast, showSuccessToast } from "@/components/common/ToastMessage"
import { checkAddressMappings, type ProviderMappingResult } from "@/features/address"
import { lookupCustomer } from "@/features/customers"
import type { Order } from "@/features/orders"
import { formatCreateOrderDto, formatUpdateOrderDto, PaymentMethodOptions } from "@/features/orders"
import { createOrUpdateOrder } from "@/features/orders/services/order.service"
import type { TelesalesTask } from "@/features/telesales/types"
import { formatCurrency } from "@/lib/server"
import {
  OrderStatus,
  OrderType,
  PaymentMethod,
  ShippingMethod,
  ShippingProvider,
} from "@/lib/shared/enums/order.enums"
import { flattenPhoneNumberVariants } from "@/lib/shared/types/phone-number-variants.type"
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react"
import { FormProvider } from "react-hook-form"
import CurrencyInput from "../form/CurrencyInput"
import { CustomerInfoSection } from "./components/CustomerInfoSection"
import { useOrderForm } from "./hooks/useOrderForm"
import { OrderStatusHeader } from "./components/OrderStatusHeader"
import { ShippingConfigSection } from "./components/ShippingConfigSection"
import { canEditOrder } from "./utils/canEditOrder"
import { OrderProductsSection } from "./components/OrderProductsSection"
import { IntegrationProvider } from "@/lib/shared/enums"

interface TelesaleOrderFormProps {
  /** Telesales task */
  task: TelesalesTask
  /** Order hiện tại (nếu đang edit) */
  order?: Order | null
  /** Callback khi submit thành công */
  onSuccess?: (order: Order) => void
  /** Callback khi cancel */
  onCancel?: () => void
  /** Available products list từ flow */
  availableProducts: Array<{
    id: string
    name: string
    price?: number
    unit?: string
    category?: { name: string }
  }>
  /** Chế độ chỉ đọc - không cho phép chỉnh sửa */
  readOnly?: boolean
}

/**
 * Order form cho telesales
 * Giao diện giống OrderForm nhưng có thêm logic đặc biệt cho telesales
 */
const TelesaleOrderForm = memo(
  ({ task, order, onSuccess, onCancel, availableProducts, readOnly = false }: TelesaleOrderFormProps) => {
    const { updateTask, integrationConfigs, isLoadingIntegrationConfigs } = useTelesalesTasks()
    const [isLookingUpCustomer, setIsLookingUpCustomer] = useState(false)
    const [lookupCustomers, setLookupCustomers] = useState<
      Array<{ id: string; name?: string; phones?: any[] }>
    >([])
    const [showCustomerSelector, setShowCustomerSelector] = useState(false)
    const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null)
    const [providerMappings, setProviderMappings] = useState<Record<string, ProviderMappingResult>>(
      {},
    )
    const [isCheckingMappings, setIsCheckingMappings] = useState(false)
    const [isOrderConfirmed, setIsOrderConfirmed] = useState(false)

    // Check edit permission
    const isEditable = readOnly ? false : canEditOrder(order)
    const isEditMode = !!order

    const taskPhoneVariants = useMemo(() => flattenPhoneNumberVariants(task.phones), [task.phones])

    const availablePhones = useMemo(() => {
      const numbers = new Set<string>()
      if (task.phone) numbers.add(task.phone)
      taskPhoneVariants.forEach((p) => numbers.add(p))
      task.customer?.phones?.forEach((p) => {
        if (p.international) numbers.add(p.international)
        else if (p.national) numbers.add(p.national)
      })
      return Array.from(numbers).filter(Boolean)
    }, [task, taskPhoneVariants])

    // Lấy metadata từ task
    const taskMetadata = task.metadata as any
    const providerId = taskMetadata?.providerId
    const channelId = taskMetadata?.channelId
    const conversationId = taskMetadata?.conversationId
    const psid = taskMetadata?.psid

    const {
      form,
      values,
      errors,
      isSubmitting,
      provinces,
      districts,
      wards,
      isProvincesLoading,
      isDistrictsLoading,
      isWardsLoading,
      totalAmount,
      itemFields,
      updateField,
      setValue,
      addOrderItem,
      removeOrderItem,
      updateOrderItem,
      handleProvinceChange,
      handleDistrictChange,
      handleWardChange,
      selectProduct,
    } = useOrderForm({
      order,
      initialData: {
        name: task.customerName || task.customer?.name || "",
        phone:
          task.phone ||
          taskPhoneVariants[0] ||
          task.customer?.phones?.[0]?.national ||
          task.customer?.phones?.[0]?.international ||
          "",
        email: task.customer?.email || "",
        addressLine: order?.shippingAddressLine || task?.order?.shippingAddress?.address || "",
        provinceId: order?.shippingProvinceId || "",
        districtId: order?.shippingDistrictId || "",
        wardId: order?.shippingWardId || "",
        country: order?.shippingCountry || task?.order?.shippingAddress?.country || "VN",
        discount: Number(order?.discount || task?.order?.discount) || 0,
        freeShipping: Number(order?.shippingFee || task?.order?.shippingFee) === 0,
        shippingFee: Number(order?.shippingFee || task?.order?.shippingFee) || 0,
        paymentMethod: order?.paymentMethod || task?.order?.paymentMethod || PaymentMethod.COD,
        notes: order?.notes || task?.order?.notes || "",
        customerNote: order?.customerNote || task?.order?.customerNote || "",
      },
      taskId: task.id,
      customerId: selectedCustomerId || task.customerId || undefined,
      providerId,
      channelId,
      conversationId,
      sourcePlatformId: psid,
      orderType: OrderType.PHONE,
      useStructuredAddress: true,
      onSuccess: () => {},
      onError: () => {},
    })

    // Lưu địa chỉ đã check để tránh check lại không cần thiết
    const checkedAddressRef = useRef<{
      provinceId?: string
      districtId?: string
      wardId?: string
    } | null>(null)

    // Load shipping config khi vào edit mode
    // Chỉ load khi order.id thay đổi hoặc lần đầu mount, không load lại khi order metadata thay đổi
    const orderConfigIdRef = useRef<string | null>(null)
    // Track shopId đã load pick để tránh load lại không cần thiết
    const loadedShopIdRef = useRef<string | null>(null)

    useEffect(() => {
      if (order?.id && isEditMode) {
        // Lấy configId từ currentShipment hoặc lastShipment
        const configId =
          order.currentShipment?.metadata?.configId || order.lastShipment?.metadata?.configId

        // Chỉ update nếu configId thay đổi hoặc chưa được set
        if (configId && configId !== orderConfigIdRef.current) {
          // Xử lý INTERNAL provider - không cần check trong integrationConfigs
          if (configId === "INTERNAL") {
            setValue("shippingConfigId", configId)
            orderConfigIdRef.current = configId

            // Load pick address từ shipment nếu có
            const shipmentPick = order.currentShipment?.pick || order.lastShipment?.pick
            if (shipmentPick) {
              setValue("pickName", shipmentPick.name || "")
              setValue("pickPhone", shipmentPick.phone || "")
              setValue("pickAddress", shipmentPick.address || "")
              setValue("pickProvinceId", shipmentPick.provinceId || "")
              setValue("pickDistrictId", shipmentPick.districtId || "")
              setValue("pickWardId", shipmentPick.wardId || "")
              setValue("pickProviderProvinceId", shipmentPick.providerProvinceId || "")
              setValue("pickProviderDistrictId", shipmentPick.providerDistrictId || "")
              setValue("pickProviderWardId", shipmentPick.providerWardId || "")
            }
          } else {
            // Đối với external providers, cần đợi integrationConfigs load xong
            // Nếu đang loading, không làm gì cả, sẽ chạy lại khi integrationConfigs đã load
            if (isLoadingIntegrationConfigs) {
              return
            }

            // Kiểm tra config có tồn tại trong danh sách configs không
            const configExists = integrationConfigs.some((c) => c.id === configId)
            if (configExists) {
              setValue("shippingConfigId", configId)
              orderConfigIdRef.current = configId

              // Load shopId từ metadata
              const metadata = order.currentShipment?.metadata || order.lastShipment?.metadata
              if (metadata?.shopId) {
                setValue("providerConfig.shopId", metadata.shopId)
              }

              // Load pick address từ shipment nếu có
              const shipmentPick = order.currentShipment?.pick || order.lastShipment?.pick
              if (shipmentPick) {
                setValue("pickName", shipmentPick.name || "")
                setValue("pickPhone", shipmentPick.phone || "")
                setValue("pickAddress", shipmentPick.address || "")
                setValue("pickProvinceId", shipmentPick.provinceId || "")
                setValue("pickDistrictId", shipmentPick.districtId || "")
                setValue("pickWardId", shipmentPick.wardId || "")
                setValue("pickProviderProvinceId", shipmentPick.providerProvinceId || "")
                setValue("pickProviderDistrictId", shipmentPick.providerDistrictId || "")
                setValue("pickProviderWardId", shipmentPick.providerWardId || "")
                // Đánh dấu đã load pick từ shipment để không bị ghi đè bởi shop data
                // Chỉ khi shopId từ shipment khớp với shopId hiện tại
                if (metadata?.shopId) {
                  loadedShopIdRef.current = metadata.shopId
                }
              }
            } else {
              // Config không tồn tại, reset
              setValue("shippingConfigId", "")
              orderConfigIdRef.current = null
            }
          }
        } else if (!configId && orderConfigIdRef.current) {
          // Không còn configId, reset
          setValue("shippingConfigId", "")
          orderConfigIdRef.current = null
        }

        // Chỉ reset mappings nếu địa chỉ thay đổi, không reset khi chỉ order metadata thay đổi
        const currentAddress = {
          provinceId: order.shippingProvinceId,
          districtId: order.shippingDistrictId,
          wardId: order.shippingWardId,
        }
        const prevAddress = checkedAddressRef.current

        // Chỉ reset nếu địa chỉ thực sự thay đổi hoặc chưa từng check
        if (
          !prevAddress ||
          prevAddress.provinceId !== currentAddress.provinceId ||
          prevAddress.districtId !== currentAddress.districtId ||
          prevAddress.wardId !== currentAddress.wardId
        ) {
          setProviderMappings({})
        }
      } else if (!order?.id) {
        // Reset khi không có order
        setValue("shippingConfigId", "")
        setValue("providerConfig.shopId", "")
        setProviderMappings({})
        checkedAddressRef.current = null
        orderConfigIdRef.current = null
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [
      order?.id, // Chỉ trigger khi order.id thay đổi (order mới hoặc order khác)
      // Không thêm order.currentShipment?.metadata vì sẽ trigger mỗi khi order update
      integrationConfigs,
      isLoadingIntegrationConfigs, // Thêm dependency để trigger lại khi integrationConfigs load xong
      isEditMode,
      setValue,
    ])

    // Lấy danh sách providers unique từ configs
    const uniqueProviders = useMemo(() => {
      const providers = new Set<string>()
      integrationConfigs.forEach((config) => {
        providers.add(config.provider)
      })
      return Array.from(providers)
    }, [integrationConfigs])

    // Tự động check mappings khi đã chọn đủ province/district/ward
    // Chỉ check khi địa chỉ thay đổi, KHÔNG check lại khi shippingConfigId thay đổi
    useEffect(() => {
      if (values.provinceId && values.districtId && values.wardId && uniqueProviders.length > 0) {
        // Kiểm tra xem địa chỉ có thay đổi không
        const currentAddress = {
          provinceId: values.provinceId,
          districtId: values.districtId,
          wardId: values.wardId,
        }
        const prevAddress = checkedAddressRef.current

        // Chỉ check nếu địa chỉ thực sự thay đổi hoặc chưa từng check
        if (
          !prevAddress ||
          prevAddress.provinceId !== currentAddress.provinceId ||
          prevAddress.districtId !== currentAddress.districtId ||
          prevAddress.wardId !== currentAddress.wardId
        ) {
          const checkMappings = async () => {
            setIsCheckingMappings(true)
            try {
              const result = await checkAddressMappings({
                provinceId: values.provinceId!,
                districtId: values.districtId!,
                wardId: values.wardId!,
                providers: uniqueProviders,
              })
              setProviderMappings(result)

              // Lưu địa chỉ đã check
              checkedAddressRef.current = currentAddress

              // Tự động chọn INTERNAL nếu chưa chọn (chỉ khi không phải edit mode)
              if (!isEditMode && !values.shippingConfigId) {
                setValue("shippingConfigId", "INTERNAL")
              }
            } catch (error) {
              console.error("Failed to check address mappings:", error)
            } finally {
              setIsCheckingMappings(false)
            }
          }

          checkMappings()
        }
      } else {
        setProviderMappings({})
        checkedAddressRef.current = null
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [
      values.provinceId,
      values.districtId,
      values.wardId,
      // KHÔNG thêm values.shippingConfigId vào đây - chỉ check khi địa chỉ thay đổi
      uniqueProviders,
      // isEditMode và integrationConfigs chỉ dùng trong logic tự động chọn, không cần trigger re-check
    ])

    // Lấy phone từ task để lookup - chỉ lấy 1 lần khi component mount
    const initialTaskPhoneRef = useRef<string | null>(null)

    // Chỉ set phone ban đầu 1 lần khi component mount
    if (initialTaskPhoneRef.current === null) {
      initialTaskPhoneRef.current =
        task.phone ||
        taskPhoneVariants[0] ||
        task.customer?.phones?.[0]?.national ||
        task.customer?.phones?.[0]?.international ||
        ""
    }

    // Customer lookup logic - chỉ call 1 lần khi form mở, dựa trên phone từ task
    // Chỉ lookup khi order status là NEW hoặc không có order (create mode)
    useEffect(() => {
      // Không lookup nếu order đã được confirmed hoặc có status khác NEW
      if (order?.orderStatus && order.orderStatus !== OrderStatus.NEW) {
        setLookupCustomers([])
        setShowCustomerSelector(false)
        setIsLookingUpCustomer(false)
        return
      }

      const taskPhone = initialTaskPhoneRef.current

      if (!taskPhone || taskPhone.trim().length < 10) {
        setLookupCustomers([])
        setShowCustomerSelector(false)
        setSelectedCustomerId(null)
        return
      }

      let isMounted = true

      const performLookup = async () => {
        setIsLookingUpCustomer(true)
        try {
          const customersResult = await lookupCustomer({ phone: taskPhone })

          if (!isMounted) return

          const customers: Array<{ id: string; name?: string; phones?: any[] }> =
            customersResult.map((customer) => ({
              id: customer.id,
              name: customer.name,
              phones: customer.phones,
            }))

          setLookupCustomers(customers)
          setShowCustomerSelector(true)

          if (customers.length === 1) {
            setSelectedCustomerId(customers[0].id)
            setValue("customerId", customers[0].id)
            setValue("name", customers[0].name || "")
            if (customers[0].phones && customers[0].phones.length > 0) {
              const firstPhone = customers[0].phones[0]
              setValue("phone", firstPhone.national || firstPhone.international || taskPhone)
            }
          } else if (task.customerId) {
            const matchingCustomer = customers.find((c) => c.id === task.customerId)
            if (matchingCustomer) {
              setSelectedCustomerId(matchingCustomer.id)
              setValue("customerId", matchingCustomer.id)
              setValue("name", matchingCustomer.name || "")
              if (matchingCustomer.phones && matchingCustomer.phones.length > 0) {
                const firstPhone = matchingCustomer.phones[0]
                setValue("phone", firstPhone.national || firstPhone.international || taskPhone)
              }
            } else {
              setSelectedCustomerId(null)
              setValue("customerId", null)
            }
          } else {
            setSelectedCustomerId(null)
            setValue("customerId", null)
          }
        } catch (error) {
          if (!isMounted) return
          console.error("Failed to lookup customer:", error)
          setLookupCustomers([])
          setShowCustomerSelector(true)
        } finally {
          if (isMounted) {
            setIsLookingUpCustomer(false)
          }
        }
      }

      performLookup()

      return () => {
        isMounted = false
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [order?.orderStatus]) // Chạy khi order status thay đổi

    // Handle customer selection
    const handleSelectCustomer = useCallback(
      (customer: { id: string; name?: string; phones?: any[] } | null) => {
        if (customer) {
          setSelectedCustomerId(customer.id)
          setValue("customerId", customer.id)
          setValue("name", customer.name || "")
          if (customer.phones && customer.phones.length > 0) {
            const firstPhone = customer.phones[0]
            setValue("phone", firstPhone.national || firstPhone.international || values.phone)
          }
        } else {
          setSelectedCustomerId(null)
          setValue("customerId", null)
        }
      },
      [setValue, values.phone],
    )

    // Handle manual lookup - lookup lại dựa trên phone hiện tại trong form
    // Chỉ cho phép lookup khi order status là NEW hoặc không có order
    const handleManualLookup = useCallback(async () => {
      // Không cho phép lookup nếu order đã được confirmed
      if (order?.orderStatus && order.orderStatus !== OrderStatus.NEW) {
        showErrorToast({
          title: "Không thể tìm kiếm",
          content: "Chỉ có thể tìm kiếm khách hàng khi đơn hàng ở trạng thái mới (NEW)",
        })
        return
      }

      const phoneToLookup = values.phone?.trim()

      if (!phoneToLookup || phoneToLookup.length < 10) {
        showErrorToast({
          title: "Số điện thoại không hợp lệ",
          content: "Vui lòng nhập số điện thoại có ít nhất 10 ký tự",
        })
        return
      }

      setIsLookingUpCustomer(true)
      try {
        const customersResult = await lookupCustomer({ phone: phoneToLookup })

        const customers: Array<{ id: string; name?: string; phones?: any[] }> = customersResult.map(
          (customer) => ({
            id: customer.id,
            name: customer.name,
            phones: customer.phones,
          }),
        )

        setLookupCustomers(customers)
        setShowCustomerSelector(true)

        if (customers.length === 1) {
          setSelectedCustomerId(customers[0].id)
          setValue("customerId", customers[0].id)
          setValue("name", customers[0].name || "")
          if (customers[0].phones && customers[0].phones.length > 0) {
            const firstPhone = customers[0].phones[0]
            setValue("phone", firstPhone.national || firstPhone.international || phoneToLookup)
          }
        } else if (task.customerId) {
          const matchingCustomer = customers.find((c) => c.id === task.customerId)
          if (matchingCustomer) {
            setSelectedCustomerId(matchingCustomer.id)
            setValue("customerId", matchingCustomer.id)
            setValue("name", matchingCustomer.name || "")
            if (matchingCustomer.phones && matchingCustomer.phones.length > 0) {
              const firstPhone = matchingCustomer.phones[0]
              setValue("phone", firstPhone.national || firstPhone.international || phoneToLookup)
            }
          } else {
            setSelectedCustomerId(null)
            setValue("customerId", null)
          }
        } else {
          setSelectedCustomerId(null)
          setValue("customerId", null)
        }
      } catch (error) {
        console.error("Failed to lookup customer:", error)
        setLookupCustomers([])
        setShowCustomerSelector(true)
        showErrorToast({
          title: "Không thể tìm kiếm khách hàng",
          content: error instanceof Error ? error.message : "Vui lòng thử lại sau",
        })
      } finally {
        setIsLookingUpCustomer(false)
      }
    }, [values.phone, task.customerId, order?.orderStatus, setValue])

    // Handle submit với shipment data
    const handleSubmit = useCallback(async () => {
      if (!isEditable) {
        showErrorToast({
          title: "Không thể chỉnh sửa",
          content: "Đơn hàng này đã được gửi vận chuyển, không thể chỉnh sửa.",
        })
        return
      }

      try {
        // Lấy pick address từ form values (đã được tự động load từ shop hoặc shipment)
        // Nếu không có trong form, fallback về shipment (edit mode)
        const shipmentPick = order?.currentShipment?.pick

        const formData = {
          name: values.name.trim(),
          phone: values.phone.trim(),
          email: values.email?.trim() || "",
          addressLine: values.addressLine.trim(),
          provinceId: values.provinceId,
          districtId: values.districtId,
          wardId: values.wardId,
          country: values.country.trim() || "VN",
          products: values.items,
          discount: values.discount,
          shippingFee: values.freeShipping ? 0 : values.shippingFee,
          freeShipping: values.freeShipping,
          paymentMethod: values.paymentMethod,
          notes: values.notes?.trim() || "",
          customerNote: values.customerNote?.trim() || "",
          // Pick address fields - ưu tiên form values (từ shop), fallback về shipment (edit mode)
          pickName: values.pickName || shipmentPick?.name || "",
          pickPhone: values.pickPhone || shipmentPick?.phone || "",
          pickAddress: values.pickAddress || shipmentPick?.address || "",
          pickProvinceId: values.pickProvinceId || shipmentPick?.provinceId || "",
          pickDistrictId: values.pickDistrictId || shipmentPick?.districtId || "",
          pickWardId: values.pickWardId || shipmentPick?.wardId || "",
          pickProviderProvinceId:
            values.pickProviderProvinceId || shipmentPick?.providerProvinceId || "",
          pickProviderDistrictId:
            values.pickProviderDistrictId || shipmentPick?.providerDistrictId || "",
          pickProviderWardId: values.pickProviderWardId || shipmentPick?.providerWardId || "",
        }

        // Chuẩn bị shipment data nếu có config được chọn
        // Có thể tạo mới hoặc update shipment tùy vào việc đã có currentShipment hay chưa
        let shipmentData:
          | {
              shippingProvider: string
              shippingMethod: string
              configId?: string
              shopId?: string
              serviceTypeId?: number
              providerProvinceId?: string
              providerDistrictId?: string
              providerWardId?: string
              shipmentItems: Array<{
                title: string
                quantity: number
                price: number
                weight?: number
                length?: number
                width?: number
                height?: number
                sku?: string
                productId?: string
                orderItemId?: string
              }>
            }
          | undefined

        // Tạo hoặc update shipment nếu có shippingConfigId được chọn hoặc là INTERNAL
        if (values.shippingConfigId) {
          // Xử lý INTERNAL provider - không cần config, không cần mapping
          if (values.shippingConfigId === "INTERNAL") {
            const shipmentItems = values.items
              .filter((item) => item.productId && !item.isGift)
              .map((item) => ({
                title: item.title,
                quantity: item.quantity,
                price: item.price,
                weight: item.weight,
                length: item.length,
                width: item.width,
                height: item.height,
                productId: item.productId,
                orderItemId: isEditMode && item.id ? item.id : undefined,
              }))

            if (shipmentItems.length > 0) {
              shipmentData = {
                shippingProvider: ShippingProvider.INTERNAL,
                shippingMethod: ShippingMethod.STANDARD,
                // INTERNAL không cần configId, shopId, serviceTypeId
                // INTERNAL không cần provider address mapping, dùng internal address
                providerProvinceId: values.provinceId,
                providerDistrictId: values.districtId,
                providerWardId: values.wardId,
                shipmentItems,
              }
            }
          } else {
            // Xử lý external providers (GHN, GHTK, etc.)
            const selectedConfig = integrationConfigs.find((c) => c.id === values.shippingConfigId)
            if (selectedConfig) {
              const provider = selectedConfig.provider
              const mappingResult = providerMappings[provider]

              // Chỉ tạo/update shipment nếu có mapping
              if (mappingResult?.hasMapping) {
                const providerProvinceId = mappingResult.province?.providerAddressId
                const providerDistrictId = mappingResult.district?.providerAddressId
                const providerWardId = mappingResult.ward?.providerAddressId

                const shipmentItems = values.items
                  .filter((item) => item.productId && !item.isGift)
                  .map((item) => ({
                    title: item.title,
                    quantity: item.quantity,
                    price: item.price,
                    weight: item.weight,
                    length: item.length,
                    width: item.width,
                    height: item.height,
                    productId: item.productId,
                    orderItemId: isEditMode && item.id ? item.id : undefined,
                  }))

                if (
                  shipmentItems.length > 0 &&
                  providerProvinceId &&
                  providerDistrictId &&
                  providerWardId
                ) {
                  // Map IntegrationProvider to ShippingProvider
                  const providerMap: Record<string, ShippingProvider> = {
                    [IntegrationProvider.GHN]: ShippingProvider.GHN,
                    [IntegrationProvider.GHTK]: ShippingProvider.GHTK,
                    [IntegrationProvider.VIETTEL_POST]: ShippingProvider.VIETTEL_POST,
                    [IntegrationProvider.SPX]: ShippingProvider.SPX,
                  }
                  const shippingProvider = providerMap[provider] || ShippingProvider.GHN

                  shipmentData = {
                    shippingProvider,
                    shippingMethod: ShippingMethod.STANDARD,
                    configId: selectedConfig.id,
                    shopId: values.providerConfig?.shopId || undefined,
                    providerProvinceId,
                    providerDistrictId,
                    providerWardId,
                    shipmentItems,
                  }
                }
              }
            }
          }
        }

        // Sử dụng createOrUpdateOrder - nếu có orderId thì update, không có thì create
        let finalDto: any

        if (isEditMode && order?.id) {
          const updateDto = formatUpdateOrderDto({
            formData,
            customerId: selectedCustomerId || task.customerId || undefined,
            shipmentData,
          })
          finalDto = { ...updateDto, orderId: order.id }
        } else {
          const createDto = formatCreateOrderDto({
            formData,
            conversationId,
            sourcePlatformId: psid,
            customerId: selectedCustomerId || task.customerId || undefined,
            channelId,
            taskId: task.id,
            orderType: OrderType.PHONE,
            providerId,
            shipmentData,
          })
          finalDto = createDto
        }

        const result = await createOrUpdateOrder(finalDto)

        showSuccessToast({
          title: isEditMode ? "Cập nhật đơn hàng thành công" : "Tạo đơn hàng thành công",
          content: `Đã ${isEditMode ? "cập nhật" : "tạo"} đơn hàng #${result.orderNumber} cho ${task.customerName || task.phone}`,
        })

        if (!isEditMode) {
          updateTask({
            ...task,
            orderId: result.id,
            order: {
              id: result.id,
              orderNumber: result.orderNumber,
              orderStatus: result.orderStatus,
              items:
                result.items?.map((item) => ({
                  id: item.id,
                  title: item.title,
                  quantity: item.quantity,
                  price: item.price,
                  total: item.total,
                })) || [],
            },
          })
        }

        onSuccess?.(result)
      } catch (error: any) {
        showErrorToast({
          title: "Không thể lưu đơn hàng",
          content: error.message || "Vui lòng thử lại sau",
        })
      }
    }, [
      values,
      isEditMode,
      isEditable,
      order?.id,
      order?.currentShipment?.pick,
      integrationConfigs,
      providerMappings,
      selectedCustomerId,
      task,
      conversationId,
      psid,
      channelId,
      providerId,
      onSuccess,
      updateTask,
    ])

    // Kiểm tra đã chọn đầy đủ địa chỉ: tỉnh/thành phố, quận/huyện, phường/xã và địa chỉ chi tiết
    const hasAddressSelected = !!(
      values.provinceId &&
      values.districtId &&
      values.wardId &&
      values.addressLine?.trim()
    )
    const isFormDisabled = isOrderConfirmed || !isEditable
    // Disable shipping config khi chưa chọn đầy đủ địa chỉ
    const isShippingConfigDisabled = isFormDisabled || !hasAddressSelected

    // Handle status update - reload order data khi status thay đổi
    const handleStatusUpdated = useCallback(
      (updatedOrder: Order) => {
        // Update local order state
        setIsOrderConfirmed(updatedOrder.orderStatus === OrderStatus.CONFIRMED)

        // Call onSuccess để parent component có thể reload data
        onSuccess?.(updatedOrder)
      },
      [onSuccess],
    )

    // Set isOrderConfirmed khi order status là CONFIRMED
    useEffect(() => {
      if (order?.orderStatus === OrderStatus.CONFIRMED) {
        setIsOrderConfirmed(true)
      } else {
        setIsOrderConfirmed(false)
      }
    }, [order?.orderStatus])

    return (
      <FormProvider {...form}>
        <div className="overflow-hidden">
          <div className="w-[90vw] overflow-y-hidden">
            <div className="flex flex-col gap-0">
              {/* Status Header với trạng thái và actions */}
              <OrderStatusHeader order={order} onStatusUpdated={handleStatusUpdated} />

              {/* Main Grid */}
              <div className="bg-white flex-1 h-[75vh] max-h-[75vh] grid grid-cols-[2fr_3fr] gap-0">
                {/* Column 1: Customer info + Payment */}
                <div className="h-full flex flex-col overflow-hidden">
                  <div className="h-full overflow-y-scroll custom-scrollbar">
                    <div className="border-r border-line">
                      <CustomerInfoSection
                        control={form.control}
                        values={values}
                        errors={errors}
                        availablePhones={availablePhones}
                        isLookingUpCustomer={isLookingUpCustomer}
                        lookupCustomers={lookupCustomers}
                        showCustomerSelector={showCustomerSelector}
                        selectedCustomerId={selectedCustomerId}
                        onSelectCustomer={handleSelectCustomer}
                        onManualLookup={handleManualLookup}
                        onFieldChange={updateField}
                        disabled={isFormDisabled}
                        provinces={provinces}
                        districts={districts}
                        wards={wards}
                        isProvincesLoading={isProvincesLoading}
                        isDistrictsLoading={isDistrictsLoading}
                        isWardsLoading={isWardsLoading}
                        onProvinceChange={handleProvinceChange}
                        onDistrictChange={handleDistrictChange}
                        onWardChange={handleWardChange}
                      />

                      {/* Payment Section - Nằm trong scroll */}
                      <div className="border-t border-line">
                        <header className="border-b border-line px-3 py-2">
                          <p className="text-[0.775rem] uppercase tracking-wide text-primary font-semibold">
                            Thanh toán & vận chuyển
                          </p>
                          <h5 className="text-[0.8rem] font-semibold text-slate-900">
                            Điều chỉnh chi phí
                          </h5>
                        </header>
                        <div className="p-3 space-y-2">
                          <div className="grid grid-cols-1 gap-2">
                            <div className="space-y-1">
                              <label className="text-[0.7rem] font-semibold text-slate-600">
                                Phương thức
                              </label>
                              <DefaultSelectDropdown
                                options={PaymentMethodOptions}
                                value={values.paymentMethod}
                                getLabel={(opt) => opt.label}
                                getValue={(opt) => opt.value}
                                placeholder="Chọn phương thức thanh toán"
                                allowClear
                                onChange={(option) => {
                                  if (option) updateField("paymentMethod", option.value)
                                  else updateField("paymentMethod", PaymentMethod.COD)
                                }}
                                buttonClassName="!py-1.5 !text-xs"
                                dropdownClassName="!min-w-[280px]"
                                disabled={isFormDisabled}
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-[0.7rem] font-semibold text-slate-600">
                                Phí vận chuyển
                              </label>
                              <CurrencyInput
                                value={values.shippingFee}
                                onChange={(value) => updateField("shippingFee", value)}
                                placeholder="0"
                                disabled={isFormDisabled || values.freeShipping}
                              />
                            </div>
                            <div className="flex items-center">
                              <label className="inline-flex items-center gap-1.5 text-[0.7rem] text-slate-600">
                                <input
                                  type="checkbox"
                                  checked={values.freeShipping}
                                  onChange={(e) => updateField("freeShipping", e.target.checked)}
                                  className="rounded border-slate-300 text-primary focus:ring-primary w-3.5 h-3.5"
                                  disabled={isFormDisabled}
                                />
                                Miễn phí vận chuyển
                              </label>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Column 2: Right side - Shipping Config + Products + Summary */}
                <div className="h-full flex flex-col border-l border-line">
                  {/* Shipping Config Section - Top */}
                  <ShippingConfigSection
                    configs={integrationConfigs}
                    isLoading={isLoadingIntegrationConfigs}
                    providerMappings={providerMappings}
                    isCheckingMappings={isCheckingMappings}
                    hasAddressSelected={hasAddressSelected}
                    disabled={isShippingConfigDisabled}
                  />

                  <div className="flex-1 min-h-0 flex flex-col">
                    {/* Products Section */}
                    <OrderProductsSection
                      itemFields={itemFields}
                      values={values}
                      availableProducts={availableProducts}
                      onAddItem={addOrderItem}
                      onRemoveItem={removeOrderItem}
                      onUpdateItem={updateOrderItem}
                      onSelectProduct={selectProduct}
                      disabled={isFormDisabled}
                    />

                    {/* Summary Section - Rút gọn thành 1 hàng */}
                    <div className="shrink-0 px-3 py-2 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-xs uppercase text-primary font-semibold">
                          Tổng cộng:
                        </span>
                      </div>
                      <span className="text-lg font-bold text-primary">
                        {formatCurrency(totalAmount)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
              {/* End Main Grid */}
            </div>
            {/* End h-[80vh] flex flex-col */}
          </div>
          {/* End p-4 */}
          <div className="p-3 border-t border-line">
            <div className="flex items-center justify-end">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onCancel}
                  className="px-3 py-1.5 rounded border border-line text-[0.775rem] font-medium text-slate-600 hover:bg-slate-50 transition"
                  disabled={isSubmitting}
                >
                  Hủy
                </button>
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={isSubmitting || !isEditable}
                  className="px-3 py-1.5 rounded bg-primary text-white text-[0.775rem] font-semibold hover:bg-primary-dark disabled:opacity-50 disabled:cursor-not-allowed transition"
                >
                  {isSubmitting ? "Đang lưu..." : isEditMode ? "Cập nhật đơn" : "Tạo đơn hàng"}
                </button>
              </div>
            </div>
          </div>
        </div>
      </FormProvider>
    )
  },
)

TelesaleOrderForm.displayName = "TelesaleOrderForm"

export default TelesaleOrderForm
