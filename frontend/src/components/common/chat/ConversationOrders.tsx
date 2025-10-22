"use client"

import {
  Check,
  Edit2,
  Package,
  Plus,
  ShoppingCart,
  Truck,
  User,
  X,
  CreditCard,
  MapPin,
  Phone,
} from "lucide-react"
import { ConversationOrder } from "@/features/conversation-orders"
import { formatMessageTime } from "@/lib/server"
import { useState } from "react"

interface ConversationOrdersProps {
  orders: ConversationOrder[]
  loading: boolean
  currentUserId: number
  conversationId: string
  psid: string
  onCreateOrder?: (data: Partial<ConversationOrder>) => Promise<void>
  onUpdateOrder?: (orderId: number, data: Partial<ConversationOrder>) => Promise<void>
  onDeleteOrder?: (orderId: number) => Promise<void>
}

const ORDER_STATUS_CONFIG = {
  pending: { label: "Chờ xác nhận", color: "bg-yellow-100 text-yellow-700", icon: "⏳" },
  confirmed: { label: "Đã xác nhận", color: "bg-blue-100 text-blue-700", icon: "✓" },
  processing: { label: "Đang xử lý", color: "bg-indigo-100 text-indigo-700", icon: "⚙" },
  shipping: { label: "Đang giao", color: "bg-purple-100 text-purple-700", icon: "🚚" },
  delivered: { label: "Đã giao", color: "bg-green-100 text-green-700", icon: "✅" },
  cancelled: { label: "Đã hủy", color: "bg-red-100 text-red-700", icon: "❌" },
  returned: { label: "Đã trả", color: "bg-gray-100 text-gray-700", icon: "↩" },
}

const PAYMENT_STATUS_CONFIG = {
  unpaid: { label: "Chưa trả", color: "text-red-600" },
  partial: { label: "Trả 1 phần", color: "text-yellow-600" },
  paid: { label: "Đã trả đủ", color: "text-green-600" },
  refunded: { label: "Đã hoàn", color: "text-gray-600" },
}

