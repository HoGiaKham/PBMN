"use client"

import React, { useState, useRef, useEffect } from "react"
import { useQuery } from "@tanstack/react-query"
import clsx from "clsx"
import { LuCheck, LuX } from "react-icons/lu"
import { formatViCurrency } from "@/lib/server"
import SearchInput from "@/components/common/form/SearchInput"
import { getAllProducts } from "@/features/products/services/product-service"
import type { Product } from "@/features/products/types/product.types"

interface ProductSearchDropdownProps {
  value?: string
  onChange: (product: Product | null) => void
  placeholder?: string
  className?: string
  error?: boolean
}

export default function ProductSearchDropdown({
  value,
  onChange,
  placeholder = "Tìm kiếm sản phẩm...",
  className,
  error,
}: ProductSearchDropdownProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
  
  // Dùng key để force-remount SearchInput khi cần reset
  const [inputKey, setInputKey] = useState(0)
  
  const containerRef = useRef<HTMLDivElement>(null)

  // 1. Query API (SearchTerm lấy từ SearchInput đã được debounce sẵn bên trong component đó)
  const { data: searchResults, isLoading } = useQuery({
    queryKey: ["products-search", searchTerm],
    queryFn: () =>
      getAllProducts({
        page: 1,
        limit: 20,
        search: searchTerm,
        isActive: true,
      }),
    enabled: isOpen && searchTerm.length > 0,
    staleTime: 1000 * 60,
  })

  // 2. Đóng dropdown khi click ra ngoài
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  // 3. Xử lý chọn
  const handleSelect = (product: Product) => {
    setSelectedProduct(product)
    setSearchTerm("")
    setIsOpen(false)
    onChange(product)
  }

  // 4. Xử lý xóa (Clear)
  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation()
    setSelectedProduct(null)
    onChange(null)
    setSearchTerm("")
    // Tăng key để SearchInput remount và kích hoạt autoFocus
    setInputKey((prev) => prev + 1)
  }

  // --- UI: Đã chọn sản phẩm ---
  if (selectedProduct) {
    return (
      <div
        className={clsx(
          "flex items-center justify-between px-3 py-2 border rounded-df bg-blue-50 border-blue-200 cursor-pointer h-[38px] transition-all",
          className
        )}
        onClick={() => {
          // Click vào thì reset để tìm lại
          setIsOpen(true)
          setInputKey((prev) => prev + 1)
        }}
      >
        <div className="flex-1 min-w-0 flex items-center gap-2 overflow-hidden">
          {selectedProduct.code && (
            <span className="font-bold text-blue-700 text-[11px] bg-white px-1.5 py-0.5 rounded border border-blue-100 whitespace-nowrap">
              {selectedProduct.code}
            </span>
          )}
          <span className="text-sm font-medium text-slate-700 truncate">
            {selectedProduct.name}
          </span>
        </div>
        <button
          type="button"
          onClick={handleClear}
          className="ml-2 p-1 hover:bg-blue-200 rounded-full text-blue-500 transition-colors"
        >
          <LuX size={14} />
        </button>
      </div>
    )
  }

  // --- UI: Ô tìm kiếm (Dùng SearchInput Core) ---
  return (
    <div className={clsx("relative w-full", className)} ref={containerRef}>
      <SearchInput
        key={inputKey} 
        placeholder={placeholder}
        defaultValue={searchTerm}
        // ✅ SearchInput đã có debounce mặc định 300ms, ta chỉ cần hứng value ở đây
        onChange={(val) => {
          setSearchTerm(val)
          if (!isOpen) setIsOpen(true)
        }}
        onFocus={() => setIsOpen(true)}
        autoFocus={isOpen}
        className={clsx(
          "w-full shadow-sm", 
          error && "!border-red-500 !ring-red-200 !bg-red-50"
        )}
      />

      {/* Dropdown List */}
      {isOpen && (
        <div className="absolute z-[9999] w-[180%] min-w-[350px] mt-1 bg-white border border-slate-200 rounded-md shadow-xl max-h-60 overflow-auto py-1 text-sm left-0 animate-in fade-in zoom-in-95 duration-100">
          
          {/* Loading State */}
          {isLoading && (
            <div className="px-4 py-3 text-center text-slate-500 text-xs">
              Đang tìm kiếm...
            </div>
          )}

          {/* Empty State */}
          {!isLoading && searchResults?.data?.length === 0 && searchTerm && (
            <div className="px-4 py-3 text-center text-slate-500 italic">
              Không tìm thấy sản phẩm "{searchTerm}"
            </div>
          )}

          {/* List Results */}
          {searchResults?.data?.map((product) => (
            <div
              key={product.id}
              className="px-3 py-2.5 hover:bg-slate-50 cursor-pointer border-b border-slate-50 last:border-0 flex justify-between items-start gap-3 group transition-colors"
              onClick={() => handleSelect(product)}
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  {product.code && (
                    <span className="text-[10px] font-bold text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">
                      {product.code}
                    </span>
                  )}
                  <span className="font-medium text-slate-800 truncate group-hover:text-primary transition-colors">
                    {product.name}
                  </span>
                </div>
                
                <div className="flex items-center gap-3 text-xs text-slate-500">
                  <span className="flex items-center gap-1">
                    Giá: <b className="text-slate-700">{formatViCurrency(product.price)}</b>
                  </span>
                  <span className="flex items-center gap-1">
                    Tồn: <b className={product.quantity > 0 ? "text-green-600" : "text-red-500"}>
                      {product.quantity}
                    </b>
                  </span>
                </div>
              </div>
              
              {/* Icon check nếu trùng value (Optional) */}
              {value === product.id && <LuCheck className="text-primary mt-1" size={16} />}
            </div>
          ))}

          {/* Hint State */}
          {!searchTerm && !searchResults && (
            <div className="px-4 py-3 text-xs text-slate-400 text-center">
              Nhập tên hoặc mã sản phẩm để bắt đầu tìm kiếm
            </div>
          )}
        </div>
      )}
    </div>
  )
}