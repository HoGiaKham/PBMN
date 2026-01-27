"use client"

import { ORDER_STATUS_CONFIG, OrderStatus, useProcessOrderConversionMutation } from "@/features/orders"
import type { TelesalesTask } from "@/features/telesales/types"
import { formatDate, formatViCurrency } from "@/lib/server"
import { TelesalesTaskSourceType, TelesalesTaskSourceTypeLabels } from "@/lib/shared/enums"
import clsx from "clsx"
import React from "react"
import ColumnNotesContent from "../../telesale/components/task-table/columns/ColumnNotesContent"
import { LuPencil, LuSend, LuSearch, LuHeart } from "react-icons/lu"
import { HiOutlineDocumentDuplicate } from "react-icons/hi2"

interface TaskCardProps {
  task: TelesalesTask
  onOpenNotesModal?: (taskId: string) => void
  onEditAdsUser: () => void
  onOpenOrderModal?: (task: TelesalesTask) => void
  onOpenCustomerLookup?: (task: TelesalesTask) => void
}

export default function TaskCard({ task, onOpenNotesModal, onEditAdsUser, onOpenOrderModal, onOpenCustomerLookup }: TaskCardProps) {

  const processConversionMutation = useProcessOrderConversionMutation()
  const getStatusLabel = (): string => {
    return task.status?.label || task.statusId || "Chưa có trạng thái"
  }

  const getFlowName = (): string => {
    return task.flow?.name || task.metadata?.flowName || "Không có nguồn"
  }

  const getGroupName = (): string => {
    return task.group?.name || "-"
  }

  const getAssigneeName = (): string => {
    if (task.assignedUser) {
      return task.assignedUser.fullName || task.assignedUser.username || "-"
    }
    return task.assignedUserId || "-"
  }

  const metadata = task.metadata as any
  const providerName = metadata?.providerName || "-"

  return (
    <tr
      className={clsx(
        "group hover:bg-blue-50/30 transition-colors divide-x divide-line bg-white",
      )}
    >
      {/* Thanh màu bên trái khi pending (trạng thái TN) */}
      {task.isPendingInteraction ? (
        <td className="min-w-[6px] bg-red-700 p-0 border-b border-line" />
      ) : (
        <td className="min-w-[6px] bg-green-700 p-0 border-b border-line" />
      )}

      {/* Loại TN */}
      <td className="px-2 py-2 align-top overflow-hidden border-b border-line">
        <div className="space-y-1 min-w-0">
          <div>
            <span
              className={clsx(
                "text-[0.775rem] font-semibold",
                task.isPendingInteraction ? "text-red-800" : "text-green-800",
              )}
            >
              {getStatusLabel()}
            </span>
          </div>
          <div className="grid grid-cols-[max-content_1fr] gap-x-2 gap-y-1 mt-1">
            <span className="text-[0.775rem] text-slate-500 font-medium">Ngày tạo:</span>
            <span className="text-[0.775rem] text-slate-600">
              {formatDate(task.createdAt, "HH:mm dd/MM/yyyy")}
            </span>

            <span className="text-[0.775rem] text-slate-500 font-medium">Cập nhật:</span>
            <span className="text-[0.775rem] text-slate-600">
              {formatDate(task.updatedAt, "HH:mm dd/MM/yyyy")}
            </span>
          </div>
        </div>
      </td>

      {/* Nguồn dữ liệu */}
      <td className="px-2 py-2 align-top overflow-hidden border-b border-line">
        <div className="space-y-1 min-w-0">
          <div className="text-[0.775rem] text-slate-900 font-semibold truncate">
            {getFlowName()}
          </div>
          {providerName !== "-" && (
            <div className="text-[0.775rem] text-blue-800 font-semibold truncate">{providerName}</div>
          )}
          <div className="flex items-center gap-2">
            <div className="text-[0.775rem] text-slate-600 font-semibold">
              Nhân viên:{" "}
              <span className={clsx("font-semibold", task.adsUser ? "text-red-800" : "text-slate-400 italic")}>
                {task.adsUser?.fullName || "-"}
              </span>
            </div>

            <button
              onClick={(e) => {
                e.stopPropagation();
                onEditAdsUser();
              }}
              className="opacity-0 group-hover:opacity-100 p-1 hover:bg-blue-100 text-blue-600 rounded cursor-pointer transition-all"
              title="Đổi nhân viên quảng cáo"
            >
              <LuPencil size={13} />
            </button>
          </div>
        </div>
      </td>

      {/* Khách hàng */}
      <td className="relative px-2 py-2 align-top overflow-hidden border-b border-line">
        {((task.isOldCustomer && task.customerId) ||
          metadata?.duplicatePhoneSameChannel ||
          metadata?.duplicatePhoneDifferentChannel) && (
          <div className="flex absolute bottom-1 right-1 gap-1 z-10">
            {task.isOldCustomer && task.customerId && (
              <p
                className="outline-none flex items-center justify-center text-red-800 transition-colors p-0.5"
                title="Khách hàng cũ"
              >
                <LuHeart size={15} /> 
              </p>
            )}
  
            {metadata?.duplicatePhoneSameChannel && (
              <p
                className={clsx(
                  "outline-none flex items-center justify-center text-red-800 transition-colors p-0.5",
                )}
                title="Số điện thoại trùng với trang này"
              >
                <HiOutlineDocumentDuplicate size={15} />
              </p>
            )}
  
            {metadata?.duplicatePhoneDifferentChannel && metadata?.duplicatePhoneSameFlow && (
              <p
                className={clsx(
                  "outline-none flex items-center justify-center transition-colors p-0.5 text-blue-800",
                )}
                title="Số điện thoại trùng với trang khác trong cùng nguồn"
              >
                <HiOutlineDocumentDuplicate size={15} />
              </p>
            )}
          </div>
        )}
        <div className="space-y-1 min-w-0">
          <div className="text-[0.775rem] font-semibold text-slate-900 truncate">
            {task.customerName || "-"}
          </div>
          <div className="text-[0.775rem] text-blue-800 font-semibold truncate">
            {task.phone || "-"}
          </div>
          <div className="text-[0.775rem] font-semibold text-yellow-800 truncate">
            {TelesalesTaskSourceTypeLabels[task.sourceType as TelesalesTaskSourceType] || "-"}
          </div>
        </div>
        <div className="absolute top-1 right-1 flex items-center justify-center">
          {onOpenCustomerLookup && (
            <button
              type="button"
              tabIndex={-1}
              onClick={() => onOpenCustomerLookup(task)}
              className="outline-none text-gray-400 hover:text-primary transition-colors p-0.5 z-10"
            >
              <LuSearch size={14} />
            </button>
          )}
        </div>
      </td>

      {/* Nhân viên xử lý */}
      <td className="px-2 py-2 align-top overflow-hidden border-b border-line">
        <div className="space-y-1 min-w-0">
          <div className="text-[0.775rem] text-slate-900 font-semibold truncate">
            {getAssigneeName()}
          </div>
          <div className="text-[0.775rem] text-slate-600 font-semibold truncate italic">
            Nhóm: {getGroupName()}
          </div>
        </div>
      </td>

      {/* Ghi chú TN */}
      <td className="px-2 py-2 border-b border-line align-top">
        <div className="w-full min-w-0">
          <ColumnNotesContent
            notes={task.notes}
            onOpen={() => onOpenNotesModal?.(task.id)}
            disabled={false}
          />
        </div>
      </td>

      {/* Kết quả TN */}
      <td className="px-2 py-2 border-b border-line align-top overflow-hidden">
        <div className="space-y-1 min-w-0">
          <div className="text-[0.775rem] text-slate-900 font-semibold truncate">
            {task.action?.label || "-"}
          </div>
        </div>
      </td>

      {/* Đơn hàng */}
      <td className="px-2 py-2 border-b border-line align-top overflow-hidden">
        {(() => {
          const hasOrder = !!task.orderId && !!task.order
          const orderNumber = task.order?.orderNumber
          const orderCode = orderNumber ? `#${orderNumber}` : undefined
          const sourceCode = task.flow?.sourceCode

          // Nối chuỗi sourceCode với orderCode nếu có cả 2
          const displayText =
            sourceCode && orderCode ? `${sourceCode}${orderCode}` : orderCode || sourceCode || undefined

          if (hasOrder && orderCode) {
            const order = task.order
            const isConfirmed = order?.orderStatus === OrderStatus.CONFIRMED
            const canSendConversion = isConfirmed && order?.id

            return (
              <div className="flex flex-col gap-2 items-center">
                <div
                  className="flex flex-col gap-2 cursor-pointer hover:opacity-80 transition-opacity items-center"
                  onClick={() => onOpenOrderModal?.(task)}
                  title="Xem chi tiết đơn hàng"
                >
                  {displayText && (
                    <div className="text-[0.775rem] text-slate-900 font-semibold truncate">
                      {displayText}
                    </div>
                  )}
                  {order?.orderStatus ? (
                    <span
                      className={clsx(
                        "inline-flex items-center rounded-full border px-3 py-0.5 text-xs font-semibold w-fit",
                        ORDER_STATUS_CONFIG[
                          order.orderStatus as keyof typeof ORDER_STATUS_CONFIG
                        ]?.color,
                        ORDER_STATUS_CONFIG[
                          order.orderStatus as keyof typeof ORDER_STATUS_CONFIG
                        ]?.badgeColor,
                      )}
                    >
                      {
                        ORDER_STATUS_CONFIG[
                          order.orderStatus as keyof typeof ORDER_STATUS_CONFIG
                        ]?.label
                      }
                    </span>
                  ) : (
                    <div className="text-[0.775rem] text-slate-400">-</div>
                  )}
                </div>
                {/* {canSendConversion && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      if (order?.id) {
                        processConversionMutation.mutate(order.id)
                      }
                    }}
                    disabled={processConversionMutation.isPending}
                    className="btn-sm-primary text-[0.7rem] px-2 py-1"
                    title="Gửi conversion event lên Facebook"
                  >
                    <LuSend size={12} />
                    <span>Gửi FB</span>
                  </button>
                )} */}
              </div>
            )
          } else {
            return <div className="text-xs text-slate-400 text-center italic">Chưa có đơn hàng</div>
          }
        })()}
      </td>
      {/* Sản phẩm trong đơn */}
      <td className="px-2 py-2 border-b border-line align-top">
        {task.order?.items && task.order.items.length > 0 ? (
          <div className="max-h-[200px] overflow-y-auto custom-scrollbar">
            <div className="grid grid-cols-[1fr_60px_130px] gap-0 text-[0.7rem] border border-slate-300 rounded">
              {task.order.items.map((item, index) => {
                const itemsLength = task.order?.items?.length || 0
                const isLastRow = index === itemsLength - 1
                return (
                  <React.Fragment key={item.id || index}>
                    <div
                      className={clsx(
                        "text-slate-800 truncate px-2 py-1.5 border-r border-b border-slate-300",
                        isLastRow && "border-b-0",
                      )}
                      title={item.title}
                    >
                      {item.title} {item.subtitle ? `${item.subtitle}` : ""}{" "}
                      {item.isGift ? "(Tặng)" : ""}
                    </div>
                    <div
                      className={clsx(
                        "text-slate-700 text-center px-1 py-1.5 border-r border-b border-slate-300",
                        isLastRow && "border-b-0",
                      )}
                    >
                      {item.quantity}
                    </div>
                    <div
                      className={clsx(
                        "text-slate-800 font-semibold text-right px-2 py-1.5 border-b border-slate-300",
                        isLastRow && "border-b-0",
                      )}
                    >
                      {formatViCurrency(item.total ?? 0)}
                    </div>
                  </React.Fragment>
                )
              })}
            </div>
          </div>
        ) : (
          <div className="text-xs text-slate-400 italic">Không có sản phẩm</div>
        )}
      </td>
    </tr>
  )
}