export default function ConversationOrders({
  orders,
  loading,
  conversationId,
  psid,
  onCreateOrder,
  onUpdateOrder,
  onDeleteOrder,
}: ConversationOrdersProps) {
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [editingOrderId, setEditingOrderId] = useState<number | null>(null)

  // Create form state
  const [formData, setFormData] = useState({
    customerName: "",
    phone: "",
    address: "",
    totalAmount: 0,
    discount: 0,
    shippingFee: 0,
    notes: "",
    customerNote: "",
  })

  // Edit form state
  const [editData, setEditData] = useState<Partial<ConversationOrder>>({})

  const handleCreate = async () => {
    if (!formData.customerName || !formData.phone || !formData.address) {
      alert("Vui lòng nhập đầy đủ thông tin khách hàng")
      return
    }

    await onCreateOrder?.({
      conversationId,
      psid,
      customerId: psid, // Use psid as customerId for now
      ...formData,
    })

    // Reset form
    setFormData({
      customerName: "",
      phone: "",
      address: "",
      totalAmount: 0,
      discount: 0,
      shippingFee: 0,
      notes: "",
      customerNote: "",
    })
    setShowCreateForm(false)
  }

  const handleUpdate = async (orderId: number) => {
    await onUpdateOrder?.(orderId, editData)
    setEditingOrderId(null)
    setEditData({})
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(amount)
  }

  return (
    <div className="p-3">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <ShoppingCart className="w-4 h-4 text-slate-600" />
          <h4 className="font-semibold text-sm">Đơn hàng ({orders.length})</h4>
        </div>
        <button
          onClick={() => setShowCreateForm(!showCreateForm)}
          className="flex items-center gap-1 px-2 py-1 text-xs bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
        >
          <Plus className="w-3 h-3" />
          Tạo đơn
        </button>
      </div>

      {/* Create Order Form */}
      {showCreateForm && (
        <div className="mb-3 p-3 bg-blue-50 border border-blue-200 rounded-lg space-y-2">
          <h5 className="text-xs font-semibold text-blue-900 mb-2">Tạo đơn hàng mới</h5>

          <input
            type="text"
            value={formData.customerName}
            onChange={(e) => setFormData({ ...formData, customerName: e.target.value })}
            placeholder="Tên khách hàng *"
            className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
          />

          <input
            type="tel"
            value={formData.phone}
            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
            placeholder="Số điện thoại *"
            className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
          />

          <textarea
            value={formData.address}
            onChange={(e) => setFormData({ ...formData, address: e.target.value })}
            placeholder="Địa chỉ giao hàng *"
            className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            rows={2}
          />

          <div className="grid grid-cols-3 gap-2">
            <input
              type="number"
              value={formData.totalAmount}
              onChange={(e) => setFormData({ ...formData, totalAmount: Number(e.target.value) })}
              placeholder="Tổng tiền"
              className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <input
              type="number"
              value={formData.discount}
              onChange={(e) => setFormData({ ...formData, discount: Number(e.target.value) })}
              placeholder="Giảm giá"
              className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <input
              type="number"
              value={formData.shippingFee}
              onChange={(e) => setFormData({ ...formData, shippingFee: Number(e.target.value) })}
              placeholder="Phí ship"
              className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <textarea
            value={formData.notes}
            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            placeholder="Ghi chú nội bộ"
            className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            rows={2}
          />

          <textarea
            value={formData.customerNote}
            onChange={(e) => setFormData({ ...formData, customerNote: e.target.value })}
            placeholder="Ghi chú từ khách hàng"
            className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            rows={2}
          />

          <div className="flex gap-2">
            <button
              onClick={handleCreate}
              className="flex-1 px-3 py-1.5 bg-blue-600 text-white text-xs rounded hover:bg-blue-700"
            >
              Tạo đơn
            </button>
            <button
              onClick={() => setShowCreateForm(false)}
              className="px-3 py-1.5 bg-slate-200 text-slate-700 text-xs rounded hover:bg-slate-300"
            >
              Hủy
            </button>
          </div>
        </div>
      )}

      {/* Orders List */}
      <div className="space-y-2">
        {loading ? (
          <p className="text-xs text-slate-400">Đang tải...</p>
        ) : orders.length > 0 ? (
          orders.map((order) => {
            const statusConfig = ORDER_STATUS_CONFIG[order.orderStatus]
            const paymentConfig = PAYMENT_STATUS_CONFIG[order.paymentStatus]
            const finalAmount = order.totalAmount - order.discount + order.shippingFee

            return (
              <div key={order.id} className="p-3 bg-white border border-slate-200 rounded-lg">
                {editingOrderId === order.id ? (
                  <div className="space-y-2">
                    <select
                      value={editData.orderStatus || order.orderStatus}
                      onChange={(e) =>
                        setEditData({
                          ...editData,
                          orderStatus: e.target.value as ConversationOrder["orderStatus"],
                        })
                      }
                      className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="pending">Chờ xác nhận</option>
                      <option value="confirmed">Đã xác nhận</option>
                      <option value="processing">Đang xử lý</option>
                      <option value="shipping">Đang giao</option>
                      <option value="delivered">Đã giao</option>
                      <option value="cancelled">Đã hủy</option>
                    </select>

                    <select
                      value={editData.paymentStatus || order.paymentStatus}
                      onChange={(e) =>
                        setEditData({
                          ...editData,
                          paymentStatus: e.target.value as ConversationOrder["paymentStatus"],
                        })
                      }
                      className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="unpaid">Chưa trả</option>
                      <option value="partial">Trả 1 phần</option>
                      <option value="paid">Đã trả đủ</option>
                    </select>

                    <input
                      type="text"
                      value={editData.trackingNumber || order.trackingNumber || ""}
                      onChange={(e) => setEditData({ ...editData, trackingNumber: e.target.value })}
                      placeholder="Mã vận đơn"
                      className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />

                    <textarea
                      value={editData.notes || order.notes || ""}
                      onChange={(e) => setEditData({ ...editData, notes: e.target.value })}
                      placeholder="Ghi chú"
                      className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                      rows={2}
                    />

                    <div className="flex gap-2">
                      <button
                        onClick={() => handleUpdate(order.id)}
                        className="flex items-center gap-1 px-2 py-1 bg-blue-600 text-white text-xs rounded hover:bg-blue-700"
                      >
                        <Check className="w-3 h-3" />
                        Lưu
                      </button>
                      <button
                        onClick={() => {
                          setEditingOrderId(null)
                          setEditData({})
                        }}
                        className="px-2 py-1 bg-slate-200 text-slate-700 text-xs rounded hover:bg-slate-300"
                      >
                        Hủy
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    {/* Order Header */}
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-700">#{order.id}</span>
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${statusConfig.color}`}
                        >
                          {statusConfig.icon} {statusConfig.label}
                        </span>
                      </div>
                      <div className="flex gap-1">
                        <button
                          onClick={() => {
                            setEditingOrderId(order.id)
                            setEditData(order)
                          }}
                          className="p-1 hover:bg-slate-100 rounded transition-colors"
                        >
                          <Edit2 className="w-3 h-3 text-slate-500" />
                        </button>
                        <button
                          onClick={() => onDeleteOrder?.(order.id)}
                          className="p-1 hover:bg-red-100 rounded transition-colors"
                        >
                          <X className="w-3 h-3 text-red-500" />
                        </button>
                      </div>
                    </div>

                    {/* Customer Info */}
                    <div className="space-y-1 mb-2 pb-2 border-b border-slate-100">
                      <div className="flex items-center gap-1.5">
                        <User className="w-3 h-3 text-slate-400" />
                        <span className="text-xs font-medium text-slate-700">
                          {order.customerName}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Phone className="w-3 h-3 text-slate-400" />
                        <span className="text-xs text-slate-600">{order.phone}</span>
                      </div>
                      <div className="flex items-start gap-1.5">
                        <MapPin className="w-3 h-3 text-slate-400 mt-0.5" />
                        <span className="text-xs text-slate-600 flex-1">{order.address}</span>
                      </div>
                    </div>

                    {/* Payment Info */}
                    <div className="space-y-1 mb-2 pb-2 border-b border-slate-100">
                      <div className="flex justify-between items-center">
                        <span className="text-xs text-slate-500">Tổng tiền:</span>
                        <span className="text-xs font-medium">{formatCurrency(order.totalAmount)}</span>
                      </div>
                      {order.discount > 0 && (
                        <div className="flex justify-between items-center">
                          <span className="text-xs text-slate-500">Giảm giá:</span>
                          <span className="text-xs text-red-600">-{formatCurrency(order.discount)}</span>
                        </div>
                      )}
                      {order.shippingFee > 0 && (
                        <div className="flex justify-between items-center">
                          <span className="text-xs text-slate-500">Phí ship:</span>
                          <span className="text-xs">{formatCurrency(order.shippingFee)}</span>
                        </div>
                      )}
                      <div className="flex justify-between items-center pt-1 border-t border-slate-100">
                        <span className="text-xs font-semibold">Thành tiền:</span>
                        <span className="text-xs font-bold text-blue-600">
                          {formatCurrency(finalAmount)}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 mt-1">
                        <CreditCard className="w-3 h-3 text-slate-400" />
                        <span className={`text-xs font-medium ${paymentConfig.color}`}>
                          {paymentConfig.label}
                        </span>
                        {order.paidAmount > 0 && (
                          <span className="text-xs text-slate-500">
                            ({formatCurrency(order.paidAmount)})
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Tracking & Notes */}
                    {order.trackingNumber && (
                      <div className="flex items-center gap-1.5 mb-2">
                        <Truck className="w-3 h-3 text-slate-400" />
                        <span className="text-xs text-slate-600">
                          Mã vận đơn: <span className="font-mono font-medium">{order.trackingNumber}</span>
                        </span>
                      </div>
                    )}

                    {order.notes && (
                      <div className="p-2 bg-amber-50 border border-amber-100 rounded text-xs text-slate-600 mb-2">
                        <span className="font-medium">Ghi chú: </span>
                        {order.notes}
                      </div>
                    )}

                    {order.customerNote && (
                      <div className="p-2 bg-blue-50 border border-blue-100 rounded text-xs text-slate-600 mb-2">
                        <span className="font-medium">KH: </span>
                        {order.customerNote}
                      </div>
                    )}

                    {/* Footer */}
                    <div className="text-[10px] text-slate-500 mt-2 pt-2 border-t border-slate-100">
                      <span className="font-medium">
                        {order.creator?.fullName || order.creator?.username}
                      </span>
                      {" • "}
                      <span>{formatMessageTime(order.createdAt)}</span>
                    </div>
                  </>
                )}
              </div>
            )
          })
        ) : (
          <div className="text-center py-8">
            <Package className="w-12 h-12 text-slate-300 mx-auto mb-2" />
            <p className="text-xs text-slate-400">Chưa có đơn hàng</p>
          </div>
        )}
      </div>
    </div>
  )
}

