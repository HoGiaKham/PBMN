"use client"

import { useEffect, useState } from "react"
import Modal from "@/components/common/modal/Modal"
import { TelesalesTask } from "@/features/telesales/types"
import { lookupCustomerAndTasks } from "@/features/telesales/services/telesales-task.service"
import { getOrdersByCustomerId, lookupOrders } from "@/features/orders/services/order-service"
import { Order } from "@/features/orders/types/order.types"
import { showToast } from "@/components/common/ToastMessage"
import { formatDate, formatMoney } from "@/lib/server"

interface ModalCustomerProps {
  task: TelesalesTask | null
  isOpen: boolean
  onClose: () => void
}

interface LookupResult {
  customerById: any | null
  customerBySearch: any | null
  isSameCustomer: boolean
  tasks: TelesalesTask[]
}

export default function ModalCustomer({
  task,
  isOpen,
  onClose,
}: ModalCustomerProps) {
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<LookupResult | null>(null)
  const [ordersMap, setOrdersMap] = useState<Map<string, Order[]>>(new Map())

  useEffect(() => {
    if (isOpen && task) {
      setLoading(true)
      setResult(null)

      const metadata = task.metadata as any
      const params: {
        customerId?: string
        psid?: string
        conversationId?: string
        phones?: Array<{ international: string; national: string; raw: string }>
      } = {}

      // Nếu có customerId, tìm customer theo ID
      if (task.customerId) {
        params.customerId = task.customerId
      }

      // Tìm customer theo psid, conversationId, hoặc phones
      if (metadata?.psid) {
        params.psid = metadata.psid
      }
      if (metadata?.conversationId) {
        params.conversationId = metadata.conversationId
      }
      // Sử dụng mảng phones từ task.phones
      if (task.phones && task.phones.length > 0) {
        params.phones = task.phones
      }

      lookupCustomerAndTasks(params)
        .then(async (data) => {
          setResult(data)

          // Fetch orders cho các customer
          const ordersPromises: Promise<void>[] = []
          const newOrdersMap = new Map<string, Order[]>()

          // Fetch orders cho customerById
          if (data.customerById?.id) {
            ordersPromises.push(
              getOrdersByCustomerId(data.customerById.id)
                .then((orders) => {
                  newOrdersMap.set(data.customerById.id, orders)
                })
                .catch((error) => {
                  console.error("Failed to fetch orders for customerById:", error)
                  newOrdersMap.set(data.customerById.id, [])
                })
            )
          }

          // Fetch orders cho customerBySearch (nếu khác customerById)
          if (data.customerBySearch?.id && data.customerBySearch.id !== data.customerById?.id) {
            ordersPromises.push(
              getOrdersByCustomerId(data.customerBySearch.id)
                .then((orders) => {
                  newOrdersMap.set(data.customerBySearch.id, orders)
                })
                .catch((error) => {
                  console.error("Failed to fetch orders for customerBySearch:", error)
                  newOrdersMap.set(data.customerBySearch.id, [])
                })
            )
          }

          // Fetch orders theo phones, psid, conversationId (lookup orders)
          const lookupParams: {
            phone?: string
            psid?: string
            conversationId?: string
          } = {}

          // Lấy số điện thoại đầu tiên từ mảng phones để lookup orders
          if (params.phones && params.phones.length > 0) {
            lookupParams.phone = params.phones[0].national || params.phones[0].international || params.phones[0].raw
          }
          if (params.psid) {
            lookupParams.psid = params.psid
          }
          if (params.conversationId) {
            lookupParams.conversationId = params.conversationId
          }

          if (Object.keys(lookupParams).length > 0) {
            ordersPromises.push(
              lookupOrders(lookupParams)
                .then((orders) => {
                  // Lưu orders vào map với key là "lookup" để hiển thị riêng
                  newOrdersMap.set("lookup", orders)
                })
                .catch((error) => {
                  console.error("Failed to lookup orders:", error)
                  newOrdersMap.set("lookup", [])
                })
            )
          }

          await Promise.all(ordersPromises)
          setOrdersMap(newOrdersMap)
        })
        .catch((error) => {
          console.error("Failed to lookup customer:", error)
          showToast({
            type: "ERROR",
            status: "failed",
            title: "Không thể tra cứu khách hàng",
            content: error?.message || "Vui lòng thử lại sau",
          })
        })
        .finally(() => {
          setLoading(false)
        })
    } else {
      setResult(null)
      setOrdersMap(new Map())
    }
  }, [isOpen, task])

  const title = task
    ? `Tra cứu khách hàng - ${task.customerName || task.phone || "Khách hàng"}`
    : "Tra cứu khách hàng"

  return (
    <Modal title={title} isOpen={isOpen} onClose={onClose}>
      <div className="w-[1400px] max-w-[90vw] h-[85vh] flex flex-col overflow-hidden">
        {task ? (
          loading ? (
            <div className="flex-1 flex items-center justify-center p-6">
              <div className="text-center text-sm text-slate-500">
                Đang tra cứu thông tin khách hàng...
              </div>
            </div>
          ) : result ? (
            <div className="flex-1 overflow-y-auto custom-scrollbar min-h-0 p-6">
              <div className="grid grid-cols-2 gap-6">
                {/* Cột trái: Customer */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-slate-800 border-b border-slate-200 pb-2">
                    Thông tin khách hàng
                  </h3>
                  <div>
                    {task.phones?.map((phone) => (
                      <p key={phone.national}>
                        {phone.national} - {phone.international} - {phone.raw}
                      </p>
                    ))}
                  </div>
                  {/* Customer từ ID */}
                  {result.customerById && (
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                      <h4 className="text-sm font-semibold text-blue-900 mb-2">
                        Khách hàng từ ID
                      </h4>
                      <div className="space-y-1 text-sm">
                        <div>
                          <span className="font-medium text-slate-700">ID:</span>{" "}
                          <span className="text-slate-600">{result.customerById.id}</span>
                        </div>
                        {result.customerById.name && (
                          <div>
                            <span className="font-medium text-slate-700">Tên:</span>{" "}
                            <span className="text-slate-600">{result.customerById.name}</span>
                          </div>
                        )}
                        {result.customerById.phones && result.customerById.phones.length > 0 && (
                          <div>
                            <span className="font-medium text-slate-700">Số điện thoại:</span>
                            <div className="ml-4 mt-1 space-y-0.5">
                              {result.customerById.phones.map((phone: any, idx: number) => (
                                <div key={idx} className="text-slate-600">
                                  {phone.national || phone.international || phone.raw}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                        {/* Đơn hàng của customer */}
                        {ordersMap.has(result.customerById.id) && (
                          <div className="mt-3 pt-3 border-t border-blue-300">
                            <span className="font-medium text-slate-700 text-xs">Đơn hàng:</span>
                            <div className="mt-1 space-y-1">
                              {ordersMap.get(result.customerById.id)?.length === 0 ? (
                                <div className="text-xs text-slate-500">Không có đơn hàng</div>
                              ) : (
                                ordersMap.get(result.customerById.id)?.map((order) => (
                                  <div
                                    key={order.id}
                                    className="text-xs bg-white border border-blue-200 rounded px-2 py-1"
                                  >
                                    <div className="flex items-center justify-between">
                                      <span className="font-medium text-blue-900">
                                        #{order.orderNumber}
                                      </span>
                                      <span className="text-slate-600">
                                        {formatMoney(order.totalAmount)}
                                      </span>
                                    </div>
                                    {order.orderStatus && (
                                      <div className="text-slate-500 mt-0.5">
                                        {order.orderStatus}
                                      </div>
                                    )}
                                  </div>
                                ))
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Customer từ tìm kiếm */}
                  {result.customerBySearch && (
                    <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                      <h4 className="text-sm font-semibold text-green-900 mb-2">
                        Khách hàng từ tìm kiếm
                      </h4>
                      <div className="space-y-1 text-sm">
                        <div>
                          <span className="font-medium text-slate-700">ID:</span>{" "}
                          <span className="text-slate-600">{result.customerBySearch.id}</span>
                        </div>
                        {result.customerBySearch.name && (
                          <div>
                            <span className="font-medium text-slate-700">Tên:</span>{" "}
                            <span className="text-slate-600">{result.customerBySearch.name}</span>
                          </div>
                        )}
                        {result.customerBySearch.phones && result.customerBySearch.phones.length > 0 && (
                          <div>
                            <span className="font-medium text-slate-700">Số điện thoại:</span>
                            <div className="ml-4 mt-1 space-y-0.5">
                              {result.customerBySearch.phones.map((phone: any, idx: number) => (
                                <div key={idx} className="text-slate-600">
                                  {phone.national || phone.international || phone.raw}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                        {/* Đơn hàng của customer */}
                        {ordersMap.has(result.customerBySearch.id) && (
                          <div className="mt-3 pt-3 border-t border-green-300">
                            <span className="font-medium text-slate-700 text-xs">Đơn hàng:</span>
                            <div className="mt-1 space-y-1">
                              {ordersMap.get(result.customerBySearch.id)?.length === 0 ? (
                                <div className="text-xs text-slate-500">Không có đơn hàng</div>
                              ) : (
                                ordersMap.get(result.customerBySearch.id)?.map((order) => (
                                  <div
                                    key={order.id}
                                    className="text-xs bg-white border border-green-200 rounded px-2 py-1"
                                  >
                                    <div className="flex items-center justify-between">
                                      <span className="font-medium text-green-900">
                                        #{order.orderNumber}
                                      </span>
                                      <span className="text-slate-600">
                                        {formatMoney(order.totalAmount)}
                                      </span>
                                    </div>
                                    {order.orderStatus && (
                                      <div className="text-slate-500 mt-0.5">
                                        {order.orderStatus}
                                      </div>
                                    )}
                                  </div>
                                ))
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Thông báo khớp */}
                  {result.customerById && result.customerBySearch && (
                    <div
                      className={`p-3 rounded-lg ${result.isSameCustomer
                        ? "bg-green-100 border border-green-300"
                        : "bg-yellow-100 border border-yellow-300"
                        }`}
                    >
                      <p className="text-sm font-medium">
                        {result.isSameCustomer
                          ? "✓ Hai khách hàng khớp nhau (cùng 1 row trong database)"
                          : "⚠ Hai khách hàng không khớp nhau (khác row trong database)"}
                      </p>
                    </div>
                  )}

                  {!result.customerById && !result.customerBySearch && (
                    <div className="text-sm text-slate-500 text-center py-4">
                      Không tìm thấy thông tin khách hàng
                    </div>
                  )}
                </div>

                {/* Cột phải: Orders và Tasks */}
                <div className="space-y-4">
                  {/* Orders từ lookup */}
                  {ordersMap.has("lookup") && (
                    <div className="space-y-2">
                      <h3 className="text-lg font-semibold text-slate-800 border-b border-slate-200 pb-2">
                        Đơn hàng tìm thấy ({ordersMap.get("lookup")?.length || 0})
                      </h3>
                      {ordersMap.get("lookup")?.length === 0 ? (
                        <div className="text-sm text-slate-500 text-center py-4 bg-slate-50 border border-slate-200 rounded-lg">
                          Không tìm thấy đơn hàng
                        </div>
                      ) : (
                        <div className="space-y-2 max-h-[300px] overflow-y-auto custom-scrollbar">
                          {ordersMap.get("lookup")?.map((order) => (
                            <div
                              key={order.id}
                              className="bg-purple-50 border border-purple-200 rounded-lg p-3 hover:bg-purple-100 transition-colors"
                            >
                              <div className="space-y-1 text-sm">
                                <div className="flex items-center justify-between">
                                  <span className="font-medium text-purple-900">
                                    #{order.orderNumber}
                                  </span>
                                  <span className="text-slate-600">
                                    {formatMoney(order.totalAmount)}
                                  </span>
                                </div>
                                {order.orderStatus && (
                                  <div className="text-slate-500 text-xs">
                                    Trạng thái: {order.orderStatus}
                                  </div>
                                )}
                                {order.createdAt && (
                                  <div className="text-slate-500 text-xs">
                                    Ngày tạo: {formatDate(order.createdAt, "dd/MM/yyyy HH:mm")}
                                  </div>
                                )}
                                {order.customerPhone && (
                                  <div className="text-slate-500 text-xs">
                                    SĐT: {order.customerPhone}
                                  </div>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  <h3 className="text-lg font-semibold text-slate-800 border-b border-slate-200 pb-2">
                    Danh sách tasks ({result.tasks.length})
                  </h3>

                  {result.tasks.length > 0 ? (
                    <div className="space-y-2 max-h-[600px] overflow-y-auto custom-scrollbar">
                      {result.tasks.map((t) => (
                        <div
                          key={t.id}
                          className="bg-slate-50 border border-slate-200 rounded-lg p-3 hover:bg-slate-100 transition-colors"
                        >
                          <div className="space-y-1 text-sm">
                            <div className="flex items-center justify-between">
                              <span className="font-medium text-slate-700">Task ID:</span>
                              <span className="text-slate-600 font-mono text-xs">{t.id}</span>
                            </div>
                            {t.customerName && (
                              <div>
                                <span className="font-medium text-slate-700">Khách hàng:</span>{" "}
                                <span className="text-slate-600">{t.customerName}</span>
                              </div>
                            )}
                            {t.phone && (
                              <div>
                                <span className="font-medium text-slate-700">Số điện thoại:</span>{" "}
                                <span className="text-slate-600">{t.phone}</span>
                              </div>
                            )}
                            {t.status && (
                              <div>
                                <span className="font-medium text-slate-700">Trạng thái:</span>{" "}
                                <span className="text-slate-600">{t.status.label || t.statusId}</span>
                              </div>
                            )}
                            {t.createdAt && (
                              <div>
                                <span className="font-medium text-slate-700">Ngày tạo:</span>{" "}
                                <span className="text-slate-600">
                                  {formatDate(t.createdAt, "dd/MM/yyyy HH:mm")}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-sm text-slate-500 text-center py-4">
                      Không tìm thấy task nào
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : null
        ) : (
          <div className="flex-1 flex items-center justify-center p-6">
            <div className="text-center text-sm text-slate-500">
              Không tìm thấy thông tin task. Vui lòng thử lại.
            </div>
          </div>
        )}
      </div>
    </Modal>
  )
}

