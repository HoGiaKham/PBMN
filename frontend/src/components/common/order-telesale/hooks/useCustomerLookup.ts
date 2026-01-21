"use client"

import { lookupCustomer } from "@/features/customers"
import { OrderStatus } from "@/lib/shared/enums/order.enums"
import { flattenPhoneNumberVariants } from "@/lib/shared/types/phone-number-variants.type"
import type { Order } from "@/features/orders"
import type { TelesalesTask } from "@/features/telesales/types"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useFormContext } from "react-hook-form"
import type { OrderFormSchema } from "../schemas/order-form.schema"

interface UseCustomerLookupOptions {
  task: TelesalesTask
  order?: Order | null
}

/**
 * Hook quản lý customer lookup logic
 * Tự động lookup customer dựa trên phone từ task
 */
export function useCustomerLookup({ task, order }: UseCustomerLookupOptions) {
  const { setValue, watch } = useFormContext<OrderFormSchema>()
  const [isLookingUpCustomer, setIsLookingUpCustomer] = useState(false)
  const [lookupCustomers, setLookupCustomers] = useState<
    Array<{ id: string; name?: string; phones?: any[] }>
  >([])
  const [showCustomerSelector, setShowCustomerSelector] = useState(false)
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null)

  const taskPhoneVariants = useMemo(() => flattenPhoneNumberVariants(task.phones), [task.phones])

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
      const currentPhone = watch("phone")
      if (customer) {
        setSelectedCustomerId(customer.id)
        setValue("customerId", customer.id)
        setValue("name", customer.name || "")
        if (customer.phones && customer.phones.length > 0) {
          const firstPhone = customer.phones[0]
          setValue("phone", firstPhone.national || firstPhone.international || currentPhone)
        }
      } else {
        setSelectedCustomerId(null)
        setValue("customerId", null)
      }
    },
    [setValue, watch],
  )

  // Handle manual lookup - lookup lại dựa trên phone hiện tại trong form
  const handleManualLookup = useCallback(async () => {
    // Không cho phép lookup nếu order đã được confirmed
    if (order?.orderStatus && order.orderStatus !== OrderStatus.NEW) {
      return
    }

    const phoneToLookup = watch("phone")?.trim()

    if (!phoneToLookup || phoneToLookup.length < 10) {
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
    } finally {
      setIsLookingUpCustomer(false)
    }
  }, [watch, task.customerId, order?.orderStatus, setValue])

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

  return {
    isLookingUpCustomer,
    lookupCustomers,
    showCustomerSelector,
    selectedCustomerId,
    availablePhones,
    handleSelectCustomer,
    handleManualLookup,
  }
}
