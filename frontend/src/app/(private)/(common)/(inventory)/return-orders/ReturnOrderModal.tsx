"use client"

import { useEffect, useState, useRef } from "react"
import Modal from "@/components/common/modal/Modal"
import Button from "@/components/common/button/Button"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { showToast } from "@/components/common/ToastMessage"
import type { Order } from "@/features/orders"

interface ReturnOrderModalProps {
  isOpen: boolean
  onClose: () => void
  order: Order | null
}

export default function ReturnOrderModal({ isOpen, onClose, order }: ReturnOrderModalProps) {
  const queryClient = useQueryClient()
  const [entryLines, setEntryLines] = useState<any[]>([])
  const [note, setNote] = useState("")
  const lastOrderRef = useRef<Order | null>(null)

  useEffect(() => {
    if (isOpen && order) {
      setNote(`Nhập kho hoàn hàng từ đơn: #${order.orderNumber}`)
      const lines = order.items?.map((item: any) => ({
        productId: item.product.id,
        productName: item.product.name,
        unit: item.product.unit || "Cái",
        quantity: item.quantity, 
        unitPrice: 0, 
        currentStock: item.product.quantity || 0 
      })) || []

      setEntryLines(lines)

      lastOrderRef.current = order
    }
  }, [isOpen, order])

  const createMutation = useMutation({
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["stock-entries"] })
      queryClient.invalidateQueries({ queryKey: ["stock-history"] })
      showToast({ status: "success", title: "Đã nhập kho hàng hoàn thành công!" })
      onClose()
    },
    onError: (error: any) => {
      showToast({ status: "failed", title: error?.message || "Lỗi nhập kho" })
    },
  })

  const handleConfirm = () => {
    if (!entryLines.length) return
  }

  const safeOrder = order ?? lastOrderRef.current
  if (!safeOrder) return null


  return (
    <Modal title={`Xác nhận hoàn hàng - #${safeOrder.orderNumber}`} isOpen={isOpen} onClose={onClose}>
      <div className="p-6 space-y-6 min-w-[800px] max-w-[90vw]">
        <div className="bg-slate-50 p-4 rounded-lg grid grid-cols-2 gap-4 text-sm">
          <div>
            <span className="text-gray-500 block">Khách hàng:</span>
            <span className="font-semibold">{safeOrder.customer?.name || "Khách lẻ"}</span>
          </div>
          <div>
            <span className="text-gray-500 block">Ngày mua:</span>
            <span className="font-semibold">
                {new Date(safeOrder.createdAt).toLocaleDateString("vi-VN")}
            </span>
          </div>
          <div className="col-span-2">
            <span className="text-gray-500 block mb-1">Ghi chú phiếu nhập:</span>
            <input 
                className="w-full border border-line rounded px-3 py-2"
                value={note}
                onChange={(e) => setNote(e.target.value)}
            />
          </div>
        </div>

        <div>
          <h4 className="font-semibold mb-2">Sản phẩm nhập lại kho</h4>
          <div className="border border-line rounded-lg overflow-hidden">
            <table className="w-full text-sm text-left">
                <thead className="bg-gray-100 font-medium text-gray-700">
                    <tr>
                        <th className="p-3">Sản phẩm</th>
                        <th className="p-3 text-center">Đã mua</th>
                        <th className="p-3 text-center w-32 text-blue-700">SL Hoàn</th>
                        <th className="p-3 text-center w-32">Tồn hiện tại</th>
                    </tr>
                </thead>
                <tbody>
                    {entryLines.map((line, idx) => (
                        <tr key={idx} className="border-t border-line hover:bg-slate-50">
                            <td className="p-3">
                                <p className="font-medium">{line.productName}</p>
                                <p className="text-xs text-gray-500">{line.unit}</p>
                            </td>
                            <td className="p-3 text-center">{line.quantity}</td>
                            <td className="p-3 text-center">
                                <input 
                                    type="number" 
                                    min="1"
                                    className="w-20 text-center border border-blue-300 rounded py-1 font-bold text-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    value={line.quantity}
                                    onChange={(e) => {
                                        const val = Number(e.target.value)
                                        const newLines = [...entryLines]
                                        newLines[idx].quantity = val
                                        setEntryLines(newLines)
                                    }}
                                />
                            </td>
                            <td className="p-3 text-center text-gray-500">
                                {line.currentStock}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-4 border-t border-line">
          <Button variant="secondary" onClick={onClose}>Hủy bỏ</Button>
          <Button onClick={handleConfirm} disabled={createMutation.isPending}>
            {createMutation.isPending ? "Đang xử lý..." : "Xác nhận nhập kho"}
          </Button>
        </div>
      </div>
    </Modal>
  )
}