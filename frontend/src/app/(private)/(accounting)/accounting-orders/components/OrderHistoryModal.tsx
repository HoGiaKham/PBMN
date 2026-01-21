"use client"

import { useQuery } from "@tanstack/react-query"
import Modal from "@/components/common/modal/Modal"
import { getInvoiceHistory, type InvoiceHistoryItem } from "@/features/accounting"
import { formatDate } from "@/lib/server"
import { LuLoader, LuHistory,  } from "react-icons/lu"
import Badge from "@/components/common/Badge"
import type { HttpResult } from "@/lib/shared/types"

interface OrderHistoryModalProps {
  open: boolean
  orderId: string | null
  onClose: () => void
}

export default function OrderHistoryModal({ open, orderId, onClose }: OrderHistoryModalProps) {
  const { data, isLoading } = useQuery<HttpResult<InvoiceHistoryItem[]>>({
    queryKey: ["invoice-history", orderId],
    queryFn: () => getInvoiceHistory(orderId!),
    enabled: open && !!orderId,
  })

  if (!orderId) {
    return null
  }

  const invoiceHistory = data?.data || []

  const renderHistoryItem = (item: InvoiceHistoryItem) => {
    return (
      <div key={item.id} className="border-l-2 border-gray-200 pl-4 pb-4 last:pb-0">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              {item.success ? (
                <Badge colorClasses="bg-green-50 text-green-700 ring-1 ring-green-200">
                  {/* <LuCheckCircle2 size={14} className="mr-1" /> */}
                  Thành công
                </Badge>
              ) : (
                <Badge colorClasses="bg-red-50 text-red-700 ring-1 ring-red-200">
                  {/* <LuXCircle size={14} className="mr-1" /> */}
                  Thất bại
                </Badge>
              )}
              {item.provider && (
                <Badge colorClasses="bg-blue-50 text-blue-700 ring-1 ring-blue-200">
                  {item.provider}
                </Badge>
              )}
            </div>
            
            <p className="text-sm text-gray-900 font-medium mb-1">
              {item.message || (item.success ? "Xuất hóa đơn thành công" : "Xuất hóa đơn thất bại")}
            </p>

            {item.invoiceNumber && (
              <p className="text-xs text-gray-600 mb-1">
                Số hóa đơn: <span className="font-medium">{item.invoiceNumber}</span>
                {item.invoiceSeries && (
                  <>
                    {" "}- Ký hiệu: <span className="font-medium">{item.invoiceSeries}</span>
                  </>
                )}
              </p>
            )}

            {item.templateCode && (
              <p className="text-xs text-gray-600 mb-1">
                Mẫu hóa đơn: <span className="font-medium">{item.templateCode}</span>
              </p>
            )}

            {item.errorCode && (
              <p className="text-xs text-red-600 mb-1">
                Mã lỗi: <span className="font-medium">{item.errorCode}</span>
              </p>
            )}

            <p className="text-xs text-gray-500">
              {formatDate(item.createdAt, "HH:mm:ss dd/MM/yyyy")}
            </p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <Modal isOpen={open} onClose={onClose} title="Lịch sử xuất hóa đơn">
      <div className="w-[60vw]">
        <div className="flex flex-col h-[70vh] overflow-y-scroll custom-scrollbar p-4">
          <div className="mb-3 pb-2 border-b border-gray-200">
            <h3 className="text-sm font-semibold text-gray-900">Lịch sử xuất hóa đơn VAT</h3>
          </div>
          <div className="flex-1 overflow-y-auto custom-scrollbar">
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <LuLoader className="animate-spin text-primary" size={24} />
              </div>
            ) : invoiceHistory.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-gray-500">
                <LuHistory size={32} className="mb-2 opacity-50" />
                <p className="text-xs">Chưa có lịch sử xuất hóa đơn</p>
              </div>
            ) : (
              <div className="space-y-4">
                {invoiceHistory.map((item) => renderHistoryItem(item))}
              </div>
            )}
          </div>
        </div>
      </div>
    </Modal>
  )
}
