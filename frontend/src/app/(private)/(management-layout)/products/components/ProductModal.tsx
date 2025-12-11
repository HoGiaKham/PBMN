"use client"

import { useEffect, useState } from "react"
import { createProduct, updateProduct, getAllProductCategories } from "@/features/products"
import type { ProductCategory } from "@/features/products"
import type { Product, CreateProductDto } from "@/features/products/types/product.types"
import Button from "@/components/common/button/Button"
import { BaseTextInput } from "@/components/common/form"
import { QuantityInputVi } from "@/components/common/form/NumberInput"
import { FloatInputVi } from "@/components/common/form/NumberInput"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import ToggleSwitch from "@/components/common/form/ToggleSwitch"
import { showToast } from "@/components/common/ToastMessage"
import { formatDate } from "@/lib/server"
import { LuPencilLine as PencilLine } from "react-icons/lu"

type ProductModalProps = {
  product?: Product
  mode?: "view" | "edit" | "create"
  onClose: () => void
  onSuccess?: () => void
  onModeChange?: (mode: "view" | "edit" | "create") => void
}

export default function ProductModal({
  product,
  mode = product ? "view" : "create",
  onClose,
  onSuccess,
  onModeChange,
}: ProductModalProps) {
  const [currentMode, setCurrentMode] = useState<"view" | "edit" | "create">(mode)
  const [name, setName] = useState(product?.name || "")
  const [quantity, setQuantity] = useState<number | null>(product?.quantity ?? 0)
  const [price, setPrice] = useState<number | null>(product?.price ?? null)
  const [taxName, setTaxName] = useState(product?.taxName || "")
  const [categoryId, setCategoryId] = useState<string | null>(product?.categoryId || null)
  const [isActive, setIsActive] = useState<boolean>(product?.isActive ?? true)
  const [unit, setUnit] = useState(product?.unit || "")
  const [weight, setWeight] = useState<number | null>(product?.weight ?? null)
  const [length, setLength] = useState<number | null>(product?.length ?? null)
  const [width, setWidth] = useState<number | null>(product?.width ?? null)
  const [height, setHeight] = useState<number | null>(product?.height ?? null)
  const [categories, setCategories] = useState<ProductCategory[]>([])
  const [loading, setLoading] = useState(false)

  // Sync mode from props
  useEffect(() => {
    setCurrentMode(mode)
  }, [mode])

  // Sync product data when product changes
  useEffect(() => {
    if (product) {
      setName(product.name || "")
      setQuantity(product.quantity ?? 0)
      setPrice(product.price ?? null)
      setTaxName(product.taxName || "")
      setCategoryId(product.categoryId || null)
      setIsActive(product.isActive ?? true)
      setUnit(product.unit || "")
      setWeight(product.weight ?? null)
      setLength(product.length ?? null)
      setWidth(product.width ?? null)
      setHeight(product.height ?? null)
    } else {
      // Reset form for create mode
      setName("")
      setQuantity(0)
      setPrice(null)
      setTaxName("")
      setCategoryId(null)
      setIsActive(true)
      setUnit("")
      setWeight(null)
      setLength(null)
      setWidth(null)
      setHeight(null)
    }
  }, [product])

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const result = await getAllProductCategories({ page: 1, limit: 1000 })
        setCategories(result.data)
      } catch (error) {
        console.error("Error fetching categories:", error)
      }
    }
    fetchCategories()
  }, [])

  const handleModeChange = (newMode: "view" | "edit" | "create") => {
    setCurrentMode(newMode)
    onModeChange?.(newMode)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      const dto: CreateProductDto = {
        name,
        quantity: quantity ?? 0,
        price: price ?? 0,
        isActive,
        ...(taxName && { taxName }),
        ...(categoryId && { categoryId }),
        ...(unit && { unit }),
        ...(weight !== null && weight !== undefined && { weight }),
        ...(length !== null && length !== undefined && { length }),
        ...(width !== null && width !== undefined && { width }),
        ...(height !== null && height !== undefined && { height }),
      }

      if (product) {
        await updateProduct(product.id, dto)
        showToast({
          status: "success",
          title: "Cập nhật sản phẩm thành công",
        })
        handleModeChange("view")
      } else {
        await createProduct(dto)
        showToast({
          status: "success",
          title: "Tạo sản phẩm thành công",
        })
        onClose()
      }

      onSuccess?.()
    } catch (error: any) {
      showToast({
        status: "failed",
        title: error?.message || (product ? "Cập nhật thất bại" : "Tạo thất bại"),
      })
    } finally {
      setLoading(false)
    }
  }

  // View Mode - Display only
  if (currentMode === "view" && product) {
    return (
      <div className="w-[75vw] bg-white rounded-md">
        <div className="max-h-[80vh] overflow-y-auto">
          {/* Header */}
          <div className="border-b border-line p-6 bg-slate-50">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900">{product.name}</h2>
                <p className="text-sm text-slate-600 mt-1">
                  {formatDate(product.createdAt, "dd/MM/yyyy HH:mm")}
                </p>
              </div>
              <div className="text-right">
                <div className="text-2xl font-bold text-blue-600">
                  {new Intl.NumberFormat("vi-VN", {
                    style: "currency",
                    currency: "VND",
                  }).format(product.price)}
                </div>
              </div>
            </div>
          </div>

          {/* Info Grid */}
          <div className="p-6 border-b border-line">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-slate-500">Danh mục:</span>
                <span className="ml-2 font-medium">{product.category?.name || "-"}</span>
              </div>
              <div>
                <span className="text-slate-500">Số lượng:</span>
                <span className="ml-2 font-medium">{product.quantity}</span>
              </div>
              <div>
                <span className="text-slate-500">Giá:</span>
                <span className="ml-2 font-medium">
                  {new Intl.NumberFormat("vi-VN", {
                    style: "currency",
                    currency: "VND",
                  }).format(product.price)}
                </span>
              </div>
              {product.taxName && (
                <div>
                  <span className="text-slate-500">Tên sản phẩm theo thuế:</span>
                  <span className="ml-2 font-medium">{product.taxName}</span>
                </div>
              )}
              {product.unit && (
                <div>
                  <span className="text-slate-500">Đơn vị:</span>
                  <span className="ml-2 font-medium">{product.unit}</span>
                </div>
              )}
              <div>
                <span className="text-slate-500">Trạng thái:</span>
                <span className="ml-2 font-medium">
                  {product.isActive ? "Hoạt động" : "Tạm dừng"}
                </span>
              </div>
            </div>
          </div>

          {/* Dimensions Section */}
          {(product.weight || product.length || product.width || product.height) && (
            <div className="p-6 border-b border-line">
              <h5 className="text-sm font-semibold text-slate-700 mb-3">
                Kích thước và khối lượng
              </h5>
              <div className="grid grid-cols-2 gap-4 text-sm">
                {product.weight && (
                  <div>
                    <span className="text-slate-500">Khối lượng:</span>
                    <span className="ml-2 font-medium">{product.weight} g</span>
                  </div>
                )}
                {product.length && (
                  <div>
                    <span className="text-slate-500">Chiều dài:</span>
                    <span className="ml-2 font-medium">{product.length} cm</span>
                  </div>
                )}
                {product.width && (
                  <div>
                    <span className="text-slate-500">Chiều rộng:</span>
                    <span className="ml-2 font-medium">{product.width} cm</span>
                  </div>
                )}
                {product.height && (
                  <div>
                    <span className="text-slate-500">Chiều cao:</span>
                    <span className="ml-2 font-medium">{product.height} cm</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Metadata */}
          <div className="p-6 text-sm text-slate-500">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <span>Ngày tạo:</span>
                <span className="ml-2">{formatDate(product.createdAt, "dd/MM/yyyy HH:mm")}</span>
              </div>
              <div>
                <span>Cập nhật lần cuối:</span>
                <span className="ml-2">{formatDate(product.updatedAt, "dd/MM/yyyy HH:mm")}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-line flex justify-between items-center p-4 bg-slate-50">
          <Button
            type="button"
            variant="primary"
            className="px-4 flex items-center gap-2"
            onClick={() => handleModeChange("edit")}
          >
            <PencilLine size={16} />
            Chỉnh sửa
          </Button>
          <Button type="button" variant="secondary" className="px-6" onClick={onClose}>
            Đóng
          </Button>
        </div>
      </div>
    )
  }

  // Edit/Create Mode - Form
  return (
    <div className="min-w-[600px] bg-white rounded-md w-full">
      <form onSubmit={handleSubmit} className="">
        <div className="p-4">
          <div className="mb-3">
            <BaseTextInput
              label="Tên sản phẩm"
              value={name}
              onChange={(v: string) => setName(v)}
              required
            />
          </div>

          <div className="mb-3">
            <DefaultSelectDropdown
              options={categories}
              value={categoryId}
              onChange={(cat) => setCategoryId(cat ? cat.id : null)}
              getLabel={(cat) => cat.name}
              getValue={(cat) => cat.id}
              label="Danh mục"
              placeholder="Chọn danh mục..."
              allowClear
              clearLabel="Không có danh mục"
            />
          </div>

          <div className="mb-3">
            <QuantityInputVi
              label="Số lượng"
              value={quantity}
              onChange={(v) => setQuantity(v)}
              placeholder="0"
            />
          </div>

          <div className="mb-3">
            <FloatInputVi
              label="Giá (VND)"
              value={price}
              onChange={(v) => setPrice(v)}
              placeholder="0"
              required
              right={<span className="text-slate-500">₫</span>}
            />
          </div>

          <div className="mb-3">
            <BaseTextInput
              label="Tên sản phẩm theo thuế"
              value={taxName}
              onChange={(v: string) => setTaxName(v)}
              placeholder="Tùy chọn"
            />
          </div>

          <div className="mb-3">
            <BaseTextInput
              label="Đơn vị"
              value={unit}
              onChange={(v: string) => setUnit(v)}
              placeholder="Ví dụ: Lít, Kg, Chai..."
            />
          </div>

          {/* Dimensions Section */}
          <div className="mb-3 border-t border-line pt-3">
            <h4 className="text-sm font-semibold text-slate-700 mb-3">Kích thước và khối lượng</h4>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <FloatInputVi
                  label="Khối lượng (gram)"
                  value={weight}
                  onChange={(v) => setWeight(v)}
                  placeholder="0"
                  right={<span className="text-slate-500 text-xs">g</span>}
                />
              </div>
              <div>
                <FloatInputVi
                  label="Chiều dài (cm)"
                  value={length}
                  onChange={(v) => setLength(v)}
                  placeholder="0"
                  right={<span className="text-slate-500 text-xs">cm</span>}
                />
              </div>
              <div>
                <FloatInputVi
                  label="Chiều rộng (cm)"
                  value={width}
                  onChange={(v) => setWidth(v)}
                  placeholder="0"
                  right={<span className="text-slate-500 text-xs">cm</span>}
                />
              </div>
              <div>
                <FloatInputVi
                  label="Chiều cao (cm)"
                  value={height}
                  onChange={(v) => setHeight(v)}
                  placeholder="0"
                  right={<span className="text-slate-500 text-xs">cm</span>}
                />
              </div>
            </div>
          </div>

          <div className="mb-5 flex items-center gap-3">
            <ToggleSwitch
              id="isActive"
              name="isActive"
              checked={isActive}
              onChange={(val: boolean) => setIsActive(val)}
              label="Trạng thái hoạt động"
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 border-t border-line p-4">
          <Button
            type="button"
            variant="secondary"
            className="px-6"
            onClick={() => {
              if (product) {
                handleModeChange("view")
              } else {
                onClose()
              }
            }}
            disabled={loading}
          >
            {product ? "Hủy" : "Đóng"}
          </Button>
          <Button type="submit" className="px-6" disabled={loading}>
            {loading ? "Đang lưu..." : product ? "Lưu thay đổi" : "Tạo mới"}
          </Button>
        </div>
      </form>
    </div>
  )
}
