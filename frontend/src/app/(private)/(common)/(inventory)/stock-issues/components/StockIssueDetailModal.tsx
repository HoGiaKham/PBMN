"use client"

import React, { useMemo } from "react"
import { LuPrinter, LuUser, LuCalendar, LuFileText, LuBox, LuPackage } from "react-icons/lu"

// Components UI
import Modal from "@/components/common/modal/Modal" // Import Modal custom của bạn
import DataTable, { type DataColumn } from "@/components/common/data-table/DataTable"
import StatusBadge from "@/components/common/StatusBadge" // Import Badge custom của bạn
import Button from "@/components/common/button/Button"

// Hooks & Types
import { formatDate } from "@/lib/server"
import { useStockIssueDetailQuery } from "@/features/inventory/queries/useStockIssuesQuery"
import { StockIssueStatus, type StockIssueItem } from "@/features/inventory/types/stock-issue.types"

interface Props {
  isOpen: boolean
  onClose: () => void
  issueId: string | null
}

export default function StockIssueDetailModal({ isOpen, onClose, issueId }: Props) {
  // Fetch dữ liệu chi tiết
  const { data: issue, isLoading } = useStockIssueDetailQuery(issueId)

  // Cấu hình cột cho bảng sản phẩm (Detail)
  const columns: DataColumn<StockIssueItem>[] = useMemo(() => [
    {
      key: "index",
      label: "STT",
      className: "w-[50px] text-center text-slate-500",
      render: (_, __, index) => index + 1
    },
    {
      key: "productInfo",
      label: "Thông tin sản phẩm",
      className: "min-w-[200px]",
      render: (_, row) => (
        <div className="flex flex-col">
            <span className="font-medium text-slate-900">{row.product?.name}</span>
            <span className="text-xs text-blue-600 font-medium">{row.product?.code}</span>
        </div>
      )
    },
    {
      key: "unit",
      label: "ĐVT",
      className: "w-[80px] text-center text-slate-600",
      render: (_, row) => row.product?.unit || "Cái"
    },
    {
      key: "quantity",
      label: "SL Xuất",
      className: "w-[100px] text-right",
      render: (_, row) => (
        <span className="font-bold text-slate-900">{row.quantity}</span>
      )
    },
  ], [])

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={issue ? `Chi tiết phiếu: ${issue.code}` : "Đang tải dữ liệu..."}
    >
      <div className="flex flex-col h-full max-h-[85vh]">
        {isLoading || !issue ? (
          <div className="p-12 text-center text-slate-400 flex flex-col items-center gap-3">
            <div className="animate-spin w-6 h-6 border-2 border-primary border-t-transparent rounded-full" />
            <span>Đang tải thông tin phiếu xuất...</span>
          </div>
        ) : (
          <>
            {/* A. Header Info Section */}
            <div className="bg-slate-50 p-5 border-b border-line grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 text-sm">
              {/* Cột Trái */}
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <LuFileText className="text-slate-400 mt-0.5" size={16} />
                  <div>
                    <span className="text-slate-500 block text-xs">Đơn hàng gốc</span>
                    {issue.order ? (
                        <span className="font-bold text-blue-600">#{issue.order.orderNumber}</span>
                    ) : (
                        <span className="text-slate-400 italic">Không có</span>
                    )}
                  </div>
                </div>
                
                <div className="flex items-start gap-3">
                  <LuBox className="text-slate-400 mt-0.5" size={16} />
                  <div>
                    <span className="text-slate-500 block text-xs">Kho xuất hàng</span>
                    <span className="font-semibold text-slate-800">{issue.warehouse?.name}</span>
                  </div>
                </div>
              </div>

              {/* Cột Phải */}
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <LuCalendar className="text-slate-400 mt-0.5" size={16} />
                  <div>
                    <span className="text-slate-500 block text-xs">Ngày giờ xuất</span>
                    <span className="text-slate-800">{formatDate(issue.issueDate, "HH:mm - dd/MM/yyyy")}</span>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <LuUser className="text-slate-400 mt-0.5" size={16} />
                  <div>
                    <span className="text-slate-500 block text-xs">Người thực hiện</span>
                    <span className="text-slate-800">{issue.createdBy?.fullName || "Hệ thống"}</span>
                  </div>
                </div>
              </div>
              
              {/* Note & Status (Full Width) */}
              <div className="col-span-1 md:col-span-2 pt-2 border-t border-slate-200/60 mt-1 flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <span className="text-slate-500">Trạng thái:</span>
                    {/* Mapping Status sang Variant của StatusBadge bạn cung cấp */}
                    <StatusBadge 
                        variant={issue.status === StockIssueStatus.EXPORTED ? "active" : "failed"}
                        label={issue.status === StockIssueStatus.EXPORTED ? "Đã xuất kho" : "Đã hủy"}
                    />
                </div>
              </div>
              
              {issue.note && (
                <div className="col-span-1 md:col-span-2 bg-yellow-50/50 border border-yellow-100 rounded px-3 py-2 text-xs text-slate-600 italic">
                    <span className="font-semibold not-italic text-yellow-700">Ghi chú: </span> 
                    {issue.note}
                </div>
              )}
            </div>

            {/* B. Items Table Section */}
            <div className="p-5 flex-1 overflow-y-auto bg-white min-h-[300px]">
               <div className="flex items-center gap-2 mb-3">
                 <LuPackage className="text-primary" size={18} />
                 <h3 className="font-semibold text-slate-800 text-sm uppercase tracking-wide">
                    Danh sách sản phẩm ({issue.items?.length || 0})
                 </h3>
               </div>
               
               <div className="border border-line rounded-lg overflow-hidden shadow-sm">
                    <DataTable 
                      data={issue.items || []}
                      columns={columns}
                      loading={false}
                      page={1}
                      limit={100}
                      totalItems={issue.items?.length || 0}
                      onPageChange={() => {}}
                      hidePagination={true}
                      emptyMessage="Không tìm thấy sản phẩm nào trong phiếu này."
                  />
               </div>
            </div>

            {/* C. Footer Actions */}
            <div className="p-4 border-t border-line flex justify-end gap-3 bg-white">
              <Button 
                variant="outline" 
                onClick={onClose}
              >
                Đóng lại
              </Button>
              <Button 
                  variant="primary" 
                  onClick={() => window.print()} 
              >
                In phiếu
              </Button>
            </div>
          </>
        )}
      </div>
    </Modal>
  )
}