"use client"

import { formatCurrency } from "@/lib/server";
import { X } from "lucide-react";
import { memo, useCallback } from "react";
import CurrencyInput from "./CurrencyInput";

interface ProductRowProps {
  index: number;
  product: {
    id: string;
    title: string;
    subtitle: string;
    quantity: number;
    price: number;
  };
  canRemove: boolean;
  onUpdate: (id: string, field: 'title' | 'subtitle' | 'quantity' | 'price', value: any) => void;
  onRemove: (id: string) => void;
}

const ProductRow = memo(({
  index,
  product,
  canRemove,
  onUpdate,
  onRemove,
}: ProductRowProps) => {

  const handleFieldUpdate = useCallback((field: 'title' | 'subtitle' | 'quantity' | 'price', value: any) => {
    onUpdate(product.id, field, value);
  }, [product.id, onUpdate]);

  const total = product.quantity * product.price;

  return (
    <div className="bg-white border border-slate-200 rounded-sm overflow-hidden">
      {/* Header Row */}
      <div className="flex items-center justify-between bg-slate-50 px-3 py-2 border-b border-slate-200">
        <span className="text-xs font-semibold text-slate-700">Sản phẩm #{index + 1}</span>
        {canRemove && (
          <button
            type="button"
            onClick={() => onRemove(product.id)}
            className="p-1 hover:bg-red-100 rounded transition-colors"
            title="Xóa sản phẩm"
          >
            <X className="w-3.5 h-3.5 text-red-500" />
          </button>
        )}
      </div>

      {/* Table-like Layout */}
      <div className="p-3 space-y-2">
        {/* Row 1: Tên sản phẩm */}
        <div className="grid grid-cols-12 gap-2 items-center">
          <label className="col-span-3 text-xs font-medium text-slate-600">Tên SP:</label>
          <input
            type="text"
            value={product.title}
            onChange={(e) => handleFieldUpdate('title', e.target.value)}
            placeholder="Nhập tên sản phẩm *"
            className="col-span-9 input-sm"
          />
        </div>

        {/* Row 2: Mô tả */}
        <div className="grid grid-cols-12 gap-2 items-center">
          <label className="col-span-3 text-xs font-medium text-slate-600">Mô tả:</label>
          <input
            type="text"
            value={product.subtitle}
            onChange={(e) => handleFieldUpdate('subtitle', e.target.value)}
            placeholder="Mô tả (tùy chọn)"
            className="col-span-9 input-sm"
          />
        </div>

        {/* Row 3: Số lượng, Giá, Thành tiền */}
        <div className="grid grid-cols-12 gap-2 items-center">
          <label className="col-span-3 text-xs font-medium text-slate-600">SL / Giá:</label>
          <div className="col-span-9 grid grid-cols-3 gap-2">
            <input
              type="number"
              value={product.quantity}
              onChange={(e) => handleFieldUpdate('quantity', Number(e.target.value))}
              placeholder="SL"
              min="1"
              className="input-sm text-center"
            />
            <CurrencyInput
              value={product.price}
              onChange={(val) => handleFieldUpdate('price', val)}
              placeholder="Đơn giá"
              className="input-sm"
            />
            <div className="px-2 py-1.5 text-xs border border-slate-200 rounded-sm bg-blue-50 text-blue-700 font-bold flex items-center justify-end">
              {formatCurrency(total)}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});

ProductRow.displayName = "ProductRow";

export default ProductRow;

