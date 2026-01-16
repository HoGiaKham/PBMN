"use client"

import { useEffect, useState } from "react"
import Modal from "@/components/common/modal/Modal"
import type { TelesalesTask } from "@/features/telesales/types"
import { lookupCustomerAndTasks } from "@/features/telesales/services/telesales-task.service"
import type { Order } from "@/features/orders/types/order.types"
import { showToast } from "@/components/common/ToastMessage"
import { formatDate, formatCurrency } from "@/lib/server"
import Badge from "@/components/common/Badge"
import clsx from "clsx"
import { LuPackage, LuPhone, LuUser } from "react-icons/lu"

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
  ordersById: Order[]
  ordersBySearch: Order[]
  ordersLookup: Order[]
}

export default function ModalCustomer({ task, isOpen, onClose }: ModalCustomerProps) {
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
        .then((data) => {
          setResult(data)

          // Sử dụng orders từ kết quả lookup (đã được fetch ở backend)
          const newOrdersMap = new Map<string, Order[]>()

          // Lưu orders cho customerById
          if (data.customerById?.id && data.ordersById) {
            newOrdersMap.set(data.customerById.id, data.ordersById)
          }

          // Lưu orders cho customerBySearch (nếu khác customerById)
          if (
            data.customerBySearch?.id &&
            data.customerBySearch.id !== data.customerById?.id &&
            data.ordersBySearch
          ) {
            newOrdersMap.set(data.customerBySearch.id, data.ordersBySearch)
          }

          // Sử dụng orders từ lookup (đã được fetch từ backend theo phones, psid, conversationId)
          if (data.ordersLookup) {
            newOrdersMap.set("lookup", data.ordersLookup)
          }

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
      <div className="min-w-[80vw] max-w-[80vw] min-h-[70vh] max-h-[70vh] flex flex-col overflow-hidden">
        {task ? (
          loading ? (
            <div className="flex-1 flex items-center justify-center p-4">
              <div className="text-center text-sm text-slate-500">
                Đang tra cứu thông tin khách hàng...
              </div>
            </div>
          ) : result ? (
            <div className="flex-1 overflow-y-auto custom-scrollbar h-full">
              <div className="grid grid-cols-[3fr_4fr] min-h-[70vh] max-h-[70vh]">
                {/* Cột trái: Customer */}
                <div className="py-4 px-4 h-full space-y-4 border-r border-line overflow-y-auto custom-scrollbar">
                  <div className="flex items-center justify-between border-b border-line pb-3 mb-4">
                    <h3 className="text-[0.85rem] font-semibold text-slate-800">
                      Thông tin khách hàng
                    </h3>
                    <div className="text-[0.75rem] text-slate-600">
                      Tìm kiếm theo:{" "}
                      {task.phones?.map((phone, index) => (
                        <span key={index} className="ml-1">
                          {phone.national || phone.international || phone.raw}
                          {index < (task.phones?.length || 0) - 1 && ", "}
                        </span>
                      ))}
                    </div>
                  </div>
                  {/* Customer từ ID */}
                  {result.customerById && (
                    <div className="bg-blue-50 border border-blue-200 rounded-df overflow-hidden">
                      <h4 className="text-sm font-semibold text-blue-900 bg-blue-100/50 px-4 py-2.5 border-b border-blue-200">
                        Khách hàng từ ID
                      </h4>
                      <div className="p-4">
                        <div className="space-y-1 text-sm">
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
                                          {formatCurrency(order.totalAmount)}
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
                    </div>
                  )}

                  {/* Customer từ tìm kiếm */}
                  {result.customerBySearch && (
                    <div className="bg-green-50 border border-green-200 rounded-df overflow-hidden">
                      <h4 className="text-sm font-semibold text-green-900 bg-green-100/50 px-4 py-2.5 border-b border-green-200">
                        Khách hàng từ tìm kiếm
                      </h4>
                      <div className="p-4">
                        <div className="space-y-1 text-sm">
                          {result.customerBySearch.name && (
                            <div>
                              <span className="font-medium text-slate-700">Tên:</span>{" "}
                              <span className="text-slate-600">{result.customerBySearch.name}</span>
                            </div>
                          )}
                          {result.customerBySearch.phones &&
                            result.customerBySearch.phones.length > 0 && (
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
                                          {formatCurrency(order.totalAmount)}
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
                    </div>
                  )}

                  {/* Thông báo khớp */}
                  {/* {result.customerById && result.customerBySearch && (
                    <div
                      className={`p-3 rounded-df ${result.isSameCustomer
                        ? "bg-green-100 border border-green-300"
                        : "bg-yellow-100 border border-yellow-300"
                        }`}
                    >
                      <p className="text-sm font-medium">
                        {result.isSameCustomer
                          ? "Hai khách hàng khớp nhau"
                          : "Hai khách hàng không khớp nhau"}
                      </p>
                    </div>
                  )}

                  {!result.customerById && !result.customerBySearch && (
                    <div className="text-sm text-slate-500 text-center py-4">
                      Không tìm thấy thông tin khách hàng
                    </div>
                  )} */}
                </div>

                {/* Cột phải: Orders và Tasks */}
                <div className="p-4 h-full space-y-4 overflow-y-auto custom-scrollbar">
                  {/* Orders từ lookup */}
                  {ordersMap.has("lookup") && (
                    <div className="space-y-3 pb-4 border-b border-line">
                      <h3 className="text-[0.85rem] font-semibold text-slate-800">
                        Đơn hàng tìm thấy ({ordersMap.get("lookup")?.length || 0})
                      </h3>
                      {ordersMap.get("lookup")?.length === 0 ? (
                        <div className="text-sm text-slate-500 text-center py-4 bg-slate-50 border border-slate-200 rounded-df">
                          Không tìm thấy đơn hàng
                        </div>
                      ) : (
                        <div className="space-y-2 max-h-[300px] overflow-y-auto custom-scrollbar">
                          {ordersMap.get("lookup")?.map((order) => (
                            <div
                              key={order.id}
                              className="bg-purple-50 border border-purple-200 rounded-df p-3 hover:bg-purple-100 transition-colors"
                            >
                              <div className="space-y-1 text-sm">
                                <div className="flex items-center justify-between">
                                  <span className="font-medium text-purple-900">
                                    #{order.orderNumber}
                                  </span>
                                  <span className="text-slate-600">
                                    {formatCurrency(order.totalAmount)}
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

                  <div className="space-y-3">
                    <h3 className="text-[0.85rem] font-semibold text-slate-800">
                      Danh sách tasks ({result.tasks.length})
                    </h3>

                    {result.tasks.length > 0 ? (
                      <div className="space-y-2">
                        {result.tasks.map((t) => {
                          const statusLabel = t.status?.label || "Chưa có trạng thái"
                          const assignedUserName =
                            t.assignedUser?.fullName || t.assignedUser?.username || "Chưa phân công"
                          const orderNumber = t.order?.orderNumber

                          return (
                            <div
                              key={t.id}
                              className={clsx(
                                "border rounded-md bg-white transition-colors",
                                t.isPendingInteraction
                                  ? "border-yellow-300 bg-yellow-50/30"
                                  : "border-line",
                              )}
                            >
                              <div className="p-2.5 space-y-1.5">
                                {/* Header: Status badges và flags */}
                                <div className="flex items-center justify-between gap-1.5">
                                  <Badge colorClasses="bg-slate-50 text-slate-700 ring-1 ring-slate-200">
                                    {statusLabel}
                                  </Badge>
                                  <div className="flex items-center gap-1.5">
                                    {t.isComplete && (
                                      <span className="px-1.5 py-0.5 text-[0.65rem] font-medium bg-green-100 text-green-700 rounded">
                                        Hoàn tất
                                      </span>
                                    )}
                                    {t.isPendingInteraction && (
                                      <span className="px-1.5 py-0.5 text-[0.65rem] font-medium bg-yellow-100 text-yellow-700 rounded">
                                        Chờ tương tác
                                      </span>
                                    )}
                                  </div>
                                </div>

                                {/* Customer Info - Grid 2 cột */}
                                {(t.customerName || t.phone) && (
                                  <div className="grid grid-cols-2 gap-2 text-[0.75rem]">
                                    {t.customerName && (
                                      <div className="flex items-center gap-1.5 min-w-0">
                                        <LuUser className="w-3 h-3 text-slate-500 flex-shrink-0" />
                                        <span className="text-slate-900 truncate">
                                          {t.customerName}
                                        </span>
                                      </div>
                                    )}
                                    {t.phone && (
                                      <div className="flex items-center gap-1.5 min-w-0">
                                        <LuPhone className="w-3 h-3 text-slate-500 flex-shrink-0" />
                                        <span className="text-slate-900 truncate">{t.phone}</span>
                                      </div>
                                    )}
                                  </div>
                                )}

                                {/* User Info - Phụ trách */}
                                <div className="text-[0.7rem] text-slate-600">
                                  <span className="font-medium">Phụ trách:</span> {assignedUserName}
                                </div>

                                {/* Order, Flow, Provider - Với background đậm hơn */}
                                <div className="flex items-center gap-2 text-[0.7rem] flex-wrap">
                                  {orderNumber && (
                                    <div className="flex items-center gap-1 px-2 py-0.5 bg-blue-100 rounded border border-blue-300">
                                      <LuPackage className="w-3 h-3 text-blue-700 flex-shrink-0" />
                                      <span className="text-blue-800 font-semibold">
                                        #{orderNumber}
                                      </span>
                                    </div>
                                  )}
                                  {(t.flow?.name || t.metadata?.flowName) && (
                                    <div className="px-2 py-0.5 bg-purple-100 rounded border border-purple-300">
                                      <span className="text-purple-800 font-semibold truncate">
                                        {t.flow?.name || t.metadata?.flowName}
                                      </span>
                                    </div>
                                  )}
                                  {t.metadata?.providerName && (
                                    <div
                                      className="px-2 py-0.5 bg-indigo-100 rounded border border-indigo-300"
                                      title={t.metadata.providerName}
                                    >
                                      <span className="text-indigo-800 font-semibold truncate">
                                        {t.metadata.providerName}
                                      </span>
                                    </div>
                                  )}
                                </div>

                                {/* Created At và Updated By - Cuối cùng */}
                                <div
                                  className={clsx(
                                    "text-[0.7rem] text-slate-400 space-y-0.5 pt-1 border-t border-dashed",
                                    t.isPendingInteraction
                                      ? "border-yellow-300"
                                      : "border-slate-300",
                                  )}
                                >
                                  {t.createdAt && (
                                    <div className="pt-2">
                                      Tạo: {formatDate(t.createdAt, "HH:mm dd/MM/yyyy")}
                                    </div>
                                  )}
                                  {t.updatedByUser && (
                                    <div>
                                      Cập nhật lần cuối bởi{" "}
                                      <span className="font-medium text-slate-500">
                                        {t.updatedByUser.fullName ||
                                          t.updatedByUser.username ||
                                          "N/A"}
                                      </span>
                                      {t.updatedAt && (
                                        <> lúc {formatDate(t.updatedAt, "HH:mm dd/MM/yyyy")}</>
                                      )}
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    ) : (
                      <div className="text-sm text-slate-500 text-center py-4">
                        Không tìm thấy task nào
                      </div>
                    )}
                  </div>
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
      <div className="border-t border-line px-4 py-3 flex items-center justify-end bg-slate-50/50">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-line rounded-md hover:bg-slate-50 transition-colors"
        >
          Đóng
        </button>
      </div>
    </Modal>
  )
}
